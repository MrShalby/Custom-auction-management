import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';

test('operator corrections and squad settings', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'auction-operator-'));
  const fixture = new Database(path.join(directory, 'auction.db'));
  fixture.exec(await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8'));
  fixture.prepare('INSERT INTO teams (name, captain_name, vice_captain_name) VALUES (?, ?, ?)').run('Test team', 'Captain', 'Vice captain');
  fixture.prepare("INSERT INTO players (name, role, base_price) VALUES ('Available player', 'Unspecified', 10000)").run();
  for (let i = 0; i < 3; i++) {
    fixture.prepare("INSERT INTO players (name, role, status, sold_to_team_id, sold_price) VALUES (?, 'Bowler', 'sold', 1, 100)").run(`Sold player ${i}`);
  }
  fixture.prepare("INSERT INTO auction_settings (id, auction_status, current_player_id, current_highest_bid) VALUES (1, 'active', 1, 15000)").run();
  fixture.close();

  const port = 20000 + Math.floor(Math.random() * 30000);
  const server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, PORT: String(port), AUCTION_DB_DIR: directory, OPERATOR_PASSWORD: 'test-only-password' },
    stdio: 'ignore',
  });
  let cookie = '';
  const request = async (route, body, method = 'POST') => {
    const response = await fetch(`http://127.0.0.1:${port}/api/${route}`, {
      method, headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { response, data: await response.json() };
  };
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try { await request('auction/state', undefined, 'GET'); ready = true; break; }
      catch { await new Promise(resolve => setTimeout(resolve, 50)); }
    }
    assert.ok(ready, 'temporary auction server started');
    const login = await request('operator/login', { password: 'test-only-password' });
    assert.equal(login.response.status, 200);
    cookie = login.response.headers.get('set-cookie').split(';')[0];

    let result = await request('auction/correct-bid', { player_id: 1, previous_amount: 15000, amount: 500 });
    assert.equal(result.response.status, 200);
    assert.equal(result.data.state.current_highest_bid, 500);
    result = await request('auction/correct-bid', { player_id: 1, previous_amount: 15000, amount: 400 });
    assert.equal(result.response.status, 409, 'stale correction rejected');
    for (const amount of [0, -1, 1.5, 600000]) {
      result = await request('auction/correct-bid', { player_id: 1, previous_amount: 500, amount });
      assert.equal(result.response.status, 400);
    }
    result = await request('auction/bid', {});
    assert.equal(result.data.state.current_highest_bid, 5500, 'normal increments continue from corrected amount');

    result = await request('auction/settings', { max_players_per_team: 15 }, 'PUT');
    assert.equal(result.response.status, 200);
    let teams = await request('teams', undefined, 'GET');
    assert.equal(teams.data[0].max_players, 15, 'existing team squad limit increased');
    result = await request('auction/settings', { max_players_per_team: 4 }, 'PUT');
    assert.equal(result.response.status, 200);
    teams = await request('teams', undefined, 'GET');
    assert.equal(teams.data[0].max_players, 4, 'existing team squad limit decreased');
    for (const size of [2, 0, -1, 2.5]) {
      result = await request('auction/settings', { max_players_per_team: size, league_name: 'Must not save' }, 'PUT');
      assert.equal(result.response.status, 400);
    }
    result = await request('auction/state', undefined, 'GET');
    assert.equal(result.data.max_players_per_team, 4);
    assert.notEqual(result.data.league_name, 'Must not save', 'invalid settings leave other rules intact');
    result = await request('auction/sell', { team_id: 1, player_id: 1, bid_amount: 5500 });
    assert.equal(result.response.status, 200, 'sale below base price succeeds');
  } finally {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
    await rm(directory, { recursive: true, force: true });
  }
});
