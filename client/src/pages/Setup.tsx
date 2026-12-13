import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { socket } from '../lib/socket';
import { Team, AuctionState } from '../types';
import { TeamCard } from '../components/TeamCard';
import { TeamForm } from '../components/TeamForm';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingState } from '../components/LoadingState';
import { Save, Plus, Shield, Sliders, Trophy, Wallet, Gavel, Users, CheckCircle2, AlertTriangle, RotateCcw, Info } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';

interface NumberFieldProps { id: string; label: string; value: number; onChange: (value: number) => void; step?: number; min?: number; suffix?: string; help?: string; }
const NumberField: React.FC<NumberFieldProps> = ({ id, label, value, onChange, step, min, suffix, help }) => (
  <div>
    <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-700">{label}</label>
    <div className="relative">
      <input id={id} type="number" value={value} step={step} min={min}
        onChange={(e) => onChange(parseInt(e.target.value) || 0)}
        className={`input h-11 tabular-nums ${suffix ? 'pr-16' : ''}`} />
      {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">{suffix}</span>}
    </div>
    {help && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{help}</p>}
  </div>
);

export const Setup: React.FC = () => {
  const [state, setState] = useState<AuctionState | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  // Settings Form State
  const [leagueName, setLeagueName] = useState('');
  const [startingPurse, setStartingPurse] = useState(500000);
  const [minBid, setMinBid] = useState(10000);
  const [bidIncrement, setBidIncrement] = useState(5000);
  const [maxPlayers, setMaxPlayers] = useState(11);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [deleteTeamId, setDeleteTeamId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchStateAndTeams = async () => {
    try {
      const stateData = await api.getAuctionState();
      const teamsData = await api.getTeams();
      setState(stateData);
      setTeams(teamsData);

      // Populate settings form
      setLeagueName(stateData.league_name);
      setStartingPurse(stateData.starting_balance);
      setMinBid(stateData.min_bid);
      setBidIncrement(stateData.bid_increment);
      setMaxPlayers(stateData.max_players_per_team);
    } catch (error) {
      console.error('Error fetching setup details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStateAndTeams();

    // Socket listeners for real-time updates
    const handleSocketEvent0 = (newState: AuctionState) => {
      setState(newState);
    };
    socket.on('auction:state', handleSocketEvent0);

    const handleSocketEvent1 = () => {
      api.getTeams().then(setTeams);
    };
    socket.on('teams:updated', handleSocketEvent1);

    return () => {
      socket.off('auction:state', handleSocketEvent0);
      socket.off('teams:updated', handleSocketEvent1);
    };
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess(false);

    if (!leagueName.trim()) {
      setSaveError('League name is required');
      return;
    }
    if (startingPurse <= 0 || minBid <= 0 || bidIncrement <= 0 || !Number.isSafeInteger(maxPlayers) || maxPlayers < 2) {
      setSaveError('Amounts must be positive and squad size must be a whole number of at least 2');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateSettings({
        league_name: leagueName.trim(),
        starting_balance: startingPurse,
        min_bid: minBid,
        bid_increment: bidIncrement,
        max_players_per_team: maxPlayers
      });
      setState(res.state);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTeam = () => {
    setSelectedTeam(null);
    setIsFormOpen(true);
  };

  const handleEditTeam = (team: Team) => {
    setSelectedTeam(team);
    setIsFormOpen(true);
  };

  const handleDeleteTeamClick = (id: number) => {
    setDeleteTeamId(id);
  };

  const handleConfirmDeleteTeam = async () => {
    if (deleteTeamId === null) return;
    setDeleteError('');
    try {
      await api.deleteTeam(deleteTeamId);
      setDeleteTeamId(null);
      api.getTeams().then(setTeams).catch(() => undefined);
    } catch (error) {
      console.error('Error deleting team:', error);
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete team.');
    }
  };

  const handleFormSubmit = async (teamData: { name: string; captain_name: string; vice_captain_name: string; starting_balance: number; max_players: number }) => {
    try {
      if (selectedTeam) {
        await api.updateTeam(selectedTeam.id, teamData);
      } else {
        await api.createTeam(teamData);
      }
      api.getTeams().then(setTeams).catch(() => undefined);
    } catch (error: any) {
      console.error('Error saving team:', error);
      throw error;
    }
  };

  if (loading) {
    return <LoadingState message="Loading setup configurations..." />;
  }

  const dirty = !!state && (
    leagueName.trim() !== state.league_name ||
    startingPurse !== state.starting_balance ||
    minBid !== state.min_bid ||
    bidIncrement !== state.bid_increment ||
    maxPlayers !== state.max_players_per_team
  );
  const resetForm = () => {
    if (!state) return;
    setLeagueName(state.league_name);
    setStartingPurse(state.starting_balance);
    setMinBid(state.min_bid);
    setBidIncrement(state.bid_increment);
    setMaxPlayers(state.max_players_per_team);
    setSaveError('');
  };
  const avgPerPlayer = maxPlayers > 0 ? Math.floor(startingPurse / maxPlayers) : 0;
  const auctionRunning = state?.auction_status === 'active' || state?.auction_status === 'paused';

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">League management</p>
          <h1 className="page-heading mt-2">Settings & teams</h1>
          <p className="page-description">Set your auction rules and manage the teams taking part.</p>
        </div>
        <button onClick={handleAddTeam} className="btn-primary"><Plus size={17} /> Add team</button>
      </div>

      {auctionRunning && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">
          <Info size={16} className="shrink-0" /> The auction is in progress. Rule changes apply to the rest of the auction; existing team purses don&apos;t change.
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        {/* Rules & Settings Form */}
        <form onSubmit={handleSaveSettings} className="card overflow-hidden xl:sticky xl:top-0">
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30"><Sliders size={18} /></span>
            <div>
              <h2 className="section-heading">Auction rules</h2>
              <p className="text-xs text-slate-500">Applied to every team in this league.</p>
            </div>
          </div>

          <div className="space-y-6 px-6 py-5">
            {saveError && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {saveError}
              </div>
            )}

            <fieldset className="space-y-4">
              <legend className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400"><Trophy size={13} /> League</legend>
              <div>
                <label htmlFor="league-name" className="mb-2 block text-sm font-medium text-slate-700">League name</label>
                <input id="league-name" type="text" value={leagueName} onChange={(e) => setLeagueName(e.target.value)} className="input h-11" />
              </div>
            </fieldset>

            <fieldset className="space-y-4 border-t border-slate-100 pt-5">
              <legend className="sr-only">Team budget</legend>
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400"><Wallet size={13} /> Team budget</p>
              <div className="grid grid-cols-2 gap-4">
                <NumberField id="starting-purse" label="Starting purse" value={startingPurse} onChange={setStartingPurse} step={50000} suffix="coins" />
                <NumberField id="max-players" label="Squad size" value={maxPlayers} onChange={setMaxPlayers} min={2} suffix="players" />
              </div>
              <p className="text-xs leading-relaxed text-slate-500">Squad size updates all existing teams. Save settings before adding a team.</p>
            </fieldset>

            <fieldset className="space-y-4 border-t border-slate-100 pt-5">
              <legend className="sr-only">Bidding</legend>
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400"><Gavel size={13} /> Bidding</p>
              <div className="grid grid-cols-2 gap-4">
                <NumberField id="min-bid" label="Opening bid" value={minBid} onChange={setMinBid} step={5000} suffix="coins" />
                <NumberField id="bid-increment" label="Bid increment" value={bidIncrement} onChange={setBidIncrement} step={1000} suffix="coins" />
              </div>
            </fieldset>

            {/* Summary */}
            <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              <p>Each team gets <strong className="font-semibold text-slate-900 tabular-nums">{startingPurse.toLocaleString()}</strong> coins for up to <strong className="font-semibold text-slate-900">{maxPlayers}</strong> players — about <strong className="font-semibold text-slate-900 tabular-nums">{avgPerPlayer.toLocaleString()}</strong> per player.</p>
              <p className="mt-1.5">Bidding opens at <strong className="font-semibold text-slate-900 tabular-nums">{minBid.toLocaleString()}</strong> and rises by <strong className="font-semibold text-slate-900 tabular-nums">{bidIncrement.toLocaleString()}</strong>.</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
            <span className="text-xs font-medium" role="status">
              {saveSuccess ? <span className="flex items-center gap-1.5 text-emerald-600"><CheckCircle2 size={15} /> Settings saved</span>
                : dirty ? <span className="flex items-center gap-1.5 text-amber-700"><span className="h-2 w-2 rounded-full bg-amber-500" /> Unsaved changes</span>
                : <span className="text-slate-400">All changes saved</span>}
            </span>
            <div className="flex gap-2">
              {dirty && <button type="button" onClick={resetForm} className="btn-secondary !px-3 !py-2" title="Discard changes"><RotateCcw size={15} /><span className="sr-only">Discard changes</span></button>}
              <button type="submit" disabled={!dirty || saving} className="btn-primary !py-2"><Save size={15} /> {saving ? 'Saving…' : 'Save settings'}</button>
            </div>
          </div>
        </form>

        {/* Team Management */}
        <section className="min-w-0 space-y-4" aria-labelledby="teams-title">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/30"><Shield size={18} /></span>
              <div>
                <h2 id="teams-title" className="section-heading">Teams <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{teams.length}</span></h2>
                <p className="text-xs text-slate-500">Edit a team to change its name or assign a vice captain.</p>
              </div>
            </div>
            <button onClick={handleAddTeam} className="btn-secondary"><Plus size={16} /> Add team</button>
          </div>

          {deleteError && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
              {deleteError}
              <button onClick={() => setDeleteError('')} className="font-semibold underline">Dismiss</button>
            </div>
          )}

          {teams.length === 0 ? (
            <EmptyState title="No teams yet" message="Add the teams taking part in the auction. Each needs a captain; the vice captain can come later."
              icon={<Users />} actionText="Add your first team" onAction={handleAddTeam} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {teams.map((t) => (
                <TeamCard
                  key={t.id}
                  team={t}
                  onEdit={handleEditTeam}
                  onDelete={handleDeleteTeamClick}
                  showActions={true}
                  minBid={state?.min_bid}
                />
              ))}
              <button type="button" onClick={handleAddTeam}
                className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[20px] border-2 border-dashed border-slate-200 text-slate-400 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-600">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100"><Plus size={22} /></span>
                <span className="text-sm font-semibold">Add another team</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      <TeamForm
        isOpen={isFormOpen}
        defaultStartingBalance={state?.starting_balance}
        defaultMaxPlayers={state?.max_players_per_team}
        team={selectedTeam}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmModal
        isOpen={deleteTeamId !== null}
        onClose={() => setDeleteTeamId(null)}
        onConfirm={handleConfirmDeleteTeam}
        title={`Delete ${teams.find(t => t.id === deleteTeamId)?.name ?? 'team'}?`}
        message="This permanently deletes the team. Any players it bought go back into the available player pool. This can't be undone."
        confirmText="Delete team"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
};

export default Setup;
