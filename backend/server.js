// server.js - Express Backend Server

const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');

const { gameOps, adminOps } = require('./database');
const { 
  createInitialGameState, 
  getLegalMoves, 
  getAllLegalMoves,
  isInCheck, 
  applyMoveToBoard,
  addXP,
  triggerRandomEvent,
  findKing
} = require('./gameEngine');
const { applyCombat } = require('./combatSystem');
const { calculateBoardPower } = require('./benchmark');
const { getBestMove, DIFFICULTY_DEPTHS } = require('./aiEngine');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve frontend in production
const frontendPath = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendPath));

// WebSocket for real-time updates
const gameClients = new Map(); // gameId -> Set of WebSocket clients

wss.on('connection', (ws) => {
  let currentGameId = null;

  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg);
      if (data.type === 'subscribe' && data.gameId) {
        currentGameId = data.gameId;
        if (!gameClients.has(currentGameId)) {
          gameClients.set(currentGameId, new Set());
        }
        gameClients.get(currentGameId).add(ws);
      }
    } catch (e) {}
  });

  ws.on('close', () => {
    if (currentGameId && gameClients.has(currentGameId)) {
      gameClients.get(currentGameId).delete(ws);
    }
  });
});

function broadcastToGame(gameId, data) {
  if (gameClients.has(gameId)) {
    const msg = JSON.stringify(data);
    gameClients.get(gameId).forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) ws.send(msg);
    });
  }
}

// ============ GAME LOGIC HELPERS ============

