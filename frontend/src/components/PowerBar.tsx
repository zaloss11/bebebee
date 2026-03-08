// components/PowerBar.tsx
import React from 'react';
import { BoardPower } from '../types';

interface PowerBarProps {
  power: BoardPower;
}

export default function PowerBar({ power }: PowerBarProps) {
  const whiteWidth = power.whitePercent;

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <div style={{ fontFamily: 'Cinzel, serif', fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-secondary)' }}>
          ⚪ WHITE
        </div>
        <div style={{ fontFamily: 'Cinzel, serif', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.15em' }}>
          POWER
        </div>
        <div style={{ fontFamily: 'Cinzel, serif', fontSize: '0.65rem', letterSpacing: '0.1em', color: 'var(--text-secondary)' }}>
          BLACK ⚫
        </div>
      </div>

      <div style={{ position: 'relative', height: 16, borderRadius: 8, overflow: 'hidden', background: '#1a1020' }}>
        {/* White bar */}
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: `${whiteWidth}%`,
          background: 'linear-gradient(90deg, #c8b88a, #f5f0e0)',
          transition: 'width 0.6s ease',
          borderRadius: '8px 0 0 8px'
        }} />
        {/* Black bar */}
        <div style={{
          position: 'absolute', right: 0, top: 0, bottom: 0,
          width: `${power.blackPercent}%`,
          background: 'linear-gradient(270deg, #1a1020, #3a2840)',
          transition: 'width 0.6s ease',
          borderRadius: '0 8px 8px 0'
        }} />
        {/* Center divider */}
        <div style={{
          position: 'absolute', left: '50%', top: '10%', bottom: '10%',
          width: 1, background: 'rgba(201,168,76,0.5)', transform: 'translateX(-50%)'
        }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
        <span style={{ fontFamily: 'Cinzel, serif', fontSize: '0.65rem', color: '#d4c9a8' }}>
          {power.white.toFixed(1)}
        </span>
        <span style={{ fontFamily: 'Cinzel, serif', fontSize: '0.55rem', color: 'var(--text-dim)' }}>
          {whiteWidth > 50 ? `+${(whiteWidth - 50).toFixed(0)}% White Advantage` :
           whiteWidth < 50 ? `+${(50 - whiteWidth).toFixed(0)}% Black Advantage` : 'Balanced'}
        </span>
        <span style={{ fontFamily: 'Cinzel, serif', fontSize: '0.65rem', color: '#8a7090' }}>
          {power.black.toFixed(1)}
        </span>
      </div>
    </div>
  );
}
