import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to inject the JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear local storage and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Resume API
export const uploadResume = async (file: File, numQuestions: number = 5, role?: string) => {
  const formData = new FormData();
  formData.append('file', file);
  if (role) formData.append('role', role);
  
  const response = await api.post(`/resume/upload?num_questions=${numQuestions}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getSession = async (sessionId: string) => {
  const response = await api.get(`/resume/session/${sessionId}`);
  return response.data;
};

// Interview API
export const startRoleInterview = async (role: string, numQuestions: number = 5) => {
  const response = await api.post('/interview/start-role', { role, num_questions: numQuestions });
  return response.data;
};

export const startInterview = async (sessionId: string) => {
  const response = await api.post(`/interview/start/${sessionId}`);
  return response.data;
};

export const submitAnswer = async (
  sessionId: string,
  questionId: number,
  answer: string,
  confidenceScore: number
) => {
  const response = await api.post(`/interview/submit/${sessionId}`, {
    question_id: questionId,
    answer,
    confidence_score: confidenceScore,
  });
  return response.data;
};

export const completeInterview = async (sessionId: string, overallConfidence?: number) => {
  const params = overallConfidence ? `?overall_confidence=${overallConfidence}` : '';
  const response = await api.post(`/interview/complete/${sessionId}${params}`);
  return response.data;
};

export const getInterviewStatus = async (sessionId: string) => {
  const response = await api.get(`/interview/status/${sessionId}`);
  return response.data;
};

export const getInterviewHistory = async () => {
  const response = await api.get('/interview/history');
  return response.data;
};

export const getQuestionTTS = async (sessionId: string, questionId: number): Promise<Blob> => {
  const response = await api.get(`/interview/tts/${sessionId}/${questionId}`, {
    responseType: 'blob'
  });
  return response.data;
};

// Analysis API
export const generateAnalysis = async (sessionId: string) => {
  const response = await api.post(`/analysis/generate/${sessionId}`);
  return response.data;
};

export const getReport = async (sessionId: string) => {
  const response = await api.get(`/analysis/report/${sessionId}`);
  return response.data;
};

export const getSummary = async (sessionId: string) => {
  const response = await api.get(`/analysis/summary/${sessionId}`);
  return response.data;
};

export default api;
