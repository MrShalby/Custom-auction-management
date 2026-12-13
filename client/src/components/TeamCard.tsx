import React from 'react';
import { Team } from '../types';
import { Edit2, Trash2, Wallet, Users, Crown, ArrowRight } from 'lucide-react';
import { Avatar } from './Avatar';
import { teamColors } from '../lib/ui';

interface TeamCardProps {
  team: Team;
  onEdit?: (team: Team) => void;
  onDelete?: (id: number) => void;
  onViewDetails?: (team: Team) => void;
  showActions?: boolean;
  minBid?: number;
}

export const TeamCard: React.FC<TeamCardProps> = ({
  team,
  onEdit,
  onDelete,
  onViewDetails,
  showActions = false,
  minBid = 10000
}) => {
  const players = team.players || [];
  const playersCount = players.length;
  const isComplete = playersCount >= team.max_players;
  const fillPercentage = Math.min((playersCount / team.max_players) * 100, 100);
  const balancePercentage = (team.remaining_balance / team.starting_balance) * 100;
  const accent = { badge: 'bg-slate-100 text-slate-600' };

  // Role details
  const batsmen = players.filter(p => p.role.toLowerCase().includes('batsman')).length;
  const bowlers = players.filter(p => p.role.toLowerCase().includes('bowler')).length;
  const allRounders = players.filter(p => p.role.toLowerCase().includes('all-rounder') || p.role.toLowerCase().includes('allrounder')).length;
  const keepers = players.filter(p => p.role.toLowerCase().includes('keeper') || p.role.toLowerCase().includes('wicketkeeper')).length;

  // Max bid limit calculation
  const spotsRemaining = team.max_players - playersCount;
  const maxSingleBid = spotsRemaining > 0
    ? Math.max(0, team.remaining_balance - (spotsRemaining - 1) * minBid)
    : 0;

  return (
    <div className={`card card-hover rounded-2xl overflow-hidden flex flex-col print:border-slate-300 relative border ${isComplete ? 'border-indigo-200 shadow-sm' : ''}`}>
      {/* Team Header with gradient */}
      <div className={`bg-gradient-to-b from-slate-50 to-white border-b border-slate-100 p-5 text-slate-900 relative overflow-hidden`}>
        <div className="absolute inset-x-0 top-0 h-1" style={{ background: teamColors(team.id).gradient }} />
        <div className="flex justify-between items-start relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Avatar name={team.name} colorKey={team.id} size={40} />
              <h3 className="text-base font-heading font-bold tracking-tight">
                {team.name}
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-xs bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                <Crown className="w-3 h-3 text-amber-600" /> {team.captain_name}
              </span>
              {team.vice_captain_name ? (
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                  VC: {team.vice_captain_name}
                </span>
              ) : onEdit ? (
                <button type="button" onClick={(e) => { e.stopPropagation(); onEdit(team); }}
                  className="no-print text-xs border border-dashed border-blue-300 bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold hover:bg-blue-100">
                  + Assign vice captain
                </button>
              ) : (
                <span className="text-xs border border-dashed border-slate-300 text-slate-500 px-2 py-0.5 rounded-full font-medium">
                  VC: Not assigned
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 no-print">
            {isComplete && (
              <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-semibold border border-emerald-200">
                Squad Full
              </span>
            )}

            {showActions && (
              <>
                {onEdit && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onEdit(team); }}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    title="Edit team"
                    aria-label={`Edit ${team.name}`}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onDelete(team.id); }}
                    className="rounded-lg border border-red-200 bg-white p-2 text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                    title="Delete team"
                    aria-label={`Delete ${team.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Team Metrics */}
      <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-4">
          {/* Balance */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-primary" /> Purse Available
              </span>
              <span className="text-slate-900 font-bold font-mono">
                {team.remaining_balance.toLocaleString()} / {team.starting_balance.toLocaleString()}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  balancePercentage > 50 ? 'bg-emerald-500' :
                  balancePercentage > 20 ? 'bg-amber-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${balancePercentage}%` }}
              />
            </div>
            {spotsRemaining > 0 && (
              <div className="flex justify-between items-center text-xs text-slate-400 font-medium pt-0.5">
                <span>Max Single Bid Allowed:</span>
                <span className="font-bold font-mono text-slate-600">{maxSingleBid.toLocaleString()}</span>
              </div>
            )}
          </div>

          {/* Roster */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-blue-700" /> Squad Roster
              </span>
              <span className="text-slate-900 font-bold">
                {playersCount} / {team.max_players}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${isComplete ? 'bg-indigo-600' : 'bg-blue-600'}`}
                style={{ width: `${fillPercentage}%` }}
              />
            </div>

            {/* Squad Roles composition breakdown */}
            {playersCount > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-dashed border-slate-100">
                {batsmen > 0 && (
                  <span className="text-xs bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded" title="Batsmen">
                    {batsmen} BAT
                  </span>
                )}
                {bowlers > 0 && (
                  <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded" title="Bowlers">
                    {bowlers} BOWL
                  </span>
                )}
                {allRounders > 0 && (
                  <span className="text-xs bg-slate-100 text-blue-700 font-bold px-1.5 py-0.5 rounded" title="All-Rounders">
                    {allRounders} AR
                  </span>
                )}
                {keepers > 0 && (
                  <span className="text-xs bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded" title="Wicketkeepers">
                    {keepers} WK
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Players List or Details Action */}
        <div className="pt-3 border-t border-slate-100 mt-2">
          {onViewDetails ? (
            <button
              onClick={() => onViewDetails(team)}
              className="w-full py-2 bg-slate-50 hover:bg-primary/5 hover:text-primary border border-slate-200/60 hover:border-primary/20 rounded-xl text-xs font-bold   transition-all flex items-center justify-center gap-1 group/btn"
            >
              <span>View squad</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
            </button>
          ) : (
            <>
              <span className="text-xs text-slate-500 font-semibold block mb-2">
                Drafted Players
              </span>
              {playersCount === 0 ? (
                <p className="text-sm text-slate-400 italic py-1">No players drafted yet.</p>
              ) : (
                <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                  {players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-sm bg-slate-50 border border-slate-100 px-3 py-2 rounded-lg hover:border-slate-200 transition-colors"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-slate-800">{p.name}</span>
                        {p.role && p.role !== 'Unspecified' && <span className={`text-xs ml-2 px-1.5 py-0.5 rounded font-medium ${accent.badge}`}>
                          {p.role}
                        </span>}
                      </div>
                      <span className="font-bold text-primary font-mono text-xs">
                        {p.sold_price?.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamCard;
