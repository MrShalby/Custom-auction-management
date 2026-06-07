import React from 'react';
import { Team } from '../types';
import { Edit2, Trash2, Wallet, Users, Crown } from 'lucide-react';

interface TeamCardProps {
  team: Team;
  onEdit?: (team: Team) => void;
  onDelete?: (id: number) => void;
  showActions?: boolean;
}

const TEAM_ACCENTS = [
  { bg: 'from-blue-500 to-blue-600', light: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', badge: 'bg-blue-100 text-blue-700' },
  { bg: 'from-purple-500 to-purple-600', light: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', badge: 'bg-purple-100 text-purple-700' },
  { bg: 'from-emerald-500 to-emerald-600', light: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-700' },
  { bg: 'from-amber-500 to-amber-600', light: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', badge: 'bg-amber-100 text-amber-700' },
  { bg: 'from-rose-500 to-rose-600', light: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', badge: 'bg-rose-100 text-rose-700' },
];

export const TeamCard: React.FC<TeamCardProps> = ({
  team,
  onEdit,
  onDelete,
  showActions = false
}) => {
  const players = team.players || [];
  const playersCount = players.length;
  const fillPercentage = Math.min((playersCount / team.max_players) * 100, 100);
  const balancePercentage = (team.remaining_balance / team.starting_balance) * 100;
  const accent = TEAM_ACCENTS[(team.id - 1) % TEAM_ACCENTS.length];

  return (
    <div className="card card-hover rounded-2xl overflow-hidden flex flex-col print:border-slate-300">
      {/* Team Header with gradient */}
      <div className={`bg-gradient-to-r ${accent.bg} p-5 text-white relative overflow-hidden`}>
        <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
        <div className="flex justify-between items-start relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-sm font-bold backdrop-blur-sm">
                {team.name.charAt(0)}
              </div>
              <h3 className="text-base font-heading font-bold tracking-tight">
                {team.name}
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-[10px] bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                <Crown className="w-3 h-3" /> {team.captain_name}
              </span>
              <span className="text-[10px] bg-white/15 backdrop-blur-sm px-2 py-0.5 rounded-full font-medium">
                VC: {team.vice_captain_name}
              </span>
            </div>
          </div>
          {showActions && (
            <div className="flex items-center gap-1.5 no-print">
              {onEdit && (
                <button
                  onClick={() => onEdit(team)}
                  className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                  title="Edit Team"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(team.id)}
                  className="p-1.5 bg-white/20 hover:bg-red-400/60 rounded-lg transition-colors"
                  title="Delete Team"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Team Metrics */}
      <div className="p-5 space-y-4 flex-1">
        {/* Balance */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-[11px]">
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
        </div>

        {/* Roster */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-slate-500 font-medium flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-amber-500" /> Squad Roster
            </span>
            <span className="text-slate-900 font-bold">
              {playersCount} / {team.max_players}
            </span>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full transition-all duration-700 ease-out"
              style={{ width: `${fillPercentage}%` }}
            />
          </div>
        </div>

        {/* Players List */}
        <div className="pt-3 border-t border-slate-100">
          <span className="text-[11px] text-slate-500 font-semibold block mb-2">
            Drafted Players
          </span>
          {playersCount === 0 ? (
            <p className="text-[12px] text-slate-400 italic py-1">No players drafted yet.</p>
          ) : (
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-[12px] bg-slate-50 border border-slate-100 px-3 py-2 rounded-lg hover:border-slate-200 transition-colors"
                >
                  <div className="truncate pr-2">
                    <span className="font-semibold text-slate-800">{p.name}</span>
                    <span className={`text-[10px] ml-2 px-1.5 py-0.5 rounded font-medium ${accent.badge}`}>
                      {p.role}
                    </span>
                  </div>
                  <span className="font-bold text-primary font-mono text-[11px]">
                    {p.sold_price?.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamCard;
