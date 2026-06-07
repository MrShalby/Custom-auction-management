import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Settings, 
  Users, 
  Gavel, 
  Shield, 
  Trophy,
  Zap,
  X
} from 'lucide-react';

interface SidebarProps {
  auctionStatus?: string;
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  auctionStatus = 'not_started',
  isOpen = false,
  onClose
}) => {
  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Auction Room', path: '/auction', icon: Gavel },
    { name: 'Squads', path: '/teams', icon: Shield },
    { name: 'Players Pool', path: '/players', icon: Users },
    { name: 'Settings & Setup', path: '/setup', icon: Settings },
    { name: 'Final Results', path: '/results', icon: Trophy },
  ];

  const getStatusInfo = () => {
    switch (auctionStatus) {
      case 'active': return { label: 'LIVE AUCTION', color: 'bg-emerald-500', textColor: 'text-emerald-700', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200' };
      case 'paused': return { label: 'PAUSED', color: 'bg-amber-500', textColor: 'text-amber-700', bgColor: 'bg-amber-50', borderColor: 'border-amber-200' };
      case 'completed': return { label: 'COMPLETED', color: 'bg-blue-500', textColor: 'text-blue-700', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' };
      default: return { label: 'DRAFT SETUP', color: 'bg-slate-400', textColor: 'text-slate-600', bgColor: 'bg-slate-50', borderColor: 'border-slate-200' };
    }
  };

  return (
    <aside className={`no-print w-[260px] bg-white border-r border-slate-200 flex flex-col h-full flex-shrink-0 fixed lg:static inset-y-0 left-0 z-30 transform transition-transform duration-300 lg:transform-none ${
      isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
    }`}>
      {/* Brand Header */}
      <div className="h-[72px] flex items-center justify-between px-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading font-bold text-[13px] tracking-tight text-slate-900 leading-tight">
              Society Premier League
            </h1>
            <span className="text-[10px] text-primary font-semibold tracking-wide uppercase">
              Auction 2025
            </span>
          </div>
        </div>
        {/* Close trigger for mobile */}
        {onClose && (
          <button 
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
            title="Close navigation"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        )}
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-200 group ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/20'
                  : 'text-slate-600 hover:text-primary hover:bg-blue-50/50'
              }`
            }
            onClick={() => onClose && onClose()}
          >
            <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-slate-100 text-center">
        <span className="text-[10px] text-slate-400 font-medium">Auction web  v1.2</span>
      </div>
    </aside>
  );
};

export default Sidebar;
