import React, { useState, useEffect } from 'react';
import { Team, AuctionState } from '../types';
import { Gavel, Check, Ban, ArrowRight, RotateCcw, AlertTriangle } from 'lucide-react';

interface AuctionControlsProps {
  teams: Team[];
  state: AuctionState;
  onBid: (teamId: number, customAmount?: number) => Promise<void>;
  onSell: () => Promise<void>;
  onUnsold: () => Promise<void>;
  onNextPlayer: () => Promise<void>;
  onUndo: () => Promise<void>;
  onReset: () => void;
}

export const AuctionControls: React.FC<AuctionControlsProps> = ({
  teams,
  state,
  onBid,
  onSell,
  onUnsold,
  onNextPlayer,
  onUndo,
  onReset
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<number>(0);
  const [customBid, setCustomBid] = useState<string>('');
  const [validationError, setValidationError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const { current_player, current_highest_bid, bid_increment } = state;
  const isPlayerActive = current_player !== null;
  const isSoldOrUnsold = current_player ? (current_player.status === 'sold' || current_player.status === 'unsold') : false;

  const [warningMessage, setWarningMessage] = useState<string>('');

  // Auto-select first team if none selected
  useEffect(() => {
    if (teams.length > 0 && selectedTeamId === 0) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  // Reset custom bid input when player changes
  useEffect(() => {
    setCustomBid('');
    setValidationError('');
  }, [current_player]);

  const selectedTeam = teams.find(t => t.id === selectedTeamId);

  // Calculate next default bid
  const nextDefaultBid = isPlayerActive 
    ? (current_highest_bid === 0 ? current_player.base_price : current_highest_bid + bid_increment)
    : 0;

  // Validate bid before sending
  const checkBidValidation = (amount: number, team?: Team): string => {
    if (!isPlayerActive) return 'No active player for bidding';
    if (state.auction_status !== 'active') return 'Auction is not active';
    if (isSoldOrUnsold) return 'Player is already sold/unsold';
    if (!team) return 'Please select a valid team';

    // Roster limit check
    const squadSize = team.players?.length || 0;
    if (squadSize >= state.max_players_per_team) {
      return `Team "${team.name}" has reached squad limit of ${state.max_players_per_team}`;
    }

    // Budget check
    if (amount > team.remaining_balance) {
      return `Insufficient balance! Team has only ${team.remaining_balance.toLocaleString()} Coins`;
    }

    if (amount <= 0) {
      return 'Bid amount must be greater than 0';
    }

    return '';
  };

  // Run validations on team selection or custom bid inputs
  useEffect(() => {
    if (selectedTeam && isPlayerActive && !isSoldOrUnsold) {
      const bidAmount = customBid ? parseInt(customBid) : nextDefaultBid;
      if (isNaN(bidAmount)) {
        setValidationError('');
        setWarningMessage('');
        return;
      }

      const err = checkBidValidation(bidAmount, selectedTeam);
      setValidationError(err);

      // Warning check for low bid overrides
      const minRequired = current_highest_bid === 0 ? current_player.base_price : current_highest_bid + bid_increment;
      if (!err && bidAmount < minRequired) {
        setWarningMessage('⚠️ Bid is below the recommended minimum increment. It will be processed as a manual override.');
      } else {
        setWarningMessage('');
      }
    } else {
      setValidationError('');
      setWarningMessage('');
    }
  }, [selectedTeamId, customBid, nextDefaultBid, current_player]);

  const handlePlaceBid = async (isCustom: boolean) => {
    if (!isPlayerActive || !selectedTeam) return;

    const bidAmount = isCustom ? parseInt(customBid) : nextDefaultBid;
    if (isNaN(bidAmount)) {
      setValidationError('Please enter a valid custom bid amount');
      return;
    }

    const errorMsg = checkBidValidation(bidAmount, selectedTeam);
    if (errorMsg) {
      setValidationError(errorMsg);
      return;
    }

    setValidationError('');
    setWarningMessage('');
    setLoading(true);
    try {
      await onBid(selectedTeam.id, bidAmount);
      setCustomBid('');
    } catch (err: any) {
      setValidationError(err.message || 'Failed to place bid');
    } finally {
      setLoading(false);
    }
  };

  const executeAction = async (actionFn: () => Promise<void>) => {
    setLoading(true);
    setValidationError('');
    try {
      await actionFn();
    } catch (err: any) {
      setValidationError(err.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const cleanTeamName = (name: string) => {
    return name.replace(/\s*\(\s*Bal:.*?\)/i, '').trim();
  };

  return (
    <div className="card p-6 space-y-6">
      <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-3">Auction Controls</h3>

      {/* Bidding Control Panel */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {/* Team Dropdown */}
          <div className="space-y-1.5 md:col-span-5">
            <label className="text-[9px] text-slate-400 font-black uppercase tracking-widest block">Bidding Franchise</label>
            <select
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(parseInt(e.target.value))}
              disabled={!isPlayerActive || isSoldOrUnsold || loading || state.auction_status !== 'active'}
              className="w-full h-[38px] px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold outline-none focus:border-primary/50 transition-colors disabled:opacity-50"
            >
              {teams.length === 0 && <option value="0">No Teams Available</option>}
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {cleanTeamName(t.name)}
                </option>
              ))}
            </select>
          </div>

          {/* Custom Bid Overrides */}
          <div className="space-y-1.5 md:col-span-4">
            <label className="text-[9px] text-slate-400 font-black uppercase tracking-widest block">Custom Bid Amount</label>
            <input
              type="number"
              value={customBid}
              onChange={(e) => setCustomBid(e.target.value)}
              placeholder={`Min: ${nextDefaultBid}`}
              disabled={!isPlayerActive || isSoldOrUnsold || loading || state.auction_status !== 'active'}
              className="w-full h-[38px] px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-850 font-mono placeholder-slate-400 outline-none focus:border-primary/50 transition-colors disabled:opacity-50"
            />
          </div>

          {/* Jump Bid Button */}
          <div className="md:col-span-3">
            <button
              onClick={() => handlePlaceBid(true)}
              disabled={!isPlayerActive || isSoldOrUnsold || loading || !customBid || state.auction_status !== 'active'}
              className="btn-gradient-blue w-full h-[38px] text-[10px] uppercase tracking-widest flex items-center justify-center whitespace-nowrap active:scale-95 disabled:opacity-40"
            >
              Jump Bid
            </button>
          </div>
        </div>

        {/* Validation warning */}
        {validationError && (
          <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl text-xs text-red-500 font-semibold animate-in fade-in slide-in-from-top-1 duration-200">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Override warning */}
        {warningMessage && !validationError && (
          <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-semibold animate-in fade-in duration-200">
            <span>{warningMessage}</span>
          </div>
        )}

        {/* Main Quick Bid Trigger */}
        <button
          onClick={() => handlePlaceBid(false)}
          disabled={!isPlayerActive || isSoldOrUnsold || loading || !!validationError || state.auction_status !== 'active'}
          className="w-full py-3.5 bg-gradient-to-r from-blue-600 via-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-600 text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(37,99,235,0.25)] hover:shadow-[0_4px_30px_rgba(37,99,235,0.4)] transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:pointer-events-none animate-pulse-glow"
        >
          <Gavel className="w-4.5 h-4.5" />
          <span>Place Bid: {nextDefaultBid.toLocaleString()} Coins</span>
        </button>
      </div>

      {/* Admin Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
        {/* Sold / Unsold actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => executeAction(onSell)}
            disabled={!isPlayerActive || isSoldOrUnsold || loading || !state.current_highest_team || state.current_highest_bid === 0}
            className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-green-600 hover:to-emerald-500 text-white font-black text-[10px] uppercase tracking-widest rounded-xl flex items-center gap-1.5 shadow-[0_4px_15px_rgba(22,163,74,0.25)] transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <Check className="w-3.5 h-3.5" />
            Sold
          </button>
          <button
            onClick={() => executeAction(onUnsold)}
            disabled={!isPlayerActive || isSoldOrUnsold || loading}
            className="px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-650 hover:from-red-650 hover:to-red-500 text-white font-black text-[10px] uppercase tracking-widest rounded-xl flex items-center gap-1.5 shadow-[0_4px_15px_rgba(220,38,38,0.25)] transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <Ban className="w-3.5 h-3.5" />
            Unsold
          </button>
          <button
            onClick={() => executeAction(onNextPlayer)}
            disabled={loading || (isPlayerActive && !isSoldOrUnsold)}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-[10px] uppercase tracking-widest rounded-xl flex items-center gap-1.5 border border-slate-200/60 transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            Next Player
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Undo / Reset actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => executeAction(onUndo)}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl border border-slate-200/60 transition-all duration-200 disabled:opacity-40"
            title="Undo Last Action"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onReset}
            disabled={loading}
            className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-500 border border-red-100/50 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors disabled:opacity-40"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuctionControls;