function processMove(gameState, fromRow, fromCol, toRow, toCol) {
  const board = gameState.board;
  const piece = board[fromRow][fromCol];
  if (!piece || piece.color !== gameState.currentTurn) {
    return { success: false, error: 'Invalid piece selection' };
  }

  const legalMoves = getLegalMoves(board, fromRow, fromCol, gameState.enPassantTarget, gameState.castlingRights);
  const move = legalMoves.find(m => m.row === toRow && m.col === toCol);
  if (!move) {
    return { success: false, error: 'Illegal move' };
  }

  let newBoard = board.map(r => r.map(p => p ? { ...p } : null));
  const target = newBoard[toRow][toCol];
  let combatResult = null;
  let capturedPiece = null;
  const combatLog = [];

  // RPG Combat - if capturing
  if (target && target.color !== piece.color) {
    const combat = applyCombat(gameState, fromRow, fromCol, toRow, toCol);
    combatResult = combat.combatResult;
    
    combatLog.push(...(combatResult.abilityLog || []));
    combatLog.push({
      type: 'damage',
      text: `${piece.color === 'white' ? '⚪' : '⚫'} ${piece.type} deals ${combat.damage} damage to ${target.type}!`,
      damage: combat.damage
    });

    if (combat.captured) {
      capturedPiece = { ...target };
      combatLog.push({
        type: 'capture',
        text: `${piece.color === 'white' ? '⚪' : '⚫'} ${piece.type} eliminates ${target.color} ${target.type}!`
      });
    } else {
      // Piece survives but is wounded
      newBoard[toRow][toCol] = { ...target, hp: Math.max(1, target.hp - combat.damage) };
      // Move is blocked - piece doesn't move if target survives
      // Update attacker XP for dealing damage
      let updatedAttacker = addXP({ ...newBoard[fromRow][fromCol] }, 5);
      newBoard[fromRow][fromCol] = updatedAttacker;

      const newState = {
        ...gameState,
        board: newBoard,
        currentTurn: piece.color === 'white' ? 'black' : 'white',
        turnCount: gameState.turnCount + 1,
        combatLog: [...(gameState.combatLog || []), ...combatLog].slice(-50),
        lastMove: { fromRow, fromCol, toRow, toCol, type: 'blocked_attack' }
      };

      return { success: true, gameState: newState, combatResult, combatLog };
    }
  }

  // Apply move to board
  newBoard = applyMoveToBoard(board, fromRow, fromCol, toRow, toCol, move.type, gameState.enPassantTarget);

  // XP gains
  let updatedAttacker = { ...newBoard[toRow][toCol] };
  updatedAttacker = addXP(updatedAttacker, 5); // XP per move

  if (capturedPiece) {
    updatedAttacker = addXP(updatedAttacker, 20); // XP for capture
  }

  newBoard[toRow][toCol] = updatedAttacker;

  // En passant capture
  if (move.type === 'enPassant' && move.captureRow !== undefined) {
    capturedPiece = board[move.captureRow][move.captureCol];
    newBoard[move.captureRow][move.captureCol] = null;
    combatLog.push({ type: 'capture', text: `En passant capture!` });
  }

  // Update castling rights
  const newCastlingRights = { ...gameState.castlingRights };
  if (piece.type === 'king') {
    newCastlingRights[piece.color] = { kingSide: false, queenSide: false };
  }
  if (piece.type === 'rook') {
    if (fromCol === 0) newCastlingRights[piece.color].queenSide = false;
    if (fromCol === 7) newCastlingRights[piece.color].kingSide = false;
  }

  // New en passant target
  const newEnPassant = move.type === 'doublePush' ? move.enPassant : null;

  const nextTurn = piece.color === 'white' ? 'black' : 'white';

  // Check detection
  const inCheck = isInCheck(newBoard, nextTurn);
  if (inCheck) {
    updatedAttacker = addXP(updatedAttacker, 10);
    newBoard[toRow][toCol] = updatedAttacker;
    combatLog.push({ type: 'check', text: `♟️ ${piece.color} gives check!` });
  }

  // Update captured pieces
  const newCaptured = {
    white: [...gameState.capturedPieces.white],
    black: [...gameState.capturedPieces.black]
  };
  if (capturedPiece) {
    newCaptured[piece.color].push(capturedPiece);
  }

  // Check for checkmate / stalemate
  const opponentMoves = getAllLegalMoves(newBoard, nextTurn, newEnPassant, newCastlingRights);
  let status = 'playing';
  let winner = null;

  if (opponentMoves.length === 0) {
    if (inCheck) {
      status = 'checkmate';
      winner = piece.color;
      // XP for winning
      newBoard[toRow][toCol] = addXP(newBoard[toRow][toCol], 100);
      combatLog.push({ type: 'game_end', text: `🏆 Checkmate! ${piece.color} wins!` });
    } else {
      status = 'stalemate';
      combatLog.push({ type: 'game_end', text: `🤝 Stalemate! Draw!` });
    }
  } else if (inCheck) {
    status = 'check';
  }

  // Update stats
  const newStats = {
    white: { ...gameState.stats.white },
    black: { ...gameState.stats.black }
  };
  if (combatResult) newStats[piece.color].totalDamage += combatResult.damage;
  if (capturedPiece) newStats[piece.color].captures++;
  if (inCheck) newStats[piece.color].checks++;

  // Move history
  const newMoveHistory = [...gameState.moveHistory, {
    from: { row: fromRow, col: fromCol },
    to: { row: toRow, col: toCol },
    piece: piece.type,
    color: piece.color,
    captured: capturedPiece?.type,
    type: move.type,
    turn: gameState.turnCount
  }];

  const newState = {
    ...gameState,
    board: newBoard,
    currentTurn: nextTurn,
    turnCount: gameState.turnCount + 1,
    status,
    winner,
    lastMove: { fromRow, fromCol, toRow, toCol, type: move.type },
    enPassantTarget: newEnPassant,
    castlingRights: newCastlingRights,
    capturedPieces: newCaptured,
    moveHistory: newMoveHistory,
    combatLog: [...(gameState.combatLog || []), ...combatLog].slice(-50),
    stats: newStats
  };

  return { success: true, gameState: newState, combatResult, combatLog };
}

