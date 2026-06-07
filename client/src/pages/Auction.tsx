import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { socket } from '../lib/socket';
import { Team, AuctionState } from '../types';
import { BalanceBoard } from '../components/BalanceBoard';
import { BidHistory } from '../components/BidHistory';
import { AuctionControls } from '../components/AuctionControls';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { Gavel, Trophy, Award, Radio } from 'lucide-react';

export const Auction: React.FC = () => {
  const [state, setState] = useState<AuctionState | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(true);

  const fetchInitialData = async () => {
    try {
      const stateData = await api.getAuctionState();
      const teamsData = await api.getTeams();
      setState(stateData);
      setTeams(teamsData);
    } catch (error) {
      console.error('Error fetching auction details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();

    // Listen for realtime Socket.IO broadcasts
    socket.on('auction:state', (newState: AuctionState) => {
      setState(newState);
      api.getTeams().then(setTeams);
    });

    socket.on('teams:updated', () => {
      api.getTeams().then(setTeams);
    });

    socket.on('players:updated', () => {
      api.getAuctionState().then(setState);
    });

    return () => {
      socket.off('auction:state');
      socket.off('teams:updated');
      socket.off('players:updated');
    };
  }, []);

  const handleBid = async (teamId: number, amount?: number) => {
    const res = await api.placeBid(teamId, amount);
    setState(res.state);
  };

  const handleSell = async () => {
    const res = await api.sellPlayer();
    setState(res.state);
  };

  const handleUnsold = async () => {
    const res = await api.markUnsold();
    setState(res.state);
  };

  const handleNextPlayer = async () => {
    const res = await api.nextPlayer();
    setState(res.state);
  };

  const handleUndo = async () => {
    const res = await api.undoLastAction();
    setState(res.state);
  };

  const handleConfirmReset = async () => {
    try {
      setLoading(true);
      const res = await api.resetAuction();
      setState(res.state);
    } catch (error) {
      console.error('Error resetting auction:', error);
      alert('Failed to reset auction');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingState message="Connecting to live auction feed..." />;
  }

  if (!state) {
    return <EmptyState title="State Unavailable" message="Could not retrieve auction state." />;
  }

  const { current_player, current_highest_bid, current_highest_team } = state;
  const isPlayerActive = current_player !== null;

  return (
    <div className="space-y-6 max-w-full">
      {/* Projector-style header indicators */}
 

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Player Spotlight Card (col-span-4) */}
        <div className="lg:col-span-4">
          <div className="card p-6 shadow-xl relative overflow-hidden flex flex-col justify-between items-center text-center min-h-[460px] border-t-2 border-t-gold/50">
            {/* Spotlight background radial glow */}
            <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-gold/5 to-transparent blur-xl pointer-events-none" />
            
            {isPlayerActive ? (
              <div className="space-y-6 w-full relative z-10">
                <div className="flex justify-center gap-2">
                  <span className="text-[9px] bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1 rounded-full font-black uppercase tracking-widest">
                    Active Candidate
                  </span>
                  {state.auction_status === 'paused' && (
                    <span className="text-[9px] bg-red-50 text-red-600 border border-red-200 px-3 py-1 rounded-full font-black uppercase tracking-widest animate-pulse">
                      PAUSED
                    </span>
                  )}
                </div>

                {/* Giant Avatar Spotlight */}
                <div className="w-48 h-48 rounded-2xl bg-slate-50 border border-slate-200 p-2.5 flex items-center justify-center overflow-hidden mx-auto shadow-md relative">
                  <img
                    src={current_player.image_url}
                    alt={current_player.name}
                    className="w-full h-full object-cover rounded-xl"
                    onError={(e) => {
                      e.currentTarget.src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(current_player.name)}`;
                    }}
                  />
                  
                  {/* Draft Status Overlays */}
                  {current_player.status === 'sold' && (
                    <div className="absolute inset-0 bg-emerald-500/90 border border-emerald-600 flex items-center justify-center select-none rotate-[-10deg] m-2 rounded-xl">
                      <span className="text-white font-black tracking-widest text-2xl uppercase">SOLD</span>
                    </div>
                  )}
                  {current_player.status === 'unsold' && (
                    <div className="absolute inset-0 bg-red-500/90 border border-red-655 flex items-center justify-center select-none rotate-[-10deg] m-2 rounded-xl">
                      <span className="text-white font-black tracking-widest text-2xl uppercase">UNSOLD</span>
                    </div>
                  )}
                </div>

                {/* Candidate details */}
                <div className="space-y-3">
                  <div className="flex justify-center gap-2">
                    <span className="px-2.5 py-0.5 bg-blue-50 border border-blue-100 text-primary font-bold text-[9px] uppercase tracking-widest rounded-lg">
                      {current_player.role}
                    </span>
                    <span className="px-2.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 font-mono text-[9px] uppercase tracking-widest rounded-lg">
                      Base: {current_player.base_price.toLocaleString()}
                    </span>
                  </div>
                  
                  <h1 className="text-2xl font-black text-slate-800 tracking-tight uppercase leading-tight font-sans">
                    {current_player.name}
                  </h1>
                  
                  <p className="text-[11px] text-slate-500 leading-relaxed max-w-xs mx-auto">
                    {current_player.notes || 'No description notes registered for this candidate.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="my-auto flex flex-col items-center justify-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 animate-pulse">
                  👤
                </div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Spotlight Empty</h3>
                <p className="text-xs text-slate-500 max-w-xs">
                  Advance the round to select the next available candidate from the drafting pool.
                </p>
              </div>
            )}
          </div>

          {/* Temporary Pause / Resume Actions */}
          {state.auction_status === 'active' && (
            <button
              onClick={async () => {
                const res = await api.pauseAuction();
                setState(res.state);
              }}
              className="w-full mt-4 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_4px_15px_rgba(245,158,11,0.25)] flex items-center justify-center gap-1.5 active:scale-98"
            >
              Pause Live Auction
            </button>
          )}
          {state.auction_status === 'paused' && (
            <button
              onClick={async () => {
                const res = await api.resumeAuction();
                setState(res.state);
              }}
              className="w-full mt-4 py-3 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-green-600 hover:to-emerald-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-[0_4px_15px_rgba(16,185,129,0.25)] flex items-center justify-center gap-1.5 active:scale-98"
            >
              Resume Live Auction
            </button>
          )}
        </div>

        {/* Right Column: Bid Area, Controls, and Bid History (col-span-8) */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Bid Display & Controls (col-span-7 or col-span-12) */}
          <div className={`${showHistory ? 'md:col-span-7' : 'md:col-span-12'} space-y-6`}>
            {/* Giant Projector Bidding Panel */}
            <div className="card p-6 shadow-xl text-center space-y-6 relative overflow-hidden border-t-2 border-t-primary/30">
              {/* Toggle History Button */}
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="absolute top-4 right-4 z-20 px-2.5 py-1 bg-slate-50 hover:bg-slate-105 border border-slate-200 text-[9px] font-black uppercase tracking-widest rounded-lg transition-colors text-slate-500 hover:text-slate-800 active:scale-95"
              >
                {showHistory ? 'Hide History' : 'Show History'}
              </button>

              <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-blue-600/5 to-transparent blur-xl pointer-events-none" />
              
              <div className="space-y-1 relative z-10">
                <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest block">LEADING PURSE BID</span>
                <div className="text-6xl md:text-7xl font-black text-primary text-glow-blue font-mono tracking-tighter">
                  {current_highest_bid === 0 ? '0' : current_highest_bid.toLocaleString()}
                  <span className="text-xs font-bold text-slate-500 font-sans ml-1 uppercase">Coins</span>
                </div>
              </div>

              {/* Leading bidder detail badge */}
              <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-2xl flex items-center justify-between relative z-10 max-w-md mx-auto">
                <div className="text-left">
                  <span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest block">FRANCHISE HOLDER</span>
                  <div className="text-base font-extrabold text-slate-800 tracking-tight uppercase flex items-center gap-1.5 mt-0.5">
                    <Award className="w-4.5 h-4.5 text-primary flex-shrink-0" />
                    <span>{current_highest_team ? current_highest_team.name : 'No Active Bidders'}</span>
                  </div>
                </div>
                
                {current_highest_team && (
                  <div className="text-right">
                    <span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest block">CAPTAIN</span>
                    <span className="text-xs font-bold text-primary uppercase tracking-wider">{current_highest_team.captain_name}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Admin controller buttons inside center pane */}
            <AuctionControls
              teams={teams}
              state={state}
              onBid={handleBid}
              onSell={handleSell}
              onUnsold={handleUnsold}
              onNextPlayer={handleNextPlayer}
              onUndo={handleUndo}
              onReset={() => setIsResetConfirmOpen(true)}
            />
          </div>

          {/* Bid History (col-span-5) */}
          {showHistory && (
            <div className="md:col-span-5 h-full animate-in fade-in zoom-in-95 duration-200">
              <BidHistory bids={state.recent_bids} />
            </div>
          )}
        </div>

      </div>

      {/* Bottom Full-Width Section: Franchise PURSE & Roster */}
      <div className="pt-4 border-t border-slate-200/60">
        <BalanceBoard teams={teams} state={state} />
      </div>

      {/* Reset confirm dialog */}
      <ConfirmModal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleConfirmReset}
        title="Reset Auction Configuration"
        message="CAUTION: This will reset the entire league draft. All player status flags will revert to 'available', all team budgets will reset to default, and all transaction bid logs will be cleared. This action cannot be undone."
        confirmText="Confirm Re-initialization"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
};

export default Auction;
