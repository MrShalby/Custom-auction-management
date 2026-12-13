import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { socket } from '../lib/socket';
import { Player, AuctionState } from '../types';
import { PlayerCard } from '../components/PlayerCard';
import { PlayerForm } from '../components/PlayerForm';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { Plus, Search, Filter, Users, ClipboardPaste } from 'lucide-react';
import { BulkPlayerImport } from '../components/BulkPlayerImport';

export const Players: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [auctionStatus, setAuctionStatus] = useState<string>('not_started');
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'sold' | 'unsold'>('all');

  // Multi-Selection State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<Set<number>>(new Set());
  const [bulkBasePrice, setBulkBasePrice] = useState('');

  // Modals State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [deletePlayerId, setDeletePlayerId] = useState<number | null>(null);

  const fetchInitialData = async () => {
    try {
      const data = await api.getPlayers();
      setPlayers(data);
      const state = await api.getAuctionState();
      setAuctionStatus(state.auction_status);
    } catch (error) {
      console.error('Error fetching initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();

    // Socket updates
    const handleSocketEvent0 = () => {
      api.getPlayers().then(setPlayers);
    };
    socket.on('players:updated', handleSocketEvent0);

    const handleSocketEvent1 = (newState: AuctionState) => {
      setAuctionStatus(newState.auction_status);
    };
    socket.on('auction:state', handleSocketEvent1);

    return () => {
      socket.off('players:updated', handleSocketEvent0);
      socket.off('auction:state', handleSocketEvent1);
    };
  }, []);

  const handleToggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedPlayerIds(new Set());
    setBulkBasePrice('');
  };

  const handleTogglePlayerSelect = (id: number) => {
    setSelectedPlayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Filter players logic
  const filteredPlayers = players.filter((player) => {
    const matchesSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          player.role.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || player.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleSelectAllFiltered = () => {
    setSelectedPlayerIds(new Set(filteredPlayers.map((p) => p.id)));
  };

  const handleDeselectAll = () => {
    setSelectedPlayerIds(new Set());
  };

  const handleBulkBasePriceSubmit = async () => {
    const priceNum = parseInt(bulkBasePrice);
    if (isNaN(priceNum) || priceNum < 0) {
      alert('Please enter a valid base price >= 0');
      return;
    }
    if (selectedPlayerIds.size === 0) {
      alert('Please select at least one player');
      return;
    }

    try {
      setLoading(true);
      await api.bulkUpdatePlayersBasePrice(Array.from(selectedPlayerIds), priceNum);
      setIsSelectionMode(false);
      setSelectedPlayerIds(new Set());
      setBulkBasePrice('');
    } catch (error: any) {
      console.error('Error batch updating base prices:', error);
      alert(error.message || 'Failed to update base prices.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlayer = () => {
    setSelectedPlayer(null);
    setIsFormOpen(true);
  };

  const handleEditPlayer = (player: Player) => {
    setSelectedPlayer(player);
    setIsFormOpen(true);
  };

  const handleDeletePlayerClick = (id: number) => {
    setDeletePlayerId(id);
  };

  const handleConfirmDeletePlayer = async () => {
    if (deletePlayerId === null) return;
    try {
      await api.deletePlayer(deletePlayerId);
      setDeletePlayerId(null);
    } catch (error) {
      console.error('Error deleting player:', error);
      alert('Failed to delete player.');
    }
  };

  const handleFormSubmit = async (playerData: { name: string; role: string; base_price: number; image_url?: string; notes?: string }) => {
    try {
      if (selectedPlayer) {
        await api.updatePlayer(selectedPlayer.id, playerData);
      } else {
        await api.createPlayer(playerData);
      }
    } catch (error: any) {
      console.error('Error saving player:', error);
      alert(error.message || 'Failed to save player.');
    }
  };

  const handleBulkImport = async (rows: { name: string; role: string; base_price: number }[]) => {
    const failures: string[] = [];
    for (const row of rows) {
      try {
        await api.createPlayer(row);
      } catch (err) {
        failures.push(`${row.name}: ${err instanceof Error ? err.message : 'failed'}`);
      }
    }
    await api.getPlayers().then(setPlayers);
    if (failures.length > 0) {
      throw new Error(`Some players could not be added:\n${failures.slice(0, 5).join('\n')}${failures.length > 5 ? `\n…+${failures.length - 5} more` : ''}`);
    }
  };

  if (loading) {
    return <LoadingState message="Loading player pool registries..." />;
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Player pool</p>
          <h1 className="page-heading mt-2">Players</h1>
          <p className="page-description">Manage your player pool and base prices.</p>
        </div>
        <div className="flex items-center gap-3">
          {auctionStatus !== 'active' && (
            <button
              onClick={handleToggleSelectionMode}
              className={`px-5 py-2.5 text-xs   flex items-center gap-1.5 font-bold rounded-xl border transition-all ${
                isSelectionMode
                  ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-primary hover:text-primary'
              }`}
            >
              {isSelectionMode ? 'Cancel Bulk Edit' : 'Edit base prices'}
            </button>
          )}
          {!isSelectionMode && (
            <>
              <button
                type="button"
                onClick={() => setIsBulkImportOpen(true)}
                className="btn-secondary px-5 py-2.5 text-xs flex items-center gap-1.5"
              >
                <ClipboardPaste className="w-4 h-4" />
                <span>Paste list</span>
              </button>
              <button
                onClick={handleAddPlayer}
                className="btn-gradient-blue px-5 py-2.5 text-xs   flex items-center gap-1.5"
              >
                <Plus className="w-4.5 h-4.5" />
                <span>Add player</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bulk Price Update Banner */}
      {isSelectionMode && (
        <div className="card p-5 bg-blue-50/50 border-blue-200/60 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between animate-in slide-in-from-top-4 duration-350">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-xs text-slate-800  ">Edit base prices Tool</h4>
              <p className="text-xs text-slate-500 font-bold  mt-0.5">
                Selected: <span className="text-primary font-semibold font-mono">{selectedPlayerIds.size}</span> / {filteredPlayers.length} filtered players
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            <button
              onClick={handleSelectAllFiltered}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold   text-slate-600  transition-all"
            >
              Select All Filtered
            </button>
            <button
              onClick={handleDeselectAll}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold   text-slate-600  transition-all"
            >
              Deselect All
            </button>

            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl pl-3 pr-2 py-1.5 h-[38px]">
              <span className="text-xs text-slate-400 font-bold  ">Base Price:</span>
              <input
                type="number"
                placeholder="e.g. 15000"
                value={bulkBasePrice}
                onChange={(e) => setBulkBasePrice(e.target.value)}
                className="w-24 bg-transparent outline-none text-xs font-mono font-bold text-slate-800"
              />
            </div>

            <button
              onClick={handleBulkBasePriceSubmit}
              disabled={selectedPlayerIds.size === 0 || !bulkBasePrice}
              className="btn-gradient-blue px-5 py-2.5 text-xs    disabled:opacity-40 disabled:pointer-events-none h-[38px]"
            >
              Update {selectedPlayerIds.size} Players
            </button>
          </div>
        </div>
      )}

      {/* Filter toolbar */}
      <div className="card p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-sm">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search players..."
            className="w-full pl-10 pr-4 py-2.5 input"
          />
        </div>

        {/* Filter Badges */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <span className="text-xs text-slate-400 font-bold   mr-2 flex items-center gap-1"><Filter className="w-3 h-3 text-primary" /> Status</span>
          {(['all', 'available', 'sold', 'unsold'] as const).map((filter) => (
            <button
              key={filter.charAt(0).toUpperCase() + filter.slice(1)}
              onClick={() => setStatusFilter(filter)}
              className={`px-4 py-2 rounded-xl text-xs font-bold   transition-all border ${
                statusFilter === filter
                  ? 'bg-blue-50 text-primary border-blue-200/50 shadow-inner'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-primary hover:bg-slate-50'
              }`}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Players */}
      {filteredPlayers.length === 0 ? (
        <EmptyState
          title="No players found"
          message={players.length === 0 ? "The player pool registry is currently empty. Run npm run seed or register a candidate above." : "No candidates match your current search queries."}
          icon={<Users className="w-8 h-8 opacity-40 text-blue-700" />}
          actionText={players.length === 0 ? "Register Player" : undefined}
          onAction={players.length === 0 ? handleAddPlayer : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPlayers.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              onEdit={handleEditPlayer}
              onDelete={handleDeletePlayerClick}
              showActions={!isSelectionMode}
              isSelectionMode={isSelectionMode}
              selected={selectedPlayerIds.has(player.id)}
              onToggleSelect={handleTogglePlayerSelect}
            />
          ))}
        </div>
      )}

      {/* Forms & Dialog Modals */}
      <PlayerForm
        isOpen={isFormOpen}
        player={selectedPlayer}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <BulkPlayerImport
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        onImport={handleBulkImport}
      />

      <ConfirmModal
        isOpen={deletePlayerId !== null}
        onClose={() => setDeletePlayerId(null)}
        onConfirm={handleConfirmDeletePlayer}
        title="Delete Candidate"
        message="Are you sure you want to delete this player from the auction pool? If the player is already sold, their sale will be refunded to the team budget."
        confirmText="Confirm & Delete"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
};

export default Players;