// ============ API ROUTES ============

// Create new game
app.post('/api/games', (req, res) => {
  const { mode = 'pvp', difficulty = 'medium' } = req.body;
  const gameId = uuidv4();
  const gameState = createInitialGameState();
  gameOps.createGame(gameId, gameState, mode, difficulty);
  res.json({ gameId, gameState });
});

// Get game state
app.get('/api/games/:id', (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  res.json(game);
});

// Make a move
app.post('/api/games/:id/move', (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });

  const { fromRow, fromCol, toRow, toCol } = req.body;
  const gameState = game.game_state;

  const result = processMove(gameState, fromRow, fromCol, toRow, toCol);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  let finalState = result.gameState;

  // Check for random events
  const eventsEnabled = adminOps.getConfig('random_events_enabled') === 'true';
  let randomEvent = null;
  if (eventsEnabled && finalState.turnCount > 0 && finalState.turnCount % 10 === 0) {
    if (Math.random() < 0.6) {
      const eventResult = triggerRandomEvent(finalState);
      finalState = { ...finalState, board: eventResult.board };
      randomEvent = { name: eventResult.event.name, description: eventResult.event.description };
      gameOps.recordEvent(req.params.id, finalState.turnCount, eventResult.event.id, eventResult.event);
    }
  }

  gameOps.updateGame(req.params.id, finalState, finalState.status, finalState.winner, finalState.turnCount);
  gameOps.recordMove(req.params.id, {
    moveNumber: finalState.turnCount,
    color: gameState.currentTurn,
    fromRow, fromCol, toRow, toCol,
    type: 'move',
    pieceType: gameState.board[fromRow][fromCol]?.type,
    capturedPiece: gameState.board[toRow][toCol]?.type,
    damage: result.combatResult?.damage || 0
  });

  const power = calculateBoardPower(finalState.board);
  
  broadcastToGame(req.params.id, {
    type: 'game_update',
    gameState: finalState,
    power,
    randomEvent
  });

  res.json({ 
    gameState: finalState, 
    combatResult: result.combatResult,
    combatLog: result.combatLog,
    power,
    randomEvent
  });
});

// Get legal moves for a piece
app.get('/api/games/:id/moves/:row/:col', (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });

  const { row, col } = req.params;
  const { board, enPassantTarget, castlingRights } = game.game_state;
  const moves = getLegalMoves(board, parseInt(row), parseInt(col), enPassantTarget, castlingRights);
  res.json({ moves });
});

// Get AI move
app.post('/api/games/:id/ai-move', (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });

  const difficulty = req.body.difficulty || game.ai_difficulty || 'medium';
  const gameState = game.game_state;

  try {
    const bestMove = getBestMove(gameState, difficulty);
    if (!bestMove) return res.status(400).json({ error: 'No moves available' });

    const result = processMove(gameState, bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
    if (!result.success) return res.status(400).json({ error: result.error });

    gameOps.updateGame(req.params.id, result.gameState, result.gameState.status, result.gameState.winner, result.gameState.turnCount);
    const power = calculateBoardPower(result.gameState.board);

    broadcastToGame(req.params.id, {
      type: 'game_update',
      gameState: result.gameState,
      power
    });

    res.json({ 
      gameState: result.gameState, 
      move: bestMove,
      combatResult: result.combatResult,
      power
    });
  } catch (e) {
    console.error('AI error:', e);
    res.status(500).json({ error: 'AI calculation failed' });
  }
});

// Get board power
app.get('/api/games/:id/power', (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  const power = calculateBoardPower(game.game_state.board);
  res.json(power);
});

// ============ ADMIN ROUTES ============

