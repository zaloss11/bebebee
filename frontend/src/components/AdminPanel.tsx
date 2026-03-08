// components/AdminPanel.tsx
import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { GameState } from '../types';

interface AdminPanelProps {
  gameId: string;
  gameState: GameState;
  onGameStateUpdate: (state: GameState) => void;
  onClose: () => void;
}

export default function AdminPanel({ gameId, gameState, onGameStateUpdate, onClose }: AdminPanelProps) {
  const [password] = useState('admin123');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginInput, setLoginInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<'stats' | 'piece' | 'spawn' | 'config' | 'simulate'>('stats');
  const [stats, setStats] = useState<any>(null);
  const [config, setConfig] = useState<any[]>([]);

  // Piece editor
  const [selectedRow, setSelectedRow] = useState(0);
  const [selectedCol, setSelectedCol] = useState(0);
  const [pieceHP, setPieceHP] = useState('');
  const [pieceXP, setPieceXP] = useState('');
  const [pieceDmg, setPieceDmg] = useState('');
  const [pieceLevel, setPieceLevel] = useState('');

  // Spawn
  const [spawnRow, setSpawnRow] = useState(0);
  const [spawnCol, setSpawnCol] = useState(0);
  const [spawnType, setSpawnType] = useState('queen');
  const [spawnColor, setSpawnColor] = useState('white');

  // Simulate
  const [simDifficulty, setSimDifficulty] = useState('easy');
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);

  const [msg, setMsg] = useState('');

  const showMsg = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };

  const handleLogin = async () => {
    try {
      await api.adminLogin(loginInput);
      setIsLoggedIn(true);
      loadStats();
    } catch {
      setLoginError('Invalid password');
    }
  };

  const loadStats = async () => {
    try {
      const data = await api.adminGetStats('admin123');
      setStats(data.stats);
      setConfig(data.config || []);
    } catch (e) {}
  };

  useEffect(() => {
    if (isLoggedIn) loadStats();
  }, [isLoggedIn]);

  const handleModifyPiece = async () => {
    const changes: any = {};
    if (pieceHP) changes.hp = parseInt(pieceHP);
    if (pieceXP) changes.xp = parseInt(pieceXP);
    if (pieceDmg) changes.damage = parseInt(pieceDmg);
    if (pieceLevel) changes.level = parseInt(pieceLevel);
    try {
      const result = await api.adminModifyPiece('admin123', gameId, selectedRow, selectedCol, changes);
      onGameStateUpdate(result.gameState);
      showMsg('✅ Piece modified!');
    } catch {
      showMsg('❌ No piece at that position');
    }
  };

  const handleSpawn = async () => {
    try {
      const result = await api.adminSpawnPiece('admin123', gameId, spawnRow, spawnCol, spawnType, spawnColor);
      onGameStateUpdate(result.gameState);
      showMsg(`✅ Spawned ${spawnColor} ${spawnType}!`);
    } catch {
      showMsg('❌ Spawn failed');
    }
  };

  const handleTriggerEvent = async () => {
    try {
      const result = await api.adminTriggerEvent('admin123', gameId);
      onGameStateUpdate(result.gameState);
      showMsg(`🌟 ${result.event.name} triggered!`);
    } catch {
      showMsg('❌ Event failed');
    }
  };

  const handleSetConfig = async (key: string, value: string) => {
    try {
      await api.adminSetConfig('admin123', key, value);
      await loadStats();
      showMsg('✅ Config updated!');
    } catch {
      showMsg('❌ Config update failed');
    }
  };

  const handleSimulate = async () => {
    setSimLoading(true);
    try {
      const result = await api.adminSimulate('admin123', simDifficulty, 80);
      setSimResult(result);
    } catch {
      showMsg('❌ Simulation failed');
    } finally {
      setSimLoading(false);
    }
  };

  const TAB_STYLE = (active: boolean) => ({
    fontFamily: 'Cinzel, serif',
    fontSize: '0.65rem',
    letterSpacing: '0.1em',
    padding: '6px 12px',
    background: active ? 'var(--gold-dim)' : 'transparent',
    border: 'none',
    color: active ? 'var(--bg-deepest)' : 'var(--text-secondary)',
    cursor: 'pointer',
    transition: 'all 0.2s'
  });

  const INPUT_STYLE = {
    width: '100%', padding: '6px 10px',
    background: 'var(--bg-dark)', border: '1px solid var(--border)',
    color: 'var(--text-primary)', fontSize: '0.85rem'
  };

  const LABEL_STYLE = {
    fontSize: '0.65rem', color: 'var(--text-dim)',
    fontFamily: 'Cinzel, serif', letterSpacing: '0.08em',
    marginBottom: 4, display: 'block'
  };

  if (!isLoggedIn) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 360 }}>
          <div className="modal-title">🔐 Admin Access</div>
          <div style={{ marginBottom: 16 }}>
            <label style={LABEL_STYLE}>Password</label>
            <input
              type="password"
              style={{ ...INPUT_STYLE }}
              value={loginInput}
              onChange={e => setLoginInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              placeholder="Enter admin password..."
              autoFocus
            />
            {loginError && <div style={{ color: 'var(--crimson-bright)', fontSize: '0.75rem', marginTop: 6 }}>{loginError}</div>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={handleLogin}>Enter</button>
            <button className="btn btn-danger btn-small" onClick={onClose}>Cancel</button>
          </div>
          <div style={{ marginTop: 12, fontSize: '0.7rem', color: 'var(--text-dim)' }}>
            Default password: admin123
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        onClick={e => e.stopPropagation()}
        style={{ maxWidth: 560, width: '95%', padding: 0, overflow: 'hidden' }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          background: 'var(--bg-dark)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <h3 style={{ fontFamily: 'Cinzel, serif', fontSize: '1rem', color: 'var(--gold)' }}>
            ⚙️ Admin Dashboard
          </h3>
          <button className="btn btn-danger btn-small" onClick={onClose}>✕ Close</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--bg-card)' }}>
          {(['stats', 'piece', 'spawn', 'config', 'simulate'] as const).map(t => (
            <button key={t} style={TAB_STYLE(tab === t)} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Message */}
        {msg && (
          <div style={{ padding: '8px 16px', background: 'rgba(201,168,76,0.1)', fontSize: '0.8rem', color: 'var(--gold)' }}>
            {msg}
          </div>
        )}

        <div style={{ padding: 20, maxHeight: '60vh', overflowY: 'auto' }}>

          {/* STATS TAB */}
          {tab === 'stats' && stats && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
                {[
                  { label: 'Total Games', value: stats.total },
                  { label: 'Completed', value: stats.completed },
                  { label: 'Avg Turns', value: stats.avgTurns }
                ].map(s => (
                  <div key={s.label} style={{ background: 'var(--bg-dark)', padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontSize: '1.4rem', color: 'var(--gold)', fontFamily: 'Cinzel, serif' }}>{s.value}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', marginTop: 2 }}>{s.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: 8, fontFamily: 'Cinzel, serif' }}>CURRENT GAME</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ background: 'var(--bg-dark)', padding: 10 }}>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>Turn</div>
                    <div style={{ color: 'var(--gold)', fontFamily: 'Cinzel, serif' }}>{gameState.turnCount}</div>
                  </div>
                  <div style={{ background: 'var(--bg-dark)', padding: 10 }}>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>Status</div>
                    <div style={{ color: 'var(--emerald-bright)', fontFamily: 'Cinzel, serif', textTransform: 'capitalize' }}>{gameState.status}</div>
                  </div>
                  <div style={{ background: 'var(--bg-dark)', padding: 10 }}>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>White Damage</div>
                    <div style={{ color: 'var(--crimson-bright)', fontFamily: 'Cinzel, serif' }}>{gameState.stats.white.totalDamage}</div>
                  </div>
                  <div style={{ background: 'var(--bg-dark)', padding: 10 }}>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)' }}>Black Damage</div>
                    <div style={{ color: 'var(--crimson-bright)', fontFamily: 'Cinzel, serif' }}>{gameState.stats.black.totalDamage}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PIECE EDITOR */}
          {tab === 'piece' && (
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Modify any piece on the board by its row/col (0-7).
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={LABEL_STYLE}>Row (0-7)</label>
                  <input style={INPUT_STYLE} type="number" min={0} max={7} value={selectedRow} onChange={e => setSelectedRow(+e.target.value)} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Col (0-7)</label>
                  <input style={INPUT_STYLE} type="number" min={0} max={7} value={selectedCol} onChange={e => setSelectedCol(+e.target.value)} />
                </div>
              </div>
              {gameState.board[selectedRow]?.[selectedCol] && (
                <div style={{ padding: '8px 12px', background: 'rgba(201,168,76,0.08)', marginBottom: 12, fontSize: '0.75rem' }}>
                  <span style={{ color: 'var(--gold)' }}>Selected: </span>
                  <span style={{ color: 'var(--text-primary)' }}>
                    {gameState.board[selectedRow][selectedCol]?.color} {gameState.board[selectedRow][selectedCol]?.type}
                    {' '}(HP: {gameState.board[selectedRow][selectedCol]?.hp}/{gameState.board[selectedRow][selectedCol]?.maxHP},
                    Lv: {gameState.board[selectedRow][selectedCol]?.level})
                  </span>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={LABEL_STYLE}>Set HP</label>
                  <input style={INPUT_STYLE} type="number" placeholder="e.g. 50" value={pieceHP} onChange={e => setPieceHP(e.target.value)} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Set XP</label>
                  <input style={INPUT_STYLE} type="number" placeholder="e.g. 80" value={pieceXP} onChange={e => setPieceXP(e.target.value)} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Set Damage</label>
                  <input style={INPUT_STYLE} type="number" placeholder="e.g. 35" value={pieceDmg} onChange={e => setPieceDmg(e.target.value)} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Set Level</label>
                  <input style={INPUT_STYLE} type="number" placeholder="e.g. 3" value={pieceLevel} onChange={e => setPieceLevel(e.target.value)} />
                </div>
              </div>
              <button className="btn" onClick={handleModifyPiece} style={{ marginRight: 8 }}>Apply Changes</button>
            </div>
          )}

          {/* SPAWN */}
          {tab === 'spawn' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={LABEL_STYLE}>Row (0-7)</label>
                  <input style={INPUT_STYLE} type="number" min={0} max={7} value={spawnRow} onChange={e => setSpawnRow(+e.target.value)} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Col (0-7)</label>
                  <input style={INPUT_STYLE} type="number" min={0} max={7} value={spawnCol} onChange={e => setSpawnCol(+e.target.value)} />
                </div>
                <div>
                  <label style={LABEL_STYLE}>Piece Type</label>
                  <select style={INPUT_STYLE} value={spawnType} onChange={e => setSpawnType(e.target.value)}>
                    {['pawn','knight','bishop','rook','queen','king'].map(t => (
                      <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={LABEL_STYLE}>Color</label>
                  <select style={INPUT_STYLE} value={spawnColor} onChange={e => setSpawnColor(e.target.value)}>
                    <option value="white">White</option>
                    <option value="black">Black</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" onClick={handleSpawn}>Spawn Piece</button>
                <button className="btn btn-primary" onClick={handleTriggerEvent}>🌟 Trigger Random Event</button>
              </div>
            </div>
          )}

          {/* CONFIG */}
          {tab === 'config' && (
            <div>
              {config.filter(c => c.key !== 'admin_password').map(c => (
                <div key={c.key} style={{ marginBottom: 12 }}>
                  <label style={LABEL_STYLE}>{c.key.replace(/_/g, ' ').toUpperCase()}</label>
                  {c.key === 'random_events_enabled' ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className={`btn btn-small ${c.value === 'true' ? '' : 'btn-danger'}`} onClick={() => handleSetConfig(c.key, 'true')}>Enable</button>
                      <button className={`btn btn-small ${c.value === 'false' ? 'btn-danger' : ''}`} onClick={() => handleSetConfig(c.key, 'false')}>Disable</button>
                      <span style={{ fontSize: '0.75rem', color: c.value === 'true' ? 'var(--emerald-bright)' : 'var(--text-dim)', alignSelf: 'center' }}>
                        Currently: {c.value}
                      </span>
                    </div>
                  ) : c.key === 'default_difficulty' ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      {['easy','medium','hard'].map(d => (
                        <button key={d} className={`btn btn-small ${c.value === d ? '' : ''}`}
                          style={{ opacity: c.value === d ? 1 : 0.5 }}
                          onClick={() => handleSetConfig(c.key, d)}>
                          {d}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input style={INPUT_STYLE} defaultValue={c.value}
                      onBlur={e => handleSetConfig(c.key, e.target.value)} />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* SIMULATE */}
          {tab === 'simulate' && (
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                Run an AI vs AI game simulation and see the results.
              </div>
              <div style={{ marginBottom: 12 }}>
                <label style={LABEL_STYLE}>AI Difficulty</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {['easy','medium','hard'].map(d => (
                    <button key={d}
                      className="btn btn-small"
                      style={{ opacity: simDifficulty === d ? 1 : 0.5 }}
                      onClick={() => setSimDifficulty(d)}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary" onClick={handleSimulate} disabled={simLoading}>
                {simLoading ? '⌛ Simulating...' : '▶️ Run Simulation'}
              </button>
              {simResult && (
                <div style={{ marginTop: 16, padding: 14, background: 'var(--bg-dark)', border: '1px solid var(--border)' }}>
                  <div style={{ fontFamily: 'Cinzel, serif', color: 'var(--gold)', marginBottom: 10 }}>Simulation Results</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {[
                      { label: 'Moves', value: simResult.moves },
                      { label: 'Status', value: simResult.status },
                      { label: 'Winner', value: simResult.winner || 'Draw' },
                      { label: 'Game ID', value: simResult.gameId?.slice(0, 8) }
                    ].map(s => (
                      <div key={s.label} style={{ fontSize: '0.75rem' }}>
                        <span style={{ color: 'var(--text-dim)' }}>{s.label}: </span>
                        <span style={{ color: 'var(--text-primary)' }}>{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
