import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText,
  Award,
  TrendingUp,
  MessageCircle,
  Target,
  AlertCircle,
  CheckCircle,
  XCircle,
  Download,
  Home,
  Cpu,
  Activity,
  Sparkles,
  Zap
} from 'lucide-react';
import { generateAnalysis, getReport } from '../services/api';

interface ReportData {
  generated_at: string;
  candidate_info: {
    name: string;
    email: string;
    skills: string[];
    role?: string;
  };
  interview_summary: {
    total_questions: number;
    questions_answered: number;
  };
  scores: {
    overall_score: number;
    relevance_score: number;
    clarity_score: number;
    depth_score: number;
    confidence_score: number;
    confidence_category: string;
  };
  detailed_analysis: Array<{
    question_id: number;
    relevance_score: number;
    clarity_score: number;
    depth_score: number;
    confidence_score: number;
    speech_confidence?: number;
    answer_quality?: number;
    strengths: string[];
    areas_for_improvement: string[];
    feedback: string;
  }>;
  strengths: string[];
  areas_for_improvement: string[];
  recommendation: {
    verdict: string;
    summary: string;
    score: number;
  };
  confidence_analysis: {
    overall_confidence: number;
    speech_confidence?: number;
    answer_quality?: number;
    category: string;
    interpretation: string;
    per_question_confidence: number[];
  };
}

