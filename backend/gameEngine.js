// gameEngine.js - Core Chess + RPG Game Engine

const PIECE_STATS = {
  pawn:   { maxHP: 30,  damage: 10, baseValue: 1  },
  knight: { maxHP: 60,  damage: 25, baseValue: 3  },
  bishop: { maxHP: 50,  damage: 20, baseValue: 3  },
  rook:   { maxHP: 80,  damage: 30, baseValue: 5  },
  queen:  { maxHP: 120, damage: 40, baseValue: 9  },
  king:   { maxHP: 100, damage: 15, baseValue: 100 }
};

const PIECE_SYMBOLS = {
  white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
  black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' }
};

function createPiece(type, color, id) {
  const stats = PIECE_STATS[type];
  return {
    id: id || `${color}_${type}_${Date.now()}_${Math.random()}`,
    type,
    color,
    hp: stats.maxHP,
    maxHP: stats.maxHP,
    damage: stats.damage,
    level: 1,
    xp: 0,
    symbol: PIECE_SYMBOLS[color][type],
    hasMoved: false,
    // Special ability cooldown
    abilityCooldown: 0
  };
}

function createInitialBoard() {
  const board = Array(8).fill(null).map(() => Array(8).fill(null));
  const backRank = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

  backRank.forEach((type, col) => {
    board[0][col] = createPiece(type, 'black', `black_${type}_${col}`);
    board[7][col] = createPiece(type, 'white', `white_${type}_${col}`);
  });

  for (let col = 0; col < 8; col++) {
    board[1][col] = createPiece('pawn', 'black', `black_pawn_${col}`);
    board[6][col] = createPiece('pawn', 'white', `white_pawn_${col}`);
  }

  return board;
}

function createInitialGameState() {
  return {
    board: createInitialBoard(),
    currentTurn: 'white',
    turnCount: 0,
    status: 'playing', // 'playing', 'check', 'checkmate', 'stalemate', 'draw'
    winner: null,
    selectedPiece: null,
    lastMove: null,
    enPassantTarget: null,
    castlingRights: {
      white: { kingSide: true, queenSide: true },
      black: { kingSide: true, queenSide: true }
    },
    capturedPieces: { white: [], black: [] },
    moveHistory: [],
    combatLog: [],
    randomEvents: [],
    nextEventTurn: 5,
    stats: {
      white: { totalDamage: 0, captures: 0, checks: 0 },
      black: { totalDamage: 0, captures: 0, checks: 0 }
    }
  };
}

// ============ MOVE GENERATION ============

function isInBounds(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function getPawnMoves(board, row, col, piece, enPassantTarget) {
  const moves = [];
  const dir = piece.color === 'white' ? -1 : 1;
  const startRow = piece.color === 'white' ? 6 : 1;

  // Forward move
  if (isInBounds(row + dir, col) && !board[row + dir][col]) {
    moves.push({ row: row + dir, col, type: 'move' });
    // Double forward from start
    if (row === startRow && !board[row + 2 * dir][col]) {
      moves.push({ row: row + 2 * dir, col, type: 'doublePush', enPassant: { row: row + dir, col } });
    }
  }

  // Captures
  [-1, 1].forEach(dc => {
    const nr = row + dir, nc = col + dc;
    if (isInBounds(nr, nc)) {
      if (board[nr][nc] && board[nr][nc].color !== piece.color) {
        moves.push({ row: nr, col: nc, type: 'capture' });
      }
      // En passant
      if (enPassantTarget && enPassantTarget.row === nr && enPassantTarget.col === nc) {
        moves.push({ row: nr, col: nc, type: 'enPassant', captureRow: row, captureCol: nc });
      }
    }
  });

  return moves;
}

function getKnightMoves(board, row, col, piece) {
  const moves = [];
  const deltas = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  deltas.forEach(([dr, dc]) => {
    const nr = row + dr, nc = col + dc;
    if (isInBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target || target.color !== piece.color) {
        moves.push({ row: nr, col: nc, type: target ? 'capture' : 'move' });
      }
    }
  });
  return moves;
}

