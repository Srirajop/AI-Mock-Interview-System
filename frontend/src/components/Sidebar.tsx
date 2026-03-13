import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Video, 
  History, 
  Sparkles,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Video, label: 'Interview', path: '/setup' },
    { icon: History, label: 'History', path: '/history' },
  ];

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <aside className="w-64 bg-white/40 backdrop-blur-2xl border-r border-slate-200/60 flex flex-col h-screen sticky top-0 shadow-sm">
      <div className="p-6 flex items-center gap-3">
        <div className="w-11 h-11 bg-gradient-to-br from-primary-500 to-accent-600 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-500/20 active:scale-95 transition-transform">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">AI Hire</h1>
          <p className="text-[10px] text-primary-600 font-bold uppercase tracking-widest bg-primary-50 px-1.5 py-0.5 rounded-full border border-primary-100">Pro Edition</p>
        </div>
      </div>

      <nav className="flex-1 px-4 py-8 space-y-1.5">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `
              flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 group
              ${isActive 
                ? 'bg-primary-50 text-primary-600 shadow-sm border border-primary-100/50 translate-x-1' 
                : 'text-slate-500 hover:bg-slate-50/80 hover:text-slate-900 border border-transparent'
              }
            `}
          >
            <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 duration-200`} />
            <span className="font-semibold text-sm">{item.label}</span>
            {item.path === '/setup' && (
              <span className="ml-auto w-2 h-2 bg-primary-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(14,165,233,0.5)]" />
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-6 border-t border-slate-100">
        <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-200/50">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-xs shadow-sm capitalize">
              {user?.full_name ? getInitials(user.full_name) : 'JD'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-slate-800 truncate">{user?.full_name || 'Candidate'}</p>
              <p className="text-[10px] text-slate-500 font-medium uppercase truncate">Enterprise Plan</p>
            </div>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold text-slate-500 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all duration-200 active:scale-95"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
