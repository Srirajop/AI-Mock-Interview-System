import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Landing from './pages/Landing';
import InterviewSetup from './pages/InterviewSetup';
import Interview from './pages/Interview';
import History from './pages/History';
import Report from './pages/Report';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { InterviewContext, InterviewData } from './context/InterviewContext';

function App() {
  const [interviewData, setInterviewData] = useState<InterviewData | null>(null);

  return (
    <AuthProvider>
      <InterviewContext.Provider value={{ interviewData, setInterviewData }}>
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
          <Route path="/setup" element={<ProtectedRoute><Layout><InterviewSetup /></Layout></ProtectedRoute>} />
          <Route path="/history" element={<ProtectedRoute><Layout><History /></Layout></ProtectedRoute>} />
          <Route path="/interview/:sessionId" element={<ProtectedRoute><Interview /></ProtectedRoute>} />
          <Route path="/report/:sessionId" element={<ProtectedRoute><Layout><Report /></Layout></ProtectedRoute>} />
        </Routes>
      </Router>
      </InterviewContext.Provider>
    </AuthProvider>
  );
}

export default App;
