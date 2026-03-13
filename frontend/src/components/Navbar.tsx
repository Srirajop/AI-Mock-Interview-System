import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, LogOut, User as UserIcon, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    setIsOpen(false);
    navigate('/');
  };

  return (
    <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${scrolled ? 'py-4 backdrop-blur-lg bg-[#161a20]/80 border-b border-white/5' : 'py-6 md:py-8 bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-24 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2 group relative z-50">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-white rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
             <span className="text-[#161a20] font-bold text-lg md:text-xl">AI</span>
          </div>
          <span className="font-rubik font-bold text-white uppercase tracking-wider text-lg md:text-2xl">
            PrepBot
          </span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-8">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard" className="font-rubik font-bold text-white/80 hover:text-white uppercase tracking-widest text-xs transition-colors flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <button 
                onClick={handleLogout}
                className="font-rubik font-bold text-red-400/80 hover:text-red-400 uppercase tracking-widest text-xs transition-colors flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="font-rubik font-bold text-white/80 hover:text-white uppercase tracking-widest text-xs transition-colors">
                Login
              </Link>
              <Link to="/register">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="bg-white text-[#161a20] font-rubik font-bold px-6 py-2.5 rounded-xl uppercase tracking-widest text-xs shadow-xl transition-all"
                >
                  Get Started
                </motion.button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button 
          className="md:hidden relative z-50 text-white p-2"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, x: '100%' }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-0 bg-[#161a20] z-40 md:hidden flex flex-col items-center justify-center gap-8 px-6"
            >
               {isAuthenticated ? (
                <>
                  <div className="flex flex-col items-center mb-4">
                    <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mb-3">
                      <UserIcon className="w-8 h-8 text-white" />
                    </div>
                    <span className="text-white font-bold text-xl">{user?.full_name}</span>
                    <span className="text-gray-400 text-sm">{user?.email}</span>
                  </div>
                  <Link 
                    to="/dashboard" 
                    onClick={() => setIsOpen(false)}
                    className="w-full py-4 text-center font-rubik font-bold text-white uppercase tracking-widest text-lg border border-white/10 rounded-2xl bg-white/5"
                  >
                    Dashboard
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="w-full py-4 text-center font-rubik font-bold text-red-400 uppercase tracking-widest text-lg"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    to="/login" 
                    onClick={() => setIsOpen(false)}
                    className="w-full py-4 text-center font-rubik font-bold text-white uppercase tracking-widest text-lg border border-white/10 rounded-2xl"
                  >
                    Login
                  </Link>
                  <Link 
                    to="/register" 
                    onClick={() => setIsOpen(false)}
                    className="w-full py-4 text-center bg-white text-[#161a20] font-rubik font-bold rounded-2xl uppercase tracking-widest text-lg shadow-xl"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </nav>
  );
};

export default Navbar;
