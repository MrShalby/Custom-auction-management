import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import type { SpectatorFeed } from './Auction';
import { Team, Player, AuctionEvent } from '../types';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { Printer, RefreshCw, Trophy, Ban, Clock } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { SquadChanges } from '../components/SquadChanges';
import { teamColors } from '../lib/ui';

export const Results: React.FC<{ spectator?: SpectatorFeed }> = ({ spectator }) => {
  const reader = spectator?.reader ?? api;
  const feed = spectator?.feed;
  const [teams, setTeams] = useState<Team[]>([]);
  const [unsoldPlayers, setUnsoldPlayers] = useState<Player[]>([]);
  const [history, setHistory] = useState<AuctionEvent[]>([]);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const fetchResults = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const [teamsData, playersData, historyData, state] = await Promise.all([
        reader.getResultsTeams(), reader.getPlayers(), reader.getResultsHistory(), reader.getAuctionState()
      ]);
      if (id !== requestId.current) return;
      setTeams(teamsData);
      setHistory(historyData);
      setCompleted(state.auction_status === 'completed');
      setUnsoldPlayers(playersData.filter(player => player.status === 'unsold'));
      setError('');
    } catch (error) {
      if (id === requestId.current) setError(error instanceof Error ? error.message : 'Could not load auction results.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [reader]);

  useEffect(() => {
    void fetchResults();
    feed?.on('auction:state', fetchResults);
    return () => {
      feed?.off('auction:state', fetchResults);
      requestId.current++;
    };
  }, [feed, fetchResults]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <LoadingState message="Compiling league draft report sheet..." />;
  }

  if (error) {
    return <div role="alert" className="card p-5 text-sm text-slate-700">{error} <button onClick={fetchResults} className="ml-2 font-semibold text-blue-700 underline">Retry</button></div>;
  }

  const hasDrafted = teams.some(t => (t.players?.length || 0) > 0);

  if (!hasDrafted && unsoldPlayers.length === 0) {
    return (
      <EmptyState
        title="No Auction Results Yet"
        message={spectator ? 'Players will appear here as they are drafted or marked unsold.' : 'Players will appear here after you draft them or mark them unsold.'}
      />
    );
  }

  return (
    <div className="space-y-8 print-area">
      {/* Top Banner Control - Hidden in Print */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 card p-6">
        <div className="space-y-1">
          <p className="eyebrow">Final report</p>
          <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-slate-900">Auction results</h2>
          <p className="text-sm text-slate-500">Generate printable rosters, transaction histories, and unsold lists.</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={fetchResults}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-xl border border-slate-200 transition-colors"
            title="Refresh Results"
          >
            <RefreshCw className="w-4.5 h-4.5" />
          </button>

          <button
            onClick={handlePrint}
            className="btn-gradient-blue px-5 py-2.5 text-xs   flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-4.5 h-4.5" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Printed Document Header - Visible in Print Only */}
      <div className="hidden print:block text-center space-y-2 pb-6 border-b border-gray-300">
        <h1 className="text-2xl font-semibold tracking-tight text-black">SOCIETY LEAGUE DRAFT SUMMARY REPORT</h1>
        <p className="text-xs text-gray-500 font-medium">Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
      </div>

      {!spectator && completed && <SquadChanges teams={teams} unsoldPlayers={unsoldPlayers} onChanged={fetchResults} />}

      {/* Roster sheets */}
      <div className="space-y-6">
        <h3 className="text-xs font-bold text-slate-400 print:text-black   flex items-center gap-1.5 no-print px-1">
          <Trophy className="w-4 h-4 text-primary" /> Team squads
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-1">
          {teams.map((team) => {
            const squad = team.players || [];
            return (
              <div
                key={team.id}
                className="card overflow-hidden shadow-sm print-card"
              >
                {/* Team Info Header */}
                <div className="relative px-5 py-4 bg-slate-50/70 border-b border-slate-200/80 flex justify-between items-center gap-3 print:bg-slate-100 print:border-slate-300">
                  <span aria-hidden="true" className="no-print absolute inset-x-0 top-0 h-1" style={{ background: teamColors(team.id).gradient }} />
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={team.name} colorKey={team.id} size={40} className="no-print" />
                    <div className="min-w-0">
                    <h4 className="truncate font-heading font-semibold text-base text-slate-900 print:text-black">{team.name}</h4>
                    <span className="text-xs text-slate-500 print:text-slate-600 font-medium block mt-0.5 truncate">
                      Captain: {team.captain_name} | Vice: {team.vice_captain_name || 'Not assigned'}
                    </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-xs text-slate-500 font-bold block   print:text-slate-600">REMAINING PURSE</span>
                    <span className="auction-amount text-lg font-bold text-slate-900 print:text-black">{team.remaining_balance.toLocaleString()}</span>
                  </div>
                </div>

                {/* Squad Members Table */}
                <div className="p-4">
                  {squad.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">No players drafted in this session.</p>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-bold text-slate-400   print:border-slate-300 print:text-slate-600">
                          <th className="pb-2">Name</th>
                          <th className="pb-2">Role</th>
                          <th className="pb-2 text-right">Base Price</th>
                          <th className="pb-2 text-right">Draft Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 print:divide-slate-200">
                        {squad.map((p) => (
                          <tr key={p.id} className="text-xs text-slate-600 print:text-black">
                            <td className="py-2.5 font-bold text-slate-800 print:text-black">{p.name}</td>
                            <td className="py-2.5 text-slate-500 print:text-slate-600">{p.role !== 'Unspecified' ? p.role : ''}</td>
                            <td className="py-2.5 text-right font-mono text-slate-400 print:text-slate-500">{p.base_price.toLocaleString()}</td>
                            <td className="py-2.5 text-right font-mono font-bold text-primary print:text-black">
                              {p.sold_price === 0 ? (
                                <span className="text-blue-700 font-sans font-semibold text-xs   bg-slate-100 border border-indigo-100 px-1.5 py-0.5 rounded no-print">Assigned</span>
                              ) : (
                                (p.sold_price || 0).toLocaleString()
                              )}
                              {p.sold_price === 0 && <span className="hidden print:inline font-sans text-xs font-bold text-slate-500">Assigned</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Team Footer summary */}
                <div className="px-5 py-3.5 bg-slate-50/50 border-t border-slate-200/60 flex justify-between items-center text-xs print:border-slate-200">
                  <span className="text-slate-500 print:text-slate-600">Draft Size: <span className="font-bold text-slate-800 print:text-black">{squad.length} / {team.max_players}</span></span>
                  <span className="text-slate-500 print:text-slate-600">Purse Spent: <span className="font-mono font-bold text-slate-800 print:text-black">{(team.starting_balance - team.remaining_balance).toLocaleString()}</span></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Unsold pool summary */}
      {unsoldPlayers.length > 0 && (
        <div className="card p-5 shadow-sm print-card">
          <h3 className="text-xs font-bold text-slate-500 print:text-black   flex items-center gap-1.5 pb-3 border-b border-slate-200 print:border-slate-300">
            <Ban className="w-4 h-4 text-red-500" /> Unsold Players pool ({unsoldPlayers.length})
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 print:grid-cols-3">
            {unsoldPlayers.map((player) => (
              <div
                key={player.id}
                className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex justify-between items-center text-xs print:bg-slate-50 print:border-slate-200"
              >
                <div>
                  <div className="font-bold text-slate-800 print:text-black">{player.name}</div>
                  {player.role && player.role !== 'Unspecified' && <span className="text-xs text-slate-400  font-semibold">{player.role}</span>}
                </div>
                <div className="text-right">
                  <span className="font-mono text-xs text-slate-500 print:text-slate-600">{player.base_price.toLocaleString()}</span>
                  <span className="text-xs text-slate-400 block  font-bold">Base</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historical Audit Log - Hidden in Print */}
      {history.length > 0 && (
        <div className="no-print card p-5 shadow-sm">
          <h3 className="text-xs font-bold text-slate-500   flex items-center gap-1.5 pb-3 border-b border-slate-200">
            <Clock className="w-4 h-4 text-primary" /> Transaction Audit Trail
          </h3>
          <div className="mt-4 max-h-60 overflow-y-auto space-y-2 pr-2">
            {history.map((event) => (
              <div
                key={event.id}
                className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between text-xs"
              >
                <div className="space-y-0.5">
                  <p className="text-slate-700 font-medium leading-relaxed">{event.description}</p>
                  <span className="text-xs text-slate-400">
                    {event.created_at ? new Date(event.created_at).toLocaleString() : ''}
                  </span>
                </div>

                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold   ${
                  event.event_type === 'sold' ? 'bg-emerald-50 text-emerald-600' :
                  event.event_type === 'unsold' ? 'bg-red-50 text-red-600' :
                  event.event_type === 'bid' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'
                }`}>
                  {event.event_type}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Results;
