import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Settings, Users, Gavel, Shield, Trophy, X, Radio, ExternalLink } from 'lucide-react';
import OperatorSignOut from './OperatorSignOut';
import { Brand } from './Brand';
import { statusInfo } from '../lib/ui';

interface SidebarProps { auctionStatus?: string; isOpen?: boolean; onClose?: () => void; livePath: string; onLogout: () => Promise<void>; }
const items = [
  { name: 'Overview', path: '/operator', icon: LayoutDashboard },
  { name: 'Auction room', path: '/auction', icon: Gavel },
  { name: 'Teams', path: '/teams', icon: Shield },
  { name: 'Players', path: '/players', icon: Users },
  { name: 'Settings', path: '/setup', icon: Settings },
  { name: 'Results', path: '/results', icon: Trophy },
];

export const Sidebar: React.FC<SidebarProps> = ({ auctionStatus = 'not_started', isOpen = false, onClose, livePath, onLogout }) => {
  const status = statusInfo(auctionStatus);
  const dot = { live: 'bg-emerald-400', paused: 'bg-amber-400', done: 'bg-blue-300', idle: 'bg-slate-500' }[status.tone];
  return (
    <aside className={`no-print fixed inset-y-0 left-0 z-30 flex h-full w-[256px] flex-shrink-0 transform flex-col overflow-hidden bg-[#070b18] text-white transition-transform duration-300 lg:static lg:transform-none ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-600/25 blur-[90px]" />
        <div className="absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-gold/10 blur-[90px]" />
      </div>

      <div className="relative flex h-[76px] items-center justify-between px-5">
        <Brand subtitle="Operator" />
        <button onClick={onClose} aria-label="Close navigation" className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"><X size={20} /></button>
      </div>

      <nav aria-label="Main navigation" className="relative flex-1 overflow-y-auto px-3 py-6">
        <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Manage league</p>
        <div className="space-y-1">
          {items.map(({ name, path, icon: Icon }) => (
            <NavLink key={path} to={path} onClick={onClose}
              className={({ isActive }) => `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${isActive
                ? 'bg-gradient-to-r from-white/[0.12] to-white/[0.03] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.06)]'
                : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'}`}>
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gold" />}
                  <span className={`grid h-8 w-8 place-items-center rounded-lg transition ${isActive ? 'bg-blue-500/20 text-blue-300' : 'text-slate-500 group-hover:text-slate-300'}`}><Icon size={17} /></span>
                  <span>{name}</span>
                  {path === '/auction' && status.tone === 'live' && <span className="live-dot ml-auto" />}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="relative space-y-3 p-4">
        <div className="glass rounded-2xl p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            {status.tone === 'live' ? <span className="live-dot" /> : <span className={`h-2 w-2 rounded-full ${dot}`} />}
            {status.tone === 'live' ? 'Auction in progress' : status.tone === 'paused' ? 'Auction paused' : status.tone === 'done' ? 'Auction completed' : 'Auction not started'}
          </p>
          <a href={livePath} target="_blank" rel="noopener" className="mt-3 flex items-center justify-between rounded-xl bg-white/[0.06] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.1]">
            <span className="flex items-center gap-2"><Radio size={15} className="text-gold" /> Spectator view</span>
            <ExternalLink size={14} className="text-slate-400" />
          </a>
        </div>
        <div className="px-2 text-slate-400 hover:text-white"><OperatorSignOut onLogout={onLogout} /></div>
      </div>
    </aside>
  );
};
export default Sidebar;
