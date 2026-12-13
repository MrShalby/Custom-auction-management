import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useParams } from 'react-router-dom';
import { ArrowLeft, Gavel, History, Radio, Trophy } from 'lucide-react';
import { BidHistory } from '../components/BidHistory';
import { LoadingState } from '../components/LoadingState';
import { Brand } from '../components/Brand';
import { Avatar } from '../components/Avatar';
import { createAuctionReader } from '../lib/api';
import { createAuctionSocket } from '../lib/socket';
import { AuctionState } from '../types';
import Auction from './Auction';
import Results from './Results';

const statusLabels = {
  not_started: 'Waiting to start',
  active: 'Live',
  paused: 'Paused',
  completed: 'Completed'
};

function Viewer({ leagueId }: { leagueId: string }) {
  const reader = useMemo(() => createAuctionReader(leagueId), [leagueId]);
  const feed = useMemo(() => createAuctionSocket(leagueId), [leagueId]);
  const [state, setState] = useState<AuctionState | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    feed.on('auction:state', setState);
    feed.on('connect', onConnect);
    feed.on('disconnect', onDisconnect);
    feed.connect();
    return () => {
      feed.off('auction:state', setState);
      feed.off('connect', onConnect);
      feed.off('disconnect', onDisconnect);
      feed.disconnect();
    };
  }, [feed]);

  const livePath = `/live/${leagueId}`;
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-white text-[#070b18] shadow' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`;
  const isLive = connected && state?.auction_status === 'active';

  return (
    <div className="min-h-screen bg-[#f4f6fb]">
      <header className="no-print relative overflow-hidden bg-[#070b18] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-32 -top-40 h-[420px] w-[420px] rounded-full bg-blue-600/30 blur-[110px]" />
          <div className="absolute -right-20 -top-20 h-[320px] w-[320px] rounded-full bg-gold/15 blur-[100px]" />
          <div className="grid-bg absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        </div>
        <div className="relative mx-auto max-w-7xl px-5 pb-6 pt-5 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"><ArrowLeft size={16} /> All leagues</Link>
            <Link to="/" aria-label="Home" className="hidden sm:block"><Brand /></Link>
          </div>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar name={state?.league_name || 'Live auction'} colorKey={leagueId} size={56} className="rounded-2xl" />
              <div className="min-w-0">
                <h1 className="break-words text-2xl font-bold sm:text-3xl">{state?.league_name || 'Live auction'}</h1>
                <p role="status" className="mt-2 flex items-center gap-2 text-sm text-slate-300">
                  {isLive
                    ? <span className="inline-flex items-center gap-2 rounded-full bg-red-500 px-2.5 py-0.5 text-[11px] font-extrabold tracking-widest text-white"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> LIVE</span>
                    : <Radio size={16} className="text-slate-400" />}
                  {connected ? (state ? (isLive ? 'Bidding in progress' : statusLabels[state.auction_status]) : 'Connecting…') : (state ? 'Connection lost · Reconnecting…' : 'Connecting…')}
                </p>
              </div>
            </div>
            <nav aria-label="Spectator view" className="glass flex max-w-full gap-1 overflow-x-auto rounded-xl p-1">
              <NavLink to={livePath} end className={navClass}><Gavel size={15} /> Live auction</NavLink>
              <NavLink to={`${livePath}/history`} className={navClass}><History size={15} /> Bid history</NavLink>
              <NavLink to={`${livePath}/results`} className={navClass}><Trophy size={15} /> Results</NavLink>
            </nav>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8 print:max-w-full print:p-0">
        <Routes>
          <Route index element={<Auction spectator={{ reader, feed }} />} />
          <Route path="history" element={state ? <BidHistory bids={state.recent_bids} /> : <LoadingState message="Connecting to live auction feed…" />} />
          <Route path="results" element={<Results spectator={{ reader, feed }} />} />
          <Route path="*" element={<Link to={livePath} className="text-blue-700 underline">Open the live auction</Link>} />
        </Routes>
      </main>
    </div>
  );
}

export default function LiveAuction() {
  const { leagueId = 'default' } = useParams();
  return <Viewer key={leagueId} leagueId={leagueId} />;
}
