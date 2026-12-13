import React from 'react';
import { Player } from '../types';
import { Edit2, Trash2 } from 'lucide-react';
import { Avatar } from './Avatar';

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
  player, onEdit, onDelete, showActions = false,
  isSelectionMode = false, selected = false, onToggleSelect
}) => (
  <article className={`card card-hover relative flex flex-col p-5 ${selected ? '!border-blue-500 ring-4 ring-blue-500/15' : ''}`}>
    <div className="flex items-start justify-between gap-3">
      <Avatar name={player.name} imageUrl={player.image_url} colorKey={player.name} size={52} rounded="full" />
      {isSelectionMode
        ? <input type="checkbox" checked={selected} onChange={() => onToggleSelect?.(player.id)} aria-label={`Select ${player.name}`} className="h-5 w-5" />
        : <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${player.status === 'sold' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : player.status === 'unsold' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-blue-200 bg-blue-50 text-blue-700'}`}>{player.status === 'available' ? 'Available' : player.status === 'sold' ? 'Sold' : 'Unsold'}</span>}
    </div>
    <h3 className="mt-4 break-words font-heading text-base font-semibold leading-snug text-slate-900">{player.name}</h3>
    {player.role && player.role !== 'Unspecified' && <p className="mt-1 text-xs text-slate-500">{player.role}</p>}
    {player.notes && <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">{player.notes}</p>}
    {player.team_name && <p className="mt-3 text-sm text-slate-600">{player.team_name}</p>}
    <div className="mt-auto pt-5">
      <div className="flex items-end justify-between gap-2 border-t border-slate-100 pt-4">
        <div><p className="text-xs text-slate-500">{player.status === 'sold' ? 'Sold for' : 'Base price'}</p><p className="auction-amount mt-1 text-xl font-bold tabular-nums text-slate-900">{(player.status === 'sold' ? (player.sold_price ?? 0) : player.base_price).toLocaleString()} <span className="text-xs font-normal text-slate-500">coins</span></p></div>
        {showActions && <div className="flex gap-1">
          {onEdit && <button onClick={() => onEdit(player)} aria-label={`Edit ${player.name}`} className="rounded-lg p-2.5 text-slate-400 hover:bg-slate-100 hover:text-blue-700"><Edit2 size={15} /></button>}
          {onDelete && <button onClick={() => onDelete(player.id)} aria-label={`Delete ${player.name}`} className="rounded-lg p-2.5 text-slate-400 hover:bg-red-50 hover:text-red-700"><Trash2 size={15} /></button>}
        </div>}
      </div>
    </div>
  </article>
);
export default PlayerCard;
