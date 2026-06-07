import React, { useEffect, useState } from 'react';
import { Team, Player } from '../types';
import { X } from 'lucide-react';
import { api } from '../lib/api';

interface TeamFormProps {
  team?: Team | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (teamData: { name: string; captain_name: string; vice_captain_name: string; starting_balance: number; max_players: number }) => void;
}

export const TeamForm: React.FC<TeamFormProps> = ({
  team,
  isOpen,
  onClose,
  onSubmit
}) => {
  const [name, setName] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [viceCaptainName, setViceCaptainName] = useState('');
  const [startingBalance, setStartingBalance] = useState(500000);
  const [maxPlayers, setMaxPlayers] = useState(11);
  const [error, setError] = useState('');
  const [playersList, setPlayersList] = useState<Player[]>([]);

  useEffect(() => {
    if (isOpen) {
      api.getPlayers()
        .then((data) => {
          setPlayersList(data);
        })
        .catch((err) => {
          console.error('Error fetching players list for dropdown:', err);
        });
    }
  }, [isOpen]);

  useEffect(() => {
    if (team) {
      setName(team.name);
      setCaptainName(team.captain_name);
      setViceCaptainName(team.vice_captain_name);
      setStartingBalance(team.starting_balance);
      setMaxPlayers(team.max_players);
    } else {
      setName('');
      setCaptainName('');
      setViceCaptainName('');
      setStartingBalance(500000);
      setMaxPlayers(11);
    }
    setError('');
  }, [team, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Team name is required');
      return;
    }
    if (!captainName.trim()) {
      setError('Captain name is required');
      return;
    }
    if (!viceCaptainName.trim()) {
      setError('Vice captain name is required');
      return;
    }
    if (startingBalance <= 0) {
      setError('Starting balance must be greater than 0');
      return;
    }
    if (maxPlayers <= 0) {
      setError('Max players must be greater than 0');
      return;
    }

    onSubmit({
      name: name.trim(),
      captain_name: captainName.trim(),
      vice_captain_name: viceCaptainName.trim(),
      starting_balance: startingBalance,
      max_players: maxPlayers
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-premium flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
            {team ? 'Edit Franchise Profile' : 'Register Franchise'}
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
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Franchise Title *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Royal Strikers"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none transition-all"
            />
          </div>

          {/* Captain */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Captain Name *</label>
            <select
              value={captainName}
              onChange={(e) => setCaptainName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 outline-none transition-all"
            >
              <option value="">-- Select Captain --</option>
              {captainName && !playersList.some(p => p.name === captainName) && (
                <option value={captainName}>{captainName}</option>
              )}
              {playersList.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} ({p.role})
                </option>
              ))}
            </select>
          </div>

          {/* Vice Captain */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Vice Captain Name *</label>
            <select
              value={viceCaptainName}
              onChange={(e) => setViceCaptainName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 outline-none transition-all"
            >
              <option value="">-- Select Vice Captain --</option>
              {viceCaptainName && !playersList.some(p => p.name === viceCaptainName) && (
                <option value={viceCaptainName}>{viceCaptainName}</option>
              )}
              {playersList.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name} ({p.role})
                </option>
              ))}
            </select>
          </div>

          {/* Starting Balance */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Starting Purse Cap (Coins) *</label>
            <input
              type="number"
              value={startingBalance}
              onChange={(e) => setStartingBalance(parseInt(e.target.value) || 0)}
              step="50000"
              min="50000"
              placeholder="e.g. 500000"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 font-mono outline-none transition-all"
            />
          </div>

          {/* Max Players */}
          <div className="space-y-1">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Squad Capacity Limit *</label>
            <input
              type="number"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(parseInt(e.target.value) || 0)}
              min="2"
              placeholder="e.g. 11"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 font-mono outline-none transition-all"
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
              {team ? 'Save Changes' : 'Create Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TeamForm;