function getSlidingMoves(board, row, col, piece, directions) {
  const moves = [];
  directions.forEach(([dr, dc]) => {
    let nr = row + dr, nc = col + dc;
    while (isInBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target) {
        moves.push({ row: nr, col: nc, type: 'move' });
      } else {
        if (target.color !== piece.color) {
          moves.push({ row: nr, col: nc, type: 'capture' });
        }
        break;
      }
      nr += dr; nc += dc;
    }
  });
  return moves;
}

function getBishopMoves(board, row, col, piece) {
  return getSlidingMoves(board, row, col, piece, [[-1,-1],[-1,1],[1,-1],[1,1]]);
}

function getRookMoves(board, row, col, piece) {
  return getSlidingMoves(board, row, col, piece, [[-1,0],[1,0],[0,-1],[0,1]]);
}

function getQueenMoves(board, row, col, piece) {
  return getSlidingMoves(board, row, col, piece, 
    [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]);
}

function getKingMoves(board, row, col, piece, castlingRights) {
  const moves = [];
  const deltas = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  deltas.forEach(([dr, dc]) => {
    const nr = row + dr, nc = col + dc;
    if (isInBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target || target.color !== piece.color) {
        moves.push({ row: nr, col: nc, type: target ? 'capture' : 'move' });
      }
    }
  });

  // Castling
  if (castlingRights) {
    const rights = castlingRights[piece.color];
    const backRow = piece.color === 'white' ? 7 : 0;
    if (row === backRow && col === 4 && !piece.hasMoved) {
      // King-side
      if (rights.kingSide && !board[backRow][5] && !board[backRow][6] &&
          board[backRow][7] && !board[backRow][7].hasMoved) {
        moves.push({ row: backRow, col: 6, type: 'castleKingSide' });
      }
      // Queen-side
      if (rights.queenSide && !board[backRow][3] && !board[backRow][2] && !board[backRow][1] &&
          board[backRow][0] && !board[backRow][0].hasMoved) {
        moves.push({ row: backRow, col: 2, type: 'castleQueenSide' });
      }
    }
  }

  return moves;
}

function getRawMoves(board, row, col, enPassantTarget, castlingRights) {
  const piece = board[row][col];
  if (!piece) return [];
  switch (piece.type) {
    case 'pawn':   return getPawnMoves(board, row, col, piece, enPassantTarget);
    case 'knight': return getKnightMoves(board, row, col, piece);
    case 'bishop': return getBishopMoves(board, row, col, piece);
    case 'rook':   return getRookMoves(board, row, col, piece);
    case 'queen':  return getQueenMoves(board, row, col, piece);
    case 'king':   return getKingMoves(board, row, col, piece, castlingRights);
    default: return [];
  }
}

function findKing(board, color) {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c] && board[r][c].type === 'king' && board[r][c].color === color)
        return { row: r, col: c };
  return null;
}

function isSquareAttacked(board, row, col, byColor) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === byColor) {
        const moves = getRawMoves(board, r, c, null, null);
        if (moves.some(m => m.row === row && m.col === col)) return true;
      }
    }
  }
  return false;
}

function isInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  const opponent = color === 'white' ? 'black' : 'white';
  return isSquareAttacked(board, king.row, king.col, opponent);
}

function applyMoveToBoard(board, fromRow, fromCol, toRow, toCol, moveType, enPassantTarget) {
  const newBoard = board.map(r => r.map(p => p ? { ...p } : null));
  const piece = { ...newBoard[fromRow][fromCol], hasMoved: true };

  newBoard[toRow][toCol] = piece;
  newBoard[fromRow][fromCol] = null;

  if (moveType === 'enPassant') {
    newBoard[fromRow][toCol] = null;
  }

  if (moveType === 'castleKingSide') {
    const backRow = piece.color === 'white' ? 7 : 0;
    newBoard[backRow][5] = { ...newBoard[backRow][7], hasMoved: true };
    newBoard[backRow][7] = null;
  }
  if (moveType === 'castleQueenSide') {
    const backRow = piece.color === 'white' ? 7 : 0;
    newBoard[backRow][3] = { ...newBoard[backRow][0], hasMoved: true };
    newBoard[backRow][0] = null;
  }

  // Pawn promotion
  if (piece.type === 'pawn') {
    if ((piece.color === 'white' && toRow === 0) || (piece.color === 'black' && toRow === 7)) {
      const queenStats = PIECE_STATS['queen'];
      newBoard[toRow][toCol] = {
        ...piece,
        type: 'queen',
        maxHP: queenStats.maxHP,
        hp: queenStats.maxHP,
        damage: queenStats.damage,
        symbol: PIECE_SYMBOLS[piece.color]['queen']
      };
    }
  }

  return newBoard;
}

