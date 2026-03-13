import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Video, History, ArrowRight, User, Award, Clock, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.6 }
    }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-6xl mx-auto py-12 px-4"
    >
      {/* Welcome Header */}
      <motion.div variants={itemVariants} className="mb-16 text-center lg:text-left relative">
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-primary-500/10 blur-3xl rounded-full" />
        <h1 className="text-4xl md:text-6xl font-black text-slate-900 mb-6 tracking-tight leading-tight uppercase">
          Welcome back, <br />
          <span className="bg-gradient-to-r from-primary-600 via-accent-600 to-primary-500 bg-clip-text text-transparent italic px-1">
            {user?.full_name || 'Alpha Candidate'}
          </span>
        </h1>
        <p className="text-xl text-slate-500 max-w-2xl font-medium leading-relaxed">
          Your AI-powered career accelerator is online. Master your next opportunity with high-fidelity simulations.
        </p>
      </motion.div>

      {/* Main Action Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-20">
        {/* Start Interview Card */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -8, scale: 1.02 }}
          onClick={() => navigate('/setup')}
          className="card group bg-mesh border-primary-100/50 shadow-primary-500/10 cursor-pointer overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-12 opacity-[0.03] group-hover:opacity-10 transition-opacity duration-700 group-hover:rotate-12 group-hover:scale-150">
            <Video className="w-64 h-64 text-primary-600" />
          </div>
          <div className="relative z-10 flex flex-col h-full">
            <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-accent-600 rounded-2xl flex items-center justify-center mb-10 shadow-lg shadow-primary-500/20 group-hover:shadow-primary-500/40 transition-shadow">
              <Video className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tight flex items-center gap-3">
              Generate Session <Sparkles className="w-6 h-6 text-primary-400 animate-pulse" />
            </h2>
            <p className="text-slate-500 font-medium text-lg mb-12 flex-1 leading-relaxed">
              Launch a high-fidelity, dynamic AI interview tailored specifically to your role and experience level.
            </p>
            <div className="flex items-center gap-2 font-black text-primary-600 group-hover:gap-6 transition-all uppercase tracking-[0.2em] text-[10px]">
              Initialize Alpha Intel <ArrowRight className="w-5 h-5" />
            </div>
          </div>
          {/* Gloss overlay */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/40 to-transparent translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-1000 ease-in-out pointer-events-none" />
        </motion.div>

        {/* View History Card */}
        <motion.div 
          variants={itemVariants}
          whileHover={{ y: -8, scale: 1.02 }}
          onClick={() => navigate('/history')}
          className="card group bg-white border-slate-100 shadow-slate-200/50 cursor-pointer"
        >
          <div className="absolute top-0 right-0 p-12 opacity-[0.03] group-hover:opacity-10 transition-opacity duration-700 group-hover:-rotate-12 group-hover:scale-150">
            <History className="w-64 h-64 text-indigo-600" />
          </div>
          <div className="relative z-10 flex flex-col h-full">
            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-10 border border-slate-100 group-hover:border-primary-200 transition-colors shadow-sm">
              <History className="w-8 h-8 text-slate-600 group-hover:text-primary-600" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">Analytics Archive</h2>
            <p className="text-slate-500 font-medium text-lg mb-12 flex-1 leading-relaxed">
              Deep-dive into your past performance metrics, review AI feedback narratives, and track your growth DNA.
            </p>
            <div className="flex items-center gap-2 font-black text-slate-500 group-hover:text-primary-600 group-hover:gap-6 transition-all uppercase tracking-[0.2em] text-[10px]">
              Access Memory Bank <ArrowRight className="w-5 h-5" />
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-1000 ease-in-out pointer-events-none" />
        </motion.div>
      </div>

      {/* Quick Stats Section */}
      <motion.div variants={itemVariants} className="mb-8 flex items-center justify-between">
        <h3 className="text-xs font-black text-primary-500 uppercase tracking-[0.25em]">Neural Growth Metrics</h3>
        <div className="h-[1px] flex-1 bg-slate-100 ml-8" />
      </motion.div>
      
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { icon: Video, label: 'Total Sessions', value: '0', color: 'bg-primary-50 text-primary-600 border-primary-100' },
          { icon: Award, label: 'Average Score', value: 'N/A', color: 'bg-accent-50 text-accent-600 border-accent-100' },
          { icon: Clock, label: 'Time Practiced', value: '0h', color: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
          { icon: User, label: 'Expert Roles', value: '0', color: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
        ].map((stat, i) => (
          <motion.div 
            key={i} 
            variants={itemVariants}
            whileHover={{ y: -5, scale: 1.05 }}
            className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 flex flex-col items-center lg:items-start group transition-all duration-300"
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 border ${stat.color} shadow-sm group-hover:rotate-12 transition-transform`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-2">{stat.label}</p>
            <p className="text-4xl font-black text-slate-900 tracking-tighter">{stat.value}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};

export default Dashboard;
