import React, { useState } from 'react';
import { ArrowLeftRight, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import { Player, Team } from '../types';

interface SquadChangesProps { teams: Team[]; unsoldPlayers: Player[]; onChanged: () => Promise<void>; }

const isLeader = (team: Team, player: Player) => [team.captain_name, team.vice_captain_name].includes(player.name);

export const SquadChanges: React.FC<SquadChangesProps> = ({ teams, unsoldPlayers, onChanged }) => {
  const [playerId, setPlayerId] = useState('');
  const [target, setTarget] = useState('');
  const [firstId, setFirstId] = useState('');
  const [secondId, setSecondId] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const squads = teams.map(team => ({ team, players: (team.players ?? []).filter(player => !isLeader(team, player)) }));
  const teamOf = (id: string) => squads.find(squad => squad.players.some(player => String(player.id) === id));
  const source = teamOf(playerId);
  const given = source?.players.find(player => String(player.id) === playerId)?.sold_price === 0;
  const firstTeam = teamOf(firstId)?.team;

  const run = async (action: () => Promise<{ message: string }>) => {
    setSaving(true);
    setNotice(null);
    try {
      const { message } = await action();
      setPlayerId(''); setTarget(''); setFirstId(''); setSecondId('');
      setNotice({ ok: true, text: message });
      await onChanged();
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Could not update the squads.' });
    } finally { setSaving(false); }
  };

  const squadOptions = (excludedTeamId?: number) => squads
    .filter(({ team, players }) => team.id !== excludedTeamId && players.length > 0)
    .map(({ team, players }) => (
      <optgroup key={team.id} label={team.name}>
        {players.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}
      </optgroup>
    ));

  return (
    <section className="no-print card space-y-5 p-6" aria-labelledby="squad-changes-title">
      <div>
        <h3 id="squad-changes-title" className="section-heading">Squad changes</h3>
        <p className="mt-1 text-sm text-slate-500">Coins are not checked or changed. Squad limits still apply, and captains and vice captains can't be moved.</p>
      </div>
      {notice && <p role={notice.ok ? 'status' : 'alert'} className={`rounded-xl border p-3 text-sm ${notice.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>{notice.text}</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <form className="space-y-3" onSubmit={event => { event.preventDefault(); void run(() => api.movePlayer(Number(playerId), target === 'unsold' ? null : Number(target))); }}>
          <h4 className="text-sm font-semibold text-slate-800">Give or move a player</h4>
          <select aria-label="Player to give or move" required className="input" value={playerId} disabled={saving} onChange={event => { setPlayerId(event.target.value); setTarget(''); }}>
            <option value="">Choose a player</option>
            {unsoldPlayers.length > 0 && <optgroup label="Unsold">{unsoldPlayers.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}</optgroup>}
            {squadOptions()}
          </select>
          <select aria-label="New team" required className="input" value={target} disabled={saving || !playerId} onChange={event => setTarget(event.target.value)}>
            <option value="">Choose a team</option>
            {teams.filter(team => team.id !== source?.team.id).map(team => {
              const count = team.players?.length ?? 0;
              const full = count >= team.max_players;
              return <option key={team.id} value={team.id} disabled={full}>{team.name} ({count}/{team.max_players}{full ? ', full' : ''})</option>;
            })}
            {given && <option value="unsold">Return to unsold list</option>}
          </select>
          <button type="submit" disabled={saving || !playerId || !target} className="btn-primary"><UserPlus size={16} /> Save change</button>
        </form>
        <form className="space-y-3" onSubmit={event => { event.preventDefault(); void run(() => api.swapPlayers(Number(firstId), Number(secondId))); }}>
          <h4 className="text-sm font-semibold text-slate-800">Swap two players</h4>
          <select aria-label="First player to swap" required className="input" value={firstId} disabled={saving} onChange={event => { setFirstId(event.target.value); setSecondId(''); }}>
            <option value="">Choose the first player</option>
            {squadOptions()}
          </select>
          <select aria-label="Second player to swap" required className="input" value={secondId} disabled={saving || !firstId} onChange={event => setSecondId(event.target.value)}>
            <option value="">Choose a player from another team</option>
            {squadOptions(firstTeam?.id)}
          </select>
          <button type="submit" disabled={saving || !firstId || !secondId} className="btn-primary"><ArrowLeftRight size={16} /> Swap players</button>
        </form>
      </div>
    </section>
  );
};
