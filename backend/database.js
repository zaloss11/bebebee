// database.js - Pure JavaScript JSON-based storage (SQLite-compatible API)
// Uses JSON files for persistence - no native modules required

const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '..', 'database');
const GAMES_FILE = path.join(DB_DIR, 'games.json');
const MOVES_FILE = path.join(DB_DIR, 'moves.json');
const EVENTS_FILE = path.join(DB_DIR, 'events.json');
const CONFIG_FILE = path.join(DB_DIR, 'config.json');

// Ensure directory exists
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

// Initialize files
const initFile = (file, defaultVal) => {
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(defaultVal));
};
initFile(GAMES_FILE, {});
initFile(MOVES_FILE, {});
initFile(EVENTS_FILE, {});
initFile(CONFIG_FILE, {
  admin_password: 'admin123',
  random_events_enabled: 'true',
  default_difficulty: 'medium',
  ai_vs_ai_speed: '1000'
});

const readJSON = (file) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { return {}; }
};

const writeJSON = (file, data) => {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

let moveCounter = 0;
let eventCounter = 0;

const gameOps = {
  createGame: (id, gameState, mode = 'pvp', difficulty = 'medium') => {
    const games = readJSON(GAMES_FILE);
    games[id] = {
      id, game_state: gameState, game_mode: mode, ai_difficulty: difficulty,
      status: 'playing', winner: null, turn_count: 0,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    };
    writeJSON(GAMES_FILE, games);
    return id;
  },

  getGame: (id) => {
    const games = readJSON(GAMES_FILE);
    return games[id] || null;
  },

  updateGame: (id, gameState, status, winner, turnCount) => {
    const games = readJSON(GAMES_FILE);
    if (games[id]) {
      games[id] = { ...games[id], game_state: gameState, status, winner, turn_count: turnCount, updated_at: new Date().toISOString() };
      writeJSON(GAMES_FILE, games);
    }
  },

  recordMove: (gameId, moveData) => {
    const moves = readJSON(MOVES_FILE);
    if (!moves[gameId]) moves[gameId] = [];
    moves[gameId].push({ id: ++moveCounter, ...moveData, created_at: new Date().toISOString() });
    // Keep only last 200 moves per game
    if (moves[gameId].length > 200) moves[gameId] = moves[gameId].slice(-200);
    writeJSON(MOVES_FILE, moves);
  },

  recordEvent: (gameId, turnNumber, eventType, eventData) => {
    const events = readJSON(EVENTS_FILE);
    if (!events[gameId]) events[gameId] = [];
    events[gameId].push({ id: ++eventCounter, game_id: gameId, turn_number: turnNumber, event_type: eventType, event_data: eventData });
    writeJSON(EVENTS_FILE, events);
  },

  getAllGames: (limit = 20) => {
    const games = readJSON(GAMES_FILE);
    return Object.values(games)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, limit)
      .map(g => ({ ...g, game_state: undefined }));
  },

  getGameMoves: (gameId) => {
    const moves = readJSON(MOVES_FILE);
    return (moves[gameId] || []).sort((a, b) => a.move_number - b.move_number);
  },

  getStats: () => {
    const games = Object.values(readJSON(GAMES_FILE));
    const completed = games.filter(g => g.status !== 'playing');
    const byWinner = {};
    completed.forEach(g => { if (g.winner) byWinner[g.winner] = (byWinner[g.winner] || 0) + 1; });
    const avgTurns = completed.length > 0 ? Math.round(completed.reduce((s, g) => s + (g.turn_count || 0), 0) / completed.length) : 0;
    return {
      total: games.length,
      completed: completed.length,
      byWinner: Object.entries(byWinner).map(([winner, count]) => ({ winner, count })),
      avgTurns
    };
  }
};

const adminOps = {
  getConfig: (key) => {
    const config = readJSON(CONFIG_FILE);
    return config[key] !== undefined ? String(config[key]) : null;
  },
  setConfig: (key, value) => {
    const config = readJSON(CONFIG_FILE);
    config[key] = String(value);
    writeJSON(CONFIG_FILE, config);
  },
  getAllConfig: () => {
    const config = readJSON(CONFIG_FILE);
    return Object.entries(config).map(([key, value]) => ({ key, value }));
  }
};

module.exports = { gameOps, adminOps };
