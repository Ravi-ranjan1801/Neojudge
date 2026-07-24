import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Zap, Trophy, User, LogOut, ChevronDown, Menu, X, BarChart2, Sparkles, Swords, Brain } from 'lucide-react';
import useAuthStore from '../../store/authStore';

const PUBLIC_LINKS = [
  { to:'/problems',    label:'Problems'              },
  { to:'/contests',    label:'Contests', badge:'LIVE'},
  { to:'/leaderboard', label:'Rankings'              },
];
const AUTH_LINKS = [
  { to:'/learning',  label:'Learning',  icon:Brain    },
  { to:'/analytics', label:'Analytics', icon:BarChart2},
  { to:'/generate',  label:'Generate',  icon:Sparkles },
];

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [dropOpen,   setDropOpen]   = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropRef = useRef(null);

  useEffect(() => {
    const h = e => { if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const doLogout = () => { logout(); setDropOpen(false); navigate('/'); };

  return (
    <header className="sticky top-0 z-50 bg-surface-900/95 backdrop-blur border-b border-surface-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14">

          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-7 h-7 bg-brand-600 rounded-lg flex items-center justify-center group-hover:bg-brand-500 transition-colors">
              <Zap size={14} className="text-white"/>
            </div>
            <span className="font-semibold text-gray-100 tracking-tight">
              Neo<span className="text-brand-400">Judge</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {PUBLIC_LINKS.map(({ to, label, badge }) => (
              <NavLink key={to} to={to}
                className={({isActive}) => `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                  ${isActive ? 'bg-surface-600 text-gray-100' : 'text-gray-400 hover:text-gray-100 hover:bg-surface-700'}`}>
                {label}
                {badge && (
                  <span className="ml-1.5 text-[9px] font-bold text-red-400 bg-red-400/10 border border-red-400/20 rounded px-1 py-px">
                    {badge}
                  </span>
                )}
              </NavLink>
            ))}
            {user && AUTH_LINKS.map(({ to, label, icon:Icon }) => (
              <NavLink key={to} to={to}
                className={({isActive}) => `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors
                  ${isActive ? 'bg-surface-600 text-gray-100' : 'text-gray-400 hover:text-gray-100 hover:bg-surface-700'}`}>
                <Icon size={13}/>{label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-1.5 bg-surface-700 border border-surface-500 rounded-lg px-3 py-1.5">
                  <Trophy size={13} className="text-yellow-400"/>
                  <span className="text-sm font-mono font-medium text-gray-200">{user.rating}</span>
                </div>
                <div className="relative" ref={dropRef}>
                  <button onClick={()=>setDropOpen(o=>!o)}
                    className="flex items-center gap-2 bg-surface-700 hover:bg-surface-600 border border-surface-500 rounded-lg px-3 py-1.5 transition-colors">
                    <div className="w-6 h-6 rounded-full bg-brand-600 flex items-center justify-center">
                      <span className="text-xs font-semibold text-white">{user.username[0].toUpperCase()}</span>
                    </div>
                    <span className="text-sm text-gray-200 hidden sm:block">{user.username}</span>
                    <ChevronDown size={14} className="text-gray-400"/>
                  </button>
                  {dropOpen && (
                    <div className="absolute right-0 top-full mt-1 w-52 bg-surface-800 border border-surface-600 rounded-xl shadow-xl py-1 animate-fade-in">
                      <Link to="/profile"   onClick={()=>setDropOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-300 hover:bg-surface-700 hover:text-gray-100 transition-colors"><User size={13}/> My Profile</Link>
                      <Link to="/learning"  onClick={()=>setDropOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-300 hover:bg-surface-700 hover:text-gray-100 transition-colors"><Brain size={13}/> AI Learning</Link>
                      <Link to="/analytics" onClick={()=>setDropOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-300 hover:bg-surface-700 hover:text-gray-100 transition-colors"><BarChart2 size={13}/> Analytics</Link>
                      <Link to="/generate"  onClick={()=>setDropOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-300 hover:bg-surface-700 hover:text-gray-100 transition-colors"><Sparkles size={13}/> AI Generate</Link>
                      <Link to="/contests"  onClick={()=>setDropOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-300 hover:bg-surface-700 hover:text-gray-100 transition-colors"><Swords size={13}/> Contests</Link>
                      <div className="border-t border-surface-600 my-1"/>
                      <button onClick={doLogout} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"><LogOut size={13}/> Logout</button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login"    className="btn-ghost text-sm">Sign in</Link>
                <Link to="/register" className="bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors">Sign up</Link>
              </>
            )}
            <button onClick={()=>setMobileOpen(o=>!o)} className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-surface-700">
              {mobileOpen ? <X size={18}/> : <Menu size={18}/>}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="md:hidden border-t border-surface-600 py-2 animate-fade-in">
            {[...PUBLIC_LINKS, ...(user ? AUTH_LINKS : [])].map(({to, label}) => (
              <NavLink key={to} to={to} onClick={()=>setMobileOpen(false)}
                className={({isActive}) => `block px-3 py-2 rounded-lg text-sm font-medium my-0.5
                  ${isActive ? 'bg-surface-600 text-gray-100' : 'text-gray-400 hover:text-gray-100'}`}>
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
