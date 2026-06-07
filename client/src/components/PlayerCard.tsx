import React from 'react';
import { Player } from '../types';
import { Edit2, Trash2 } from 'lucide-react';

interface PlayerCardProps {
  player: Player;
  onEdit?: (player: Player) => void;
  onDelete?: (id: number) => void;
  showActions?: boolean;
  isSelectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: number) => void;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({
  player,
  onEdit,
  onDelete,
  showActions = false,
  isSelectionMode = false,
  selected = false,
  onToggleSelect
}) => {
  const getRoleBadge = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'batsman':
        return { classes: 'bg-blue-100 text-blue-700 border-blue-200', label: 'BAT' };
      case 'bowler':
        return { classes: 'bg-red-100 text-red-700 border-red-200', label: 'BOWL' };
      case 'all-rounder':
        return { classes: 'bg-amber-100 text-amber-700 border-amber-200', label: 'AR' };
      case 'wicketkeeper':
        return { classes: 'bg-emerald-100 text-emerald-700 border-emerald-200', label: 'WK' };
      default:
        return { classes: 'bg-slate-100 text-slate-600 border-slate-200', label: role };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sold':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'unsold':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-blue-100 text-primary border-blue-200';
    }
  };

  const getAccentBorder = (status: string) => {
    if (status === 'sold') return 'border-t-emerald-500';
    if (status === 'unsold') return 'border-t-red-500';
    return 'border-t-primary';
  };

  const roleBadge = getRoleBadge(player.role);

  return (
    <div 
      onClick={() => isSelectionMode && onToggleSelect && onToggleSelect(player.id)}
      className={`card card-hover rounded-2xl overflow-hidden flex flex-col group border-t-[3px] transition-all duration-200 cursor-pointer ${
        isSelectionMode && selected
          ? 'border-primary shadow-[0_0_15px_rgba(37,99,235,0.15)] ring-2 ring-primary/40'
          : getAccentBorder(player.status)
      }`}
    >
      {/* Profile Area */}
      <div className="relative h-40 bg-gradient-to-b from-slate-50 to-white flex items-center justify-center p-4">
        {/* Selection Checkbox */}
        {isSelectionMode && (
          <div className="absolute top-3 left-3 z-10 flex items-center">
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect && onToggleSelect(player.id)}
              className="w-4 h-4 rounded border-slate-350 text-primary focus:ring-primary cursor-pointer accent-blue-600"
            />
          </div>
        )}

        {/* Avatar */}
        <div className="w-20 h-20 rounded-2xl bg-white border-2 border-slate-100 flex items-center justify-center overflow-hidden shadow-md group-hover:scale-105 group-hover:shadow-lg transition-all duration-300">
          <img
            src={player.image_url}
            alt={player.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(player.name)}`;
            }}
          />
        </div>

        {/* Role Badge */}
        <span className={`absolute ${isSelectionMode ? 'top-3 right-3' : 'top-3 left-3'} border px-2 py-0.5 rounded-lg text-[10px] font-bold ${roleBadge.classes}`}>
          {player.role}
        </span>

        {/* Status Badge */}
        {!isSelectionMode && (
          <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
            <span className={`border px-2 py-0.5 rounded-lg text-[10px] font-bold capitalize ${getStatusBadge(player.status)}`}>
              {player.status}
            </span>
            {player.status === 'sold' && player.team_name && (
              <span className="text-[10px] text-emerald-600 font-semibold truncate max-w-[90px]">
                {player.team_name}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1">
          <h4 className="text-[13px] font-bold text-slate-800 tracking-tight truncate group-hover:text-primary transition-colors">
            {player.name}
          </h4>
          {player.notes ? (
            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed" title={player.notes}>
              {player.notes}
            </p>
          ) : (
            <p className="text-[11px] text-slate-400 italic">No description</p>
          )}
        </div>

        {/* Price & Actions */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-medium block">
              {player.status === 'sold' ? 'Sold Price' : 'Base Price'}
            </span>
            <div className="text-[15px] font-bold text-primary font-mono">
              ₹{(player.status === 'sold' ? (player.sold_price || player.base_price) : player.base_price).toLocaleString()}
            </div>
          </div>

          {showActions && (
            <div className="flex items-center gap-1 no-print">
              {onEdit && (
                <button
                  onClick={() => onEdit(player)}
                  className="p-2 text-slate-400 hover:text-primary hover:bg-blue-50 rounded-lg transition-all"
                  title="Edit"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(player.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlayerCard;
