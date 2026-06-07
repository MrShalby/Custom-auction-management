import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { socket } from '../lib/socket';
import { Player } from '../types';
import { PlayerCard } from '../components/PlayerCard';
import { PlayerForm } from '../components/PlayerForm';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { Plus, Search, Filter, Users } from 'lucide-react';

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
    socket.on('players:updated', () => {
      api.getPlayers().then(setPlayers);
    });

    socket.on('auction:state', (newState) => {
      setAuctionStatus(newState.auction_status);
    });

    return () => {
      socket.off('players:updated');
      socket.off('auction:state');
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

  if (loading) {
    return <LoadingState message="Loading player pool registries..." />;
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight uppercase">Players Marketplace</h2>
          <p className="text-xs text-slate-400">Search, filter, and manage candidates registered in the drafting pool.</p>
        </div>
        <div className="flex items-center gap-3">
          {auctionStatus !== 'active' && (
            <button
              onClick={handleToggleSelectionMode}
              className={`px-5 py-2.5 text-xs uppercase tracking-widest flex items-center gap-1.5 font-bold rounded-xl border transition-all ${
                isSelectionMode
                  ? 'bg-slate-100 border-slate-350 text-slate-700 hover:bg-slate-200'
                  : 'bg-white border-slate-200 text-slate-650 hover:border-primary hover:text-primary'
              }`}
            >
              {isSelectionMode ? 'Cancel Bulk Edit' : 'Bulk Base Price'}
            </button>
          )}
          {!isSelectionMode && (
            <button
              onClick={handleAddPlayer}
              className="btn-gradient-blue px-5 py-2.5 text-xs uppercase tracking-widest flex items-center gap-1.5"
            >
              <Plus className="w-4.5 h-4.5" />
              <span>Add Candidate</span>
            </button>
          )}
        </div>
      </div>

      {/* Bulk Price Update Banner */}
      {isSelectionMode && (
        <div className="card p-5 bg-blue-50/50 border-blue-200/60 shadow-md flex flex-col md:flex-row gap-4 items-center justify-between animate-in slide-in-from-top-4 duration-350">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Bulk Base Price Tool</h4>
              <p className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">
                Selected: <span className="text-primary font-black font-mono">{selectedPlayerIds.size}</span> / {filteredPlayers.length} filtered players
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            <button
              onClick={handleSelectAllFiltered}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-widest text-slate-600 active:scale-95 transition-all"
            >
              Select All Filtered
            </button>
            <button
              onClick={handleDeselectAll}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-bold uppercase tracking-widest text-slate-600 active:scale-95 transition-all"
            >
              Deselect All
            </button>
            
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl pl-3 pr-2 py-1.5 h-[38px]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Base Price:</span>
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
              className="btn-gradient-blue px-5 py-2.5 text-[10px] uppercase tracking-widest active:scale-95 disabled:opacity-40 disabled:pointer-events-none h-[38px]"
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
            placeholder="Search candidate name or role..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 focus:border-primary/50 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none transition-all"
          />
        </div>

        {/* Filter Badges */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mr-2 flex items-center gap-1"><Filter className="w-3 h-3 text-primary" /> Filter:</span>
          {(['all', 'available', 'sold', 'unsold'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all border ${
                statusFilter === filter
                  ? 'bg-blue-50 text-primary border-blue-200/50 shadow-inner'
                  : 'bg-white border-slate-200 text-slate-500 hover:text-primary hover:bg-slate-50'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Players */}
      {filteredPlayers.length === 0 ? (
        <EmptyState
          title="No Candidates Found"
          message={players.length === 0 ? "The player pool registry is currently empty. Run npm run seed or register a candidate above." : "No candidates match your current search queries."}
          icon={<Users className="w-8 h-8 opacity-40 text-gold" />}
          actionText={players.length === 0 ? "Register Player" : undefined}
          onAction={players.length === 0 ? handleAddPlayer : undefined}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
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
