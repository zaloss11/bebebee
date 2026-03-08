// components/PieceInfo.tsx
import React from 'react';
import { Piece } from '../types';
import HPBar from './HPBar';

const ABILITIES: Record<string, { name: string; icon: string; desc: string }> = {
  pawn:   { name: 'Last Stand',   icon: '🔥', desc: '+50% dmg below 20% HP' },
  knight: { name: 'Backstab',     icon: '🗡️', desc: '2× damage to undefended' },
  bishop: { name: 'Pierce',       icon: '✨', desc: 'Ignores 20% of defense' },
  rook:   { name: 'Fortify',      icon: '🛡️', desc: '30% incoming dmg reduction' },
  queen:  { name: 'Multi Strike', icon: '⚡', desc: '25% chance to strike twice' },
  king:   { name: 'Aura',         icon: '👑', desc: '+10% dmg to adjacent allies' }
};

interface PieceInfoProps {
  piece: Piece | null;
  title: string;
}

export default function PieceInfo({ piece, title }: PieceInfoProps) {
  if (!piece) {
    return (
      <div className="panel" style={{ padding: 12, opacity: 0.4 }}>
        <div className="panel-title">{title}</div>
        <div style={{ padding: '20px 12px', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
          No piece selected
        </div>
      </div>
    );
  }

  const ability = ABILITIES[piece.type];
  const xpNeeded = piece.level * 100;
  const xpProgress = (piece.xp / xpNeeded) * 100;
  const hpPercent = piece.hp / piece.maxHP;

  return (
    <div className="panel animate-fade-in">
      <div className="panel-title">{title}</div>
      <div style={{ padding: 12 }}>
        {/* Piece header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{
            fontSize: '2rem',
            color: piece.color === 'white' ? '#fff8e8' : '#1a1020',
            WebkitTextStroke: piece.color === 'white' ? '1px rgba(0,0,0,0.3)' : '1px rgba(255,255,255,0.2)',
            filter: piece.color === 'black' ? 'drop-shadow(0 1px 3px rgba(255,255,255,0.1))' : 'none'
          }}>
            {piece.symbol}
          </span>
          <div>
            <div style={{
              fontFamily: 'Cinzel, serif', fontSize: '0.8rem', fontWeight: 600,
              color: piece.color === 'white' ? 'var(--text-primary)' : 'var(--text-secondary)',
              textTransform: 'capitalize'
            }}>
              {piece.color} {piece.type}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
              <span style={{ 
                fontFamily: 'Cinzel, serif', fontSize: '0.65rem',
                color: 'var(--gold)', border: '1px solid var(--gold-dim)',
                padding: '1px 6px'
              }}>
                LV {piece.level}
              </span>
              {hpPercent < 0.2 && piece.type === 'pawn' && (
                <span style={{ fontSize: '0.65rem', color: 'var(--crimson-bright)', animation: 'pulse-glow 1s infinite' }}>
                  🔥 LAST STAND
                </span>
              )}
            </div>
          </div>
        </div>

        {/* HP */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontFamily: 'Cinzel, serif' }}>HP</span>
            <span style={{ fontSize: '0.65rem', fontFamily: 'Cinzel, serif', color: hpPercent > 0.6 ? 'var(--hp-high)' : hpPercent > 0.3 ? 'var(--hp-mid)' : 'var(--hp-low)' }}>
              {piece.hp} / {piece.maxHP}
            </span>
          </div>
          <HPBar hp={piece.hp} maxHP={piece.maxHP} height={6} />
        </div>

        {/* XP */}
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontFamily: 'Cinzel, serif' }}>XP</span>
            <span style={{ fontSize: '0.65rem', fontFamily: 'Cinzel, serif', color: 'var(--violet-bright)' }}>
              {piece.xp} / {xpNeeded}
            </span>
          </div>
          <div style={{ width: '100%', height: 4, background: 'rgba(0,0,0,0.5)', borderRadius: 2 }}>
            <div style={{
              height: '100%', borderRadius: 2,
              width: `${xpProgress}%`,
              background: 'linear-gradient(90deg, var(--violet), var(--violet-bright))',
              transition: 'width 0.4s ease',
              boxShadow: '0 0 6px rgba(155,89,182,0.5)'
            }} />
          </div>
        </div>

        <hr className="divider" />

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 10 }}>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '6px 8px' }}>
            <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)', fontFamily: 'Cinzel, serif' }}>ATK</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--crimson-bright)', fontFamily: 'Cinzel, serif', fontWeight: 600 }}>
              {piece.damage + piece.level * 2}
            </div>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.2)', padding: '6px 8px' }}>
            <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)', fontFamily: 'Cinzel, serif' }}>LVL DMG</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--azure-bright)', fontFamily: 'Cinzel, serif', fontWeight: 600 }}>
              +{piece.level * 2}
            </div>
          </div>
        </div>

        {/* Ability */}
        {ability && (
          <div style={{
            background: 'rgba(142,68,173,0.1)',
            border: '1px solid rgba(142,68,173,0.3)',
            padding: '8px 10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
              <span style={{ fontSize: '0.9rem' }}>{ability.icon}</span>
              <span style={{ fontFamily: 'Cinzel, serif', fontSize: '0.65rem', color: 'var(--violet-bright)', fontWeight: 600 }}>
                {ability.name}
              </span>
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              {ability.desc}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
