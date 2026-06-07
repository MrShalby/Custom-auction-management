import React, { useState } from 'react';
import { Team, AuctionState } from '../types';
import { Wallet, Users, Trophy, X, Crown } from 'lucide-react';

interface BalanceBoardProps {
  teams: Team[];
  state: AuctionState;
}

export const BalanceBoard: React.FC<BalanceBoardProps> = ({ teams, state }) => {
  const { current_highest_team, max_players_per_team } = state;
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Franchise PURSE & Roster</h4>
        <span className="text-[9px] text-primary font-black uppercase bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">Cap: {max_players_per_team}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {teams.map((team) => {
          const isWinningBidder = current_highest_team && current_highest_team.id === team.id;
          const boughtCount = team.players?.length || 0;
          const balancePercent = (team.remaining_balance / team.starting_balance) * 100;

          return (
            <div
              key={team.id}
              onClick={() => setSelectedTeam(team)}
              className={`p-4 rounded-2xl border flex flex-col justify-between transition-all duration-350 relative overflow-hidden cursor-pointer active:scale-95 select-none ${
                isWinningBidder
                  ? 'bg-amber-50/70 border-amber-400 shadow-[0_4px_20px_rgba(245,183,0,0.18)] scale-[1.02] z-10'
                  : 'bg-white/80 border-slate-200/60 hover:border-slate-350 hover:shadow-md'
              }`}
            >
              {/* Active Bidder Trophy Badge */}
              {isWinningBidder && (
                <span className="absolute top-3 right-3 bg-gradient-to-r from-gold via-yellow-400 to-gold text-slate-900 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-0.5 shadow-sm animate-pulse-bid">
                  <Trophy className="w-2.5 h-2.5 text-slate-900" /> Leading
                </span>
              )}

              {/* Team Name */}
              <div className="space-y-0.5 pr-8">
                <div className="font-extrabold text-xs text-slate-800 uppercase tracking-wider truncate">{team.name}</div>
                <div className="text-[9px] text-slate-400 font-bold uppercase truncate">Capt: {team.captain_name}</div>
              </div>

              {/* Stats */}
              <div className="space-y-2 mt-4 pt-3.5 border-t border-slate-100">
                {/* Balance */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-0.5"><Wallet className="w-3 h-3 text-primary" /> Purse</span>
                  <span className={`font-mono font-black text-[11px] ${isWinningBidder ? 'text-primary' : 'text-slate-800'}`}>{team.remaining_balance.toLocaleString()}</span>
                </div>
                {/* Progress bar */}
                <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      balancePercent > 50 ? 'bg-emerald-500' : balancePercent > 20 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${balancePercent}%` }}
                  />
                </div>

                {/* Roster Size */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-0.5"><Users className="w-3 h-3 text-gold" /> Players</span>
                  <span className="font-bold text-slate-800 text-[11px]">{boughtCount} / {team.max_players}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Roster Modal Overlay */}
      {selectedTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-premium flex flex-col animate-in zoom-in-95 duration-300">
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <div>
                <h3 className="font-heading font-extrabold text-slate-800 uppercase tracking-wider text-sm">
                  {selectedTeam.name}
                </h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                  Squad Roster ({selectedTeam.players?.length || 0} / {selectedTeam.max_players})
                </p>
              </div>
              <button 
                onClick={() => setSelectedTeam(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content / Players List */}
            <div className="p-6 max-h-96 overflow-y-auto space-y-2.5">
              {/* Leaders Section */}
              <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-100">
                <div className="bg-amber-50/70 border border-amber-200 p-3 rounded-xl flex items-center gap-2.5">
                  <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-600">
                    <Crown className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[8px] text-amber-700 font-bold uppercase tracking-wider block">CAPTAIN</span>
                    <span className="text-xs font-bold text-slate-800">{selectedTeam.captain_name}</span>
                  </div>
                </div>
                <div className="bg-blue-50/70 border border-blue-200 p-3 rounded-xl flex items-center gap-2.5">
                  <div className="p-1.5 bg-blue-500/10 rounded-lg text-primary">
                    <Crown className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[8px] text-blue-700 font-bold uppercase tracking-wider block">VICE CAPTAIN</span>
                    <span className="text-xs font-bold text-slate-800">{selectedTeam.vice_captain_name}</span>
                  </div>
                </div>
              </div>

              {/* Roster Players */}
              <div className="space-y-1.5 pt-2">
                <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block mb-1">DRAFTED SQUAD</span>
                {(!selectedTeam.players || selectedTeam.players.length === 0) ? (
                  <p className="text-xs text-slate-400 italic text-center py-6">No players drafted yet in this session.</p>
                ) : (
                  selectedTeam.players.map((p) => {
                    const isCaptain = p.name === selectedTeam.captain_name;
                    const isVice = p.name === selectedTeam.vice_captain_name;
                    
                    return (
                      <div 
                        key={p.id}
                        className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 hover:border-slate-200 rounded-xl transition-colors text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-slate-800">{p.name}</span>
                          {isCaptain && (
                            <span className="px-1.5 py-0.5 bg-amber-100 text-[8px] font-black text-amber-700 rounded uppercase tracking-wider">Capt</span>
                          )}
                          {isVice && (
                            <span className="px-1.5 py-0.5 bg-blue-100 text-[8px] font-black text-blue-700 rounded uppercase tracking-wider">VC</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-[10px] text-slate-400 font-semibold">{p.role}</span>
                          <span className="font-mono font-extrabold text-primary">
                            {p.sold_price === 0 ? 'Assigned' : `${p.sold_price?.toLocaleString()} Coins`}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
            
            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              <span>Purse Remaining:</span>
              <span className="font-mono text-xs text-slate-700 font-black">{selectedTeam.remaining_balance.toLocaleString()} Coins</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BalanceBoard;
