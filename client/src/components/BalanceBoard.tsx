import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Team, AuctionState } from '../types';
import { Wallet, Users, Trophy, X, Crown } from 'lucide-react';
import { Avatar } from './Avatar';
import { teamColors } from '../lib/ui';

interface BalanceBoardProps {
  teams: Team[];
  state: AuctionState;
}

export const BalanceBoard: React.FC<BalanceBoardProps> = ({ teams, state }) => {
  const { current_highest_team, max_players_per_team } = state;
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const selectedTeam = teams.find(team => team.id === selectedTeamId);

  useEffect(() => {
    if (!selectedTeam) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelectedTeamId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedTeam]);

  return (
    <section className="space-y-4" aria-labelledby="balances-title">
      <div className="flex items-center justify-between px-1">
        <h4 id="balances-title" className="section-heading text-lg">Team purses & squads</h4>
        <span className="status-badge">Squad cap · {max_players_per_team}</span>
      </div>

      {teams.length === 0 && <p className="card p-5 text-sm text-slate-500">Team balances will appear when teams are added.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {teams.map((team) => {
          const isLeading = current_highest_team?.id === team.id;
          const boughtCount = team.players?.length || 0;
          const balancePercent = team.starting_balance > 0 ? Math.max(0, Math.min(100, (team.remaining_balance / team.starting_balance) * 100)) : 0;
          const colors = teamColors(team.id);

          return (
            <button
              type="button"
              key={team.id}
              onClick={() => setSelectedTeamId(team.id)}
              className={`card card-hover relative flex flex-col overflow-hidden p-5 text-left ${isLeading ? '!border-amber-300 ring-4 ring-amber-400/15' : ''}`}
            >
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1" style={{ background: colors.gradient }} />
              <span className="flex items-start gap-3">
                <Avatar name={team.name} colorKey={team.id} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-heading text-[15px] font-semibold text-slate-900">{team.name}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">Capt. {team.captain_name}</span>
                </span>
                {isLeading && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                    <Trophy className="h-3 w-3" /> Leading
                  </span>
                )}
              </span>

              <span className="mt-5 flex items-end justify-between">
                <span>
                  <span className="flex items-center gap-1 text-xs font-medium text-slate-500"><Wallet className="h-3.5 w-3.5" /> Purse left</span>
                  <span className="auction-amount mt-1 block text-2xl font-bold text-slate-900">{team.remaining_balance.toLocaleString()}</span>
                </span>
                <span className="text-right">
                  <span className="flex items-center justify-end gap-1 text-xs font-medium text-slate-500"><Users className="h-3.5 w-3.5" /> Squad</span>
                  <span className="mt-1 block font-heading text-sm font-semibold text-slate-700">{boughtCount}<span className="text-slate-400">/{team.max_players}</span></span>
                </span>
              </span>
              <span className="mt-3 block h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full rounded-full transition-all duration-700"
                  style={{ width: `${balancePercent}%`, background: balancePercent > 20 ? colors.gradient : 'linear-gradient(90deg,#ef4444,#f87171)' }} />
              </span>
            </button>
          );
        })}
      </div>

      {selectedTeam && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/60 p-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) setSelectedTeamId(null); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="roster-title" className="flex max-h-[calc(100dvh-2rem)] w-full max-w-md animate-scale-in flex-col overflow-hidden rounded-3xl bg-white shadow-premium">
            <div className="stage !rounded-none flex items-start justify-between gap-4 p-6">
              <div className="relative flex items-center gap-3">
                <Avatar name={selectedTeam.name} colorKey={selectedTeam.id} size={48} />
                <div>
                  <h3 id="roster-title" className="text-lg font-bold">{selectedTeam.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">Squad {selectedTeam.players?.length || 0} / {selectedTeam.max_players}</p>
                </div>
              </div>
              <button onClick={() => setSelectedTeamId(null)} aria-label="Close" className="relative rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3">
                  <Crown className="h-4 w-4 shrink-0 text-amber-600" />
                  <div className="min-w-0"><span className="block text-[10px] font-bold uppercase tracking-wider text-amber-700">Captain</span><span className="block truncate text-sm font-semibold text-slate-800">{selectedTeam.captain_name}</span></div>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-blue-200 bg-blue-50 p-3">
                  <Crown className="h-4 w-4 shrink-0 text-blue-600" />
                  <div className="min-w-0"><span className="block text-[10px] font-bold uppercase tracking-wider text-blue-700">Vice captain</span><span className="block truncate text-sm font-semibold text-slate-800">{selectedTeam.vice_captain_name || 'Not assigned'}</span></div>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Drafted squad</p>
                {(!selectedTeam.players || selectedTeam.players.length === 0) ? (
                  <p className="rounded-2xl bg-slate-50 py-8 text-center text-sm text-slate-400">No players drafted yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {selectedTeam.players.map((p) => {
                      const isCaptain = p.name === selectedTeam.captain_name;
                      const isVice = !!selectedTeam.vice_captain_name && p.name === selectedTeam.vice_captain_name;
                      return (
                        <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-sm">
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Avatar name={p.name} imageUrl={p.image_url} colorKey={p.name} size={30} rounded="full" />
                            <span className="truncate font-semibold text-slate-800">{p.name}</span>
                            {isCaptain && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">C</span>}
                            {isVice && <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">VC</span>}
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            {p.role && p.role !== 'Unspecified' && <span className="hidden text-xs text-slate-400 sm:inline">{p.role}</span>}
                            <span className="font-heading text-sm font-semibold tabular-nums text-slate-900">{p.sold_price === 0 ? 'Assigned' : p.sold_price?.toLocaleString()}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-6 py-4 text-sm">
              <span className="font-medium text-slate-500">Purse remaining</span>
              <span className="auction-amount text-lg font-bold text-slate-900">{selectedTeam.remaining_balance.toLocaleString()} <span className="text-xs font-normal text-slate-500">coins</span></span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};

export default BalanceBoard;