const Report = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchReport = async () => {
      if (!sessionId) return;

      try {
        // Try to get existing report first
        let response;
        try {
          response = await getReport(sessionId);
        } catch {
          // If not found, generate it
          response = await generateAnalysis(sessionId);
        }
        setReport(response.report);
      } catch (err) {
        console.error('Error fetching report:', err);
        setError('Failed to generate report. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchReport();
  }, [sessionId]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-primary-600';
    if (score >= 60) return 'text-accent-600';
    if (score >= 40) return 'text-amber-500';
    return 'text-red-500';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-primary-50';
    if (score >= 60) return 'bg-accent-50';
    if (score >= 40) return 'bg-amber-50';
    return 'bg-red-50';
  };

  const getVerdictIcon = (verdict: string) => {
    if (verdict.includes('Strong')) return <CheckCircle className="w-8 h-8 text-emerald-500" />;
    if (verdict.includes('Good')) return <CheckCircle className="w-8 h-8 text-primary-500" />;
    if (verdict.includes('Potential')) return <AlertCircle className="w-8 h-8 text-amber-500" />;
    return <XCircle className="w-8 h-8 text-red-500" />;
  };

  const downloadReport = () => {
    if (!report) return;
    
    const reportText = `
AI INTERVIEW ANALYSIS REPORT
============================
Generated: ${new Date(report.generated_at).toLocaleString()}

CANDIDATE INFORMATION
---------------------
Name: ${report.candidate_info.name}
Email: ${report.candidate_info.email}
Role: ${report.candidate_info.role || 'N/A'}
Skills: ${report.candidate_info.skills.join(', ')}

INTERVIEW SUMMARY
-----------------
Total Questions: ${report.interview_summary.total_questions}
Questions Answered: ${report.interview_summary.questions_answered}

PERFORMANCE SCORES
------------------
Overall Score: ${report.scores.overall_score}%
Relevance Score: ${report.scores.relevance_score}%
Clarity Score: ${report.scores.clarity_score}%
Depth Score: ${report.scores.depth_score}%
Speech Confidence Score: ${report.scores.confidence_score}% (${report.scores.confidence_category})

STRENGTHS
---------
${report.strengths.map(s => `• ${s}`).join('\n')}

AREAS FOR IMPROVEMENT
---------------------
${report.areas_for_improvement.map(a => `• ${a}`).join('\n')}

RECOMMENDATION
--------------
Verdict: ${report.recommendation.verdict}
${report.recommendation.summary}

SPEECH CONFIDENCE ANALYSIS
--------------------------
${report.confidence_analysis.interpretation}

Note: Confidence was calculated based on speech patterns including:
- Voice volume and clarity
- Speech pace and rhythm
- Pauses and hesitations
    `.trim();

    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview-report-${sessionId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-mesh">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mb-8 shadow-xl shadow-primary-500/10"></div>
          <p className="text-slate-500 font-black uppercase tracking-[0.2em] text-xs">Synthesizing Alpha Intelligence...</p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card max-w-md text-center p-12">
          <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-8 border border-red-100 shadow-xl shadow-red-500/10">
            <AlertCircle className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-4 tracking-tight">Analytics Failed</h2>
          <p className="text-slate-500 font-medium mb-10 leading-relaxed text-lg">{error || 'Intelligence report unavailable'}</p>
          <button onClick={() => navigate('/')} className="btn-primary px-10 py-4 font-black uppercase text-xs tracking-widest">
            Return to Base
          </button>
        </div>
      </div>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-6xl mx-auto py-12 px-4 md:px-8"
    >
      {/* Precision Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 mb-16">
        <motion.div variants={itemVariants}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-xl bg-primary-600/10 flex items-center justify-center border border-primary-500/20">
              <Cpu className="w-4 h-4 text-primary-600" />
            </div>
            <span className="text-[10px] font-black text-primary-500 uppercase tracking-[0.3em]">Evaluation Protocol Decoded</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 mb-4 tracking-tighter italic leading-none">
            Intelligence <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">Analysis</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium flex items-center gap-3">
            Capture Session: {new Date(report.generated_at).toLocaleDateString()} • <span className="text-primary-600 font-black uppercase tracking-widest text-[10px]">Matrix Ver. 4.0</span>
          </p>
        </motion.div>
        
        <motion.div variants={itemVariants} className="flex flex-wrap gap-4">
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={downloadReport} 
            className="btn-secondary flex items-center gap-3 px-8 py-4 font-black uppercase text-[10px] tracking-widest rounded-2xl shadow-xl shadow-slate-200/50"
          >
            <Download className="w-4 h-4" /> Export Report
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/setup')} 
            className="btn-primary flex items-center gap-3 px-8 py-4 font-black uppercase text-[10px] tracking-widest rounded-2xl shadow-xl shadow-primary-600/20"
          >
            <Home className="w-4 h-4" /> New Session
          </motion.button>
        </motion.div>
      </div>

      {/* Verdict Module */}
      <motion.div 
        variants={itemVariants}
        className={`card overflow-hidden group mb-12 border-0 shadow-2xl relative glossy ${
          report.recommendation.verdict.includes('Strong') ? 'shadow-emerald-500/10' :
          report.recommendation.verdict.includes('Good') ? 'shadow-primary-500/10' :
          report.recommendation.verdict.includes('Potential') ? 'shadow-amber-500/10' :
          'shadow-red-500/10'
        }`}
      >
        <div className={`absolute top-0 left-0 w-2.5 h-full ${
          report.recommendation.verdict.includes('Strong') ? 'bg-emerald-500' :
          report.recommendation.verdict.includes('Good') ? 'bg-primary-500' :
          report.recommendation.verdict.includes('Potential') ? 'bg-amber-500' :
          'bg-red-500'
        }`} />
        <div className="absolute inset-0 reflection opacity-10 pointer-events-none"></div>

        <div className="p-10 md:p-14 relative z-10">
          <div className="flex flex-col md:flex-row items-center gap-12">
            <motion.div 
              initial={{ rotate: -10, scale: 0.9 }}
              animate={{ rotate: 0, scale: 1 }}
              className={`w-32 h-32 shrink-0 rounded-[2.5rem] flex items-center justify-center p-1 border shadow-2xl ${
                report.recommendation.verdict.includes('Strong') ? 'bg-emerald-50 border-emerald-100 shadow-emerald-500/20' :
                report.recommendation.verdict.includes('Good') ? 'bg-primary-50 border-primary-100 shadow-primary-500/20' :
                report.recommendation.verdict.includes('Potential') ? 'bg-amber-50 border-amber-100 shadow-amber-500/20' :
                'bg-red-50 border-red-100 shadow-red-500/20'
              }`}
            >
              <div className="w-full h-full rounded-[2.25rem] border-2 border-dashed border-black/5 flex items-center justify-center">
                {getVerdictIcon(report.recommendation.verdict)}
              </div>
            </motion.div>
            <div className="flex-1 text-center md:text-left">
              <h2 className={`text-5xl md:text-6xl font-black tracking-tighter mb-4 italic ${getScoreColor(report.recommendation.score)}`}>
                {report.recommendation.verdict}
              </h2>
              <p className="text-slate-600 text-xl font-medium leading-relaxed mb-10 max-w-2xl">{report.recommendation.summary}</p>
              <div className="flex items-center gap-8">
                <div className="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden shadow-inner flex p-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${report.recommendation.score}%` }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className={`h-full rounded-full shadow-lg ${getScoreColor(report.recommendation.score).replace('text', 'bg')}`}
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-5xl font-black text-slate-900 leading-none tracking-tighter tabular-nums">
                    {report.recommendation.score}<span className="text-base align-top ml-1">%</span>
                  </span>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Neural Efficiency</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Performance Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-16">
        {[
          { icon: Award, label: 'Core Integrity', key: 'overall_score' },
          { icon: Target, label: 'Precision', key: 'relevance_score' },
          { icon: MessageCircle, label: 'Linguistic Clarity', key: 'clarity_score' },
          { icon: FileText, label: 'Semantic Depth', key: 'depth_score' },
          { icon: TrendingUp, label: 'Neuro Confidence', key: 'confidence_score' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            whileHover={{ y: -5, scale: 1.05 }}
            className="card bg-white/60 backdrop-blur-xl p-8 border-white/40 text-center glossy group shadow-xl hover:shadow-primary-500/10 transition-all duration-500"
          >
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 border shadow-xl relative overflow-hidden group-hover:rotate-6 transition-transform ${getScoreBgColor(report.scores[stat.key as keyof typeof report.scores] as number)}`}>
               <div className="absolute inset-0 reflection opacity-20"></div>
               <stat.icon className={`w-6 h-6 relative z-10 ${getScoreColor(report.scores[stat.key as keyof typeof report.scores] as number)}`} />
            </div>
            <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.2em] mb-2">{stat.label}</p>
            <p className={`text-3xl font-black tabular-nums tracking-tighter ${getScoreColor(report.scores[stat.key as keyof typeof report.scores] as number)}`}>
              {report.scores[stat.key as keyof typeof report.scores]}%
            </p>
          </motion.div>
        ))}
      </motion.div>

      {/* Analytical Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-20">
        <motion.div 
          variants={itemVariants}
          className="card p-12 bg-white/40 backdrop-blur-3xl border-white/40 shadow-2xl glossy group hover:bg-white/60 transition-colors"
        >
          <h3 className="text-2xl font-black text-slate-800 mb-10 flex items-center gap-5 italic tracking-tight">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 shadow-lg">
              <CheckCircle className="w-6 h-6 text-emerald-500" />
            </div>
            High-Performance Zones
          </h3>
          <ul className="space-y-8">
            {report.strengths.map((item, i) => (
              <motion.li 
                key={i} 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                className="flex items-start gap-5"
              >
                <div className="w-7 h-7 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <span className="text-slate-700 font-bold leading-relaxed text-lg italic tracking-tight">{item}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>

        <motion.div 
          variants={itemVariants}
          className="card p-12 bg-white/40 backdrop-blur-3xl border-white/40 shadow-2xl glossy group hover:bg-white/60 transition-colors"
        >
          <h3 className="text-2xl font-black text-slate-800 mb-10 flex items-center gap-5 italic tracking-tight">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 shadow-lg">
              <Activity className="w-6 h-6 text-amber-500" />
            </div>
            Neural Refinement
          </h3>
          <ul className="space-y-8">
            {report.areas_for_improvement.map((item, i) => (
              <motion.li 
                key={i} 
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + i * 0.1 }}
                className="flex items-start gap-5"
              >
                <div className="w-7 h-7 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <Zap className="w-4 h-4 text-amber-500" />
                </div>
                <span className="text-slate-700 font-bold leading-relaxed text-lg italic tracking-tight">{item}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </div>

      {/* Advanced Neuro Analysis */}
      <motion.div variants={itemVariants} className="card mb-20 overflow-hidden border-white/40 shadow-2xl relative glossy">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className={`lg:col-span-4 p-14 flex flex-col items-center justify-center text-center border-b lg:border-b-0 lg:border-r border-slate-100/50 ${getScoreBgColor(report.confidence_analysis.overall_confidence)}`}>
            <div className="w-32 h-32 rounded-full border-8 border-white shadow-2xl flex items-center justify-center mb-8 relative bg-white/20 backdrop-blur-md">
              <p className={`text-5xl font-black italic tracking-tighter ${getScoreColor(report.confidence_analysis.overall_confidence)}`}>
                {report.confidence_analysis.overall_confidence}<span className="text-sm ml-1">%</span>
              </p>
            </div>
            <h4 className="text-2xl font-black text-slate-900 mb-2 italic">{report.confidence_analysis.category}</h4>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Neural Delivery Index</p>
          </div>
          <div className="lg:col-span-8 p-14 bg-white/60 backdrop-blur-2xl">
            <h3 className="text-sm font-black text-primary-600 uppercase tracking-[0.4em] mb-10 flex items-center gap-4">
              <Activity className="w-6 h-6" /> Neuro-Analytical Interpretation
            </h3>
            <p className="text-slate-700 text-xl font-bold italic leading-relaxed mb-12 border-l-4 border-primary-500/20 pl-8">
              "{report.confidence_analysis.interpretation}"
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div className="p-8 bg-slate-900/5 rounded-[2.5rem] border border-slate-200/50 group hover:bg-white/50 transition-all">
                <div className="flex justify-between items-end mb-6">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Sonographic Capture</span>
                  <span className={`text-3xl font-black tabular-nums ${getScoreColor(report.confidence_analysis.speech_confidence || 0)}`}>{report.confidence_analysis.speech_confidence}%</span>
                </div>
                <div className="h-2.5 bg-white/50 rounded-full overflow-hidden shadow-inner flex p-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${report.confidence_analysis.speech_confidence}%` }}
                    transition={{ duration: 1.5, delay: 0.8 }}
                    className={`h-full rounded-full shadow-lg ${getScoreColor(report.confidence_analysis.speech_confidence || 0).replace('text', 'bg')}`} 
                  />
                </div>
              </div>
              <div className="p-8 bg-slate-900/5 rounded-[2.5rem] border border-slate-200/50 group hover:bg-white/50 transition-all">
                <div className="flex justify-between items-end mb-6">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Semantic Verification</span>
                  <span className={`text-3xl font-black tabular-nums ${getScoreColor(report.confidence_analysis.answer_quality || 0)}`}>{report.confidence_analysis.answer_quality || 0}%</span>
                </div>
                <div className="h-2.5 bg-white/50 rounded-full overflow-hidden shadow-inner flex p-0.5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${report.confidence_analysis.answer_quality || 0}%` }}
                    transition={{ duration: 1.5, delay: 1 }}
                    className={`h-full rounded-full shadow-lg ${getScoreColor(report.confidence_analysis.answer_quality || 0).replace('text', 'bg')}`} 
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Detailed Question Matrix */}
      <h3 className="text-[10px] font-black text-primary-500 uppercase tracking-[0.3em] mb-10">Historical Data Matrix</h3>
      <div className="space-y-10 mb-20">
        {report.detailed_analysis.map((item, i) => (
          <motion.div 
            key={i}
            variants={itemVariants}
            className="card bg-white/40 backdrop-blur-3xl p-10 md:p-14 border-white/40 shadow-2xl glossy group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-14 opacity-[0.02] group-hover:opacity-10 pointer-events-none transition-opacity duration-1000 grayscale">
              <span className="text-[12rem] font-black leading-none">{i + 1}</span>
            </div>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 mb-12 relative z-10">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-[1.5rem] bg-slate-900 text-white flex items-center justify-center font-black text-2xl shadow-2xl group-hover:rotate-6 transition-transform">
                  {i + 1}
                </div>
                <div>
                  <h4 className="text-3xl font-black text-slate-900 tracking-tighter italic">Phase Assessment</h4>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Node Protocol 0{i + 1}</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border shadow-2xl glossy ${getScoreBgColor(item.relevance_score)} ${getScoreColor(item.relevance_score)}`}>
                  Aggregated Output: {Math.round((item.relevance_score + item.clarity_score + item.depth_score) / 3)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12 relative z-10">
              {[
                { label: 'Signal Relevance', value: item.relevance_score },
                { label: 'Transmission Clarity', value: item.clarity_score },
                { label: 'Data Depth', value: item.depth_score },
              ].map((m, j) => (
                <div key={j} className="text-center p-8 bg-slate-900/5 rounded-[2rem] border border-slate-200/50 group-hover:bg-white transition-all duration-500 shadow-inner">
                  <p className="text-[9px] text-slate-400 mb-3 uppercase font-black tracking-[0.2em]">{m.label}</p>
                  <p className={`text-4xl font-black tabular-nums tracking-tighter ${getScoreColor(m.value)}`}>{m.value}%</p>
                </div>
              ))}
            </div>
            
            <div className="p-10 bg-slate-900/5 rounded-[2.5rem] border border-slate-200/50 relative z-10 group-hover:bg-white/60 transition-all duration-500 shadow-inner">
              <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mb-6 flex items-center gap-3">
                <MessageCircle className="w-4 h-4 text-primary-500" /> Neural Interpretation Transcript
              </h5>
              <p className="text-slate-700 text-xl font-bold leading-relaxed italic border-l-8 border-primary-500 bg-primary-50/30 p-8 rounded-tr-3xl rounded-br-3xl shadow-xl shadow-primary-500/5">
                "{item.feedback}"
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Profile Signature */}
      <motion.div 
        variants={itemVariants}
        className="card p-14 bg-slate-900 border-slate-800 shadow-[0_40px_100px_rgba(0,0,0,0.2)] text-white relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-14 opacity-[0.03]">
           <Sparkles className="w-64 h-64" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 relative z-10">
          <div>
            <h4 className="text-2xl font-black tracking-tighter italic mb-10 flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
                  <Cpu className="w-5 h-5" />
               </div>
               Subject Signature
            </h4>
            <div className="space-y-8">
              <div>
                <p className="text-[10px] text-white/30 font-black uppercase tracking-[0.3em] mb-2">Primary Identifier</p>
                <p className="text-3xl font-black italic tracking-tight">{report.candidate_info.name || 'Alpha Subject'}</p>
              </div>
              <div>
                <p className="text-[10px] text-white/30 font-black uppercase tracking-[0.3em] mb-2">Target Node</p>
                <p className="text-2xl font-black text-white/90 tracking-tight">{report.candidate_info.role || 'Unspecified Domain'}</p>
              </div>
              <div>
                <p className="text-[10px] text-white/30 font-black uppercase tracking-[0.3em] mb-2">Communication Link</p>
                <p className="text-2xl font-bold text-primary-400 tracking-tight">{report.candidate_info.email || 'Encrypted Channel'}</p>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-2xl font-black tracking-tighter italic mb-10">Neural Compatibility</h4>
            <div className="flex flex-wrap gap-3">
              {report.candidate_info.skills.map((skill, i) => (
                <motion.span 
                  key={i} 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.5 + i * 0.05 }}
                  className="px-6 py-2.5 bg-white/10 text-white border border-white/10 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl backdrop-blur-md"
                >
                  {skill}
                </motion.span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Report;
