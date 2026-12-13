import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';
import dotenv from 'dotenv';

dotenv.config();
const directory = process.env.AUCTION_DB_DIR || path.dirname(fileURLToPath(import.meta.url));
fs.mkdirSync(directory, { recursive: true });
const schema = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql'), 'utf8');
const context = new AsyncLocalStorage();
const connections = new Map();
function openDatabase(id) {
  if (connections.has(id)) return connections.get(id);
  const filename = id === 'default' ? 'auction.db' : `league-${id}.db`;
  const database = new Database(path.join(directory, filename));
  database.pragma('foreign_keys = ON');
  database.exec(schema);
  if (!database.prepare('SELECT id FROM auction_settings WHERE id = 1').get()) {
    database.prepare('INSERT INTO auction_settings (id) VALUES (1)').run();
  }
  connections.set(id, database);
  return database;
}
const registry = openDatabase('default');
registry.exec("CREATE TABLE IF NOT EXISTS league_registry (id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
registry.prepare("INSERT OR IGNORE INTO league_registry (id) VALUES ('default')").run();
export function hasLeague(id) { return !!registry.prepare('SELECT 1 FROM league_registry WHERE id = ?').get(id); }
export function withLeague(id, callback) { return context.run(id, callback); }
export function currentLeague() { return context.getStore() || 'default'; }
export function listLeagues() {
  return registry.prepare('SELECT id, created_at FROM league_registry ORDER BY created_at, rowid').all().map(({id, created_at}) => {
    const leagueDb = openDatabase(id);
    const settings = leagueDb.prepare('SELECT league_name, auction_status FROM auction_settings WHERE id = 1').get();
    return { id, created_at, ...settings, team_count: leagueDb.prepare('SELECT COUNT(*) AS count FROM teams').get().count, player_count: leagueDb.prepare('SELECT COUNT(*) AS count FROM players').get().count };
  });
}
export function createLeague(name) {
  const id = randomUUID();
  const leagueDb = openDatabase(id);
  try {
    leagueDb.prepare('UPDATE auction_settings SET league_name = ? WHERE id = 1').run(name);
    registry.prepare('INSERT INTO league_registry (id) VALUES (?)').run(id);
  } catch (error) {
    leagueDb.close(); connections.delete(id); fs.unlinkSync(path.join(directory, `league-${id}.db`)); throw error;
  }
  return listLeagues().find(league => league.id === id);
}
const db = new Proxy({}, { get(_target, property) { const database = openDatabase(currentLeague()); const value = database[property]; return typeof value === 'function' ? value.bind(database) : value; } });
export default db;
