import { createPortal } from 'react-dom';
import React from 'react';
import { Team, Player } from '../types';
import { X, Wallet, Users, Crown, Award, TrendingUp, Trophy, ArrowRight } from 'lucide-react';
import { Avatar } from './Avatar';

interface TeamDetailsModalProps {
  team: Team | null;
  isOpen: boolean;
  onClose: () => void;
  minBid?: number;
}

export const TeamDetailsModal: React.FC<TeamDetailsModalProps> = ({
  team,
  isOpen,
  onClose,
  minBid = 10000,
}) => {
  if (!isOpen || !team) return null;

  const players = team.players || [];
  const playersCount = players.length;
  const spent = team.starting_balance - team.remaining_balance;
  const spotsRemaining = team.max_players - playersCount;

  // Calculate maximum single bid allowed
  const maxSingleBid = spotsRemaining > 0
    ? Math.max(0, team.remaining_balance - (spotsRemaining - 1) * minBid)
    : 0;

  // Calculate Average Buy Cost
  const avgBuyPrice = playersCount > 0 ? Math.round(spent / playersCount) : 0;

  // Filter players by role
  const filterByRole = (roleQuery: string) => {
    return players.filter(p => p.role.toLowerCase().includes(roleQuery.toLowerCase()));
  };

  const batsmen = filterByRole('batsman');
  const bowlers = filterByRole('bowler');
  const allRounders = filterByRole('all-rounder') || filterByRole('allrounder');
  const keepers = filterByRole('keeper') || filterByRole('wicketkeeper');
  const others = players.filter(
    p =>
      !p.role.toLowerCase().includes('batsman') &&
      !p.role.toLowerCase().includes('bowler') &&
      !p.role.toLowerCase().includes('all-rounder') &&
      !p.role.toLowerCase().includes('allrounder') &&
      !p.role.toLowerCase().includes('keeper')
  );

  // Find most expensive and cheapest purchase
  const sortedByPrice = [...players].sort((a, b) => (b.sold_price || 0) - (a.sold_price || 0));
  const highestPurchase = sortedByPrice[0] || null;
  const lowestPurchase = sortedByPrice[sortedByPrice.length - 1] || null;

  const accent = { light: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', badge: 'bg-slate-100 text-slate-600' };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-3xl overflow-hidden shadow-premium flex flex-col max-h-[90vh] animate-scale-in">

        {/* Banner Header */}
        <div className="stage !rounded-none p-6 sm:p-7 flex-shrink-0">
          <div className="absolute -top-6 -right-6 w-32 h-32 bg-white/10 rounded-full" />
          <div className="absolute -bottom-12 -left-6 w-24 h-24 bg-white/5 rounded-full" />

          <div className="flex justify-between items-start relative z-10">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Avatar name={team.name} colorKey={team.id} size={52} className="!rounded-2xl" />
                <div>
                  <h2 className="text-2xl font-semibold font-heading tracking-tight leading-tight">
                    {team.name}
                  </h2>
                  <p className="text-xs text-white/85 mt-0.5 font-medium">Franchise Squad & Financial Analytics</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                <span className="text-xs bg-white/10 border border-white/10 px-3 py-1 rounded-full font-bold flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-gold" /> Captain: {team.captain_name}
                </span>
                <span className="text-xs bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full font-semibold">
                  Vice Captain: {team.vice_captain_name || 'Not assigned'}
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="text-white/80 hover:text-white p-2 hover:bg-white/10 rounded-xl transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Contents */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 min-h-0">

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-1">
              <span className="text-xs font-semibold text-slate-400   block">Remaining Purse</span>
              <div className="text-lg font-heading font-semibold text-slate-800 font-mono">
                {team.remaining_balance.toLocaleString()}
              </div>
              <span className="text-xs text-slate-500 font-medium block">
                Spent: {spent.toLocaleString()} ({Math.round((spent / team.starting_balance) * 100)}%)
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-1">
              <span className="text-xs font-semibold text-slate-400   block">Squad Capacity</span>
              <div className="text-lg font-heading font-semibold text-slate-800 font-mono">
                {playersCount} / {team.max_players}
              </div>
              <span className="text-xs text-slate-500 font-medium block">
                {spotsRemaining > 0 ? `${spotsRemaining} slots open` : 'Roster complete'}
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-1">
              <span className="text-xs font-semibold text-slate-400   block">Max Single Bid</span>
              <div className="text-lg font-heading font-semibold text-primary font-mono">
                {maxSingleBid.toLocaleString()}
              </div>
              <span className="text-xs text-slate-500 font-medium block">
                Based on {minBid.toLocaleString()} min reserve
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-1">
              <span className="text-xs font-semibold text-slate-400   block">Avg Player Cost</span>
              <div className="text-lg font-heading font-semibold text-slate-800 font-mono">
                {avgBuyPrice.toLocaleString()}
              </div>
              <span className="text-xs text-slate-500 font-medium block">
                Across {playersCount} players
              </span>
            </div>
          </div>

          {/* Roster & Balance Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            {/* Purse Progress */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-primary" /> Budget Allocation
                </span>
                <span className="font-semibold text-slate-500">
                  {Math.round((team.remaining_balance / team.starting_balance) * 100)}% purse left
                </span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    (team.remaining_balance / team.starting_balance) > 0.5 ? 'bg-emerald-500' :
                    (team.remaining_balance / team.starting_balance) > 0.2 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${(team.remaining_balance / team.starting_balance) * 100}%` }}
                />
              </div>
            </div>

            {/* Squad Progress */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-700" /> Squad Spots Filled
                </span>
                <span className="font-semibold text-slate-500">
                  {playersCount} of {team.max_players} ({Math.round((playersCount / team.max_players) * 100)}%)
                </span>
              </div>
              <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${(playersCount / team.max_players) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Squad Balance Counts */}
          <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-2xl">
            <h4 className="text-xs font-semibold text-slate-400   mb-3">Squad Role Balance</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-100">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                  {batsmen.length}
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold block ">Batsmen</span>
                  <span className="text-xs text-slate-700 font-semibold">Power Hitters</span>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-100">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">
                  {bowlers.length}
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold block ">Bowlers</span>
                  <span className="text-xs text-slate-700 font-semibold">Attack Bowlers</span>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-100">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                  {allRounders.length}
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold block ">All-Rounders</span>
                  <span className="text-xs text-slate-700 font-semibold">Utility Assets</span>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-100">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
                  {keepers.length}
                </div>
                <div>
                  <span className="text-xs text-slate-400 font-bold block ">Keepers</span>
                  <span className="text-xs text-slate-700 font-semibold">Wicketkeepers</span>
                </div>
              </div>
            </div>
          </div>

          {/* Highlights Row */}
          {playersCount > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {highestPurchase && (
                <div className="flex items-center justify-between p-3.5 bg-amber-50/40 border border-amber-100 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-100 text-amber-700 rounded-xl">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs text-amber-800 font-semibold   block">Marquee Purchase</span>
                      <span className="text-xs font-bold text-slate-800">{highestPurchase.name}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-semibold text-slate-900 block">{highestPurchase.sold_price?.toLocaleString()}</span>
                    {highestPurchase.role && highestPurchase.role !== 'Unspecified' && <span className="text-xs text-slate-400 font-semibold block">{highestPurchase.role}</span>}
                  </div>
                </div>
              )}

              {lowestPurchase && (
                <div className="flex items-center justify-between p-3.5 bg-blue-50/30 border border-blue-100 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 text-blue-700 rounded-xl">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs text-blue-800 font-semibold   block">Budget Deal</span>
                      <span className="text-xs font-bold text-slate-800">{lowestPurchase.name}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-semibold text-slate-900 block">{lowestPurchase.sold_price?.toLocaleString()}</span>
                    {lowestPurchase.role && lowestPurchase.role !== 'Unspecified' && <span className="text-xs text-slate-400 font-semibold block">{lowestPurchase.role}</span>}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Drafted Players List */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-400   block">Drafted Squad Roster ({playersCount})</h4>
            {playersCount === 0 ? (
              <div className="p-8 text-center bg-slate-50/50 border border-slate-100 rounded-2xl italic text-slate-400 text-xs">
                No squad players drafted yet. Register and sell players to this team in the auction room.
              </div>
            ) : (
              <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-400  ">
                        <th className="py-3 px-4">Player</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4 text-right">Base Price</th>
                        <th className="py-3 px-4 text-right">Sold Price</th>
                        <th className="py-3 px-4 text-right">Premium</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {players.map((p) => {
                        const base = p.base_price || minBid;
                        const sold = p.sold_price || base;
                        const premiumPct = base > 0 ? Math.round(((sold - base) / base) * 100) : 0;
                        const isMarquee = highestPurchase && p.id === highestPurchase.id;

                        return (
                          <tr key={p.id} className={`hover:bg-slate-50/60 transition-colors ${isMarquee ? 'bg-amber-50/10' : ''}`}>
                            <td className="py-3.5 px-4 font-bold text-slate-800">
                              <div className="flex items-center gap-2">
                                {isMarquee && <Award className="w-4.5 h-4.5 text-blue-700 flex-shrink-0" />}
                                <span className="truncate">{p.name}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              {p.role && p.role !== 'Unspecified' && <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                p.role.toLowerCase().includes('batsman') ? 'bg-blue-100 text-blue-700' :
                                p.role.toLowerCase().includes('bowler') ? 'bg-emerald-100 text-emerald-700' :
                                p.role.toLowerCase().includes('all-rounder') || p.role.toLowerCase().includes('allrounder') ? 'bg-slate-100 text-blue-700' :
                                p.role.toLowerCase().includes('keeper') ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                              }`}>
                                {p.role}
                              </span>}
                            </td>
                            <td className="py-3.5 px-4 text-right font-semibold font-mono text-slate-500">
                              {base.toLocaleString()}
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold font-mono text-slate-900">
                              {sold.toLocaleString()}
                            </td>
                            <td className={`py-3.5 px-4 text-right font-semibold font-mono ${premiumPct > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                              {premiumPct > 0 ? `+${premiumPct}%` : 'Base'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-all"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TeamDetailsModal;