function getLegalMoves(board, row, col, enPassantTarget, castlingRights) {
  const piece = board[row][col];
  if (!piece) return [];
  const rawMoves = getRawMoves(board, row, col, enPassantTarget, castlingRights);
  const legal = [];

  for (const move of rawMoves) {
    const testBoard = applyMoveToBoard(board, row, col, move.row, move.col, move.type, enPassantTarget);
    if (!isInCheck(testBoard, piece.color)) {
      legal.push(move);
    }
  }

  return legal;
}

function getAllLegalMoves(board, color, enPassantTarget, castlingRights) {
  const allMoves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] && board[r][c].color === color) {
        const moves = getLegalMoves(board, r, c, enPassantTarget, castlingRights);
        moves.forEach(m => allMoves.push({ fromRow: r, fromCol: c, toRow: m.row, toCol: m.col, ...m }));
      }
    }
  }
  return allMoves;
}

// ============ XP & LEVEL SYSTEM ============

function addXP(piece, amount) {
  const updated = { ...piece };
  updated.xp += amount;
  const xpForNextLevel = updated.level * 100;
  while (updated.xp >= xpForNextLevel) {
    updated.xp -= xpForNextLevel;
    updated.level += 1;
    updated.maxHP = Math.floor(PIECE_STATS[updated.type].maxHP * (1 + updated.level * 0.1));
    updated.hp = Math.min(updated.hp + 20, updated.maxHP);
    updated.damage = Math.floor(PIECE_STATS[updated.type].damage * (1 + updated.level * 0.05));
  }
  return updated;
}

// ============ RANDOM EVENTS ============

const RANDOM_EVENTS = [
  {
    id: 'healing_rain',
    name: '🌧️ Healing Rain',
    description: 'All pieces restore 15 HP',
    effect: (board) => {
      const newBoard = board.map(row => row.map(piece => 
        piece ? { ...piece, hp: Math.min(piece.hp + 15, piece.maxHP) } : null
      ));
      return { board: newBoard };
    }
  },
  {
    id: 'meteor_strike',
    name: '☄️ Meteor Strike',
    description: 'Random piece loses 20 HP',
    effect: (board) => {
      const pieces = [];
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++)
          if (board[r][c]) pieces.push({ r, c });
      if (!pieces.length) return { board };
      const target = pieces[Math.floor(Math.random() * pieces.length)];
      const newBoard = board.map(row => row.map(p => p ? { ...p } : null));
      newBoard[target.r][target.c] = { ...newBoard[target.r][target.c], hp: Math.max(1, newBoard[target.r][target.c].hp - 20) };
      return { board: newBoard, targetPiece: newBoard[target.r][target.c] };
    }
  },
  {
    id: 'damage_buff',
    name: '⚔️ Rage Surge',
    description: 'Current player\'s pieces gain +5 damage for this turn',
    effect: (board, currentTurn) => {
      const newBoard = board.map(row => row.map(piece =>
        (piece && piece.color === currentTurn) ? { ...piece, damage: piece.damage + 5 } : piece
      ));
      return { board: newBoard };
    }
  },
  {
    id: 'xp_bonus',
    name: '✨ XP Surge',
    description: 'All pieces gain 30 XP',
    effect: (board) => {
      const newBoard = board.map(row => row.map(piece =>
        piece ? addXP(piece, 30) : null
      ));
      return { board: newBoard };
    }
  }
];

function triggerRandomEvent(gameState) {
  const event = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
  const result = event.effect(gameState.board, gameState.currentTurn);
  return {
    event,
    board: result.board
  };
}

module.exports = {
  PIECE_STATS,
  PIECE_SYMBOLS,
  createPiece,
  createInitialBoard,
  createInitialGameState,
  getRawMoves,
  getLegalMoves,
  getAllLegalMoves,
  isInCheck,
  isSquareAttacked,
  findKing,
  applyMoveToBoard,
  addXP,
  triggerRandomEvent,
  RANDOM_EVENTS
};
