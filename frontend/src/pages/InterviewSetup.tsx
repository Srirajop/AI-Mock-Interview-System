import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Briefcase, 
  Code, 
  Database, 
  Layout as LayoutIcon, 
  Terminal, 
  ArrowRight, 
  ShieldCheck, 
  Upload, 
  Settings,
  ChevronRight,
  Info,
  AlertCircle
} from 'lucide-react';
import { useInterview } from '../context/InterviewContext';
import { startRoleInterview, uploadResume } from '../services/api';

const ROLES = [
  { id: 'fullstack', name: 'Full Stack Developer', icon: Code, desc: 'End-to-end web architecture, DBs, Deployment' },
  { id: 'ml_engineer', name: 'ML Engineer', icon: Database, desc: 'Model architectures, Training, MLOps, PyTorch/TF' },
  { id: 'ai_engineer', name: 'AI Engineer', icon: Sparkles, desc: 'LLMs, Prompt Engineering, AI Integration, Vector DBs' },
  { id: 'data_scientist', name: 'Data Scientist', icon: Database, desc: 'Statistical modeling, Python, Big Data, Insight generation' },
  { id: 'data_analyst', name: 'Data Analyst', icon: Briefcase, desc: 'SQL, Visualization, Tableau/PowerBI, Business Analytics' },
  { id: 'frontend', name: 'Frontend Developer', icon: LayoutIcon, desc: 'React, Vue, Tailwind, UI/UX, Performance' },
  { id: 'backend', name: 'Backend Developer', icon: Terminal, desc: 'Node.js, Go, Python, APIs, Microservices' },
  { id: 'product_manager', name: 'Product Manager', icon: Briefcase, desc: 'Product Strategy, Agile, Roadmaps, User Stories' },
  { id: 'security', name: 'Security Engineer', icon: ShieldCheck, desc: 'Cybersecurity, Pentesting, AppSec, Compliance' }
];

