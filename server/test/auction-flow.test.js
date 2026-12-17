import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';

const POOL = 12;

test('random order, second chance for unsold players, and squad changes after finishing', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'auction-flow-'));
  const fixture = new Database(path.join(directory, 'auction.db'));
  fixture.exec(await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8'));
  // Team A already has 7 of 10 players, including its captain.
  fixture.prepare("INSERT INTO teams (name, captain_name, vice_captain_name, max_players) VALUES ('A', 'Cap A', '', 10), ('B', 'Cap B', '', 10)").run();
  const add = fixture.prepare('INSERT INTO players (name, role, base_price, status, sold_to_team_id, sold_price) VALUES (?, ?, 10000, ?, ?, ?)');
  for (let i = 1; i <= POOL; i++) add.run(`P${i}`, 'Bowler', 'available', null, null);
  add.run('Cap A', 'Bowler', 'sold', 1, 0);
  add.run('Cap B', 'Bowler', 'sold', 2, 0);
  for (let i = 1; i <= 6; i++) add.run(`A${i}`, 'Bowler', 'sold', 1, 1000);
  fixture.prepare('INSERT INTO auction_settings (id, max_players_per_team) VALUES (1, 10)').run();
  fixture.close();

  const port = 20000 + Math.floor(Math.random() * 30000);
  const server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, PORT: String(port), AUCTION_DB_DIR: directory, OPERATOR_PASSWORD: 'test-only-password' },
    stdio: 'ignore',
  });
  let cookie = '';
  const raw = (route, body, method) => fetch(`http://127.0.0.1:${port}/api/${route}`, {
    method, headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const get = async route => (await raw(route, undefined, 'GET')).json();
  const post = async (route, body = {}, status = 200) => {
    const response = await raw(route, body, 'POST');
    const data = await response.json();
    assert.equal(response.status, status, `${route}: ${JSON.stringify(data)}`);
    return data;
  };
  const player = async name => (await get('players')).find(p => p.name === name);
  const team = async name => (await get('teams')).find(t => t.name === name);
  try {
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) {
      try { await get('health'); ready = true; } catch { await new Promise(resolve => setTimeout(resolve, 50)); }
    }
    assert.ok(ready, 'temporary auction server started');
    const login = await raw('operator/login', { password: 'test-only-password' }, 'POST');
    cookie = login.headers.get('set-cookie').split(';')[0];

    // Round one: everyone is offered exactly once, in random order.
    let { state } = await post('auction/start');
    const first = [state.current_player.name];
    await post('auction/unsold');
    while (first.length < POOL) {
      ({ state } = await post('auction/next-player'));
      first.push(state.current_player.name);
      await post('auction/unsold');
    }
    assert.equal(new Set(first).size, POOL, 'no repeats before everyone has had a turn');
    assert.notDeepEqual(first, Array.from({ length: POOL }, (_, i) => `P${i + 1}`), 'players are not in id order');

    // Round two: A spends its whole balance on one returning player; the rest stay unsold.
    ({ state } = await post('auction/next-player'));
    const bought = state.current_player.name;
    await post('auction/move-player', { player_id: (await player('A1')).id, team_id: 2 }, 400);
    await post('auction/bid', { amount: 500000 });
    await post('auction/finish', {}, 400);
    await post('auction/sell', { team_id: 1, player_id: state.current_player.id, bid_amount: 500000 });
    const second = [bought];
    while (second.length < POOL) {
      ({ state } = await post('auction/next-player'));
      second.push(state.current_player.name);
      await post('auction/unsold');
    }
    assert.equal(new Set(second).size, POOL, 'each unsold player returns once');
    await post('auction/next-player', {}, 400);

    ({ state } = await post('auction/finish'));
    assert.equal(state.auction_status, 'completed');
    const unsold = (await get('players')).filter(p => p.status === 'unsold');
    assert.equal(unsold.length, POOL - 1, 'all remaining unsold players are listed');

    // A has no coins and 8 of 10 players: two free players fit, a third does not.
    assert.equal((await team('A')).remaining_balance, 0);
    await post('auction/move-player', { player_id: unsold[0].id, team_id: 1 });
    await post('auction/move-player', { player_id: unsold[1].id, team_id: 1 });
    await post('auction/move-player', { player_id: unsold[2].id, team_id: 1 }, 400);
    assert.equal((await team('A')).players_count, 10);

    // Swapping works with a full squad and no coins, and balances do not change.
    await post('auction/move-player', { player_id: unsold[2].id, team_id: 2 });
    await post('auction/swap-players', { player_id: (await player(bought)).id, other_player_id: unsold[2].id });
    assert.equal((await player(bought)).team_name, 'B');
    assert.equal((await player(unsold[2].name)).team_name, 'A');
    assert.equal((await team('A')).remaining_balance, 0);
    assert.equal((await team('B')).remaining_balance, 500000);
    await post('auction/swap-players', { player_id: (await player('Cap A')).id, other_player_id: (await player(bought)).id }, 400);

    // Players can move directly; only free players can go back to the unsold list.
    await post('auction/move-player', { player_id: (await player('A1')).id, team_id: 2 });
    await post('auction/move-player', { player_id: (await player('A1')).id, team_id: null }, 400);
    await post('auction/move-player', { player_id: unsold[0].id, team_id: null });
    assert.equal((await player(unsold[0].name)).status, 'unsold');

    // Undo reopens the last passed player, even if they were given to a team afterwards.
    const last = await player(second.at(-1));
    if (!last.sold_to_team_id) await post('auction/move-player', { player_id: last.id, team_id: 2 });
    ({ state } = await post('auction/undo-last'));
    assert.equal(state.auction_status, 'active');
    assert.equal(state.current_player.name, last.name);
    assert.equal(state.current_player.sold_to_team_id, null);
  } finally {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
    await rm(directory, { recursive: true, force: true });
  }
});
