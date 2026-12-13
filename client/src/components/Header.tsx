import React, { useEffect, useState } from 'react';
import { socket } from '../lib/socket';
import { ArrowLeftRight, Menu, WifiOff } from 'lucide-react';
import { Avatar } from './Avatar';
import { statusInfo } from '../lib/ui';

interface HeaderProps { leagueName?: string; auctionStatus?: string; onMenuToggle?: () => void; }

export default function Header({ leagueName = 'Society League Auction', auctionStatus = 'not_started', onMenuToggle }: HeaderProps) {
  const [connected, setConnected] = useState(socket.connected);
  useEffect(() => {
    const connect = () => setConnected(true);
    const disconnect = () => setConnected(false);
    socket.on('connect', connect);
    socket.on('disconnect', disconnect);
    setConnected(socket.connected);
    return () => { socket.off('connect', connect); socket.off('disconnect', disconnect); };
  }, []);
  const status = statusInfo(auctionStatus);
  const pill = {
    live: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    paused: 'border-amber-200 bg-amber-50 text-amber-700',
    done: 'border-blue-200 bg-blue-50 text-blue-700',
    idle: 'border-slate-200 bg-slate-50 text-slate-600',
  }[status.tone];
  const leagueId = localStorage.getItem('auction_league_id');

  return (
    <header className="no-print relative z-10 flex min-h-[72px] shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-xl sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onMenuToggle} aria-label="Open navigation" className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={21} /></button>
        <Avatar name={leagueName} colorKey={leagueId ?? leagueName} size={38} className="hidden sm:grid" />
        <div className="min-w-0">
          <h2 className="truncate font-heading text-[15px] font-semibold text-slate-900 sm:text-base">{leagueName}</h2>
          <span className={`mt-1 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold ${pill}`}>
            {status.tone === 'live' ? <span className="live-dot !h-1.5 !w-1.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />}
            {status.tone === 'live' ? 'Live auction' : status.tone === 'idle' ? 'Setting up' : status.label}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {!connected && (
          <span role="status" className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
            <WifiOff size={14} /> <span className="hidden sm:inline">Reconnecting…</span>
          </span>
        )}
        <button onClick={() => { localStorage.removeItem('auction_league_id'); window.location.assign('/operator'); }} className="btn-secondary !px-3 !py-2 text-xs">
          <ArrowLeftRight size={14} /> <span className="hidden sm:inline">Change league</span>
        </button>
      </div>
    </header>
  );
}
