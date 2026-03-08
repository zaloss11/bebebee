// benchmark.js - Position Power Benchmark

const { PIECE_STATS } = require('./gameEngine');

// Position bonus tables (standard chess piece-square tables)
const POSITION_TABLES = {
  pawn: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ],
  knight: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  bishop: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  rook: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0]
  ],
  queen: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [-5,   0,  5,  5,  5,  5,  0, -5],
    [0,    0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  king: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20,  20,  0,  0,  0,  0, 20, 20],
    [20,  30, 10,  0,  0, 10, 30, 20]
  ]
};

function getPositionBonus(type, row, col, color) {
  const table = POSITION_TABLES[type];
  if (!table) return 0;
  const tableRow = color === 'white' ? row : (7 - row);
  return table[tableRow][col] * 0.01; // Scale down
}

function calculatePiecePower(piece, row, col) {
  const baseValue = PIECE_STATS[piece.type].baseValue;
  const hpRatio = piece.hp / piece.maxHP;
  const levelBonus = 1 + piece.level * 0.1;
  const posBonus = 1 + getPositionBonus(piece.type, row, col, piece.color);
  
  return baseValue * hpRatio * levelBonus * posBonus;
}

function calculateBoardPower(board) {
  let whitePower = 0;
  let blackPower = 0;
  const pieceDetails = { white: [], black: [] };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        const power = calculatePiecePower(piece, r, c);
        if (piece.color === 'white') {
          whitePower += power;
          pieceDetails.white.push({ piece, power, row: r, col: c });
        } else {
          blackPower += power;
          pieceDetails.black.push({ piece, power, row: r, col: c });
        }
      }
    }
  }

  const total = whitePower + blackPower;
  const whitePercent = total > 0 ? (whitePower / total) * 100 : 50;

  return {
    white: Math.round(whitePower * 100) / 100,
    black: Math.round(blackPower * 100) / 100,
    whitePercent: Math.round(whitePercent * 10) / 10,
    blackPercent: Math.round((100 - whitePercent) * 10) / 10,
    pieceDetails
  };
}

module.exports = { calculateBoardPower, calculatePiecePower, getPositionBonus };
