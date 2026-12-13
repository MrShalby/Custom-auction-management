import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Team, AuctionState } from '../types';
import { Gavel, Check, Ban, ArrowRight, RotateCcw, AlertTriangle, X, Wallet, Users } from 'lucide-react';
import { Avatar } from './Avatar';

interface AuctionControlsProps {
  teams: Team[]; state: AuctionState;
  onBid: (amount?: number) => Promise<void>;
  onCorrectBid: (playerId: number, previousAmount: number, amount: number) => Promise<void>;
  onSell: (teamId: number, playerId: number, amount: number) => Promise<void>;
  onUnsold: () => Promise<void>; onNextPlayer: () => Promise<void>; onUndo: () => Promise<void>; onReset: () => void;
}
export const AuctionControls: React.FC<AuctionControlsProps> = ({ teams, state, onBid, onCorrectBid, onSell, onUnsold, onNextPlayer, onUndo, onReset }) => {
  const [bidDialog, setBidDialog] = useState<{ mode: 'custom' | 'correct'; playerId: number; previousAmount: number } | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sale, setSale] = useState<{ playerId: number; playerName: string; amount: number } | null>(null);
  const [teamId, setTeamId] = useState<number | null>(null);
  const player = state.current_player;
  const active = !!player && player.status === 'available' && state.auction_status === 'active';
  const nextBid = player ? (state.current_highest_bid === 0 ? player.base_price : state.current_highest_bid + state.bid_increment) : 0;
  useEffect(() => { setBidDialog(null); setBidAmount(''); setError(''); }, [player?.id]);
  useEffect(() => {
    if (!bidDialog || loading) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setBidDialog(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bidDialog, loading]);
  const execute = async (fn: () => Promise<void>) => { setError(''); setLoading(true); try { await fn(); } catch (err) { setError(err instanceof Error ? err.message : 'Operation failed'); } finally { setLoading(false); } };
  const bid = (amount: number) => {
    if (!Number.isSafeInteger(amount) || amount < nextBid) { setError(`Bid must be at least ${nextBid.toLocaleString()} coins.`); return; }
    execute(async () => { await onBid(amount); });
  };
  const openSale = () => { if (!player) return; setError(''); setTeamId(null); setSale({ playerId: player.id, playerName: player.name, amount: state.current_highest_bid }); };
  const changed = !!sale && (sale.playerId !== player?.id || sale.amount !== state.current_highest_bid || !active);
  const eligible = (team: Team) => {
    const count = team.players?.length ?? team.players_count ?? 0;
    const limit = Math.min(team.max_players, state.max_players_per_team);
    return { count, limit, reason: count >= limit ? 'Squad full' : sale && team.remaining_balance < sale.amount ? 'Insufficient balance' : '' };
  };
  const quick = [2, 3, 5].map(m => ({ label: `+${m}× step`, amount: player ? (state.current_highest_bid === 0 ? player.base_price + state.bid_increment * (m - 1) : state.current_highest_bid + state.bid_increment * m) : 0 }));
  const selectedTeam = teamId ? teams.find(t => t.id === teamId) : undefined;
  return <div className="card overflow-hidden">
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
      <h3 className="section-heading">Auctioneer console</h3>
      <span className={`status-badge ${active ? '!border-emerald-200 !bg-emerald-50 !text-emerald-700' : ''}`}>{active ? <><span className="live-dot !h-1.5 !w-1.5" /> Accepting bids</> : 'Bidding closed'}</span>
    </div>
    <div className="space-y-4 p-5">
      {error && !sale && !bidDialog && <div role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertTriangle size={18} className="shrink-0"/>{error}</div>}
      <button type="button" onClick={() => bid(nextBid)} disabled={!active || loading} className="btn-primary h-14 w-full rounded-2xl text-base">
        <Gavel size={20}/> Place bid <span className="rounded-lg bg-white/15 px-2.5 py-1 font-heading tabular-nums">{nextBid.toLocaleString()}</span>
      </button>
      <div className="grid grid-cols-3 gap-2">
        {quick.map(q => (
          <button key={q.label} type="button" onClick={() => bid(q.amount)} disabled={!active || loading}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-slate-50">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">{q.label}</span>
            <span className="block font-heading text-sm font-semibold tabular-nums text-slate-900">{q.amount.toLocaleString()}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={!active || loading} onClick={() => { setError(''); setBidAmount(''); setBidDialog({ mode: 'custom', playerId: player!.id, previousAmount: state.current_highest_bid }); }} className="btn-secondary h-11">Custom bid</button>
        <button type="button" disabled={!active || loading} onClick={() => { setError(''); setBidAmount(state.current_highest_bid ? String(state.current_highest_bid) : ''); setBidDialog({ mode: 'correct', playerId: player!.id, previousAmount: state.current_highest_bid }); }} className="btn-secondary h-11">Correct bid amount</button>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3">
        <button type="button" onClick={openSale} disabled={!active || !state.current_highest_bid || loading} className="btn-gradient-green h-12"><Check size={17}/> Sold</button>
        <button type="button" onClick={() => execute(onUnsold)} disabled={!active || loading} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"><Ban size={16}/> Unsold</button>
        <button type="button" onClick={() => execute(onNextPlayer)} disabled={loading || state.auction_status !== 'active' || (!!player && player.status === 'available')} className="btn-secondary col-span-2 h-12 sm:col-span-1">Next player <ArrowRight size={16}/></button>
      </div>
      <div className="flex items-center justify-between gap-2 text-sm">
        <button type="button" onClick={() => execute(onUndo)} disabled={loading} title="Undo last sale" className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"><RotateCcw size={15}/> Undo last sale</button>
        <button type="button" onClick={onReset} disabled={loading} className="rounded-lg px-2 py-1.5 font-semibold text-rose-600 hover:bg-rose-50">Reset auction</button>
      </div>
    </div>
    {bidDialog && createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/60 p-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget && !loading) setBidDialog(null); }}>
      <form role="dialog" aria-modal="true" aria-labelledby="bid-dialog-title" className="relative w-full max-w-md space-y-5 rounded-3xl bg-white p-6 shadow-premium" onSubmit={event => {
        event.preventDefault();
        const amount = Number(bidAmount);
        if (!Number.isSafeInteger(amount) || amount <= 0 || (bidDialog.mode === 'custom' && amount < nextBid)) { setError(bidDialog.mode === 'custom' ? `Bid must be at least ${nextBid.toLocaleString()} coins.` : 'Enter a positive whole number of coins.'); return; }
        execute(async () => {
          if (bidDialog.mode === 'correct') await onCorrectBid(bidDialog.playerId, bidDialog.previousAmount, amount);
          else await onBid(amount);
          setBidDialog(null);
        });
      }}>
        <button type="button" disabled={loading} onClick={() => setBidDialog(null)} aria-label="Close" className="absolute right-4 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18}/></button>
        <h2 id="bid-dialog-title" className="pr-8 text-xl font-bold text-slate-900">{bidDialog.mode === 'correct' ? 'Correct bid amount' : 'Place custom bid'}</h2>
        <p className="text-sm text-slate-500">{bidDialog.mode === 'correct' ? 'Assign a positive bid amount, including an amount below the player?s base price.' : `Enter at least ${nextBid.toLocaleString()} coins.`}</p>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {(!active || bidDialog.previousAmount !== state.current_highest_bid) && <p role="alert" className="text-sm text-amber-700">The auction changed. Close this window and review the current bid.</p>}
        <div><label htmlFor="bid-amount" className="mb-2 block text-sm font-medium text-slate-700">Amount (coins)</label><input autoFocus required id="bid-amount" type="number" min={bidDialog.mode === 'correct' ? 1 : nextBid} step="1" value={bidAmount} onChange={event => setBidAmount(event.target.value)} disabled={loading} className="input h-12"/></div>
        <div className="flex justify-end gap-3"><button type="button" disabled={loading} onClick={() => setBidDialog(null)} className="btn-secondary">Cancel</button><button type="submit" disabled={loading || !bidAmount || !active || bidDialog.previousAmount !== state.current_highest_bid} className="btn-primary">{loading ? 'Saving?' : 'OK'}</button></div>
      </form>
    </div>, document.body)}
    {sale && createPortal(<div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b18]/60 p-4 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget && !loading) setSale(null); }}><div role="dialog" aria-modal="true" aria-labelledby="sale-title" className="flex max-h-[calc(100dvh-2rem)] w-full max-w-xl animate-scale-in flex-col overflow-hidden rounded-3xl bg-white shadow-premium">
      <div className="stage !rounded-none flex justify-between gap-4 p-6 sm:p-7"><div className="relative"><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">Confirm sale</p><h2 id="sale-title" className="mt-2 text-2xl font-bold">Who won {sale.playerName}?</h2><p className="mt-2 text-sm text-slate-300">Winning bid <span className="auction-amount ml-1 text-lg font-bold text-gradient-gold">{sale.amount.toLocaleString()}</span> coins</p></div><button type="button" onClick={() => setSale(null)} aria-label="Close" className="relative self-start rounded-lg p-2 text-slate-300 hover:bg-white/10"><X size={20}/></button></div>
      <div className="space-y-2.5 overflow-y-auto p-6">{changed && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">The player or bid has changed. Close this window and review the auction.</div>}{error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}<p className="text-xs font-bold uppercase tracking-wider text-slate-500">Select a team</p>{teams.length === 0 && <p className="text-sm text-slate-500">No teams available.</p>}{teams.map(team => { const info = eligible(team); const picked = teamId === team.id; return <button key={team.id} type="button" disabled={!!info.reason || changed || loading} onClick={() => setTeamId(team.id)} aria-pressed={picked} className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${picked ? 'border-blue-500 bg-blue-50/70 ring-4 ring-blue-500/10' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'} disabled:cursor-not-allowed disabled:opacity-50`}><Avatar name={team.name} colorKey={team.id} size={42} /><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-900">{team.name}</span><span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500"><span className="flex items-center gap-1"><Wallet size={13}/>{team.remaining_balance.toLocaleString()} coins</span><span className="flex items-center gap-1"><Users size={13}/>{info.count}/{info.limit} players</span></span>{info.reason && <span className="mt-1 block text-xs font-semibold text-rose-700">{info.reason}</span>}</span><span className={`grid h-6 w-6 place-items-center rounded-full border-2 transition ${picked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'}`}>{picked && <Check size={14}/>}</span></button>})}</div>
      <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 p-5 sm:flex-row"><button type="button" onClick={() => setSale(null)} disabled={loading} className="btn-secondary">Cancel</button><button type="button" disabled={!teamId || loading || changed || !!(selectedTeam && eligible(selectedTeam).reason)} onClick={() => { if (teamId) execute(async () => { await onSell(teamId, sale.playerId, sale.amount); setSale(null); }); }} className="btn-gradient-green">{loading ? 'Saving…' : <><Check size={16}/> Confirm sale{selectedTeam ? ` to ${selectedTeam.name}` : ''}</>}</button></div>
    </div></div>, document.body)}
  </div>;
};
export default AuctionControls;
