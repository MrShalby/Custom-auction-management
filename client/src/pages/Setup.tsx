import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { socket } from '../lib/socket';
import { Team, AuctionState } from '../types';
import { TeamCard } from '../components/TeamCard';
import { TeamForm } from '../components/TeamForm';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingState } from '../components/LoadingState';
import { Save, Plus, ShieldAlert, Sliders } from 'lucide-react';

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
    socket.on('auction:state', (newState: AuctionState) => {
      setState(newState);
      setLeagueName(newState.league_name);
      setStartingPurse(newState.starting_balance);
      setMinBid(newState.min_bid);
      setBidIncrement(newState.bid_increment);
      setMaxPlayers(newState.max_players_per_team);
    });

    socket.on('teams:updated', () => {
      api.getTeams().then(setTeams);
    });

    return () => {
      socket.off('auction:state');
      socket.off('teams:updated');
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
    if (startingPurse <= 0 || minBid <= 0 || bidIncrement <= 0 || maxPlayers <= 0) {
      setSaveError('All numeric limits must be greater than 0');
      return;
    }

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
    try {
      await api.deleteTeam(deleteTeamId);
      setDeleteTeamId(null);
    } catch (error) {
      console.error('Error deleting team:', error);
      alert('Failed to delete team.');
    }
  };

  const handleFormSubmit = async (teamData: { name: string; captain_name: string; vice_captain_name: string; starting_balance: number; max_players: number }) => {
    try {
      if (selectedTeam) {
        await api.updateTeam(selectedTeam.id, teamData);
      } else {
        await api.createTeam(teamData);
      }
    } catch (error: any) {
      console.error('Error saving team:', error);
      alert(error.message || 'Failed to save team.');
    }
  };

  if (loading) {
    return <LoadingState message="Loading setup configurations..." />;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Auction Settings & Studio</h2>
        <p className="text-xs text-slate-500">Configure parameters, registration limits, and manage participating teams.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Rules & Settings Form */}
        <div className="lg:col-span-1 card p-6 border border-slate-200/50">
          <div className="flex items-center gap-2 pb-3.5 border-b border-slate-100 mb-5">
            <Sliders className="w-4.5 h-4.5 text-primary" />
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">League Parameters</h3>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            {saveError && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs font-semibold text-red-500">
                {saveError}
              </div>
            )}
            {saveSuccess && (
              <div className="p-3 bg-green-50 border border-green-100 rounded-xl text-xs font-semibold text-green-600">
                Settings saved successfully!
              </div>
            )}

            {/* League Name */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-405 uppercase tracking-widest block">League Title</label>
              <input
                type="text"
                value={leagueName}
                onChange={(e) => setLeagueName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 outline-none transition-all"
              />
            </div>

            {/* Starting Balance */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-405 uppercase tracking-widest block">Starting Purse (Coins)</label>
              <input
                type="number"
                value={startingPurse}
                onChange={(e) => setStartingPurse(parseInt(e.target.value) || 0)}
                step="50000"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 font-mono outline-none transition-all"
              />
            </div>

            {/* Base Bid / Min Bid */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-405 uppercase tracking-widest block">Opening Base Bid (Coins)</label>
              <input
                type="number"
                value={minBid}
                onChange={(e) => setMinBid(parseInt(e.target.value) || 0)}
                step="5000"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 font-mono outline-none transition-all"
              />
            </div>

            {/* Bid Increment */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-405 uppercase tracking-widest block">Bid Increment (Coins)</label>
              <input
                type="number"
                value={bidIncrement}
                onChange={(e) => setBidIncrement(parseInt(e.target.value) || 0)}
                step="1000"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 font-mono outline-none transition-all"
              />
            </div>

            {/* Squad Cap */}
            <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-405 uppercase tracking-widest block">Max Players Per Team</label>
              <input
                type="number"
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(parseInt(e.target.value) || 0)}
                min="2"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 font-mono outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 btn-gradient-blue text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 shadow-md mt-6"
            >
              <Save className="w-4 h-4" />
              Save Configuration
            </button>
          </form>
        </div>

        {/* Team Management */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4.5 h-4.5 text-primary" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">Registered Franchises ({teams.length})</h3>
            </div>
            <button
              onClick={handleAddTeam}
              className="px-4 py-2 bg-slate-100 hover:bg-primary hover:text-white text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center gap-1.5 border border-slate-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Register Team</span>
            </button>
          </div>

          {teams.length === 0 ? (
            <div className="p-8 text-center card italic text-slate-400 text-sm">
              No franchises registered. Use the button above to register or seed mock teams.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {teams.map((t) => (
                <TeamCard
                  key={t.id}
                  team={t}
                  onEdit={handleEditTeam}
                  onDelete={handleDeleteTeamClick}
                  showActions={true}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <TeamForm
        isOpen={isFormOpen}
        team={selectedTeam}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmModal
        isOpen={deleteTeamId !== null}
        onClose={() => setDeleteTeamId(null)}
        onConfirm={handleConfirmDeleteTeam}
        title="Delete Franchise"
        message="Are you sure you want to delete this team? Any players purchased by this team will be automatically released back into the available player pool."
        confirmText="Release & Delete"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
};

export default Setup;
