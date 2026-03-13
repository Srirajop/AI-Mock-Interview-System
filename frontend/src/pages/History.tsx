import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  History, 
  Calendar, 
  Award, 
  ChevronRight, 
  AlertCircle, 
  Briefcase,
  Cpu,
  Zap,
  Activity
} from 'lucide-react';
import { getInterviewHistory } from '../services/api';

interface HistoryItem {
  session_id: string;
  candidate_name: string;
  status: string;
  overall_confidence: number | null;
  created_at: string;
  completed_at: string | null;
  total_questions: number;
  answers_count: number;
}

const HistoryPage = () => {
  const navigate = useNavigate();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getInterviewHistory();
        setHistory(data);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch interview history');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-14 w-14 border-b-4 border-primary-600 mb-6 shadow-sm"></div>
          <p className="text-slate-500 font-bold text-lg animate-pulse uppercase tracking-widest text-xs">Accessing Records...</p>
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

  const statusColorMap: Record<string, string> = {
    'completed': 'text-emerald-600 bg-emerald-50 border-emerald-100',
    'in_progress': 'text-primary-600 bg-primary-50 border-primary-100'
  };

  const getStatusColor = (status: string) => statusColorMap[status] || 'text-slate-400 bg-slate-50 border-slate-200';

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="max-w-6xl mx-auto py-12 px-4 md:px-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 mb-16">
        <motion.div variants={itemVariants}>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-xl bg-primary-600/10 flex items-center justify-center border border-primary-500/20">
              <History className="w-4 h-4 text-primary-600" />
            </div>
            <span className="text-[10px] font-black text-primary-500 uppercase tracking-[0.3em]">Archived Sessions Matrix</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-slate-900 mb-4 tracking-tighter italic leading-none">
            Session <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">History</span>
          </h1>
          <p className="text-lg text-slate-500 font-medium max-w-xl">
            Analyze your professional evolution and linguistic precision through detailed AI-synthesized records.
          </p>
        </motion.div>
        
        <motion.div 
          variants={itemVariants}
          className="bg-white/40 backdrop-blur-2xl border border-white/40 rounded-[2rem] px-10 py-6 flex items-center gap-6 shadow-2xl shadow-slate-200/50 glossy group"
        >
          <div className="p-4 bg-primary-600 rounded-2xl shadow-xl shadow-primary-500/30 group-hover:rotate-6 transition-transform">
            <Award className="w-8 h-8 text-white" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase font-black tracking-[0.2em] mb-1">Total Capture</p>
            <p className="text-3xl font-black text-slate-900 leading-none tabular-nums">{history.length} <span className="text-sm text-slate-400 font-bold uppercase tracking-widest ml-1">Nodes</span></p>
          </div>
        </motion.div>
      </div>

      {error && (
        <motion.div variants={itemVariants} className="mb-12 p-8 bg-red-500/5 border border-red-500/20 rounded-[2rem] flex items-center gap-6 text-red-600 shadow-2xl shadow-red-500/5 glossy">
          <AlertCircle className="w-10 h-10 flex-shrink-0" />
          <div>
            <p className="font-black uppercase tracking-[0.3em] text-[10px] mb-2">Protocol Error Detected</p>
            <p className="text-lg font-bold opacity-90 italic">"{error}"</p>
          </div>
        </motion.div>
      )}

      {history.length === 0 ? (
        <motion.div 
          variants={itemVariants}
          className="card bg-white/20 backdrop-blur-xl border-2 border-dashed border-slate-200/50 p-32 text-center rounded-[4rem] shadow-inner font-black glossy"
        >
          <div className="w-24 h-24 bg-slate-900 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 border border-slate-800 shadow-2xl">
            <Cpu className="w-12 h-12 text-white/40" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tighter italic">Data Matrix Empty</h2>
          <p className="text-slate-500 font-medium max-w-sm mx-auto mb-12 leading-relaxed text-xl">
            Every master was once a beginner. Initialize your first session to begin neural data analysis.
          </p>
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/setup')}
            className="btn-primary px-12 py-5 font-black uppercase text-xs tracking-[0.3em] rounded-[1.5rem]"
          >
            Launch Assessment
          </motion.button>
        </motion.div>
      ) : (
        <div className="space-y-6">
          <AnimatePresence>
            {history.map((item: HistoryItem, idx: number) => (
              <motion.div 
                key={item.session_id}
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => item.status === 'completed' && navigate(`/report/${item.session_id}`)}
                className={`
                  group card p-10 flex flex-col md:flex-row md:items-center gap-10 
                  transition-all duration-500 hover:shadow-[0_40px_80px_rgba(0,0,0,0.08)] border-white/40 hover:border-primary-400
                  ${item.status === 'completed' ? 'cursor-pointer glossy bg-white/40 backdrop-blur-3xl' : 'opacity-60 cursor-default bg-slate-50'}
                  relative overflow-hidden
                `}
              >
                <div className="absolute inset-0 reflection opacity-[0.03] pointer-events-none"></div>

                {/* Status Neural Core */}
                <div className={`
                  w-20 h-20 rounded-[2rem] flex items-center justify-center shrink-0 border-2 shadow-2xl transition-all duration-700 group-hover:scale-110 group-hover:rotate-3
                  ${item.status === 'completed' 
                    ? 'bg-slate-900 border-slate-800 shadow-primary-500/20' 
                    : 'bg-amber-500 border-amber-400 shadow-amber-500/20'}
                `}>
                  {item.status === 'completed' ? (
                    <Zap className="w-10 h-10 text-primary-400" />
                  ) : (
                    <Activity className="w-10 h-10 text-white animate-pulse" />
                  )}
                </div>

                {/* Data Segment */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-5 mb-4">
                    <h3 className="text-2xl font-black text-slate-900 group-hover:text-primary-600 transition-colors tracking-tighter italic">
                      Candidate: {item.candidate_name}
                    </h3>
                    <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.25em] border shadow-xl glossy ${getStatusColor(item.status)}`}>
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-y-4 gap-x-10 text-slate-500 font-black uppercase tracking-[0.15em] text-[10px]">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      {formatDate(item.created_at)}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      {item.answers_count} / {item.total_questions} Queries Confirmed
                    </div>
                  </div>
                </div>

                {/* Neural Scoring */}
                <div className="md:px-12 flex items-center gap-12 border-t md:border-t-0 md:border-l border-slate-100 pt-8 md:pt-0">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-400 uppercase font-black tracking-[0.3em] mb-3">Overall Prec.</p>
                    <p className={`text-4xl font-black italic tracking-tighter tabular-nums ${item.overall_confidence ? 'text-slate-900' : 'text-slate-300'}`}>
                      {item.overall_confidence ? `${Math.round(item.overall_confidence)}%` : '---'}
                    </p>
                  </div>
                  {item.status === 'completed' && (
                    <motion.div 
                      whileHover={{ x: 5 }}
                      className="w-16 h-16 rounded-[1.5rem] bg-slate-900 text-white flex items-center justify-center border border-slate-800 shadow-2xl group-hover:bg-primary-600 group-hover:border-primary-600 transition-all duration-500"
                    >
                      <ChevronRight className="w-8 h-8" />
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};

export default HistoryPage;
