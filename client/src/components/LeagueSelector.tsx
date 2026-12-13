import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Gavel, LockKeyhole, Plus, Radio, Search, Shield, Trophy, Users, Wallet, Zap } from 'lucide-react';
import { api, League } from '../lib/api';
import { statusInfo } from '../lib/ui';
import OperatorSignOut from './OperatorSignOut';
import { Brand } from './Brand';
import { Avatar } from './Avatar';

const STATUS_ORDER: Record<string, number> = { active: 0, paused: 1, not_started: 2, completed: 3 };

function StatusPill({ status }: { status: string }) {
  const info = statusInfo(status);
  const styles = {
    live: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
    paused: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
    done: 'border-blue-300/25 bg-blue-300/10 text-blue-200',
    idle: 'border-white/10 bg-white/5 text-slate-300',
  }[info.tone];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${styles}`}>
      {info.tone === 'live' && <span className="live-dot" />}
      {info.label}
    </span>
  );
}

export default function LeagueSelector({ onSelect, onLogout }: { onSelect?: (id: string) => void; onLogout?: () => Promise<void> }) {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const operator = !!onSelect;

  const load = () => {
    setLoading(true);
    setError('');
    api.getLeagues().then(setLeagues)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!onSelect || !name.trim()) return;
    setError('');
    setCreating(true);
    try {
      const league = await api.createLeague(name.trim());
      onSelect(league.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create league.');
    } finally {
      setCreating(false);
    }
  };

  const totals = useMemo(() => ({
    live: leagues.filter(l => l.auction_status === 'active').length,
    teams: leagues.reduce((sum, l) => sum + (l.team_count || 0), 0),
    players: leagues.reduce((sum, l) => sum + (l.player_count || 0), 0),
  }), [leagues]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...leagues]
      .filter(l => !q || l.league_name.toLowerCase().includes(q))
      .sort((a, b) => (STATUS_ORDER[a.auction_status] ?? 9) - (STATUS_ORDER[b.auction_status] ?? 9));
  }, [leagues, query]);

  const stats = [
    { label: 'Leagues', value: leagues.length, icon: Trophy },
    { label: 'Live now', value: totals.live, icon: Radio },
    { label: 'Teams', value: totals.teams, icon: Shield },
    { label: 'Players', value: totals.players, icon: Users },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070b18] text-white">
      {/* Floodlights */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[560px] w-[560px] animate-drift rounded-full bg-blue-600/30 blur-[120px]" />
        <div className="absolute -right-32 top-20 h-[460px] w-[460px] animate-drift rounded-full bg-gold/15 blur-[120px] [animation-delay:-7s]" />
        <div className="absolute bottom-0 left-1/3 h-[380px] w-[380px] rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        {/* Nav */}
        <nav className="flex items-center justify-between gap-4 py-6">
          <Link to="/" aria-label="Home"><Brand subtitle="League auctions" /></Link>
          <div className="flex items-center gap-3">
            {operator ? (
              <>
                <Link to="/" className="btn-ghost-dark hidden sm:inline-flex"><Radio size={16} /> Spectator view</Link>
                {onLogout && <span className="text-slate-300 hover:text-white"><OperatorSignOut onLogout={onLogout} /></span>}
              </>
            ) : (
              <Link to="/operator" className="btn-ghost-dark"><LockKeyhole size={15} /> Operator sign in</Link>
            )}
          </div>
        </nav>

        {/* Hero */}
        <header className="grid items-center gap-12 pb-16 pt-10 sm:pt-16 lg:grid-cols-[1.25fr_1fr] lg:pb-24">
          <div className="animate-fade-in-up">
            <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-200">
              {totals.live > 0
                ? <><span className="live-dot" /> {totals.live} {totals.live === 1 ? 'auction' : 'auctions'} live right now</>
                : <><Zap size={13} className="text-gold" /> {operator ? 'Operator workspace' : 'Real-time player auctions'}</>}
            </span>
            {operator ? (
              <>
                <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-6xl">
                  Pick your league.<br /><span className="text-gradient-brand">Run the room.</span>
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Open a league to manage players, teams, and the live auction — or create a new one in seconds.
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] sm:text-6xl lg:text-7xl">
                  Every bid.<br />Every team.<br /><span className="text-gradient-brand">Live.</span>
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Follow your league&apos;s player auction as it happens — the player on the block, the rising bid,
                  every team&apos;s purse, and the final squads, updated the moment the hammer falls.
                </p>
              </>
            )}
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#leagues" className="btn-gold px-6 py-3.5 text-[15px]">
                {operator ? 'Choose a league' : 'Browse leagues'} <ArrowRight size={17} />
              </a>
              {!operator && <Link to="/operator" className="btn-ghost-dark px-6 py-3.5 text-[15px]"><Gavel size={16} /> Run an auction</Link>}
            </div>
          </div>

          {operator ? (
            <section className="glass animate-fade-in-up rounded-[28px] p-7 [animation-delay:.1s] sm:p-8" aria-labelledby="create-league">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-glow-blue"><Plus size={22} /></span>
              <h2 id="create-league" className="mt-6 text-2xl font-bold">Create a league</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">Start fresh — you&apos;ll add teams, players and auction rules next.</p>
              <form onSubmit={create} className="mt-6 space-y-3">
                <label htmlFor="new-league" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">League name</label>
                <input id="new-league" value={name} onChange={e => setName(e.target.value)} maxLength={100} required
                  placeholder="e.g. Summer Premier League"
                  className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-400 focus:bg-white/[0.09] focus:ring-4 focus:ring-blue-500/20" />
                <button disabled={creating || !name.trim()} className="btn-gold h-12 w-full">
                  {creating ? 'Creating…' : <>Create league <ArrowRight size={16} /></>}
                </button>
              </form>
            </section>
          ) : (
            <section aria-label="Platform overview" className="relative animate-fade-in-up [animation-delay:.1s]">
              <div className="absolute -inset-4 rounded-[36px] bg-gradient-to-br from-blue-500/20 via-transparent to-gold/20 blur-2xl" aria-hidden="true" />
              <div className="glass relative rounded-[28px] p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Across all leagues</p>
                  <BarChart3 size={18} className="text-slate-500" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {stats.map(({ label, value, icon: Icon }) => (
                    <div key={label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
                      <Icon size={17} className={label === 'Live now' && value > 0 ? 'text-emerald-400' : 'text-gold'} />
                      <p className="auction-amount mt-4 text-3xl font-bold tabular-nums">{loading ? '–' : value.toLocaleString()}</p>
                      <p className="mt-1 text-xs font-medium text-slate-400">{label}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-gold/20 bg-gold/[0.06] p-4">
                  <span className="grid h-10 w-10 shrink-0 animate-float place-items-center rounded-xl bg-gold/15 text-gold"><Gavel size={19} /></span>
                  <p className="text-sm leading-snug text-slate-300"><span className="font-semibold text-white">No sign-up needed.</span> Pick a league below and watch every bid in real time.</p>
                </div>
              </div>
            </section>
          )}
        </header>

        {/* Leagues */}
        <section id="leagues" aria-labelledby="leagues-title" className="scroll-mt-8 pb-20">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold">{operator ? 'Your leagues' : 'Leagues'}</p>
              <h2 id="leagues-title" className="mt-2 text-2xl font-bold sm:text-3xl">{operator ? 'Open a league' : 'Pick a league to watch'}</h2>
            </div>
            {leagues.length > 3 && (
              <label className="relative w-full sm:w-72">
                <span className="sr-only">Search leagues</span>
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search leagues"
                  className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.05] pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20" />
              </label>
            )}
          </div>

          {error && (
            <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
              {error}
              <button className="font-bold text-white underline underline-offset-4" onClick={load}>Reload leagues</button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {loading && Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass h-[188px] animate-pulse rounded-3xl" />
            ))}

            {!loading && !error && visible.length === 0 && (
              <div className="glass col-span-full rounded-3xl p-10 text-center">
                <Trophy size={30} className="mx-auto text-slate-500" />
                <p className="mt-4 font-heading text-lg font-semibold">{query ? 'No leagues match your search' : 'No leagues yet'}</p>
                <p className="mt-1 text-sm text-slate-400">{query ? 'Try a different name.' : operator ? 'Create your first league to get started.' : 'Check back once an operator creates one.'}</p>
              </div>
            )}

            {!loading && visible.map((league, i) => {
              const live = league.auction_status === 'active';
              const className = `group relative flex flex-col rounded-3xl border p-6 text-left transition-all duration-300 hover:-translate-y-1 animate-fade-in-up ${live
                ? 'border-emerald-400/30 bg-gradient-to-b from-emerald-400/[0.08] to-white/[0.02] shadow-[0_20px_50px_-20px_rgba(16,185,129,.45)] hover:border-emerald-400/50'
                : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'}`;
              const details = (
                <>
                  <span className="flex items-start justify-between gap-3">
                    <Avatar name={league.league_name} colorKey={league.id} size={48} />
                    <StatusPill status={league.auction_status} />
                  </span>
                  <span className="mt-5 block break-words font-heading text-lg font-semibold leading-snug">{league.league_name}</span>
                  <span className="mt-2 flex gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5"><Shield size={13} />{league.team_count} teams</span>
                    <span className="flex items-center gap-1.5"><Users size={13} />{league.player_count} players</span>
                  </span>
                  <span className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-sm font-semibold">
                    <span className={live ? 'text-emerald-300' : 'text-slate-300 group-hover:text-white'}>
                      {operator ? 'Manage league' : live ? 'Watch live' : league.auction_status === 'completed' ? 'View results' : 'Open league'}
                    </span>
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-white/5 transition group-hover:translate-x-0.5 group-hover:bg-gold group-hover:text-[#070b18]"><ArrowRight size={15} /></span>
                  </span>
                </>
              );
              const style = { animationDelay: `${Math.min(i, 8) * 50}ms` };
              return onSelect
                ? <button key={league.id} style={style} onClick={() => onSelect(league.id)} className={className}>{details}</button>
                : <Link key={league.id} style={style} to={`/live/${league.id}`} className={className}>{details}</Link>;
            })}
          </div>
        </section>

        {/* How it works */}
        {!operator && (
          <section aria-labelledby="how-title" className="border-t border-white/[0.07] py-20">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.16em] text-gold">How it works</p>
            <h2 id="how-title" className="mx-auto mt-3 max-w-xl text-center text-2xl font-bold sm:text-3xl">From the first bid to the final squad</h2>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                { icon: Gavel, title: 'Real-time bidding', text: 'Watch the current player and every raise the instant the auctioneer calls it.' },
                { icon: Wallet, title: 'Purses at a glance', text: 'Each team’s remaining budget and squad size update after every sale.' },
                { icon: Trophy, title: 'Final squads', text: 'Results, rosters and unsold players are ready to review and print.' },
              ].map(({ icon: Icon, title, text }, i) => (
                <div key={title} className="glass rounded-3xl p-7">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-blue-500/25 to-blue-500/5 text-blue-300"><Icon size={20} /></span>
                    <span className="font-heading text-4xl font-bold text-white/[0.06]">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] py-8 text-xs text-slate-500">
          <span>Auction<span className="text-gold">.</span> — live league auctions</span>
          {!operator && <Link to="/operator" className="hover:text-slate-300">Operator access</Link>}
        </footer>
      </div>
    </div>
  );
}
