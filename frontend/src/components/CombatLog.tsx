// components/CombatLog.tsx
import React, { useEffect, useRef } from 'react';
import { CombatLogEntry } from '../types';

interface CombatLogProps {
  entries: CombatLogEntry[];
}

const LOG_COLORS: Record<string, string> = {
  damage: 'var(--crimson-bright)',
  capture: 'var(--gold)',
  ability: 'var(--violet-bright)',
  check: '#e67e22',
  game_end: 'var(--gold-bright)',
  event: '#3498db'
};

const LOG_ICONS: Record<string, string> = {
  damage: '💥', capture: '⚔️', ability: '✨', check: '♟️', game_end: '🏆', event: '🌟'
};

export default function CombatLog({ entries }: CombatLogProps) {
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [entries]);

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', height: '200px' }}>
      <div className="panel-title">⚔️ Battle Log</div>
      <div
        ref={logRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '6px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 3
        }}
      >
        {entries.length === 0 ? (
          <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem', padding: '8px 0', fontStyle: 'italic' }}>
            The battle has not yet begun...
          </div>
        ) : (
          entries.map((entry, i) => (
            <div
              key={i}
              style={{
                fontSize: '0.72rem',
                color: LOG_COLORS[entry.type] || 'var(--text-secondary)',
                padding: '2px 0',
                borderLeft: `2px solid ${LOG_COLORS[entry.type] || 'var(--border)'}`,
                paddingLeft: 6,
                animation: i === entries.length - 1 ? 'fade-in 0.3s ease' : 'none',
                fontFamily: entry.type === 'game_end' ? 'Cinzel, serif' : 'Crimson Text, serif'
              }}
            >
              <span style={{ marginRight: 4 }}>{LOG_ICONS[entry.type] || '•'}</span>
              {entry.text}
              {entry.damage && (
                <span style={{ color: 'var(--crimson-bright)', fontWeight: 700, marginLeft: 4 }}>
                  -{entry.damage}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
