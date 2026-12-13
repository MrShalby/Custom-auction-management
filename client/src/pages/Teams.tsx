import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { socket } from '../lib/socket';
import { Team, AuctionState, Player } from '../types';
import { TeamCard } from '../components/TeamCard';
import { TeamForm } from '../components/TeamForm';
import { TeamDetailsModal } from '../components/TeamDetailsModal';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  Trophy,
  Plus,
  Search,
  Grid,
  Table,
  BarChart3,
  Wallet,
  Users,
  TrendingUp,
  Award,
  Crown,
  SlidersHorizontal
} from 'lucide-react';

export const Teams: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [auctionState, setAuctionState] = useState<AuctionState | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('purse_desc');
  const [activeTab, setActiveTab] = useState<'grid' | 'table' | 'analytics'>('grid');

  // Detail Modal State
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editTeam, setEditTeam] = useState<Team | null>(null);

  const handleUpdateTeam = async (data: Parameters<typeof api.createTeam>[0]) => {
    if (!editTeam) return;
    await api.updateTeam(editTeam.id, data);
    const refreshed = await api.getTeams();
    setTeams(refreshed);
    if (selectedTeam?.id === editTeam.id) setSelectedTeam(refreshed.find(t => t.id === editTeam.id) ?? null);
  };

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const auctionLive = auctionState?.auction_status === 'active';

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteError('');
    try {
      await api.deleteTeam(target.id);
      setTeams(current => current.filter(team => team.id !== target.id));
      if (selectedTeam?.id === target.id) setSelectedTeam(null);
      api.getTeams().then(setTeams).catch(error => console.error('Could not refresh teams:', error));
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : `Could not delete ${target.name}.`);
    }
  };

  const handleCreateTeam = async (data: Parameters<typeof api.createTeam>[0]) => {
    const team = await api.createTeam(data);
    setTeams(current => [...current.filter(existing => existing.id !== team.id), team]);
    setSearchQuery('');
    setActiveTab('grid');
    api.getTeams().then(setTeams).catch(error => console.error('Could not refresh team squads:', error));
  };

  const fetchInitialData = async () => {
    try {
      const teamsData = await api.getTeams();
      setTeams(teamsData);
      const stateData = await api.getAuctionState();
      setAuctionState(stateData);
    } catch (error) {
      console.error('Error fetching teams dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();

    // Listen to live socket updates
    const handleSocketEvent0 = () => {
      api.getTeams().then(setTeams);
    };
    socket.on('teams:updated', handleSocketEvent0);

    const handleSocketEvent1 = (newState: AuctionState) => {
      setAuctionState(newState);
      api.getTeams().then(setTeams);
    };
    socket.on('auction:state', handleSocketEvent1);

    return () => {
      socket.off('teams:updated', handleSocketEvent0);
      socket.off('auction:state', handleSocketEvent1);
    };
  }, []);

  // Update selected team if teams array changes in real-time
  useEffect(() => {
    if (selectedTeam) {
      const updated = teams.find(t => t.id === selectedTeam.id);
      if (updated) {
        setSelectedTeam(updated);
      }
    }
  }, [teams, selectedTeam]);

  if (loading) {
    return <LoadingState message="Assembling franchise dashboards & statistics..." />;
  }

  // Calculate High-level Summary Metrics
  const totalTeams = teams.length;
  const maxPlayersCount = teams.reduce((acc, t) => acc + t.max_players, 0);
  const totalDraftedPlayers = teams.reduce((acc, t) => acc + (t.players?.length || 0), 0);
  const startingPurseAll = teams.reduce((acc, t) => acc + t.starting_balance, 0);
  const remainingPurseAll = teams.reduce((acc, t) => acc + t.remaining_balance, 0);
  const totalSpentAll = startingPurseAll - remainingPurseAll;

  // Find most expensive buy across the league
  let marqueePlayer: Player | null = null;
  let marqueeTeamName = '';
  teams.forEach(t => {
    t.players?.forEach(p => {
      if (!marqueePlayer || (p.sold_price || 0) > (marqueePlayer.sold_price || 0)) {
        marqueePlayer = p;
        marqueeTeamName = t.name;
      }
    });
  });

  // Filter & Sort Logic
  const filteredTeams = teams.filter(t => {
    const query = searchQuery.toLowerCase();
    const matchesTeamInfo =
      t.name.toLowerCase().includes(query) ||
      t.captain_name.toLowerCase().includes(query) ||
      (t.vice_captain_name || '').toLowerCase().includes(query);
    const matchesPlayers = t.players?.some(p => p.name.toLowerCase().includes(query)) || false;
    return matchesTeamInfo || matchesPlayers;
  });

  const sortedTeams = [...filteredTeams].sort((a, b) => {
    if (sortBy === 'purse_desc') {
      return b.remaining_balance - a.remaining_balance;
    }
    if (sortBy === 'purse_asc') {
      return a.remaining_balance - b.remaining_balance;
    }
    if (sortBy === 'squad_desc') {
      return (b.players?.length || 0) - (a.players?.length || 0);
    }
    if (sortBy === 'squad_asc') {
      return (a.players?.length || 0) - (b.players?.length || 0);
    }
    if (sortBy === 'alpha_asc') {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'avg_spent_desc') {
      const avgA = (a.players?.length || 0) > 0 ? (a.starting_balance - a.remaining_balance) / (a.players?.length || 1) : 0;
      const avgB = (b.players?.length || 0) > 0 ? (b.starting_balance - b.remaining_balance) / (b.players?.length || 1) : 0;
      return avgB - avgA;
    }
    return 0;
  });

  const minBidVal = auctionState?.min_bid || 10000;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">

      {deleteError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
          {deleteError}
          <button onClick={() => setDeleteError('')} className="font-semibold underline">Dismiss</button>
        </div>
      )}
      {auctionLive && teams.length > 0 && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">Teams can't be deleted while the auction is live. Pause the auction to delete a team.</p>
      )}

      {/* Header and Quick Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Franchises</p>
          <h1 className="page-heading mt-2">Teams</h1>
          <p className="page-description">View team budgets, captains, and player squads.</p>
        </div>
        <button type="button" onClick={() => setIsCreateOpen(true)} disabled={!auctionState} className="btn-primary">
          <Plus size={17} /> Create team
        </button>
      </div>

      {totalTeams > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Stat 1: Teams count */}
          <div className="card card-hover p-4 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30">
              <Crown className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <span className="text-xs text-slate-400 font-semibold   block">Registered Clubs</span>
              <span className="text-xl font-semibold text-slate-800 font-heading">{totalTeams}</span>
            </div>
          </div>

          {/* Stat 2: Players Drafted */}
          <div className="card card-hover p-4 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg shadow-violet-500/30">
              <Users className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <span className="text-xs text-slate-400 font-semibold   block">Squad Draft Quota</span>
              <span className="text-xl font-semibold text-slate-800 font-heading">
                {totalDraftedPlayers} / {maxPlayersCount}
              </span>
            </div>
          </div>

          {/* Stat 3: Total Purse Allocation */}
          <div className="card card-hover p-4 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <span className="text-xs text-slate-400 font-semibold   block">Purse Utilized</span>
              <span className="text-xl font-semibold text-slate-800 font-heading">
                {Math.round((totalSpentAll / startingPurseAll) * 100) || 0}%
              </span>
            </div>
          </div>

          {/* Stat 4: Marquee Player */}
          <div className="card card-hover p-4 flex items-center gap-4 col-span-2 md:col-span-1">
            <div className="p-3 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-amber-500/30">
              <Award className="w-5 h-5" />
            </div>
            <div className="space-y-0.5 min-w-0 flex-1">
              <span className="text-xs text-slate-400 font-semibold   block">Marquee Player Buy</span>
              {marqueePlayer ? (
                <div className="truncate">
                  <span className="text-xs font-bold text-slate-800 block truncate" title={`${(marqueePlayer as Player).name} - ${marqueeTeamName}`}>
                    {(marqueePlayer as Player).name}
                  </span>
                  <span className="text-xs text-slate-500 font-mono font-bold block">
                    {(marqueePlayer as Player).sold_price?.toLocaleString()} ({marqueeTeamName})
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-400 italic block">None drafted yet</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toolbar: Search, Sort, Views */}
      {totalTeams > 0 && (
        <div className="card p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
          {/* Search bar */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team, captain, vice-captain, player..."
              className="w-full pl-10 pr-4 py-2.5 input"
            />
          </div>

          {/* Sort & Views controls */}
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            {/* Sort Select */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full sm:w-auto">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent border-none outline-none text-xs font-semibold text-slate-600 cursor-pointer w-full sm:w-auto"
              >
                <option value="purse_desc">Purse: High to Low</option>
                <option value="purse_asc">Purse: Low to High</option>
                <option value="squad_desc">Squad size: Most to Least</option>
                <option value="squad_asc">Squad size: Least to Most</option>
                <option value="avg_spent_desc">Avg Spent per Player</option>
                <option value="alpha_asc">Alphabetical (A-Z)</option>
              </select>
            </div>

            {/* View tab switches */}
            <div className="flex bg-slate-50 border border-slate-200 rounded-xl p-1 w-full sm:w-auto justify-between">
              <button
                onClick={() => setActiveTab('grid')}
                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'grid'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Grid Roster view"
              >
                <Grid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Roster Grid</span>
              </button>

              <button
                onClick={() => setActiveTab('table')}
                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'table'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Leaderboard standings"
              >
                <Table className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Leaderboard</span>
              </button>

              <button
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'analytics'
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Stacked squad analytics"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Analytics</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {teams.length === 0 ? (
        <EmptyState
          title="Create your first team"
          message="Add a team and choose its captain and vice captain from the player pool."
          actionText="Create team"
          onAction={() => setIsCreateOpen(true)}
        />
      ) : sortedTeams.length === 0 ? (
        <div className="text-center card p-10 text-slate-400 italic text-sm">
          No teams match your search filters.
        </div>
      ) : (
        <>
          {/* Tab 1: Grid View */}
          {activeTab === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedTeams.map((team) => (
                <TeamCard
                  key={team.id}
                  team={team}
                  onViewDetails={(t) => setSelectedTeam(t)}
                  onEdit={(t) => setEditTeam(t)}
                  onDelete={auctionLive ? undefined : () => setDeleteTarget(team)}
                  showActions={true}
                  minBid={minBidVal}
                />
              ))}
            </div>
          )}

          {/* Tab 2: Table/Leaderboard View */}
          {activeTab === 'table' && (
            <div className="card overflow-hidden shadow-sm border border-slate-200/60 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500  ">
                      <th className="py-4 px-5 w-16 text-center">Rank</th>
                      <th className="py-4 px-5">Franchise</th>
                      <th className="py-4 px-5">Captain</th>
                      <th className="py-4 px-5 text-center">Squad Size</th>
                      <th className="py-4 px-5 text-right">Remaining Purse</th>
                      <th className="py-4 px-5 text-right">Max Single Bid</th>
                      <th className="py-4 px-5 text-center">Role Balance (BAT / BOWL / AR / WK)</th>
                      <th className="py-4 px-5 text-center no-print">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {sortedTeams.map((team, idx) => {
                      const players = team.players || [];
                      const count = players.length;
                      const spotsRemaining = team.max_players - count;

                      const maxSingleBid = spotsRemaining > 0
                        ? Math.max(0, team.remaining_balance - (spotsRemaining - 1) * minBidVal)
                        : 0;

                      // Filter counts
                      const bat = players.filter(p => p.role.toLowerCase().includes('batsman')).length;
                      const bowl = players.filter(p => p.role.toLowerCase().includes('bowler')).length;
                      const ar = players.filter(p => p.role.toLowerCase().includes('all-rounder') || p.role.toLowerCase().includes('allrounder')).length;
                      const wk = players.filter(p => p.role.toLowerCase().includes('keeper') || p.role.toLowerCase().includes('wicketkeeper')).length;

                      return (
                        <tr key={team.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 px-5 font-semibold text-slate-400 text-center font-mono">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-5 font-bold text-slate-800">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center font-semibold text-xs">
                                {team.name.charAt(0)}
                              </div>
                              <span>{team.name}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-slate-600 font-semibold">
                            <div className="flex items-center gap-1">
                              <Crown className="w-3.5 h-3.5 text-blue-700" />
                              <span>{team.captain_name}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-center font-semibold font-mono text-slate-700">
                            {count} / {team.max_players}
                          </td>
                          <td className="py-3.5 px-5 text-right font-bold font-mono text-slate-900">
                            {team.remaining_balance.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-5 text-right font-semibold font-mono text-primary">
                            {maxSingleBid.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-5 text-center">
                            <div className="flex items-center justify-center gap-1 text-xs font-bold">
                              <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded" title="Batsmen">{bat}</span>
                              <span className="text-slate-300">/</span>
                              <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded" title="Bowlers">{bowl}</span>
                              <span className="text-slate-300">/</span>
                              <span className="px-1.5 py-0.5 bg-slate-100 text-blue-700 rounded" title="All-Rounders">{ar}</span>
                              <span className="text-slate-300">/</span>
                              <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded" title="Wicketkeepers">{wk}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-center no-print">
                            <button
                              onClick={() => setSelectedTeam(team)}
                              className="px-3.5 py-1.5 bg-slate-150 hover:bg-primary/5 hover:text-primary text-slate-600 font-semibold text-xs   rounded-xl transition-all border border-transparent hover:border-primary/10"
                            >
                              Analyze
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Visual Analytics View */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

              {/* Financial Purse Comparison */}
              <div className="card p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-xs font-semibold text-slate-800  ">Franchise Purse Utilizations</h3>
                  <span className="text-xs text-slate-500 font-bold ">Coins Remaining</span>
                </div>

                <div className="space-y-4">
                  {sortedTeams.map(team => {
                    const balancePct = Math.round((team.remaining_balance / team.starting_balance) * 100);
                    return (
                      <div key={team.id} className="space-y-2">
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <span className="text-slate-700 truncate max-w-[200px]">{team.name}</span>
                          <span className="font-mono text-slate-900 font-bold">
                            {team.remaining_balance.toLocaleString()} ({balancePct}%)
                          </span>
                        </div>
                        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              balancePct > 50 ? 'bg-emerald-500' :
                              balancePct > 20 ? 'bg-amber-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${balancePct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Squad Composition Stacked Analytics */}
              <div className="card p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-xs font-semibold text-slate-800  ">Squad Role Balance Analysis</h3>
                  <div className="flex items-center gap-2 text-xs font-semibold ">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-500" /> BAT</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-500" /> BOWL</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-purple-500" /> AR</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-500" /> WK</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-slate-200" /> EMPTY</span>
                  </div>
                </div>

                <div className="space-y-5">
                  {sortedTeams.map(team => {
                    const players = team.players || [];
                    const bat = players.filter((p: Player) => p.role.toLowerCase().includes('batsman')).length;
                    const bowl = players.filter((p: Player) => p.role.toLowerCase().includes('bowler')).length;
                    const ar = players.filter((p: Player) =>
                      p.role.toLowerCase().includes('all-rounder') || p.role.toLowerCase().includes('allrounder')).length;
                    const wk = players.filter((p: Player) =>
                      p.role.toLowerCase().includes('keeper') || p.role.toLowerCase().includes('wicketkeeper')).length;
                    const empty = Math.max(0, team.max_players - players.length);

                    // Compute percentages
                    const batPct = (bat / team.max_players) * 100;
                    const bowlPct = (bowl / team.max_players) * 100;
                    const arPct = (ar / team.max_players) * 100;
                    const wkPct = (wk / team.max_players) * 100;
                    const emptyPct = (empty / team.max_players) * 100;

                    return (
                      <div key={team.id} className="space-y-2">
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <span className="text-slate-700 truncate max-w-[200px]">{team.name}</span>
                          <span className="text-slate-500 font-bold">
                            {players.length} / {team.max_players} players
                          </span>
                        </div>
                        {/* Stacked bar */}
                        <div className="h-4.5 w-full bg-slate-100 rounded-lg overflow-hidden flex shadow-inner">
                          {bat > 0 && (
                            <div
                              className="bg-blue-500 hover:bg-blue-600 transition-colors flex items-center justify-center text-xs font-semibold text-white"
                              style={{ width: `${batPct}%` }}
                              title={`${bat} Batsmen`}
                            >
                              {bat}
                            </div>
                          )}
                          {bowl > 0 && (
                            <div
                              className="bg-emerald-500 hover:bg-emerald-600 transition-colors flex items-center justify-center text-xs font-semibold text-white"
                              style={{ width: `${bowlPct}%` }}
                              title={`${bowl} Bowlers`}
                            >
                              {bowl}
                            </div>
                          )}
                          {ar > 0 && (
                            <div
                              className="bg-purple-500 hover:bg-purple-600 transition-colors flex items-center justify-center text-xs font-semibold text-white"
                              style={{ width: `${arPct}%` }}
                              title={`${ar} All-Rounders`}
                            >
                              {ar}
                            </div>
                          )}
                          {wk > 0 && (
                            <div
                              className="bg-amber-500 hover:bg-amber-600 transition-colors flex items-center justify-center text-xs font-semibold text-slate-900"
                              style={{ width: `${wkPct}%` }}
                              title={`${wk} Wicketkeepers`}
                            >
                              {wk}
                            </div>
                          )}
                          {empty > 0 && (
                            <div
                              className="bg-slate-200 transition-colors flex items-center justify-center text-xs font-semibold text-slate-400"
                              style={{ width: `${emptyPct}%` }}
                              title={`${empty} Spots Open`}
                            >
                              {empty}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}
        </>
      )}

      {/* Details drawer/modal overlay */}
      <TeamForm
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateTeam}
        defaultStartingBalance={auctionState?.starting_balance}
        defaultMaxPlayers={auctionState?.max_players_per_team}
      />
      <TeamForm
        team={editTeam}
        isOpen={editTeam !== null}
        onClose={() => setEditTeam(null)}
        onSubmit={handleUpdateTeam}
      />
      <TeamDetailsModal
        team={selectedTeam}
        isOpen={selectedTeam !== null}
        onClose={() => setSelectedTeam(null)}
        minBid={minBidVal}
      />

      <ConfirmModal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${deleteTarget?.name ?? 'team'}?`}
        message="This permanently deletes the team. Any players it bought go back into the available player pool. This can't be undone."
        confirmText="Delete team"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
};

export default Teams;
