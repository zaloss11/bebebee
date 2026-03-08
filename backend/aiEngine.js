// aiEngine.js - Chess AI with Minimax, Alpha-Beta, Iterative Deepening

const { 
  getAllLegalMoves, 
  getLegalMoves,
  applyMoveToBoard,
  isInCheck, 
  findKing,
  PIECE_STATS
} = require('./gameEngine');

const DIFFICULTY_DEPTHS = { easy: 2, medium: 4, hard: 6 };

// Transposition table
const transpositionTable = new Map();
const TT_SIZE = 100000;

function boardHash(board, turn) {
  let hash = turn;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p) hash += `${r}${c}${p.type[0]}${p.color[0]}${Math.floor(p.hp)}${p.level}`;
    }
  }
  return hash;
}

// ============ EVALUATION FUNCTION ============

const POSITION_BONUS = {
  pawn: [
    [0,0,0,0,0,0,0,0],[5,5,5,5,5,5,5,5],[1,1,2,3,3,2,1,1],
    [0.5,0.5,1,2.5,2.5,1,0.5,0.5],[0,0,0,2,2,0,0,0],
    [0.5,-0.5,-1,0,0,-1,-0.5,0.5],[0.5,1,1,-2,-2,1,1,0.5],[0,0,0,0,0,0,0,0]
  ],
  knight: [
    [-5,-4,-3,-3,-3,-3,-4,-5],[-4,-2,0,0,0,0,-2,-4],[-3,0,1,1.5,1.5,1,0,-3],
    [-3,0.5,1.5,2,2,1.5,0.5,-3],[-3,0,1.5,2,2,1.5,0,-3],[-3,0.5,1,1.5,1.5,1,0.5,-3],
    [-4,-2,0,0.5,0.5,0,-2,-4],[-5,-4,-3,-3,-3,-3,-4,-5]
  ],
  king: [
    [-3,-4,-4,-5,-5,-4,-4,-3],[-3,-4,-4,-5,-5,-4,-4,-3],[-3,-4,-4,-5,-5,-4,-4,-3],
    [-3,-4,-4,-5,-5,-4,-4,-3],[-2,-3,-3,-4,-4,-3,-3,-2],[-1,-2,-2,-2,-2,-2,-2,-1],
    [2,2,0,0,0,0,2,2],[2,3,1,0,0,1,3,2]
  ]
};

function evaluateBoard(board, maximizingColor) {
  let score = 0;
  
  const whiteInCheck = isInCheck(board, 'white');
  const blackInCheck = isInCheck(board, 'black');
  if (whiteInCheck) score -= 50;
  if (blackInCheck) score += 50;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;

      const baseValue = PIECE_STATS[piece.type].baseValue * 100;
      const hpRatio = piece.hp / piece.maxHP;
      const levelBonus = piece.level * 10;
      
      // Center control
      const centerBonus = (3 - Math.abs(r - 3.5)) * (3 - Math.abs(c - 3.5)) * 1.5;
      
      // Position table bonus
      let posBonus = 0;
      const posTable = POSITION_BONUS[piece.type];
      if (posTable) {
        const tableRow = piece.color === 'white' ? r : (7 - r);
        posBonus = (posTable[tableRow] ? posTable[tableRow][c] : 0) || 0;
      }
      
      const pieceScore = baseValue * hpRatio + levelBonus + centerBonus + posBonus;

      if (piece.color === 'white') score += pieceScore;
      else score -= pieceScore;
    }
  }

  return maximizingColor === 'white' ? score : -score;
}

// ============ MOVE ORDERING ============

function orderMoves(board, moves) {
  return moves.sort((a, b) => {
    const scoreMove = (m) => {
      let s = 0;
      const toR = m.toRow;
      const toC = m.toCol;
      const fromR = m.fromRow;
      const fromC = m.fromCol;
      if (toR === undefined || toC === undefined) return 0;
      const target = board[toR] ? board[toR][toC] : null;
      const attacker = (fromR !== undefined && fromC !== undefined && board[fromR]) ? board[fromR][fromC] : null;
      if (target && attacker) {
        s += (PIECE_STATS[target.type]?.baseValue || 0) * 10 - (PIECE_STATS[attacker.type]?.baseValue || 0);
      }
      if (m.type === 'castleKingSide' || m.type === 'castleQueenSide') s += 5;
      return s;
    };
    return scoreMove(b) - scoreMove(a);
  });
}

