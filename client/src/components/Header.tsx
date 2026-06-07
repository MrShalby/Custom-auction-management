import React, { useEffect, useState } from 'react';
import { socket } from '../lib/socket';
import { Radio, Bell, Calendar, Wifi, WifiOff, Menu } from 'lucide-react';

interface HeaderProps {
  leagueName?: string;
  auctionStatus?: string;
  onMenuToggle?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  leagueName = 'Elite Society Cricket Leaguegem',
  auctionStatus = 'not_started',
  onMenuToggle
}) => {
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    function onConnect() { setIsConnected(true); }
    function onDisconnect() { setIsConnected(false); }
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    setIsConnected(socket.connected);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-500" />
            Live Auction
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            Paused
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-blue-50 text-primary border border-blue-200">
            Completed
          </span>
        );
      
    }
  };

  return (
    <header className="no-print h-[64px] bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0 relative z-10">
      {/* Left - League Info & Menu Toggle */}
      <div className="flex items-center gap-3.5">
        {onMenuToggle && (
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg transition-colors"
            title="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h2 className="font-heading text-[13px] md:text-[15px] font-bold tracking-tight text-slate-800 truncate max-w-[180px] md:max-w-none">
          {leagueName}
        </h2>
        <div className="hidden lg:block">
          {getStatusBadge(auctionStatus)}
        </div>
      </div>

      {/* Right - Date, Connection, Admin */}
      <div className="hidden lg:flex items-center gap-4">
        {/* Date/Time */}
        <div className="flex items-center gap-2 text-slate-500">
          <Calendar className="w-4 h-4" />
          <span className="text-[12px] font-medium">
            {currentTime.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
          <span className="text-[12px] font-mono font-semibold text-slate-700">
            {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-slate-200" />

        {/* Connection Status */}
        {isConnected ? (
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 border border-emerald-100 rounded-lg">
            <Wifi className="w-3.5 h-3.5" />
            <span>Connected</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-red-600 bg-red-50 px-3 py-1.5 border border-red-100 rounded-lg animate-pulse">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Offline</span>
          </div>
        )}

        {/* Notification */}
        <button className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
          <Bell className="w-5 h-5" />
        </button>

        {/* Admin Avatar */}
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-white text-[11px] font-bold shadow-md shadow-blue-500/20">
          A
        </div>
      </div>
    </header>
  );
};

export default Header;
