// types/index.ts

export type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';
export type PieceColor = 'white' | 'black';

export interface Piece {
  id: string;
  type: PieceType;
  color: PieceColor;
  hp: number;
  maxHP: number;
  damage: number;
  level: number;
  xp: number;
  symbol: string;
  hasMoved: boolean;
  abilityCooldown: number;
}

export interface Move {
  row: number;
  col: number;
  type: string;
  fromRow?: number;
  fromCol?: number;
  enPassant?: { row: number; col: number };
}

export interface CombatResult {
  attacker: Piece;
  target: Piece;
  damage: number;
  extraAttack: boolean;
  captured: boolean;
  abilityLog: CombatLogEntry[];
  newTargetHP: number;
}

export interface CombatLogEntry {
  type: 'damage' | 'capture' | 'ability' | 'check' | 'game_end' | 'event';
  text: string;
  color?: PieceColor;
  damage?: number;
}

export interface MoveHistory {
  from: { row: number; col: number };
  to: { row: number; col: number };
  piece: PieceType;
  color: PieceColor;
  captured?: PieceType;
  type: string;
  turn: number;
}

export interface BoardPower {
  white: number;
  black: number;
  whitePercent: number;
  blackPercent: number;
}

export interface GameStats {
  white: { totalDamage: number; captures: number; checks: number };
  black: { totalDamage: number; captures: number; checks: number };
}

export interface CastlingRights {
  white: { kingSide: boolean; queenSide: boolean };
  black: { kingSide: boolean; queenSide: boolean };
}

export interface CapturedPieces {
  white: Piece[];
  black: Piece[];
}

export interface GameState {
  board: (Piece | null)[][];
  currentTurn: PieceColor;
  turnCount: number;
  status: 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw';
  winner: PieceColor | null;
  selectedPiece: { row: number; col: number } | null;
  lastMove: { fromRow: number; fromCol: number; toRow: number; toCol: number; type: string } | null;
  enPassantTarget: { row: number; col: number } | null;
  castlingRights: CastlingRights;
  capturedPieces: CapturedPieces;
  moveHistory: MoveHistory[];
  combatLog: CombatLogEntry[];
  randomEvents: any[];
  stats: GameStats;
}

export interface DamageNumber {
  id: string;
  damage: number;
  row: number;
  col: number;
  color: string;
  isExtra?: boolean;
}

export type GameMode = 'pvp' | 'pvc' | 'ai_vs_ai';
export type Difficulty = 'easy' | 'medium' | 'hard';
