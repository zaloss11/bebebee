// components/Board.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { GameState, Piece, Move, DamageNumber, PieceColor } from '../types';
import { api } from '../utils/api';
import HPBar from './HPBar';

interface BoardProps {
  gameState: GameState;
  gameId: string;
  gameMode: string;
  aiColor: PieceColor;
  onGameStateUpdate: (state: GameState, combatLog?: any[]) => void;
  onCombatResult?: (result: any) => void;
}

const PIECE_ABILITY_NAMES: Record<string, string> = {
  pawn: 'Last Stand', knight: 'Backstab', bishop: 'Pierce',
  rook: 'Fortify', queen: 'Multi Strike', king: 'Aura'
};

const ABILITY_ICONS: Record<string, string> = {
  pawn: '🔥', knight: '🗡️', bishop: '✨', rook: '🛡️', queen: '⚡', king: '👑'
};

const COL_LABELS = ['a','b','c','d','e','f','g','h'];

export default function Board({ gameState, gameId, gameMode, aiColor, onGameStateUpdate, onCombatResult }: BoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<{ row: number; col: number } | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [damageNumbers, setDamageNumbers] = useState<DamageNumber[]>([]);
  const [animatingPiece, setAnimatingPiece] = useState<string | null>(null);
  const [hitPiece, setHitPiece] = useState<string | null>(null);
  const [isLoadingMove, setIsLoadingMove] = useState(false);

  const showDamage = useCallback((damage: number, row: number, col: number, isExtra = false) => {
    const id = `dmg_${Date.now()}_${Math.random()}`;
    setDamageNumbers(prev => [...prev, { id, damage, row, col, color: isExtra ? '#f39c12' : '#e74c3c', isExtra }]);
    setTimeout(() => setDamageNumbers(prev => prev.filter(d => d.id !== id)), 1200);
  }, []);

  const handleSquareClick = useCallback(async (row: number, col: number) => {
    if (isLoadingMove) return;
    if (gameState.status === 'checkmate' || gameState.status === 'stalemate') return;

    const isPlayerTurn = gameMode === 'pvp' || gameState.currentTurn !== aiColor;
    if (!isPlayerTurn) return;

    const piece = gameState.board[row][col];

    // If clicking a valid move target
    if (selectedSquare && legalMoves.some(m => m.row === row && m.col === col)) {
      setIsLoadingMove(true);
      try {
        const result = await api.makeMove(gameId, selectedSquare.row, selectedSquare.col, row, col);
        
        if (result.combatResult) {
          const target = gameState.board[row][col];
          if (target) {
            setHitPiece(target.id);
            setTimeout(() => setHitPiece(null), 400);
          }
          showDamage(result.combatResult.damage, row, col);
          if (result.combatResult.extraAttack) {
            setTimeout(() => showDamage(result.combatResult.damage, row, col, true), 300);
          }
        }

        onGameStateUpdate(result.gameState, result.combatLog);
        if (onCombatResult && result.combatResult) onCombatResult(result.combatResult);
      } catch (e: any) {
        console.error('Move failed:', e);
      } finally {
        setIsLoadingMove(false);
        setSelectedSquare(null);
        setLegalMoves([]);
      }
      return;
    }

    // Select a piece
    if (piece && piece.color === gameState.currentTurn) {
      if (selectedSquare?.row === row && selectedSquare?.col === col) {
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }
      setSelectedSquare({ row, col });
      try {
        const moves = await api.getLegalMoves(gameId, row, col);
        setLegalMoves(moves);
      } catch (e) {
        setLegalMoves([]);
      }
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  }, [gameState, gameId, selectedSquare, legalMoves, isLoadingMove, gameMode, aiColor, showDamage, onGameStateUpdate, onCombatResult]);

  // Determine square type
  const getSquareClasses = (row: number, col: number): string => {
    const isLight = (row + col) % 2 === 0;
    const isSelected = selectedSquare?.row === row && selectedSquare?.col === col;
    const isValidMove = legalMoves.some(m => m.row === row && m.col === col);
    const isLastMoveFrom = gameState.lastMove?.fromRow === row && gameState.lastMove?.fromCol === col;
    const isLastMoveTo = gameState.lastMove?.toRow === row && gameState.lastMove?.toCol === col;
    
    // Check highlight
    const piece = gameState.board[row][col];
    const isKingInCheck = piece?.type === 'king' && piece?.color === gameState.currentTurn && 
      (gameState.status === 'check' || gameState.status === 'checkmate');

    let classes = `chess-square ${isLight ? 'square-light' : 'square-dark'}`;
    if (isSelected) classes += ' square-selected';
    if (isValidMove) classes += ' square-valid';
    if ((isLastMoveFrom || isLastMoveTo) && !isSelected) classes += ' square-last-move';
    if (isKingInCheck) classes += ' square-check';
    return classes;
  };

  const getHPColor = (piece: Piece): string => {
    const ratio = piece.hp / piece.maxHP;
    if (ratio > 0.6) return 'var(--hp-high)';
    if (ratio > 0.3) return 'var(--hp-mid)';
    return 'var(--hp-low)';
  };

  const isValidMoveTarget = (row: number, col: number) => legalMoves.some(m => m.row === row && m.col === col);

  return (
    <div style={{ position: 'relative', userSelect: 'none' }}>
      <style>{`
        .chess-board {
          display: grid;
          grid-template-columns: 20px repeat(8, 1fr);
          grid-template-rows: repeat(8, 1fr) 20px;
          width: min(560px, 90vw);
          height: min(560px, 90vw);
          border: 3px solid var(--gold-dim);
          box-shadow: 0 0 40px rgba(201,168,76,0.15), 0 0 80px rgba(0,0,0,0.8);
          position: relative;
        }
        .rank-label {
          display: flex; align-items: center; justify-content: center;
          font-family: 'Cinzel', serif; font-size: 0.6rem; color: var(--gold-dim);
          background: var(--bg-deepest);
        }
        .file-label {
          display: flex; align-items: center; justify-content: center;
          font-family: 'Cinzel', serif; font-size: 0.6rem; color: var(--gold-dim);
          background: var(--bg-deepest);
        }
        .corner-cell { background: var(--bg-deepest); }
        .chess-square {
          position: relative;
          cursor: pointer;
          overflow: visible;
          transition: filter 0.1s;
        }
        .square-light { background: var(--square-light); }
        .square-dark { background: var(--square-dark); }
        .square-selected { background: #f0c040 !important; box-shadow: inset 0 0 0 3px rgba(255,200,0,0.8); }
        .square-valid::after {
          content: '';
          position: absolute;
          inset: 0;
          background: rgba(46,204,113,0.35);
          pointer-events: none;
          z-index: 2;
        }
        .square-valid.has-piece::after {
          background: rgba(231,76,60,0.35);
          border: 3px solid rgba(231,76,60,0.6);
        }
        .square-last-move { background: rgba(74,63,122,0.5) !important; }
        .square-check { background: rgba(192,57,43,0.7) !important; animation: check-pulse 1s infinite; }
        .chess-square:hover:not(.square-selected) { filter: brightness(1.2); }
        .piece-container {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          z-index: 3;
        }
        .piece-symbol {
          line-height: 1;
          text-shadow: 0 1px 3px rgba(0,0,0,0.8);
          transition: transform 0.15s ease;
          cursor: pointer;
        }
        .piece-container:hover .piece-symbol { transform: scale(1.1); }
        .piece-white { filter: drop-shadow(0 2px 4px rgba(0,0,0,0.7)); }
        .piece-black { filter: drop-shadow(0 2px 4px rgba(0,0,0,0.9)) brightness(0.85); }
        .piece-hit-anim { animation: shake 0.4s ease; }
        .valid-dot::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 28%;
          height: 28%;
          border-radius: 50%;
          background: rgba(46,204,113,0.7);
          z-index: 2;
          pointer-events: none;
        }
        .piece-hp-bar {
          position: absolute;
          bottom: 1px;
          left: 8%;
          right: 8%;
          height: 3px;
          background: rgba(0,0,0,0.5);
          border-radius: 2px;
          z-index: 4;
        }
        .piece-hp-fill {
          height: 100%;
          border-radius: 2px;
          transition: width 0.3s ease;
        }
        .piece-level-badge {
          position: absolute;
          top: 1px;
          right: 2px;
          font-family: 'Cinzel', serif;
          font-size: 0.55rem;
          color: var(--gold-bright);
          font-weight: 700;
          z-index: 5;
          text-shadow: 0 0 4px rgba(0,0,0,0.9);
          line-height: 1;
        }
        .damage-number {
          position: absolute;
          top: -10px;
          left: 50%;
          transform: translateX(-50%);
          font-family: 'Cinzel', serif;
          font-weight: 700;
          font-size: 1.1rem;
          z-index: 100;
          pointer-events: none;
          animation: float-up 1.2s ease forwards;
          text-shadow: 0 2px 6px rgba(0,0,0,0.8);
          white-space: nowrap;
        }
        .board-overlay-msg {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0,0,0,0.7);
          z-index: 50;
          font-family: 'Cinzel Decorative', serif;
        }
        .overlay-text {
          font-size: clamp(1.2rem, 3vw, 2rem);
          text-align: center;
          padding: 20px 30px;
          background: linear-gradient(135deg, var(--bg-card), var(--bg-dark));
          border: 2px solid var(--gold);
          box-shadow: 0 0 40px rgba(201,168,76,0.4);
        }
      `}</style>

      <div className="chess-board">
        {/* Rank labels (rows 8-1) */}
        {[0,1,2,3,4,5,6,7].map(r => (
          <div key={`rank-${r}`} className="rank-label" style={{ gridRow: r + 1, gridColumn: 1 }}>
            {8 - r}
          </div>
        ))}

        {/* File labels (a-h) */}
        {COL_LABELS.map((lbl, c) => (
          <div key={`file-${c}`} className="file-label" style={{ gridRow: 9, gridColumn: c + 2 }}>
            {lbl}
          </div>
        ))}

        {/* Squares */}
        {gameState.board.map((rowArr, row) =>
          rowArr.map((piece, col) => {
            const isValid = isValidMoveTarget(row, col);
            const hasPiece = !!piece;
            return (
              <div
                key={`${row}-${col}`}
                className={`${getSquareClasses(row, col)} ${isValid && !hasPiece ? 'valid-dot' : ''} ${isValid && hasPiece ? 'has-piece' : ''}`}
                style={{ gridRow: row + 1, gridColumn: col + 2, position: 'relative' }}
                onClick={() => handleSquareClick(row, col)}
              >
                {piece && (
                  <div className="piece-container">
                    {/* Level badge */}
                    {piece.level > 1 && (
                      <div className="piece-level-badge">Lv{piece.level}</div>
                    )}

                    {/* Piece symbol */}
                    <span
                      className={`piece-symbol piece-${piece.color} ${hitPiece === piece.id ? 'piece-hit-anim' : ''}`}
                      style={{
                        fontSize: `clamp(1.4rem, 3.5vw, 2.2rem)`,
                        color: piece.color === 'white' ? '#fff8e8' : '#1a1020',
                        WebkitTextStroke: piece.color === 'white' ? '1px rgba(0,0,0,0.4)' : '1px rgba(255,255,255,0.15)'
                      }}
                    >
                      {piece.symbol}
                    </span>

                    {/* HP bar */}
                    <div className="piece-hp-bar">
                      <div
                        className="piece-hp-fill"
                        style={{
                          width: `${(piece.hp / piece.maxHP) * 100}%`,
                          background: getHPColor(piece)
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Damage numbers */}
                {damageNumbers
                  .filter(d => d.row === row && d.col === col)
                  .map(d => (
                    <div key={d.id} className="damage-number" style={{ color: d.isExtra ? '#f39c12' : '#e74c3c' }}>
                      {d.isExtra ? '⚡' : '💥'}{d.damage}
                    </div>
                  ))
                }
              </div>
            );
          })
        )}

        {/* Game end overlay */}
        {(gameState.status === 'checkmate' || gameState.status === 'stalemate') && (
          <div className="board-overlay-msg" style={{ gridRow: '1 / 9', gridColumn: '2 / 10' }}>
            <div className="overlay-text">
              {gameState.status === 'checkmate' ? (
                <>
                  <div style={{ color: 'var(--gold)', marginBottom: 8 }}>⚔️ Checkmate!</div>
                  <div style={{ color: 'var(--text-primary)', fontSize: '0.8em' }}>
                    {gameState.winner?.toUpperCase()} Wins!
                  </div>
                </>
              ) : (
                <div style={{ color: 'var(--text-secondary)' }}>🤝 Stalemate — Draw!</div>
              )}
            </div>
          </div>
        )}

        {isLoadingMove && (
          <div style={{
            position: 'absolute', inset: 0,
            gridRow: '1 / 9', gridColumn: '2 / 10',
            background: 'rgba(0,0,0,0.2)',
            zIndex: 20, pointerEvents: 'none'
          }} />
        )}
      </div>
    </div>
  );
}