// ============ QUIESCENCE SEARCH ============

function quiescence(board, alpha, beta, maximizingColor, currentColor, depth, enPassantTarget, castlingRights) {
  const standPat = evaluateBoard(board, maximizingColor);
  if (depth <= 0) return standPat;
  if (standPat >= beta) return beta;
  if (alpha < standPat) alpha = standPat;

  const allMoves = getAllLegalMoves(board, currentColor, enPassantTarget, castlingRights);
  const captureMoves = allMoves.filter(m => m.toRow !== undefined && board[m.toRow] && board[m.toRow][m.toCol]);

  for (const move of captureMoves) {
    const newBoard = applyMoveToBoard(board, move.fromRow, move.fromCol, move.toRow, move.toCol, move.type, enPassantTarget);
    const opponent = currentColor === 'white' ? 'black' : 'white';
    const score = -quiescence(newBoard, -beta, -alpha, maximizingColor, opponent, depth - 1, null, castlingRights);
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

// ============ MINIMAX WITH ALPHA-BETA ============

function minimax(board, depth, alpha, beta, maximizingColor, currentColor, enPassantTarget, castlingRights) {
  const hash = boardHash(board, currentColor);
  const cached = transpositionTable.get(hash);
  if (cached && cached.depth >= depth) return cached.score;

  const allMoves = getAllLegalMoves(board, currentColor, enPassantTarget, castlingRights);

  if (allMoves.length === 0) {
    if (isInCheck(board, currentColor)) {
      return currentColor === maximizingColor ? -100000 : 100000;
    }
    return 0; // Stalemate
  }

  if (depth <= 0) {
    return quiescence(board, alpha, beta, maximizingColor, currentColor, 2, enPassantTarget, castlingRights);
  }

  const orderedMoves = orderMoves(board, [...allMoves]);
  const isMaximizing = currentColor === maximizingColor;
  let bestScore = isMaximizing ? -Infinity : Infinity;

  for (const move of orderedMoves) {
    const newBoard = applyMoveToBoard(board, move.fromRow, move.fromCol, move.toRow, move.toCol, move.type, enPassantTarget);
    const opponent = currentColor === 'white' ? 'black' : 'white';
    const newEnPassant = move.type === 'doublePush' ? move.enPassant : null;

    const score = minimax(newBoard, depth - 1, alpha, beta, maximizingColor, opponent, newEnPassant, castlingRights);

    if (isMaximizing) {
      bestScore = Math.max(bestScore, score);
      alpha = Math.max(alpha, score);
    } else {
      bestScore = Math.min(bestScore, score);
      beta = Math.min(beta, score);
    }

    if (beta <= alpha) break;
  }

  if (transpositionTable.size > TT_SIZE) {
    const firstKey = transpositionTable.keys().next().value;
    transpositionTable.delete(firstKey);
  }
  transpositionTable.set(hash, { score: bestScore, depth });

  return bestScore;
}

// ============ ITERATIVE DEEPENING ============

function getBestMove(gameState, difficulty = 'medium') {
  const maxDepth = DIFFICULTY_DEPTHS[difficulty] || 4;
  const { board, currentTurn, enPassantTarget, castlingRights } = gameState;
  
  transpositionTable.clear();

  const allMoves = getAllLegalMoves(board, currentTurn, enPassantTarget, castlingRights);
  if (allMoves.length === 0) return null;
  if (allMoves.length === 1) return allMoves[0];

  let bestMove = allMoves[0];

  // Iterative deepening
  for (let depth = 1; depth <= maxDepth; depth++) {
    let currentBest = null;
    let currentBestScore = -Infinity;

    const orderedMoves = orderMoves(board, [...allMoves]);

    for (const move of orderedMoves) {
      const newBoard = applyMoveToBoard(board, move.fromRow, move.fromCol, move.toRow, move.toCol, move.type, enPassantTarget);
      const opponent = currentTurn === 'white' ? 'black' : 'white';
      const newEnPassant = move.type === 'doublePush' ? move.enPassant : null;

      const score = minimax(newBoard, depth - 1, -Infinity, Infinity, currentTurn, opponent, newEnPassant, castlingRights);

      if (score > currentBestScore) {
        currentBestScore = score;
        currentBest = move;
      }
    }

    if (currentBest) {
      bestMove = currentBest;
    }

    if (currentBestScore >= 90000) break;
  }

  return bestMove;
}

module.exports = { getBestMove, DIFFICULTY_DEPTHS };