function adminAuth(req, res, next) {
  const { password } = req.headers;
  const adminPassword = adminOps.getConfig('admin_password') || 'admin123';
  if (password !== adminPassword) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  const adminPassword = adminOps.getConfig('admin_password') || 'admin123';
  if (password === adminPassword) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

app.get('/api/admin/stats', adminAuth, (req, res) => {
  const stats = gameOps.getStats();
  const games = gameOps.getAllGames(10);
  const config = adminOps.getAllConfig();
  res.json({ stats, games, config });
});

app.post('/api/admin/config', adminAuth, (req, res) => {
  const { key, value } = req.body;
  adminOps.setConfig(key, value);
  res.json({ success: true });
});

// Admin: modify piece in game
app.post('/api/admin/games/:id/piece', adminAuth, (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });

  const { row, col, hp, xp, damage, level } = req.body;
  const gameState = { ...game.game_state };
  const piece = gameState.board[row][col];
  if (!piece) return res.status(404).json({ error: 'No piece at position' });

  if (hp !== undefined) piece.hp = Math.min(hp, piece.maxHP);
  if (xp !== undefined) piece.xp = xp;
  if (damage !== undefined) piece.damage = damage;
  if (level !== undefined) piece.level = level;

  gameState.board[row][col] = piece;
  gameOps.updateGame(req.params.id, gameState, gameState.status, gameState.winner, gameState.turnCount);
  
  broadcastToGame(req.params.id, { type: 'admin_update', gameState });
  res.json({ success: true, gameState });
});

// Admin: spawn piece
app.post('/api/admin/games/:id/spawn', adminAuth, (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });

  const { row, col, type, color } = req.body;
  const { createPiece } = require('./gameEngine');
  const gameState = { ...game.game_state };
  const newPiece = createPiece(type, color);
  gameState.board[row][col] = newPiece;
  
  gameOps.updateGame(req.params.id, gameState, gameState.status, gameState.winner, gameState.turnCount);
  broadcastToGame(req.params.id, { type: 'admin_update', gameState });
  res.json({ success: true, gameState });
});

// Admin: trigger random event manually
app.post('/api/admin/games/:id/event', adminAuth, (req, res) => {
  const game = gameOps.getGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });

  const gameState = game.game_state;
  const eventResult = triggerRandomEvent(gameState);
  const newState = { ...gameState, board: eventResult.board };
  
  gameOps.updateGame(req.params.id, newState, newState.status, newState.winner, newState.turnCount);
  broadcastToGame(req.params.id, { type: 'admin_update', gameState: newState, randomEvent: eventResult.event });
  res.json({ success: true, event: eventResult.event, gameState: newState });
});

// Admin: run AI vs AI simulation
app.post('/api/admin/simulate', adminAuth, (req, res) => {
  const { difficulty = 'easy', maxMoves = 100 } = req.body;
  const gameState = createInitialGameState();
  const gameId = uuidv4();
  gameOps.createGame(gameId, gameState, 'ai_vs_ai', difficulty);

  let currentState = gameState;
  let moveCount = 0;
  let result = 'in_progress';

  while (moveCount < maxMoves && currentState.status === 'playing') {
    const bestMove = getBestMove(currentState, difficulty);
    if (!bestMove) break;
    
    const moveResult = processMove(currentState, bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
    if (!moveResult.success) break;
    
    currentState = moveResult.gameState;
    moveCount++;
  }

  result = currentState.status;
  gameOps.updateGame(gameId, currentState, currentState.status, currentState.winner, currentState.turnCount);

  res.json({ 
    gameId,
    moves: moveCount,
    status: result,
    winner: currentState.winner,
    finalState: currentState
  });
});

// Get all games (admin)
app.get('/api/admin/games', adminAuth, (req, res) => {
  const games = gameOps.getAllGames(50);
  res.json(games);
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) res.status(200).send('RPG Chess backend is running. Please build the frontend.');
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🎮 RPG Chess Server running on port ${PORT}`);
  console.log(`🗄️  Database: ../database/rpgchess.db`);
  console.log(`🔑 Admin password: admin123`);
});
