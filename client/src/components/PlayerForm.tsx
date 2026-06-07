import React, { useEffect, useState } from 'react';
import { Player } from '../types';
import { X } from 'lucide-react';

interface PlayerFormProps {
  player?: Player | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (playerData: { name: string; role: string; base_price: number; image_url?: string; notes?: string }) => void;
}

export const PlayerForm: React.FC<PlayerFormProps> = ({
  player,
  isOpen,
  onClose,
  onSubmit
}) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('Batsman');
  const [basePrice, setBasePrice] = useState(10000);
  const [imageUrl, setImageUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (player) {
      setName(player.name);
      setRole(player.role);
      setBasePrice(player.base_price);
      setImageUrl(player.image_url);
      setNotes(player.notes);
    } else {
      setName('');
      setRole('Batsman');
      setBasePrice(10000);
      setImageUrl('');
      setNotes('');
    }
    setError('');
  }, [player, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Player name is required');
      return;
    }
    if (basePrice <= 0) {
      setError('Base price must be greater than 0');
      return;
    }

    onSubmit({
      name: name.trim(),
      role,
      base_price: basePrice,
      image_url: imageUrl.trim() || undefined,
      notes: notes.trim()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-premium flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
            {player ? 'Edit Candidate Profile' : 'Register Candidate'}
          </h3>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-100 rounded-xl text-xs font-semibold text-red-500">
              {error}
            </div>
          )}

          {/* Name */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Player Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Virat Sharma"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none transition-all"
            />
          </div>

          {/* Role */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Role Assignment *</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 outline-none transition-all"
            >
              <option value="Batsman">Batsman</option>
              <option value="Bowler">Bowler</option>
              <option value="All-rounder">All-rounder</option>
              <option value="Wicketkeeper">Wicketkeeper</option>
            </select>
          </div>

          {/* Base Price */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Opening Base Bid (Coins) *</label>
            <input
              type="number"
              value={basePrice}
              onChange={(e) => setBasePrice(parseInt(e.target.value) || 0)}
              step="5000"
              min="5000"
              placeholder="e.g. 10000"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 font-mono outline-none transition-all"
            />
          </div>

          {/* Image URL */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Custom Photo URL (Optional)</label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Leave blank to auto-generate avatar"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none transition-all"
            />
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Scouting Report / Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Middle-order anchor, power hitter, excellent deep-fielder."
              rows={3}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none resize-none transition-all"
            />
          </div>

          {/* Actions */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 btn-gradient-blue text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md hover:shadow-lg transition-all duration-200"
            >
              {player ? 'Save Changes' : 'Draft Player'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PlayerForm;
