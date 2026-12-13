import { createPortal } from 'react-dom';
import React, { useEffect, useState } from 'react';
import { Team, Player } from '../types';
import { X, Shield, Users, Wallet, Search, ChevronDown, Check } from 'lucide-react';
import { api } from '../lib/api';

type TeamData = { name: string; captain_name: string; vice_captain_name: string; starting_balance: number; max_players: number };
interface TeamFormProps { defaultStartingBalance?: number; defaultMaxPlayers?: number; team?: Team | null; isOpen: boolean; onClose: () => void; onSubmit: (data: TeamData) => void | Promise<void>; }
interface PlayerPickerProps { id: string; label: string; value: string; players: Player[]; onChange: (name: string) => void; optional?: boolean; hint?: (player: Player) => string | undefined; }
const PlayerPicker: React.FC<PlayerPickerProps> = ({ id, label, value, players, onChange, optional = false, hint }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlight, setHighlight] = useState(0);
  const matches = players.filter(player => `${player.name} ${player.role}`.toLowerCase().includes(query.trim().toLowerCase()));
  const select = (player: Player) => { onChange(player.name); setQuery(''); setOpen(false); };
  return <div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { setOpen(false); setQuery(''); } }}>
    <div className="mb-2 flex items-center justify-between gap-2">
      <label htmlFor={id} className="block text-sm font-medium text-slate-600">{label}{optional && <span className="ml-1.5 text-xs font-normal text-slate-400">(optional)</span>}</label>
      {optional && value && <button type="button" onClick={() => onChange('')} className="text-xs font-semibold text-slate-500 hover:text-red-600">Clear</button>}
    </div>
    <div className={`flex items-center gap-2 h-12 px-3 bg-white border rounded-xl transition ${open ? 'border-blue-600 ring-4 ring-blue-100' : 'border-slate-300'}`}>
      <Search size={17} className="shrink-0 text-slate-400"/>
      <input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={open && matches[highlight] ? `${id}-option-${matches[highlight].id}` : undefined} autoComplete="off" value={open ? query : value} placeholder={value && open ? value : optional ? 'Not assigned — search players' : 'Search players'} className="w-full min-w-0 h-full text-sm text-slate-900 bg-transparent outline-none placeholder:text-slate-400" onFocus={() => { setOpen(true); setQuery(''); setHighlight(0); }} onChange={e => { setQuery(e.target.value); setHighlight(0); setOpen(true); }} onKeyDown={e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHighlight(i => Math.min(i + 1, matches.length - 1)); }
        if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(i => Math.max(i - 1, 0)); }
        if (e.key === 'Enter' && open) { e.preventDefault(); if (matches[highlight]) select(matches[highlight]); }
        if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); setQuery(''); }
      }}/>
      <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}/>
    </div>
    {open && <div className="absolute left-0 right-0 top-full mt-2 z-30 bg-white border border-slate-200 rounded-xl shadow-premium overflow-hidden">
      <div className="px-3 py-2 text-xs font-semibold   text-slate-400 border-b border-slate-100">{matches.length} {matches.length === 1 ? 'player' : 'players'} found</div>
      <ul id={`${id}-list`} role="listbox" className="max-h-56 overflow-y-auto py-1">{matches.length ? matches.map((player, index) => <li key={player.id} id={`${id}-option-${player.id}`} role="option" aria-selected={value === player.name} onMouseDown={e => { e.preventDefault(); select(player); }} onMouseEnter={() => setHighlight(index)} className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer ${index === highlight ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
        <span className="w-9 h-9 shrink-0 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">{player.name.trim().charAt(0).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-800">{player.name}</span>{player.role && player.role !== 'Unspecified' && <span className="block text-xs text-slate-500">{player.role}</span>}</span>{hint?.(player) && <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">{hint(player)}</span>}{value === player.name && <Check size={16} className="text-blue-600"/>}
      </li>) : <li className="px-4 py-5 text-center text-sm text-slate-500">No players found. Try another name.</li>}</ul>
    </div>}
  </div>;
};
export const TeamForm: React.FC<TeamFormProps> = ({ team, isOpen, onClose, onSubmit, defaultStartingBalance = 500000, defaultMaxPlayers = 11 }) => {
  const [name, setName] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [viceCaptainName, setViceCaptainName] = useState('');
  const startingBalance = team?.starting_balance ?? defaultStartingBalance;
  const maxPlayers = team?.max_players ?? defaultMaxPlayers;
  const [error, setError] = useState('');
  const [playersList, setPlayersList] = useState<Player[]>([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!isOpen) return;
    setName(team?.name || ''); setCaptainName(team?.captain_name || ''); setViceCaptainName(team?.vice_captain_name || '');
    setError('');
    api.getPlayers().then(setPlayersList).catch(() => setError('Could not load players. Please try again.'));
  }, [team, isOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, saving, onClose]);
  if (!isOpen) return null;
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !captainName) return setError('Enter a team name and choose a captain.');
    const isKnownPlayer = (value: string, previous?: string) => playersList.some(p => p.name === value) || (!!team && value === previous);
    if (!isKnownPlayer(captainName, team?.captain_name)) return setError('Choose a captain from the player list.');
    if (viceCaptainName && !isKnownPlayer(viceCaptainName, team?.vice_captain_name)) return setError('Choose a vice captain from the player list.');
    if (viceCaptainName && captainName === viceCaptainName) return setError('Choose different players for captain and vice captain.');
    if (startingBalance <= 0 || maxPlayers < (viceCaptainName ? 2 : 1)) return setError('Enter a valid purse and squad size.');
    setSaving(true); setError('');
    try { await onSubmit({ name: name.trim(), captain_name: captainName, vice_captain_name: viceCaptainName, starting_balance: startingBalance, max_players: maxPlayers }); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save the team. Please try again.'); }
    finally { setSaving(false); }
  };
  const field = 'input h-12 px-4';
  const leaderPool = playersList.filter(p => p.status === 'available' || p.name === team?.captain_name || p.name === team?.vice_captain_name);
  return createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/60 backdrop-blur-sm p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
    {/* Dialog content is short enough to fit without scrolling; only very small screens scroll. */}
    <div role="dialog" aria-modal="true" aria-labelledby="team-form-title" className="w-full max-w-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-h-none sm:overflow-visible bg-white rounded-3xl shadow-premium animate-scale-in">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><Shield size={20}/></span>
          <div>
            <h2 id="team-form-title" className="text-xl font-bold tracking-tight text-slate-900">{team ? 'Edit team' : 'Create a team'}</h2>
            <p className="text-xs text-slate-500">{team ? 'Update the name or leadership.' : 'Name the team and pick a captain. Vice captain can be added later.'}</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={20}/></button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
        {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        <div><label htmlFor="team-name" className="mb-2 block text-sm font-medium text-slate-600">Team name</label><input id="team-name" autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Royal Strikers" className={field}/></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <PlayerPicker id="team-captain" label="Captain" value={captainName} players={leaderPool} onChange={setCaptainName}/>
          <PlayerPicker id="team-vice" label="Vice captain" optional value={viceCaptainName}
            players={playersList.filter(p => p.name !== captainName && (p.status === 'available' || p.name === team?.vice_captain_name || (!!team && p.sold_to_team_id === team.id)))}
            hint={p => (team && p.sold_to_team_id === team.id ? 'In squad' : p.status === 'available' ? 'Available' : undefined)}
            onChange={setViceCaptainName}/>
        </div>
        {team && <p className="text-xs text-slate-500">Vice captain can be a player already in this squad, or an available player assigned directly.</p>}
        {playersList.length === 0 && <p className="text-sm text-amber-700">Add players to the pool before selecting team leadership.</p>}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Wallet size={14} className="text-slate-400"/>Purse <strong className="font-semibold text-slate-800">{startingBalance.toLocaleString()}</strong></span>
            <span className="inline-flex items-center gap-1.5"><Users size={14} className="text-slate-400"/>Squad <strong className="font-semibold text-slate-800">{maxPlayers} players</strong></span>
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving…' : team ? 'Save changes' : 'Create team'}</button>
          </div>
        </div>
      </form>
    </div>
  </div>, document.body);
};
export default TeamForm;
