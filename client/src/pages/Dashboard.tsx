import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { ResultStats, AuctionState } from '../types';
import { StatCard } from '../components/StatCard';
import { LoadingState } from '../components/LoadingState';
import { 
  Trophy, 
  Users, 
  UserCheck, 
  Coins, 
  Play, 
  Sliders, 
  ArrowRight,
  Gavel,
  ShieldCheck,
  UserX,
  UserPlus
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ResultStats | null>(null);
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const statsData = await api.getResults();
      const stateData = await api.getAuctionState();
      setStats(statsData);
      setAuctionState(stateData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStartAuction = async () => {
    try {
      setLoading(true);
      await api.startAuction();
      navigate('/auction');
    } catch (error) {
      console.error('Error starting auction:', error);
      alert('Failed to start auction. Make sure you have added teams and players first.');
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingState message="Fetching current league metrics..." />;
  }

  const hasTeams = stats && stats.total_teams > 0;
  const hasPlayers = stats && stats.total_players > 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome Hero Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl relative overflow-hidden group">
        {/* Dynamic visual overlay */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-gold/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="space-y-3 text-center md:text-left relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[9px] font-black bg-white/10 text-white border border-white/20 uppercase tracking-widest">
            <Trophy className="w-3.5 h-3.5 text-gold" />
            {auctionState?.league_name || 'Society Premier League'}
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight leading-none">
League Auction Control Center
          </h2>
          <p className="text-xs text-blue-100 max-w-xl font-medium leading-relaxed">
            Manage your society cricket league draft locally. Register franchises, pre-assign leaders, configure custom increments, and operate real-time bidding projector portals.
          </p>
        </div>

        {/* Dynamic Launch Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-4 flex-shrink-0 w-full sm:w-auto relative z-10">
          <button
            onClick={() => navigate('/setup')}
            className="w-full sm:w-auto px-6 py-3 border border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all shadow-md"
          >
            <Sliders className="w-4 h-4 text-gold" />
            <span>Setup & Rules</span>
          </button>
          
          {auctionState?.auction_status === 'active' ? (
            <button
              onClick={() => navigate('/auction')}
              className="w-full sm:w-auto px-7 py-3 bg-gradient-to-r from-gold to-yellow-400 hover:from-yellow-400 hover:to-gold text-slate-900 font-black text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg transform hover:-translate-y-0.5"
            >
              <Gavel className="w-4 h-4 text-slate-900" />
              <span>Auction Room</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleStartAuction}
              disabled={!hasTeams || !hasPlayers}
              className="w-full sm:w-auto px-7 py-3 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg transform hover:-translate-y-0.5 disabled:opacity-50 disabled:pointer-events-none"
            >
              <Play className="w-4 h-4 text-white" />
              <span>Start Auction</span>
            </button>
          )}
        </div>
      </div>

      {/* Roster Alerts if empty */}
      {(!hasTeams || !hasPlayers) && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-3xl text-xs text-amber-800 flex items-start gap-3 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500" />
          <span className="text-base">⚠️</span>
          <div>
            <span className="font-extrabold uppercase tracking-wider block">Configuration Incomplete</span>
            <span className="text-slate-500 mt-1 block">
              You must register at least one Team and one Player to unlock the auction room. Run <code>npm run seed</code> in your terminal to load custom configurations immediately, or register them in the settings panel.
            </span>
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">Auction Metrics Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard
            title="Total Teams"
            value={stats?.total_teams || 0}
            icon={<ShieldCheck className="w-4 h-4" />}
            gradient="blue"
          />
          <StatCard
            title="Total Players"
            value={stats?.total_players || 0}
            icon={<Users className="w-4 h-4" />}
            gradient="gold"
          />
          <StatCard
            title="Sold Players"
            value={stats?.sold_players || 0}
            icon={<UserCheck className="w-4 h-4" />}
            gradient="green"
          />
          <StatCard
            title="Unsold Players"
            value={stats?.unsold_players || 0}
            icon={<UserX className="w-4 h-4" />}
            gradient="red"
          />
          <StatCard
            title="Available Pool"
            value={stats?.available_players || 0}
            icon={<UserPlus className="w-4 h-4" />}
            gradient="indigo"
          />
          <StatCard
            title="Purse Spent"
            value={stats?.total_money_spent.toLocaleString() || 0}
            icon={<Coins className="w-4 h-4" />}
            gradient="purple"
            description="Coins"
          />
        </div>
      </div>

      {/* Quick Actions Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card p-6 space-y-4">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-3">Quick Navigation</h4>
          <div className="space-y-2">
            <button 
              onClick={() => navigate('/setup')} 
              className="w-full flex items-center justify-between p-3.5 bg-slate-50/50 hover:bg-slate-100/60 border border-slate-100/80 rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4.5 h-4.5 text-primary" />
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Configure Rules</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary transition-colors" />
            </button>
            <button 
              onClick={() => navigate('/players')} 
              className="w-full flex items-center justify-between p-3.5 bg-slate-50/50 hover:bg-slate-100/60 border border-slate-100/80 rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4.5 h-4.5 text-gold" />
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Players Marketplace</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-gold transition-colors" />
            </button>
            <button 
              onClick={() => navigate('/results')} 
              className="w-full flex items-center justify-between p-3.5 bg-slate-50/50 hover:bg-slate-100/60 border border-slate-100/80 rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-2.5">
                <Trophy className="w-4.5 h-4.5 text-primary" />
                <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Final Standings</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary transition-colors" />
            </button>
          </div>
        </div>

        <div className="md:col-span-2 card p-6">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">
            League Operating Instructions
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-[11px] text-slate-500 leading-relaxed font-semibold">
            <div className="space-y-2 p-4 bg-slate-50/50 rounded-2xl border border-slate-100/60">
              <span className="font-extrabold text-primary uppercase tracking-wider block">1. Configure Rules</span>
              <p>Setup starting purses (default 500k), bid increment jumps (default 5k), and assign franchise captains.</p>
            </div>
            <div className="space-y-2 p-4 bg-slate-50/50 rounded-2xl border border-slate-100/60">
              <span className="font-extrabold text-gold-dark uppercase tracking-wider block">2. Setup Live Feed</span>
              <p>Connect your laptop to a projector screen and open the Auction Room. Events will update in real time.</p>
            </div>
            <div className="space-y-2 p-4 bg-slate-50/50 rounded-2xl border border-slate-100/60">
              <span className="font-extrabold text-emerald-600 uppercase tracking-wider block">3. Place Bids</span>
              <p>Select bidding teams from the dropdown to place increments. Click Sold to draft the player.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
