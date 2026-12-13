import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { ResultStats, AuctionState } from '../types';
import { StatCard } from '../components/StatCard';
import { LoadingState } from '../components/LoadingState';
import { ArrowRight, Check, CheckCircle2, Circle, Coins, ExternalLink, Gavel, Play, Radio, Settings, Shield, Users } from 'lucide-react';

function ProgressRing({ value, total }: { value: number; total: number }) {
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-40 w-40 shrink-0">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="10" />
        <circle cx="64" cy="64" r={r} fill="none" stroke="url(#ring)" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-1000" />
        <defs><linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#ffe48a" /><stop offset="100%" stopColor="#f5b700" /></linearGradient></defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="auction-amount text-3xl font-bold">{Math.round(pct * 100)}%</p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">auctioned</p>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ResultStats | null>(null);
  const [state, setState] = useState<AuctionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getResults(), api.getAuctionState()])
      .then(([metrics, auction]) => { setStats(metrics); setState(auction); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function start() {
    setStarting(true);
    setError('');
    try { await api.startAuction(); navigate('/auction'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not start the auction.'); }
    finally { setStarting(false); }
  }

  if (loading) return <LoadingState message="Loading your league…" />;
  const ready = !!stats?.total_teams && !!stats?.available_players;
  const running = state?.auction_status === 'active' || state?.auction_status === 'paused';
  const done = state?.auction_status === 'completed';
  const auctioned = (stats?.sold_players ?? 0) + (stats?.unsold_players ?? 0);
  const liveHref = `/live/${localStorage.getItem('auction_league_id') || 'default'}`;

  const checklist = [
    { title: 'Add teams & captains', detail: `${stats?.total_teams ?? 0} teams participating`, to: '/teams', icon: Shield, done: !!stats?.total_teams },
    { title: 'Build the player pool', detail: `${stats?.total_players ?? 0} players registered`, to: '/players', icon: Users, done: !!stats?.total_players },
    { title: 'Review auction rules', detail: `${(state?.bid_increment ?? 0).toLocaleString()} coin bid increment`, to: '/setup', icon: Settings, done: !!state?.bid_increment },
  ];

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="page-heading mt-2">{state?.league_name || 'League overview'}</h1>
          <p className="page-description">Your players, teams, and auction progress at a glance.</p>
        </div>
        <Link to="/setup" className="btn-secondary"><Settings size={16} /> Auction settings</Link>
      </div>
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      {/* Hero stage */}
      <section className="stage p-7 sm:p-10">
        <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,black,transparent_70%)]" />
        <div className="relative flex flex-col gap-10 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-slate-200">
              {state?.auction_status === 'active' ? <><span className="live-dot" /> Live now</>
                : state?.auction_status === 'paused' ? <><span className="h-2 w-2 rounded-full bg-amber-400" /> Paused</>
                : done ? <><Check size={13} className="text-emerald-400" /> Completed</>
                : <><Gavel size={13} className="text-gold" /> Ready when you are</>}
            </span>
            <h2 className="mt-5 text-3xl font-bold leading-tight sm:text-4xl">
              {running ? 'The auction is underway' : done ? 'The hammer has fallen' : 'Get ready for the first bid'}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-300">
              {running ? 'Jump back into the auction room to call bids and assign players to their winning teams.'
                : done ? 'Every player has been auctioned. Review the final squads and share the results.'
                : 'Add your teams and players, check the rules, then open the floor.'}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {running ? <Link to="/auction" className="btn-gold">Open auction room <ArrowRight size={16} /></Link>
                : done ? <Link to="/results" className="btn-gold">View results <ArrowRight size={16} /></Link>
                : <button onClick={start} disabled={!ready || starting} className="btn-gold"><Play size={16} fill="currentColor" />{starting ? 'Starting…' : 'Start auction'}</button>}
              <a href={liveHref} target="_blank" rel="noopener" className="btn-ghost-dark"><Radio size={15} /> Spectator view</a>
            </div>
            {!running && !done && !ready && <p className="mt-4 text-sm text-amber-200/90">{!stats?.total_teams ? 'Add a team to get started.' : 'Add available players before starting.'}</p>}
          </div>
          <div className="flex items-center gap-6">
            <ProgressRing value={auctioned} total={stats?.total_players ?? 0} />
            <dl className="space-y-3 text-sm">
              <div><dt className="text-slate-400">Sold</dt><dd className="auction-amount text-xl font-bold text-emerald-300">{stats?.sold_players ?? 0}</dd></div>
              <div><dt className="text-slate-400">Unsold</dt><dd className="auction-amount text-xl font-bold text-rose-300">{stats?.unsold_players ?? 0}</dd></div>
              <div><dt className="text-slate-400">Remaining</dt><dd className="auction-amount text-xl font-bold">{stats?.available_players ?? 0}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="League statistics">
        <StatCard title="Registered players" value={stats?.total_players ?? 0} icon={<Users size={18} />} gradient="blue" description={`${stats?.available_players ?? 0} still available`} />
        <StatCard title="Teams" value={stats?.total_teams ?? 0} icon={<Shield size={18} />} gradient="purple" description={`Up to ${state?.max_players_per_team ?? 0} players each`} />
        <StatCard title="Players sold" value={stats?.sold_players ?? 0} description={`${stats?.unsold_players ?? 0} went unsold`} icon={<Check size={18} />} gradient="green" />
        <StatCard title="Total spent" value={(stats?.total_money_spent ?? 0).toLocaleString()} description="Coins across all teams" icon={<Coins size={18} />} gradient="gold" />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="card p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <h2 className="section-heading">Prepare your league</h2>
            <span className="status-badge">{checklist.filter(c => c.done).length}/{checklist.length} done</span>
          </div>
          <div className="mt-5 space-y-2">
            {checklist.map(({ title, detail, to, icon: Icon, done: complete }) => (
              <Link key={title} to={to} className="group flex items-center gap-4 rounded-2xl border border-transparent p-3 transition hover:border-slate-200 hover:bg-slate-50">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-white group-hover:text-blue-600 group-hover:shadow-sm"><Icon size={19} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">{title}</span>
                  <span className="mt-0.5 block text-sm text-slate-500">{detail}</span>
                </span>
                {complete ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Circle size={20} className="text-slate-300" />}
                <ArrowRight size={16} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
              </Link>
            ))}
          </div>
        </div>
        <div className="card relative flex flex-col justify-between overflow-hidden p-6 sm:p-7">
          <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/20 blur-3xl" />
          <div className="relative">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#070b18] text-gold"><Radio size={19} /></span>
            <h2 className="section-heading mt-5">Watching with everyone?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">Put the spectator view on a big screen or share the link — everyone follows every bid live, no login needed.</p>
          </div>
          <a href={liveHref} target="_blank" rel="noopener" className="btn-secondary relative mt-6 self-start">Open spectator view <ExternalLink size={15} /></a>
        </div>
      </section>
    </div>
  );
}
