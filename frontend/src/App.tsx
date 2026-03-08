// App.tsx - Main Application
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Board from './components/Board';
import PieceInfo from './components/PieceInfo';
import CombatLog from './components/CombatLog';
import PowerBar from './components/PowerBar';
import AdminPanel from './components/AdminPanel';
import HPBar from './components/HPBar';
import { GameState, Piece, BoardPower, CombatLogEntry, PieceColor } from './types';
import { api } from './utils/api';

const ABILITIES_INFO: Record<string, { icon: string; name: string }> = {
  pawn: { icon: '🔥', name: 'Last Stand' },
  knight: { icon: '🗡️', name: 'Backstab' },
  bishop: { icon: '✨', name: 'Pierce' },
  rook: { icon: '🛡️', name: 'Fortify' },
  queen: { icon: '⚡', name: 'Multi Strike' },
  king: { icon: '👑', name: 'Aura' }
};

type Screen = 'menu' | 'game';
type GameMode = 'pvp' | 'pvc' | 'ai_vs_ai';
type Difficulty = 'easy' | 'medium' | 'hard';

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [gameId, setGameId] = useState<string>('');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('pvc');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [playerColor] = useState<PieceColor>('white');
  const [power, setPower] = useState<BoardPower>({ white: 50, black: 50, whitePercent: 50, blackPercent: 50 });
  const [selectedPiece, setSelectedPiece] = useState<Piece | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [randomEvent, setRandomEvent] = useState<{ name: string; description: string } | null>(null);
  const aiTimerRef = useRef<any>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // WebSocket connection
  useEffect(() => {
    if (gameId) {
      const wsUrl = window.location.origin.replace('http', 'ws') + '/ws';
      try {
        wsRef.current = new WebSocket(wsUrl);
        wsRef.current.onopen = () => {
          wsRef.current?.send(JSON.stringify({ type: 'subscribe', gameId }));
        };
        wsRef.current.onmessage = (e) => {
          const data = JSON.parse(e.data);
          if (data.type === 'admin_update' || data.type === 'game_update') {
            setGameState(data.gameState);
            if (data.power) setPower(data.power);
            if (data.randomEvent) showRandomEvent(data.randomEvent);
          }
        };
      } catch (e) {}
    }
    return () => { wsRef.current?.close(); };
  }, [gameId]);

  const showRandomEvent = (event: { name: string; description: string }) => {
    setRandomEvent(event);
    setTimeout(() => setRandomEvent(null), 3500);
  };

  // AI move trigger
  useEffect(() => {
    if (!gameState || !gameId) return;
    if (gameState.status !== 'playing' && gameState.status !== 'check') return;

    const shouldAiMove = 
      (gameMode === 'pvc' && gameState.currentTurn !== playerColor) ||
      gameMode === 'ai_vs_ai';

    if (shouldAiMove && !isAiThinking) {
      setIsAiThinking(true);
      const delay = gameMode === 'ai_vs_ai' ? 800 : 400;
      aiTimerRef.current = setTimeout(async () => {
        try {
          const result = await api.getAiMove(gameId, difficulty);
          setGameState(result.gameState);
          if (result.power) setPower(result.power);
        } catch (e) {
          console.error('AI move failed:', e);
        } finally {
          setIsAiThinking(false);
        }
      }, delay);
    }

    return () => clearTimeout(aiTimerRef.current);
  }, [gameState?.currentTurn, gameState?.turnCount, gameId, gameMode, isAiThinking, difficulty, playerColor]);

  const startGame = async () => {
    try {
      const result = await api.createGame(gameMode, difficulty);
      setGameId(result.gameId);
      setGameState(result.gameState);
      const pow = await api.getPower(result.gameId);
      setPower(pow);
      setScreen('game');
    } catch (e) {
      console.error('Failed to create game:', e);
    }
  };

  const handleGameStateUpdate = useCallback(async (newState: GameState, combatLog?: CombatLogEntry[]) => {
    setGameState(newState);
    try {
      const pow = await api.getPower(gameId);
      setPower(pow);
    } catch (e) {}
  }, [gameId]);

  const handleBoardClick = (row: number, col: number) => {
    if (gameState) {
      const piece = gameState.board[row][col];
      if (piece) setSelectedPiece(piece);
    }
  };

  const getPieceList = (color: PieceColor) => {
    if (!gameState) return [];
    const pieces: Piece[] = [];
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++)
        if (gameState.board[r][c]?.color === color)
          pieces.push(gameState.board[r][c]!);
    return pieces;
  };

  // ========== MENU SCREEN ==========
  if (screen === 'menu') {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg-deepest)'
      }}>
        <style>{`
          .menu-container {
            text-align: center;
            max-width: 480px;
            width: 90%;
            padding: 20px;
          }
          .title-main {
            font-family: 'Cinzel Decorative', serif;
            font-size: clamp(2.2rem, 6vw, 3.5rem);
            background: linear-gradient(135deg, #c9a84c, #f0c040, #c9a84c);
            background-size: 200% auto;
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            animation: shimmer 3s linear infinite;
            margin-bottom: 6px;
            text-shadow: none;
            line-height: 1.2;
          }
          .title-sub {
            font-family: 'Cinzel', serif;
            font-size: 0.75rem;
            letter-spacing: 0.4em;
            color: var(--text-dim);
            text-transform: uppercase;
            margin-bottom: 48px;
          }
          .mode-btn {
            display: block;
            width: 100%;
            padding: 14px 20px;
            margin-bottom: 10px;
            background: var(--bg-card);
            border: 1px solid var(--border);
            color: var(--text-primary);
            cursor: pointer;
            font-family: 'Cinzel', serif;
            font-size: 0.8rem;
            letter-spacing: 0.1em;
            text-align: left;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 12px;
          }
          .mode-btn:hover, .mode-btn.active {
            border-color: var(--gold-dim);
            background: var(--bg-hover);
            color: var(--gold);
          }
          .mode-btn.active { border-color: var(--gold); }
          .diff-btn {
            padding: 6px 14px;
            background: transparent;
            border: 1px solid var(--border);
            color: var(--text-secondary);
            cursor: pointer;
            font-family: 'Cinzel', serif;
            font-size: 0.65rem;
            letter-spacing: 0.1em;
            transition: all 0.2s;
          }
          .diff-btn.active {
            border-color: var(--gold-dim);
            background: rgba(201,168,76,0.1);
            color: var(--gold);
          }
          .start-btn {
            width: 100%;
            padding: 16px;
            margin-top: 24px;
            background: linear-gradient(135deg, rgba(201,168,76,0.15), rgba(201,168,76,0.05));
            border: 1px solid var(--gold-dim);
            color: var(--gold);
            cursor: pointer;
            font-family: 'Cinzel', serif;
            font-size: 1rem;
            letter-spacing: 0.2em;
            text-transform: uppercase;
            transition: all 0.3s;
          }
          .start-btn:hover {
            background: linear-gradient(135deg, rgba(201,168,76,0.3), rgba(201,168,76,0.1));
            border-color: var(--gold);
            box-shadow: 0 0 30px rgba(201,168,76,0.2);
          }
          .feature-grid {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 8px;
            margin: 32px 0;
          }
          .feature-item {
            padding: 10px 6px;
            background: var(--bg-card);
            border: 1px solid var(--border);
            font-size: 0.65rem;
            color: var(--text-dim);
            text-align: center;
          }
          .feature-icon { font-size: 1.2rem; display: block; margin-bottom: 4px; }
        `}</style>

        <div className="menu-container">
          {/* Title */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 4 }}>♟️</div>
          </div>
          <h1 className="title-main">RPG Chess</h1>
          <div className="title-sub">Tactical Combat Reimagined</div>

          {/* Feature grid */}
          <div className="feature-grid">
            {[
              { icon: '⚔️', label: 'HP Combat' },
              { icon: '⬆️', label: 'Level Up' },
              { icon: '✨', label: 'Abilities' },
              { icon: '🤖', label: 'AI Engine' },
              { icon: '📊', label: 'Power Meter' },
              { icon: '🌟', label: 'Random Events' }
            ].map(f => (
              <div key={f.label} className="feature-item">
                <span className="feature-icon">{f.icon}</span>
                {f.label}
              </div>
            ))}
          </div>

          {/* Game Mode */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontFamily: 'Cinzel, serif', fontSize: '0.6rem', letterSpacing: '0.2em', color: 'var(--text-dim)', marginBottom: 8 }}>
              SELECT MODE
            </div>
            {[
              { id: 'pvc', icon: '🤺', label: 'Player vs AI', desc: 'Challenge the machine' },
              { id: 'pvp', icon: '⚔️', label: 'Player vs Player', desc: 'Local 2-player battle' },
              { id: 'ai_vs_ai', icon: '🤖', label: 'AI vs AI', desc: 'Watch the machines fight' }
            ].map(m => (
              <button key={m.id} className={`mode-btn ${gameMode === m.id ? 'active' : ''}`}
                onClick={() => setGameMode(m.id as GameMode)}>
                <span style={{ fontSize: '1.3rem' }}>{m.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ marginBottom: 2 }}>{m.label}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)' }}>{m.desc}</div>
                </div>
                {gameMode === m.id && <span style={{ color: 'var(--gold)' }}>✓</span>}
              </button>
            ))}
          </div>

          {/* Difficulty (only for AI modes) */}
          {gameMode !== 'pvp' && (
            <div style={{ marginBottom: 4 }}>
              <div style={{ fontFamily: 'Cinzel, serif', fontSize: '0.6rem', letterSpacing: '0.2em', color: 'var(--text-dim)', marginBottom: 8 }}>
                AI DIFFICULTY
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['easy', 'medium', 'hard'] as const).map(d => (
                  <button key={d} className={`diff-btn ${difficulty === d ? 'active' : ''}`}
                    onClick={() => setDifficulty(d)}>
                    {d === 'easy' ? '🌱 Easy' : d === 'medium' ? '⚔️ Medium' : '💀 Hard'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button className="start-btn" onClick={startGame}>
            ⚔️ Enter Battle
          </button>
        </div>
      </div>
    );
  }

  // ========== GAME SCREEN ==========
  if (!gameState) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--gold)', fontFamily: 'Cinzel, serif' }}>
      Loading...
    </div>
  );

  const whitePieces = getPieceList('white');
  const blackPieces = getPieceList('black');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        .game-layout {
          display: flex;
          flex: 1;
          height: 100vh;
          overflow: hidden;
        }
        .sidebar {
          width: 240px;
          min-width: 200px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 8px;
          background: var(--bg-dark);
          border-right: 1px solid var(--border);
          overflow-y: auto;
        }
        .sidebar-right {
          border-right: none;
          border-left: 1px solid var(--border);
        }
        .center-column {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 12px;
          gap: 12px;
          overflow: hidden;
        }
        .top-bar {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
        }
        .turn-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border: 1px solid var(--border);
          background: var(--bg-card);
          font-family: 'Cinzel', serif;
          font-size: 0.7rem;
          letter-spacing: 0.1em;
        }
        .turn-dot {
          width: 10px; height: 10px;
          border-radius: 50%;
        }
        .piece-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 4px;
        }
        .mini-piece {
          background: var(--bg-dark);
          border: 1px solid var(--border);
          padding: 4px;
          cursor: pointer;
          transition: border-color 0.15s;
          position: relative;
        }
        .mini-piece:hover { border-color: var(--gold-dim); }
        .mini-piece-symbol {
          font-size: 1.2rem;
          line-height: 1;
          display: block;
          text-align: center;
        }
        .mini-piece-hp {
          margin-top: 2px;
        }
        .mini-piece-level {
          position: absolute;
          top: 1px;
          right: 2px;
          font-size: 0.5rem;
          color: var(--gold);
          font-family: 'Cinzel', serif;
        }
        .ai-thinking-bar {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 12px;
          background: rgba(142,68,173,0.15);
          border: 1px solid rgba(142,68,173,0.3);
          font-size: 0.7rem;
          color: var(--violet-bright);
          font-family: 'Cinzel', serif;
        }
        @keyframes think-pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
        .think-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--violet-bright);
          animation: think-pulse 0.8s infinite;
        }
        .think-dot:nth-child(2) { animation-delay: 0.2s; }
        .think-dot:nth-child(3) { animation-delay: 0.4s; }

        @media (max-width: 900px) {
          .game-layout { flex-direction: column; height: auto; }
          .sidebar { width: 100%; min-width: 0; border-right: none; border-bottom: 1px solid var(--border); flex-direction: row; overflow-x: auto; }
          .sidebar-right { border-left: none; border-top: 1px solid var(--border); }
          .center-column { padding: 8px; }
        }
      `}</style>

      {/* Random Event Banner */}
      {randomEvent && (
        <div className="event-banner">
          <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>🌟</div>
          <div style={{ fontFamily: 'Cinzel Decorative, serif', fontSize: '1rem', color: 'var(--gold)', marginBottom: 4 }}>
            {randomEvent.name}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {randomEvent.description}
          </div>
        </div>
      )}

      {/* Admin Panel */}
      {showAdmin && (
        <AdminPanel
          gameId={gameId}
          gameState={gameState}
          onGameStateUpdate={(s) => setGameState(s)}
          onClose={() => setShowAdmin(false)}
        />
      )}

      <div className="game-layout">
        {/* LEFT SIDEBAR - Black pieces */}
        <div className="sidebar">
          <div className="panel-title" style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
            ⚫ Black Army
          </div>
          <div className="piece-grid">
            {blackPieces.map(p => (
              <div key={p.id} className="mini-piece" onClick={() => setSelectedPiece(p)}>
                {p.level > 1 && <div className="mini-piece-level">L{p.level}</div>}
                <span className="mini-piece-symbol" style={{
                  color: '#1a1020', WebkitTextStroke: '1px rgba(255,255,255,0.2)'
                }}>
                  {p.symbol}
                </span>
                <div className="mini-piece-hp">
                  <HPBar hp={p.hp} maxHP={p.maxHP} height={2} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 'auto' }}>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', padding: '6px 2px' }}>
              Captured: {gameState.capturedPieces.white.map(p => p.symbol).join(' ') || '—'}
            </div>
          </div>
        </div>

        {/* CENTER */}
        <div className="center-column">
          {/* Top bar */}
          <div className="top-bar">
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-small" onClick={() => setScreen('menu')}>← Menu</button>
              <button className="btn btn-small btn-primary" onClick={() => setShowAdmin(true)}>⚙️ Admin</button>
            </div>

            <div className="turn-indicator">
              <div className="turn-dot" style={{ 
                background: gameState.currentTurn === 'white' ? '#f5f0e0' : '#1a1020',
                border: '1px solid var(--border)',
                boxShadow: gameState.currentTurn === 'white' ? '0 0 8px rgba(245,240,224,0.6)' : '0 0 8px rgba(26,16,32,0.6)'
              }} />
              <span>
                {gameState.currentTurn === 'white' ? 'White' : 'Black'}'s Turn
              </span>
              <span style={{ color: 'var(--text-dim)' }}>T{gameState.turnCount}</span>
            </div>

            {isAiThinking && (
              <div className="ai-thinking-bar">
                <span>AI thinking</span>
                <div className="think-dot" />
                <div className="think-dot" />
                <div className="think-dot" />
              </div>
            )}
            {!isAiThinking && <div style={{ width: 100 }} />}
          </div>

          {/* Check / status */}
          {gameState.status === 'check' && (
            <div style={{
              padding: '4px 16px',
              background: 'rgba(192,57,43,0.2)',
              border: '1px solid var(--crimson)',
              fontFamily: 'Cinzel, serif',
              fontSize: '0.7rem',
              color: 'var(--crimson-bright)',
              letterSpacing: '0.15em'
            }}>
              ⚠️ CHECK — {gameState.currentTurn.toUpperCase()}
            </div>
          )}

          {/* Chess Board */}
          <Board
            gameState={gameState}
            gameId={gameId}
            gameMode={gameMode}
            aiColor="black"
            onGameStateUpdate={handleGameStateUpdate}
          />

          {/* Power Bar */}
          <div style={{ width: 'min(560px, 90vw)' }}>
            <PowerBar power={power} />
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="sidebar sidebar-right">
          <div className="panel-title" style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
            ⚪ White Army
          </div>
          <div className="piece-grid">
            {whitePieces.map(p => (
              <div key={p.id} className="mini-piece" onClick={() => setSelectedPiece(p)}>
                {p.level > 1 && <div className="mini-piece-level">L{p.level}</div>}
                <span className="mini-piece-symbol" style={{
                  color: '#fff8e8', WebkitTextStroke: '1px rgba(0,0,0,0.3)'
                }}>
                  {p.symbol}
                </span>
                <div className="mini-piece-hp">
                  <HPBar hp={p.hp} maxHP={p.maxHP} height={2} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 4 }}>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', padding: '6px 2px' }}>
              Captured: {gameState.capturedPieces.black.map(p => p.symbol).join(' ') || '—'}
            </div>
          </div>

          <hr className="divider" />

          {/* Selected piece info */}
          <PieceInfo piece={selectedPiece} title="Selected Piece" />

          <hr className="divider" />

          {/* Stats */}
          <div className="panel">
            <div className="panel-title">📊 Battle Stats</div>
            <div style={{ padding: '8px 12px' }}>
              {['white', 'black'].map(color => (
                <div key={color} style={{ marginBottom: 10 }}>
                  <div style={{ fontFamily: 'Cinzel, serif', fontSize: '0.6rem', color: 'var(--text-dim)', marginBottom: 4, textTransform: 'uppercase' }}>
                    {color}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, fontSize: '0.65rem' }}>
                    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ color: 'var(--text-dim)' }}>Dmg</div>
                      <div style={{ color: 'var(--crimson-bright)', fontFamily: 'Cinzel, serif' }}>
                        {gameState.stats[color as 'white' | 'black'].totalDamage}
                      </div>
                    </div>
                    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ color: 'var(--text-dim)' }}>Caps</div>
                      <div style={{ color: 'var(--gold)', fontFamily: 'Cinzel, serif' }}>
                        {gameState.stats[color as 'white' | 'black'].captures}
                      </div>
                    </div>
                    <div style={{ background: 'rgba(0,0,0,0.3)', padding: '4px 6px', textAlign: 'center' }}>
                      <div style={{ color: 'var(--text-dim)' }}>Chks</div>
                      <div style={{ color: 'var(--emerald-bright)', fontFamily: 'Cinzel, serif' }}>
                        {gameState.stats[color as 'white' | 'black'].checks}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom combat log */}
      <div style={{ height: '180px', display: 'flex', background: 'var(--bg-dark)', borderTop: '1px solid var(--border)' }}>
        <div style={{ flex: 1 }}>
          <CombatLog entries={gameState.combatLog || []} />
        </div>
        <div style={{ width: '200px', borderLeft: '1px solid var(--border)', padding: 10, overflowY: 'auto' }}>
          <div style={{ fontFamily: 'Cinzel, serif', fontSize: '0.6rem', letterSpacing: '0.15em', color: 'var(--gold-dim)', marginBottom: 8 }}>
            ABILITIES
          </div>
          {Object.entries(ABILITIES_INFO).map(([type, info]) => (
            <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5, fontSize: '0.7rem' }}>
              <span>{info.icon}</span>
              <span style={{ color: 'var(--text-dim)', textTransform: 'capitalize', minWidth: 46 }}>{type}</span>
              <span style={{ color: 'var(--text-secondary)' }}>{info.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
