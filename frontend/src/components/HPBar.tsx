// components/HPBar.tsx
import React from 'react';

interface HPBarProps {
  hp: number;
  maxHP: number;
  showText?: boolean;
  height?: number;
}

export default function HPBar({ hp, maxHP, showText = false, height = 6 }: HPBarProps) {
  const ratio = Math.max(0, Math.min(1, hp / maxHP));
  const color = ratio > 0.6 ? 'var(--hp-high)' : ratio > 0.3 ? 'var(--hp-mid)' : 'var(--hp-low)';

  return (
    <div style={{ width: '100%' }}>
      <div style={{
        width: '100%', height, background: 'rgba(0,0,0,0.5)',
        borderRadius: height / 2, overflow: 'hidden'
      }}>
        <div style={{
          width: `${ratio * 100}%`, height: '100%',
          background: color, borderRadius: height / 2,
          transition: 'width 0.3s ease',
          boxShadow: `0 0 6px ${color}80`
        }} />
      </div>
      {showText && (
        <div style={{ 
          display: 'flex', justifyContent: 'space-between',
          fontSize: '0.7rem', color: color, marginTop: 2,
          fontFamily: 'Cinzel, serif'
        }}>
          <span>{hp}</span>
          <span style={{ color: 'var(--text-dim)' }}>/{maxHP}</span>
        </div>
      )}
    </div>
  );
}