const InterviewSetup = () => {
  const navigate = useNavigate();
  const { setInterviewData } = useInterview();
  const [selectedRole, setSelectedRole] = useState(ROLES[0]);
  const [step, setStep] = useState<'role' | 'config'>('role');
  const [numQuestions, setNumQuestions] = useState(5);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1, 
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  const handleStartInterview = async () => {
    setIsLoading(true);
    setError(null);

    try {
      let response;
      let parsedData = null;
      
      if (resumeFile) {
        response = await uploadResume(resumeFile, numQuestions, selectedRole.name);
        parsedData = response.parsed_data;
      } else {
        response = await startRoleInterview(selectedRole.name, numQuestions);
      }
      
      setInterviewData({
        sessionId: response.session_id,
        candidateName: response.candidate_name || 'Candidate',
        parsedData: parsedData as any,
        questions: response.questions || [],
        totalQuestions: response.total_questions || numQuestions,
      });

      navigate(`/interview/${response.session_id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to start interview. Check backend server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-6xl mx-auto py-12 px-4"
    >
      <motion.div variants={itemVariants} className="mb-16 text-center lg:text-left relative">
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-primary-500/10 blur-3xl rounded-full" />
        <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 tracking-tight leading-tight">
          Session <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent italic">Intel Setup</span>
        </h1>
        <p className="text-slate-500 text-lg max-w-2xl font-medium">Fine-tune your neural proxy for the target role engagement.</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Step Indicator */}
        <motion.div variants={itemVariants} className="lg:col-span-1 space-y-4">
          <div className={`p-6 rounded-[2rem] border transition-all duration-500 ease-out ${step === 'role' ? 'bg-white shadow-2xl shadow-primary-500/10 border-primary-100 ring-1 ring-primary-50' : 'bg-slate-50/50 border-slate-100 opacity-60'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shadow-sm transition-all duration-500 ${step === 'role' ? 'bg-primary-600 text-white scale-110 shadow-primary-500/30' : 'bg-slate-200 text-slate-500'}`}>01</div>
              <div>
                <p className={`font-black tracking-tight transition-colors ${step === 'role' ? 'text-slate-900' : 'text-slate-500'}`}>Neural Domain</p>
                <p className="text-[10px] text-primary-500 uppercase tracking-[0.2em] font-black">Target Position</p>
              </div>
            </div>
          </div>
          <div className={`p-6 rounded-[2rem] border transition-all duration-500 ease-out ${step === 'config' ? 'bg-white shadow-2xl shadow-primary-500/10 border-primary-100 ring-1 ring-primary-50' : 'bg-slate-50/50 border-slate-100 opacity-60'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shadow-sm transition-all duration-500 ${step === 'config' ? 'bg-primary-600 text-white scale-110 shadow-primary-500/30' : 'bg-slate-200 text-slate-500'}`}>02</div>
              <div>
                <p className={`font-black tracking-tight transition-colors ${step === 'config' ? 'text-slate-900' : 'text-slate-500'}`}>Matrix Config</p>
                <p className="text-[10px] text-primary-500 uppercase tracking-[0.2em] font-black">Experience Sync</p>
              </div>
            </div>
          </div>
          
          <div className="p-8 bg-gradient-to-br from-primary-500/10 to-accent-500/10 border border-primary-100/50 rounded-[2.5rem] mt-10 relative overflow-hidden group glossy">
            <div className="flex items-center gap-2 mb-4 text-primary-600 relative z-10">
              <Sparkles className="w-5 h-5 animate-pulse" />
              <p className="text-xs font-black uppercase tracking-[0.2em]">Core Protocol</p>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed font-medium italic relative z-10">
              "Synching your professional DNA enables higher resolution question generation and behavioral mapping."
            </p>
          </div>
        </motion.div>

        {/* Content Area */}
        <motion.div variants={itemVariants} className="lg:col-span-2 relative">
          <AnimatePresence mode="wait">
            {step === 'role' ? (
              <motion.div 
                key="role-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.4 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {ROLES.map((role) => {
                    const Icon = role.icon;
                    const isSelected = selectedRole.id === role.id;
                    return (
                      <motion.button
                        key={role.id}
                        whileHover={{ y: -4, scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelectedRole(role)}
                        className={`
                          text-left p-6 rounded-[2rem] transition-all duration-500 border flex flex-col gap-4 group relative overflow-hidden glossy
                          ${isSelected 
                            ? 'bg-white border-primary-500 shadow-2xl shadow-primary-500/10 ring-1 ring-primary-100' 
                            : 'bg-white/50 border-slate-100 hover:border-primary-300 hover:bg-white'
                          }
                        `}
                      >
                        {isSelected && (
                          <div className="absolute top-0 right-0 p-4">
                            <motion.div 
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              className="w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center shadow-lg shadow-primary-500/40"
                            >
                              <ChevronRight className="w-3.5 h-3.5 text-white" />
                            </motion.div>
                          </div>
                        )}
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-inner ${isSelected ? 'bg-primary-600 text-white shadow-primary-500/20 rotate-6 translate-x-1' : 'bg-slate-100 text-slate-400 group-hover:bg-primary-50 group-hover:text-primary-600 group-hover:-rotate-3 translate-x-0'}`}>
                          <Icon className="w-7 h-7" />
                        </div>
                        <div>
                          <h3 className={`font-black text-xl mb-1.5 tracking-tight ${isSelected ? 'text-slate-900' : 'text-slate-700'}`}>{role.name}</h3>
                          <p className="text-sm text-slate-500 font-medium line-clamp-2 leading-relaxed opacity-80">{role.desc}</p>
                        </div>
                        {/* Shimmer effect */}
                        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-1000 pointer-events-none" />
                      </motion.button>
                    );
                  })}
                </div>
                <div className="pt-8">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setStep('config')}
                    className="btn-primary w-full py-6 rounded-3xl font-black text-xl shadow-xl shadow-primary-600/20 hover:shadow-primary-600/40"
                  >
                    Configure Neural Interface <ArrowRight className="ml-3 w-6 h-6 animate-bounce-x" />
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="config-step"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
              >
                <div className="card border-0 shadow-2xl shadow-slate-200/50 p-12 bg-white/80 glossy overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/5 blur-3xl rounded-full" />
                  <label className="block text-[10px] font-black text-primary-600 uppercase tracking-[0.3em] mb-10">
                    Transmission Depth ({numQuestions})
                  </label>
                  <div className="flex items-center gap-12">
                    <div className="flex-1 relative pb-4">
                      <input 
                        type="range" 
                        min="3" 
                        max="15" 
                        value={numQuestions}
                        onChange={(e) => setNumQuestions(parseInt(e.target.value))}
                        className="w-full h-3 bg-slate-100 rounded-full appearance-none cursor-pointer accent-primary-600 ring-8 ring-slate-100/50"
                      />
                      <div className="flex justify-between mt-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        <span className="bg-slate-50 px-3 py-1 rounded-full border border-slate-100">Recon (3)</span>
                        <span className="bg-slate-50 px-3 py-1 rounded-full border border-slate-100">Extraction (15)</span>
                      </div>
                    </div>
                    <motion.div 
                      key={numQuestions}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-24 h-24 bg-gradient-to-br from-primary-500 to-accent-600 border border-primary-200 rounded-[2rem] flex items-center justify-center shadow-xl shadow-primary-500/20"
                    >
                      <span className="text-4xl font-black text-white italic">{numQuestions}</span>
                    </motion.div>
                  </div>
                </div>

                <div className="card border-0 shadow-2xl shadow-slate-200/50 p-12 bg-white/80 glossy group overflow-hidden">
                  <div className="absolute bottom-0 left-0 w-32 h-32 bg-accent-500/5 blur-3xl rounded-full" />
                  <label className="block text-[10px] font-black text-primary-600 uppercase tracking-[0.3em] mb-8">
                    Neural Profile Uplink
                  </label>
                  <div className={`
                    border-2 border-dashed rounded-[2.5rem] p-12 text-center transition-all duration-500 relative
                    ${resumeFile ? 'border-primary-500/30 bg-primary-50/30' : 'border-slate-200 hover:border-primary-400 bg-slate-50/50'}
                  `}>
                    <input
                      type="file"
                      id="resume-upload"
                      className="hidden"
                      accept=".pdf,.docx"
                      onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    />
                    <label htmlFor="resume-upload" className="cursor-pointer block group">
                      <motion.div 
                        whileHover={{ scale: 1.1, rotate: 5 }}
                        className={`w-24 h-24 rounded-3xl mx-auto mb-8 flex items-center justify-center transition-all duration-500 shadow-inner ${resumeFile ? 'bg-primary-600 text-white shadow-2xl shadow-primary-500/30 scale-110' : 'bg-white text-slate-400 shadow-md group-hover:text-primary-500 group-hover:shadow-xl'}`}
                      >
                        <Upload className="w-10 h-10" />
                      </motion.div>
                      {resumeFile ? (
                        <div className="fade-in">
                          <p className="text-slate-900 font-black text-2xl mb-2 tracking-tight">{resumeFile.name}</p>
                          <div className="flex items-center justify-center gap-2 mb-8">
                            <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
                            <p className="text-xs text-primary-600 font-black uppercase tracking-[0.2em]">Matrix Sync Successful</p>
                          </div>
                          <motion.button 
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={(e) => { e.preventDefault(); setResumeFile(null); }}
                            className="text-[10px] font-black text-red-500 hover:text-white hover:bg-red-500 px-6 py-2.5 rounded-full border border-red-200 transition-all uppercase tracking-[0.2em]"
                          >
                            Disconnect Stream
                          </motion.button>
                        </div>
                      ) : (
                        <div className="group-hover:translate-y-[-4px] transition-transform duration-500">
                          <p className="text-slate-800 font-black text-2xl mb-3 tracking-tight">Sync Professional Core</p>
                          <p className="text-sm text-slate-500 font-medium mb-10 max-w-sm mx-auto">Upload PDF/DOCX to enable high-resolution technical behavioral mapping.</p>
                          <span className="inline-flex px-10 py-4 bg-white text-primary-600 border border-slate-100 rounded-2xl shadow-sm text-[10px] font-black uppercase tracking-[0.3em] hover:border-primary-200 hover:shadow-xl transition-all">
                            Initialize Upload
                          </span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 bg-red-50 border border-red-100 rounded-[2rem] text-red-600 text-sm font-black uppercase tracking-wider flex items-center gap-4 shadow-lg shadow-red-500/5 ring-1 ring-red-100"
                  >
                    <AlertCircle className="w-6 h-6 shrink-0" />
                    Neural Sync Error: {error}
                  </motion.div>
                )}

                <div className="flex gap-6">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setStep('role')}
                    className="btn-secondary px-10 rounded-[1.5rem] font-black uppercase text-[10px] tracking-[0.25em] border-slate-200"
                  >
                    Abort
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleStartInterview}
                    disabled={isLoading}
                    className="btn-primary flex-1 py-6 rounded-[1.5rem] shadow-2xl shadow-primary-600/30"
                  >
                    {isLoading ? (
                      <div className="flex items-center justify-center gap-4">
                        <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                        <span className="font-black uppercase tracking-[0.1em] text-lg italic">Uplinking Matrix...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-3">
                        <span className="font-black uppercase tracking-[0.05em] text-xl italic">Engage Intelligence</span>
                        <Sparkles className="w-6 h-6" />
                      </div>
                    )}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default InterviewSetup;
