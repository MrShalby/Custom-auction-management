import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { api, AuctionReader } from '../lib/api';
import { socket } from '../lib/socket';
import { Team, AuctionState } from '../types';
import { BalanceBoard } from '../components/BalanceBoard';
import { BidHistory } from '../components/BidHistory';
import { AuctionControls } from '../components/AuctionControls';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingState } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { ArrowRight, CheckCircle2, Clock, Pause, Play, User } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { initials } from '../lib/ui';

export interface SpectatorFeed {
  reader: AuctionReader;
  feed: Socket;
}

export const Auction: React.FC<{ spectator?: SpectatorFeed }> = ({ spectator }) => {
  const reader = spectator?.reader ?? api;
  const feed = spectator?.feed ?? socket;
  const [state, setState] = useState<AuctionState | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isFinishConfirmOpen, setIsFinishConfirmOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');

  useEffect(() => {
    let active = true;
    let receivedLiveState = false;
    let teamRequest = 0;

    const refreshTeams = async () => {
      const request = ++teamRequest;
      try {
        const nextTeams = await reader.getTeams();
        if (active && request === teamRequest) setTeams(nextTeams);
      } catch (error) {
        console.error('Error fetching auction teams:', error);
      }
    };

    const onState = (newState: AuctionState) => {
      receivedLiveState = true;
      setState(newState);
      setLoading(false);
      void refreshTeams();
    };
    feed.on('auction:state', onState);
    reader.getAuctionState().then(nextState => {
      if (active && !receivedLiveState) setState(nextState);
    }).catch(error => console.error('Error fetching auction details:', error))
      .finally(() => { if (active) setLoading(false); });
    void refreshTeams();

    return () => {
      active = false;
      feed.off('auction:state', onState);
    };
  }, [feed, reader]);

  const handleBid = async (amount?: number) => {
    const res = await api.placeBid(amount);
    setState(res.state);
  };

  const handleCorrectBid = async (playerId: number, previousAmount: number, amount: number) => {
    const res = await api.correctBid(playerId, previousAmount, amount);
    setState(res.state);
  };

  const handleSell = async (teamId: number, playerId: number, bidAmount: number) => {
    const res = await api.sellPlayer(teamId, playerId, bidAmount);
    setState(res.state);
  };

  const handleUnsold = async () => {
    const res = await api.markUnsold();
    setState(res.state);
  };

  const handleNextPlayer = async () => {
    const res = await api.nextPlayer();
    setState(res.state);
  };

  const handleUndo = async () => {
    const res = await api.undoLastAction();
    setState(res.state);
  };

  const handleConfirmReset = async () => {
    try {
      setLoading(true);
      const res = await api.resetAuction();
      setState(res.state);
    } catch (error) {
      console.error('Error resetting auction:', error);
      alert('Failed to reset auction');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingState message="Connecting to live auction feed..." />;
  }

  if (!state) {
    return <EmptyState title="State Unavailable" message="Could not retrieve auction state." />;
  }

  const { current_player, current_highest_bid, current_highest_team } = state;
  const isPlayerActive = current_player !== null;
  const sold = current_player?.status === 'sold';
  const unsold = current_player?.status === 'unsold';
  const live = state.auction_status === 'active';
  const nextBid = current_player ? (current_highest_bid === 0 ? current_player.base_price : current_highest_bid + state.bid_increment) : 0;
  const togglePause = async () => {
    try { const response = await (state.auction_status === 'active' ? api.pauseAuction() : api.resumeAuction()); setState(response.state); }
    catch (error) { alert(error instanceof Error ? error.message : 'Could not update auction status.'); }
  };

  const finishAuction = async () => {
    try { setState((await api.finishAuction()).state); }
    catch (error) { alert(error instanceof Error ? error.message : 'Could not finish the auction.'); }
  };

  const operator = !spectator;
  const completed = state.auction_status === 'completed';
  const secondChance = state.second_chance_count ?? 0;
  const noneLeft = state.available_players_count === 0 && secondChance === 0;

  const stage = (
    <section className="stage" aria-label="Current lot">
      <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_30%_40%,black_10%,transparent_65%)]" />
      <div className={`relative grid ${operator ? 'md:grid-cols-[auto_1fr]' : 'lg:grid-cols-[1fr_1.15fr]'}`}>
        {/* Player spotlight */}
        <div className={operator
          ? 'flex items-center gap-5 px-6 py-6 sm:px-7 md:flex-col md:justify-center md:border-r md:border-white/[0.07] md:text-center'
          : 'flex flex-col items-center justify-center px-6 py-10 text-center sm:px-10 lg:border-r lg:border-white/[0.07]'}>
          <div className="relative shrink-0">
            <div aria-hidden="true" className="absolute -inset-5 rounded-full bg-blue-500/25 blur-2xl" />
            <div className="relative rounded-full p-[3px]" style={{ background: 'linear-gradient(140deg,#ffe48a,#f5b700 40%,#3b82f6)' }}>
              <div className={`relative grid place-items-center overflow-hidden rounded-full bg-[#0f1830] font-heading font-bold text-white ${operator ? 'h-20 w-20 text-2xl md:h-28 md:w-28 md:text-3xl' : 'h-36 w-36 text-4xl sm:h-40 sm:w-40'}`}>
                {isPlayerActive ? initials(current_player.name) : <User size={operator ? 32 : 48} strokeWidth={1.3} className="text-slate-500" />}
                {current_player?.image_url && <img key={current_player.image_url} src={current_player.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.style.display = 'none'; }} />}
              </div>
            </div>
          </div>
          <div className={`min-w-0 ${operator ? 'md:max-w-[220px]' : 'flex flex-col items-center'}`}>
            {current_player?.role && current_player.role !== 'Unspecified' && (
              <span className={`inline-flex rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-200 ${operator ? 'md:mt-4' : 'mt-6'}`}>
                {current_player.role}
              </span>
            )}
            <h2 key={current_player?.id ?? 'none'} className={`animate-fade-in-up break-words font-bold leading-tight ${operator ? 'mt-2 text-2xl' : 'mt-4 text-3xl sm:text-4xl'}`}>
              {current_player?.name || (completed ? 'Auction finished' : 'Waiting for a player')}
            </h2>
            {!current_player && !completed && <p className="mt-2 text-sm text-slate-400">The next player will appear here.</p>}
            {current_player?.notes && <p className={`mt-2 text-sm leading-relaxed text-slate-400 ${operator ? 'line-clamp-2' : 'max-w-sm'}`}>{current_player.notes}</p>}
            {current_player && (
              <p className={`text-sm text-slate-400 ${operator ? 'mt-2' : 'mt-6'}`}>Base price <span className="ml-1 font-heading font-semibold text-white tabular-nums">{current_player.base_price.toLocaleString()}</span></p>
            )}
          </div>
        </div>

        {/* Bid board */}
        <div className={`relative flex flex-col justify-center border-t border-white/[0.07] ${operator ? 'px-6 py-6 sm:px-8 md:border-t-0' : 'px-6 py-10 sm:px-10 lg:border-t-0'}`}>
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">{sold ? 'Sold for' : 'Current bid'}</p>
            {live && !sold && !unsold && isPlayerActive && <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300"><span className="live-dot" /> LIVE</span>}
            {state.auction_status === 'paused' && <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-300"><Pause size={12} /> PAUSED</span>}
          </div>
          <p key={current_highest_bid} className={`auction-amount animate-bid-pop break-words font-extrabold leading-none ${operator ? 'mt-3 text-6xl 2xl:text-7xl' : 'mt-4 text-6xl sm:text-7xl xl:text-8xl'} ${sold ? 'text-emerald-300' : 'text-gradient-gold'}`}>
            {current_highest_bid.toLocaleString()}
          </p>
          <p className="mt-1 text-sm font-medium text-slate-400">coins</p>

          <div className={`grid gap-3 sm:grid-cols-2 ${operator ? 'mt-5' : 'mt-8'}`}>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3">
              <p className="text-xs font-medium text-slate-400">{sold ? 'Winning team' : 'Leading team'}</p>
              {current_highest_team ? (
                <p className="mt-1.5 flex items-center gap-2.5 font-heading font-semibold">
                  <Avatar name={current_highest_team.name} colorKey={current_highest_team.id} size={28} />
                  <span className="truncate">{current_highest_team.name}</span>
                </p>
              ) : <p className="mt-1.5 font-semibold text-slate-300">{current_highest_bid > 0 ? 'Bid placed' : 'No bids yet'}</p>}
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3">
              <p className="text-xs font-medium text-slate-400">{sold || unsold || !isPlayerActive ? 'Bid increment' : 'Next bid'}</p>
              <p className="mt-1.5 font-heading text-lg font-semibold tabular-nums">
                {sold || unsold || !isPlayerActive ? `+${state.bid_increment.toLocaleString()}` : nextBid.toLocaleString()}
                <span className="ml-1.5 text-xs font-normal text-slate-400">coins</span>
              </p>
            </div>
          </div>

          {(sold || unsold) && (
            <span className={`pointer-events-none absolute right-6 top-6 animate-stamp rounded-xl border-4 px-4 py-1 font-heading text-2xl font-extrabold tracking-widest sm:right-8 ${sold ? 'border-emerald-400 text-emerald-300' : 'border-rose-400 text-rose-300'}`}>
              {sold ? 'SOLD' : 'UNSOLD'}
            </span>
          )}
        </div>
      </div>
    </section>
  );

  const soldNotice = (sold || (unsold && state.available_players_count === 0)) && live && (
    <p role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-800">
      <CheckCircle2 size={18} /> {noneLeft ? 'Every player has been auctioned.' : state.available_players_count === 0 ? `Second chance round: ${secondChance} unsold ${secondChance === 1 ? 'player' : 'players'} to go.` : 'The next available player will appear in a few seconds.'}
    </p>
  );

  const history = (
    <div className="min-w-0">
      <div className="mb-2 flex justify-end">
        <button className="text-xs font-semibold text-slate-500 hover:text-blue-700" onClick={() => setShowHistory(!showHistory)}>{showHistory ? 'Hide bid history' : 'Show bid history'}</button>
      </div>
      {showHistory && <BidHistory bids={state.recent_bids} />}
    </div>
  );

  const startAuction = async () => {
    setStarting(true);
    setStartError('');
    try {
      const response = await api.startAuction();
      setState(response.state);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : 'Could not start the auction.');
    } finally {
      setStarting(false);
    }
  };

  const notStarted = state.auction_status === 'not_started' && (
    operator ? (
      <div className="stage flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="relative">
          <p className="flex items-center gap-2 font-heading text-lg font-semibold"><Clock size={18} className="text-gold" /> Ready to open the floor?</p>
          <p className="mt-1 text-sm text-slate-300">Players come up in random order. Unsold players return once at the end.</p>
          {startError && (
            <p role="alert" className="mt-2 text-sm text-red-300">
              {startError} <Link to="/setup" className="ml-1 font-semibold text-white underline">Open settings</Link>
            </p>
          )}
        </div>
        <button onClick={startAuction} disabled={starting} className="btn-gold relative px-6 py-3.5 text-[15px]">
          <Play size={17} fill="currentColor" /> {starting ? 'Starting…' : 'Start auction'}
        </button>
      </div>
    ) : (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">
        <p className="flex items-center gap-2"><Clock size={16} /> The auction is waiting to start.</p>
      </div>
    )
  );

  const finishedNotice = completed && (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm text-blue-900">
      <p className="flex items-center gap-2"><CheckCircle2 size={16} /> {operator ? 'The auction is finished. Give unsold players to teams or swap players from Results.' : 'The auction is finished. See the Results tab for final squads.'}</p>
      {operator && <Link to="/results" className="inline-flex items-center gap-1 font-semibold underline">Open results <ArrowRight size={14} /></Link>}
    </div>
  );

  if (spectator) {
    return (
      <div className="space-y-6 animate-fade-in-up">
        {notStarted}
        {finishedNotice}
        {stage}
        {soldNotice}
        <BalanceBoard teams={teams} state={state} />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">Auction room</h1>
        {state.auction_status !== 'not_started' && (
          <div className="flex flex-wrap gap-2">
            <button className="btn-secondary !py-2" onClick={togglePause}>
              {live ? <><Pause size={16} /> Pause auction</> : <><Play size={16} /> {completed ? 'Reopen auction' : 'Resume auction'}</>}
            </button>
            {!completed && <button className="btn-secondary !py-2" onClick={() => setIsFinishConfirmOpen(true)}><CheckCircle2 size={16} /> Finish auction</button>}
          </div>
        )}
      </div>
      {notStarted}
      {finishedNotice}

      {/* Stage + console sit side by side so bidding never needs scrolling */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="min-w-0 space-y-5 xl:col-start-1 xl:row-start-1">
          {stage}
          {soldNotice}
        </div>
        <div className="xl:sticky xl:top-0 xl:col-start-2 xl:row-span-2 xl:row-start-1">
          <AuctionControls teams={teams} state={state} onBid={handleBid} onCorrectBid={handleCorrectBid} onSell={handleSell} onUnsold={handleUnsold} onNextPlayer={handleNextPlayer} onUndo={handleUndo} onReset={() => setIsResetConfirmOpen(true)} />
        </div>
        <div className="min-w-0 xl:col-start-1 xl:row-start-2">{history}</div>
      </div>
      <BalanceBoard teams={teams} state={state} />
      <ConfirmModal isOpen={isFinishConfirmOpen} onClose={() => setIsFinishConfirmOpen(false)} onConfirm={finishAuction} title="Finish auction" message="Bidding closes and any player not yet bought is marked unsold. You can then give unsold players to teams and swap players from Results." confirmText="Finish auction" />
      <ConfirmModal isOpen={isResetConfirmOpen} onClose={() => setIsResetConfirmOpen(false)} onConfirm={handleConfirmReset} title="Reset auction" message="This resets player sales, team budgets, and auction history. This action cannot be undone." confirmText="Reset auction" cancelText="Cancel" type="danger" />
    </div>
  );
};

export default Auction;
