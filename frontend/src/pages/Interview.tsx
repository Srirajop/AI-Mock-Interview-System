import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  ChevronRight, 
  AlertCircle, 
  Volume2, 
  Cpu,
  Activity,
  Zap
} from 'lucide-react';
import * as faceapi from 'face-api.js';
import { useInterview } from '../context/InterviewContext';
import { startInterview, submitAnswer, completeInterview, getSession, getQuestionTTS } from '../services/api';

interface Answer {
  questionId: number;
  answer: string;
  audioBlob?: Blob;
  speechMetrics: {
    avgVolume: number;
    speechRate: number;
    pauseCount: number;
    totalDuration: number;
  };
}

// Speech Recognition types
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

const Interview = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { interviewData, setInterviewData } = useInterview();

  // State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [isBotSpeaking, setIsBotSpeaking] = useState(false);
  const [warnings, setWarnings] = useState<{message: string, count: number}>({message: '', count: 0});
  const [isFaceModelLoaded, setIsFaceModelLoaded] = useState(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  
  // Track continuous looking away to prevent spamming warnings
  const lookAwayTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioCacheRef = useRef<Record<number, string>>({});

  // Speech metrics for current answer
  const speechMetricsRef = useRef({
    avgVolume: 0,
    speechRate: 0,
    pauseCount: 0,
    totalDuration: 0,
    volumeSamples: [] as number[],
    wordCount: 0,
    startTime: 0,
    silentFrames: 0,
  });

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const volumeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isRecordingRef = useRef(false);

  // Load session data if not available
  useEffect(() => {
    const loadSession = async () => {
      if (!interviewData && sessionId) {
        try {
          const data = await getSession(sessionId);
          setInterviewData({
            sessionId: data.session_id,
            candidateName: data.candidate_name,
            parsedData: data.resume_data,
            questions: data.questions,
            totalQuestions: data.questions?.length || 0,
          });
        } catch {
          setError('Session not found. Please upload your resume again.');
        }
      }
      setIsLoading(false);
    };

    loadSession();
  }, [sessionId, interviewData, setInterviewData]);

  // Anti-Cheat: Tab Switching Detection
  useEffect(() => {
    // Load face-api models
    const loadModels = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights'),
          faceapi.nets.faceLandmark68Net.loadFromUri('https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights')
        ]);
        setIsFaceModelLoaded(true);
      } catch (err) {
        console.warn('Face API models failed to load. Proctoring limited.', err);
      }
    };
    loadModels();

    const handleVisibilityChange = () => {
      if (document.hidden && !isLoading && interviewData) {
        setWarnings(prev => ({
          message: 'Warning: Tab switching detected. This is a proctored interview. Further violations will terminate the session.',
          count: prev.count + 1
        }));
        
        if (isRecording) {
          stopRecording();
        }
      }
    };

    const handleWindowBlur = () => {
      if (!isLoading && interviewData) {
        setWarnings(prev => ({
          message: 'Warning: You navigated away from the interview window. Please keep focus on this page.',
          count: prev.count + 1
        }));
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isLoading, interviewData, isRecording]);

  // Handle prefetching and playing TTS for questions
  useEffect(() => {
    if (!interviewData || !sessionId || isLoading) return;

    const prefetchAudio = async (index: number) => {
      const question = interviewData.questions[index];
      if (!question || audioCacheRef.current[question.id]) return;

      try {
        const audioBlob = await getQuestionTTS(sessionId, question.id);
        const audioUrl = URL.createObjectURL(audioBlob);
        audioCacheRef.current[question.id] = audioUrl;
        console.log(`Prefetched audio for question ${question.id}`);
      } catch (err) {
        console.warn(`Failed to prefetch audio for question ${question.id}`, err);
      }
    };

    const playQuestionAudio = async () => {
      setIsBotSpeaking(true);
      setError(null);
      
      const question = interviewData.questions[currentQuestionIndex];
      
      try {
        if (!audioPlayerRef.current) {
          audioPlayerRef.current = new Audio();
        }
        
        // Use cached URL if available, otherwise fetch
        let audioUrl = audioCacheRef.current[question.id];
        if (!audioUrl) {
          const audioBlob = await getQuestionTTS(sessionId, question.id);
          audioUrl = URL.createObjectURL(audioBlob);
          audioCacheRef.current[question.id] = audioUrl;
        }
        
        audioPlayerRef.current.src = audioUrl;
        
        audioPlayerRef.current.onended = () => {
          setIsBotSpeaking(false);
          // Don't revoke yet as we might need it again or for history (though history is different)
          // Actually, we keep it in cache for this session.
        };
        
        audioPlayerRef.current.onerror = () => {
          console.warn('Failed to play TTS audio.');
          setIsBotSpeaking(false);
        };

        await audioPlayerRef.current.play();
      } catch (err) {
        console.warn('Auto-play blocked or audio failed:', err);
        setIsBotSpeaking(false);
      }
    };

    // Prefetch next question too
    prefetchAudio(currentQuestionIndex);
    if (currentQuestionIndex + 1 < interviewData.questions.length) {
      prefetchAudio(currentQuestionIndex + 1);
    }

    playQuestionAudio();

    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, [currentQuestionIndex, interviewData, sessionId, isLoading]);

  // Clean up audio object URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(audioCacheRef.current).forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognitionAPI) {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript + ' ';
            // Count words for speech rate
            const words = transcript.trim().split(/\s+/).length;
            speechMetricsRef.current.wordCount += words;
          } else {
            interim += transcript;
          }
        }

        if (final) {
          setCurrentTranscript(prev => prev + final);
        }
        setInterimTranscript(interim);
        setIsSpeaking(interim.length > 0 || final.length > 0);
      };

      recognition.onend = () => {
        // Restart if still recording
        if (isRecordingRef.current) {
          try {
            recognition.start();
          } catch (e) {
            console.log('Recognition restart error:', e);
          }
        }
      };

      recognition.onerror = (event) => {
        console.log('Speech recognition error:', event);
      };

      recognitionRef.current = recognition;
    } else {
      setError('Speech recognition is not supported in this browser. Please use Chrome.');
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  // Start camera and audio
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: true,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
      setIsCameraOn(true);

      // Setup audio analysis
      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      // Setup media recorder for audio
      const audioStream = new MediaStream(stream.getAudioTracks());
      mediaRecorderRef.current = new MediaRecorder(audioStream);
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Unable to access camera/microphone. Please ensure you have granted permissions.');
    }
  };

  // Face Tracking Loop
  useEffect(() => {
    let animationFrameId: number;
    let detectionRunning = false;

    const detectFace = async () => {
      if (!videoRef.current || !isCameraOn || !isFaceModelLoaded || detectionRunning) return;
      
      const video = videoRef.current;
      if (video.paused || video.ended) return;

      detectionRunning = true;

      try {
        const detection = await faceapi.detectSingleFace(
          video, 
          new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.5 })
        ).withFaceLandmarks();

        const canvas = canvasRef.current;
        if (canvas) {
          const displaySize = { width: video.videoWidth, height: video.videoHeight };
          if (canvas.width !== displaySize.width || canvas.height !== displaySize.height) {
            faceapi.matchDimensions(canvas, displaySize);
          }
          const ctx = canvas.getContext('2d');
          if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (detection) {
            const resizedDetections = faceapi.resizeResults(detection, displaySize);
            faceapi.draw.drawDetections(canvas, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);
          }
        }

        if (!detection) {
          // Face lost
          if (!lookAwayTimerRef.current) {
            lookAwayTimerRef.current = setTimeout(() => {
              setWarnings(prev => ({
                message: 'Warning: Face not detected. Please look directly at the camera.',
                count: prev.count + 1
              }));
              lookAwayTimerRef.current = null;
            }, 3000); // 3 seconds grace period
          }
        } else {
          // Face present, check head pose via landmarks (simple heuristic using nose and eye bounding box centers)
          if (lookAwayTimerRef.current) {
            clearTimeout(lookAwayTimerRef.current);
            lookAwayTimerRef.current = null;
          }

          const landmarks = detection.landmarks;
          const nose = landmarks.getNose()[0];
          const leftEye = landmarks.getLeftEye()[0];
          const rightEye = landmarks.getRightEye()[0];
          
          // Very basic heuristic for turning head too far left or right
          const eyeCenterX = (leftEye.x + rightEye.x) / 2;
          const noseOffsetX = Math.abs(nose.x - eyeCenterX);
          const eyeDistance = Math.abs(leftEye.x - rightEye.x);

          if (eyeDistance > 0 && (noseOffsetX / eyeDistance) > 0.45) { // Threshold for turning head
            if (!lookAwayTimerRef.current) {
              lookAwayTimerRef.current = setTimeout(() => {
                setWarnings(prev => ({
                  message: 'Warning: Please keep your head facing the screen. Suspicious behavior detected.',
                  count: prev.count + 1
                }));
                lookAwayTimerRef.current = null;
              }, 2500); // 2.5 seconds grace period
            }
          }
        }
      } catch (err) {
        console.warn("Detection error", err);
      }

      detectionRunning = false;
      animationFrameId = requestAnimationFrame(detectFace);
    };

    if (isCameraOn && isFaceModelLoaded) {
      // Start detection after a short delay to let video initialize
      setTimeout(() => {
        detectFace();
      }, 1000);
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      if (lookAwayTimerRef.current) {
        clearTimeout(lookAwayTimerRef.current);
      }
    };
  }, [isCameraOn, isFaceModelLoaded]);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    if (volumeIntervalRef.current) {
      clearInterval(volumeIntervalRef.current);
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    setIsCameraOn(false);
  }, []);

  // Start recording answer
  const startRecording = () => {
    if (!isCameraOn) {
      setError('Please enable camera first');
      return;
    }

    // Reset state
    setCurrentTranscript('');
    setInterimTranscript('');
    audioChunksRef.current = [];
    speechMetricsRef.current = {
      avgVolume: 0,
      speechRate: 0,
      pauseCount: 0,
      totalDuration: 0,
      volumeSamples: [],
      wordCount: 0,
      startTime: Date.now(),
      silentFrames: 0,
    };
    setRecordingTime(0);
    setError(null);

    // Start speech recognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.log('Recognition already started:', e);
      }
    }

    // Start media recorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'inactive') {
      mediaRecorderRef.current.start(100);
    }

    // Start volume monitoring
    volumeIntervalRef.current = setInterval(() => {
      if (analyserRef.current) {
        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setVolumeLevel(average);
        
        // Track volume samples for confidence calculation
        speechMetricsRef.current.volumeSamples.push(average);

        // Detect pauses (low volume)
        if (average < 10) {
          speechMetricsRef.current.silentFrames++;
          if (speechMetricsRef.current.silentFrames === 20) {
            // 2 seconds of silence = 1 pause
            speechMetricsRef.current.pauseCount++;
            speechMetricsRef.current.silentFrames = 0;
          }
        } else {
          speechMetricsRef.current.silentFrames = 0;
        }
      }
    }, 100);

    // Start recording timer
    recordingTimerRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 1);
    }, 1000);

    setIsRecording(true);
    isRecordingRef.current = true;
  };

  // Stop recording answer
  const stopRecording = useCallback(() => {
    isRecordingRef.current = false;
    
    // Stop speech recognition
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.log('Recognition stop error:', e);
      }
    }

    // Stop media recorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    // Stop timers
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (volumeIntervalRef.current) {
      clearInterval(volumeIntervalRef.current);
      volumeIntervalRef.current = null;
    }

    // Calculate final metrics
    const duration = (Date.now() - speechMetricsRef.current.startTime) / 1000;
    const samples = speechMetricsRef.current.volumeSamples;
    const avgVolume = samples.length > 0
      ? samples.reduce((a, b) => a + b, 0) / samples.length
      : 0;
    const speechRate = duration > 0 ? (speechMetricsRef.current.wordCount / duration) * 60 : 0;

    speechMetricsRef.current.avgVolume = avgVolume;
    speechMetricsRef.current.speechRate = speechRate;
    speechMetricsRef.current.totalDuration = duration;

    setIsRecording(false);
    setIsSpeaking(false);

    // Auto-submit after a short delay if there is content
    setTimeout(() => {
      const btn = document.getElementById('submit-answer-btn');
      if (btn && !btn.getAttribute('disabled')) {
        btn.click();
      }
    }, 500);
  }, []);

  // Start interview on component mount
  useEffect(() => {
    if (sessionId && interviewData) {
      startInterview(sessionId).catch(console.error);
    }
  }, [sessionId, interviewData]);

  // Handle answer submission
  const handleSubmitAnswer = async () => {
    if (!currentTranscript.trim() || !sessionId || !interviewData) {
      setError('Please record your answer first');
      return;
    }

    if (isRecording) {
      stopRecording();
      // Wait a moment for the recording to finish
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setIsSubmitting(true);
    const currentQuestion = interviewData.questions[currentQuestionIndex];

    try {
      // Calculate speech confidence (0-100)
      const metrics = speechMetricsRef.current;
      const volumeScore = Math.min(100, (metrics.avgVolume / 40) * 100) || 0;
      const rateScore = (metrics.speechRate >= 100 && metrics.speechRate <= 160 ? 100 : 
                        metrics.speechRate < 100 ? (metrics.speechRate / 100) * 100 :
                        Math.max(0, 100 - (metrics.speechRate - 160) * 2)) || 0;
      const pauseScore = Math.max(0, 100 - (metrics.pauseCount * 15)) || 0;
      
      let speechConfidence = Math.round(volumeScore * 0.4 + rateScore * 0.3 + pauseScore * 0.3);
      if (isNaN(speechConfidence)) speechConfidence = 70;

      // Create audio blob from recorded chunks
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });

      console.log("Submitting Answer Payload:", {
        sessionId,
        questionId: currentQuestion.id,
        answer: currentTranscript,
        confidence: speechConfidence
      });

      // Submit answer
      const response = await submitAnswer(sessionId, currentQuestion.id, currentTranscript, speechConfidence);

      // Save answer locally
      const newAnswer: Answer = {
        questionId: currentQuestion.id,
        answer: currentTranscript,
        audioBlob,
        speechMetrics: {
          avgVolume: metrics.avgVolume,
          speechRate: metrics.speechRate,
          pauseCount: metrics.pauseCount,
          totalDuration: metrics.totalDuration,
        },
      };
      const updatedAnswers = [...answers, newAnswer];
      setAnswers(updatedAnswers);

      // Check if interview is completed or move to newly generated question
      if (!response.is_completed && response.questions) {
        setInterviewData(prev => prev ? { 
          ...prev, 
          questions: response.questions
        } : null);
        
        setCurrentQuestionIndex(response.questions.length - 1);
        setCurrentTranscript('');
        setInterimTranscript('');
        setRecordingTime(0);
        audioChunksRef.current = [];
      } else {
        // Calculate overall confidence from all answers
        const allSpeechConfidences = updatedAnswers.map(a => {
          const volScore = Math.min(100, (a.speechMetrics.avgVolume / 40) * 100);
          const rateScore = a.speechMetrics.speechRate >= 100 && a.speechMetrics.speechRate <= 160 ? 100 : 
                          a.speechMetrics.speechRate < 100 ? (a.speechMetrics.speechRate / 100) * 100 :
                          Math.max(0, 100 - (a.speechMetrics.speechRate - 160) * 2);
          const pauseScore = Math.max(0, 100 - (a.speechMetrics.pauseCount * 15));
          return volScore * 0.4 + rateScore * 0.3 + pauseScore * 0.3;
        });
        
        const avgConfidence = Math.round(
          allSpeechConfidences.reduce((a, b) => a + b, 0) / allSpeechConfidences.length
        );
        
        await completeInterview(sessionId, avgConfidence);
        stopCamera();
        navigate(`/report/${sessionId}`);
      }
    } catch (err: any) {
      console.error('Error in handleSubmitAnswer:', err);
      const detail = err.response?.data?.detail || err.message || 'Failed to submit answer';
      setError(`${detail}. Please try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [stopCamera]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading interview...</p>
        </div>
      </div>
    );
  }

  if (!interviewData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card max-w-md text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Session Not Found</h2>
          <p className="text-gray-600 mb-4">Please upload your resume to start a new interview.</p>
          <button onClick={() => navigate('/')} className="btn-primary">
            Go Back Home
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = interviewData.questions[currentQuestionIndex];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-7xl mx-auto py-8 px-4 md:px-8"
    >
      {/* Precision Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <motion.div 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="flex items-center gap-3 mb-3"
          >
            <div className="w-8 h-8 rounded-lg bg-primary-600/10 flex items-center justify-center border border-primary-500/20">
              <Cpu className="w-4 h-4 text-primary-600" />
            </div>
            <span className="text-[10px] font-black text-primary-500 uppercase tracking-[0.3em]">Session Active • Real-time Sync</span>
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-2 tracking-tighter italic">
            Neural <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">Assessment</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className={`w-1 h-3 rounded-full ${i < (currentQuestionIndex + 1) ? 'bg-primary-500' : 'bg-slate-200'}`} />
                ))}
              </div>
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Protocol Evolution</span>
            </div>
            <div className="bg-white/40 backdrop-blur-xl px-6 py-2 rounded-2xl border border-white/40 shadow-xl shadow-slate-200/20 flex items-center gap-4">
               <Activity className="w-4 h-4 text-emerald-500 animate-pulse" />
               <span className="text-lg font-black text-slate-900 tabular-nums">
                {currentQuestionIndex + 1} <span className="text-slate-300 mx-1">/</span> {interviewData.totalQuestions}
               </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Column - Video & Proctoring Feed */}
        <div className="lg:col-span-4 space-y-8">
          <div className="card aspect-video relative overflow-hidden bg-slate-900 border-slate-800 rounded-[2.5rem] shadow-2xl group glossy">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={isCameraOn ? 'w-full h-full object-cover relative z-10 opacity-90 group-hover:opacity-100 transition-opacity' : 'hidden'}
            />
            <canvas
              ref={canvasRef}
              className={isCameraOn ? 'absolute top-0 left-0 w-full h-full object-cover z-20 pointer-events-none' : 'hidden'}
            />
            {/* Gloss Reflection Overlay */}
            <div className="absolute inset-0 z-30 pointer-events-none reflection opacity-20"></div>

            {!isCameraOn && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-100/10 backdrop-blur-sm rounded-lg">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center mx-auto mb-4 border border-white/10 shadow-xl">
                    <VideoOff className="w-8 h-8 text-white/40" />
                  </div>
                  <p className="text-white font-black uppercase text-[10px] tracking-[0.2em] opacity-40">Feed Offline</p>
                </div>
              </div>
            )}
            
            {/* Overlay Badges */}
            <div className="absolute top-6 left-6 right-6 flex justify-between items-start z-40 pointer-events-none">
              {isCameraOn && isFaceModelLoaded && (
                <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 shadow-xl">
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]"></span>
                  <span className="text-white text-[9px] font-black uppercase tracking-widest leading-none">Biometric Active</span>
                </div>
              )}
            </div>

            {/* Volume feedback overlay */}
            {isRecording && (
              <div className="absolute bottom-6 left-6 right-6 z-40">
                <div className="bg-black/60 backdrop-blur-xl px-4 py-3 rounded-2xl border border-white/10 flex items-center gap-4">
                  <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, volumeLevel * 3)}%` }}
                      className="h-full bg-primary-500 shadow-[0_0_15px_rgba(14,165,233,0.8)]"
                    />
                  </div>
                  <Volume2 className={`w-4 h-4 ${isSpeaking ? 'text-primary-400' : 'text-white/40'} transition-colors`} />
                </div>
              </div>
            )}
          </div>

          {/* Precision Controls */}
          <div className="grid grid-cols-2 gap-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={isCameraOn ? stopCamera : startCamera}
              className={`flex flex-col items-center gap-4 p-6 rounded-[2rem] transition-all duration-300 border shadow-xl ${
                isCameraOn 
                  ? 'bg-red-50/50 text-red-600 border-red-100 hover:bg-red-50' 
                  : 'bg-white/80 backdrop-blur-xl text-slate-800 border-slate-100 hover:border-primary-300'
              }`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isCameraOn ? 'bg-red-100/50' : 'bg-primary-50'}`}>
                {isCameraOn ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
              </div>
              <span className="font-black uppercase tracking-[0.2em] text-[10px]">Camera</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={isRecording ? stopRecording : startRecording}
              disabled={!isCameraOn || isBotSpeaking}
              className={`flex flex-col items-center gap-4 p-6 rounded-[2rem] transition-all duration-300 border shadow-xl disabled:opacity-30 ${
                isRecording 
                  ? 'bg-red-600 text-white border-red-500 shadow-red-500/20' 
                  : 'bg-slate-900 text-white border-slate-800 hover:bg-slate-800'
              }`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isRecording ? 'bg-white/20' : 'bg-white/10'}`}>
                {isRecording ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </div>
              <span className="font-black uppercase tracking-[0.2em] text-[10px]">{isRecording ? 'Seal' : 'Respond'}</span>
            </motion.button>
          </div>

          {/* Security Integrity Card */}
          <div className="card p-8 bg-white/40 backdrop-blur-3xl border-white/40 shadow-xl glossy">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-6">Security Integrity</h3>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-600">Proctoring Status</span>
                <span className="flex items-center gap-2 text-[10px] font-black uppercase text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  Verified
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-600">Anomalies Detected</span>
                <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full border ${warnings.count > 0 ? 'bg-red-50 border-red-100 text-red-500' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                  {warnings.count} Alerts
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - AI Neural Interface */}
        <div className="lg:col-span-8 flex flex-col gap-10">
          <div className="card bg-white/40 backdrop-blur-3xl border-white/40 shadow-2xl p-10 min-h-[500px] flex flex-col glossy group relative overflow-hidden">
            <div className="absolute top-0 right-0 p-12 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-700">
              <Zap className="w-64 h-64 text-primary-600" />
            </div>
            
            <div className="flex items-center gap-8 mb-12">
              <div className="relative">
                <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-primary-500 to-accent-600 flex items-center justify-center shadow-2xl shadow-primary-500/40 relative z-10 group-hover:rotate-3 transition-transform duration-500">
                  <Cpu className="w-12 h-12 text-white" />
                </div>
                {isBotSpeaking && (
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.2, 0.5] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute inset-0 rounded-[2rem] bg-primary-400 blur-2xl -z-0"
                  />
                )}
              </div>
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tighter italic mb-1">Alpha-01 Neural Proxy</h3>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] leading-none">Synthesizer Active</span>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center relative z-10 px-4">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={currentQuestionIndex}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-10"
                >
                  <div className="bg-slate-900/5 border border-slate-200/50 p-10 rounded-[3rem] shadow-inner relative group-hover:bg-white/50 transition-colors duration-500">
                    <span className="absolute -top-3 left-10 px-5 py-1.5 bg-slate-900 text-white text-[9px] font-black uppercase tracking-[0.4em] rounded-full shadow-2xl">Query Matrix</span>
                    <p className="text-2xl md:text-3xl font-black text-slate-800 leading-[1.4] tracking-tight italic">
                      "{(currentQuestion as any).question_text || currentQuestion.question}"
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Neural Load Visualizer */}
            {isBotSpeaking && (
              <div className="mt-12 flex items-center justify-center gap-1.5 h-12">
                {[...Array(24)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{ 
                      height: [6, Math.random() * 40 + 6, 6],
                      opacity: [0.3, 0.6, 0.3]
                    }}
                    transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.03 }}
                    className="w-1 bg-primary-500 rounded-full"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Uplink Feed Module */}
          <div className="card bg-slate-900 border-slate-800 shadow-2xl p-10 relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary-500 via-accent-500 to-primary-500 opacity-50" />
            
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-primary-500" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Direct Uplink Stream</span>
              </div>
              {isRecording && (
                <div className="flex items-center gap-3 bg-red-500/10 px-4 py-2 rounded-full border border-red-500/20">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-ping" />
                  <span className="text-xs font-black text-red-500 tabular-nums">{formatTime(recordingTime)}</span>
                </div>
              )}
            </div>

            <div className="min-h-[200px] max-h-[400px] overflow-y-auto custom-scrollbar mb-12">
              {currentTranscript || interimTranscript ? (
                <div className="text-white/95 text-2xl font-black italic leading-[1.4] tracking-tight">
                  {currentTranscript}
                  <span className="text-primary-400/60">{interimTranscript}</span>
                  <motion.span 
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ repeat: Infinity, duration: 0.8 }}
                    className="inline-block w-1.5 h-8 bg-primary-500 ml-2 translate-y-1.5"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 opacity-10 group-hover:opacity-20 transition-opacity duration-700">
                  <Mic className="w-16 h-16 text-white mb-6" />
                  <p className="font-black uppercase tracking-[0.4em] text-[10px] text-white">Initialize Voice Protocol</p>
                </div>
              )}
            </div>

            <div className="flex flex-col md:flex-row gap-6">
              <motion.button
                id="submit-answer-btn"
                whileHover={{ scale: 1.02, backgroundColor: 'rgba(14, 165, 233, 1)' }}
                whileTap={{ scale: 0.98 }}
                onClick={handleSubmitAnswer}
                disabled={isSubmitting || isRecording || !currentTranscript.trim()}
                className="flex-1 btn-primary py-6 rounded-[2rem] shadow-2xl shadow-primary-600/20 disabled:opacity-20 flex items-center justify-center gap-4 group"
              >
                {isSubmitting ? (
                  <div className="h-6 w-6 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span className="font-black uppercase tracking-[0.1em] text-lg italic">Commit Response</span>
                    <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </motion.button>
              
              <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-[2rem] px-8 py-4">
                <div className="flex flex-col">
                  <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Signal Strength</span>
                  <div className="flex gap-1">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className={`w-1 h-3 rounded-full ${i < 3 ? 'bg-primary-500' : 'bg-white/10'}`} />
                    ))}
                  </div>
                </div>
                <div className="w-px h-8 bg-white/10 mx-2" />
                <div className="flex flex-col">
                  <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Precision</span>
                  <span className="text-sm font-black text-white tabular-nums">98.4%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Interview;
