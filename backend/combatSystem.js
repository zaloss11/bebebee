// combatSystem.js - RPG Combat System

const { PIECE_STATS, isSquareAttacked } = require('./gameEngine');

// ============ ABILITY DEFINITIONS ============

const ABILITIES = {
  pawn: {
    name: 'Last Stand',
    description: '+50% damage when HP < 20%',
    check: (attacker) => attacker.hp / attacker.maxHP < 0.2,
    damageMultiplier: (attacker) => attacker.hp / attacker.maxHP < 0.2 ? 1.5 : 1.0
  },
  knight: {
    name: 'Backstab',
    description: 'Double damage when target is undefended',
    check: (attacker, target, board, targetRow, targetCol) => {
      const defenderColor = target.color;
      const attackerColor = attacker.color;
      return !isSquareAttacked(board, targetRow, targetCol, defenderColor);
    },
    damageMultiplier: (attacker, target, board, targetRow, targetCol) => {
      const defenderColor = target.color;
      return !isSquareAttacked(board, targetRow, targetCol, defenderColor) ? 2.0 : 1.0;
    }
  },
  bishop: {
    name: 'Pierce',
    description: 'Attack ignores 20% of target defense',
    damageMultiplier: () => 1.2,
    piercing: true
  },
  rook: {
    name: 'Fortify',
    description: 'Reduces incoming damage by 30%',
    defenseMultiplier: 0.7
  },
  queen: {
    name: 'Multi Strike',
    description: '25% chance to attack twice',
    extraAttackChance: 0.25
  },
  king: {
    name: 'Aura',
    description: 'Adjacent friendly pieces gain +10% damage',
    aura: true,
    auraBonus: 0.1
  }
};

// ============ KING AURA CALCULATION ============

function getKingAuraBonus(board, attackerRow, attackerCol, attackerColor) {
  const deltas = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  for (const [dr, dc] of deltas) {
    const nr = attackerRow + dr, nc = attackerCol + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr][nc];
      if (p && p.type === 'king' && p.color === attackerColor) {
        return ABILITIES.king.auraBonus;
      }
    }
  }
  return 0;
}

// ============ DAMAGE CALCULATION ============

function calculateDamage(attacker, target, board, attackerRow, attackerCol, targetRow, targetCol) {
  let damage = attacker.damage + (attacker.level * 2);
  const log = [];
  let extraAttack = false;

  // Attacker abilities
  const attackerAbility = ABILITIES[attacker.type];
  if (attackerAbility) {
    if (attacker.type === 'pawn' && attackerAbility.check(attacker)) {
      damage *= attackerAbility.damageMultiplier(attacker);
      log.push({ type: 'ability', text: `⚡ Last Stand! +50% damage!`, color: attacker.color });
    }
    if (attacker.type === 'knight' && attackerAbility.check(attacker, target, board, targetRow, targetCol)) {
      damage *= attackerAbility.damageMultiplier(attacker, target, board, targetRow, targetCol);
      log.push({ type: 'ability', text: `🗡️ Backstab! Double damage!`, color: attacker.color });
    }
    if (attacker.type === 'bishop') {
      damage *= attackerAbility.damageMultiplier();
      log.push({ type: 'ability', text: `✨ Pierce! Ignoring defense!`, color: attacker.color });
    }
    if (attacker.type === 'queen' && Math.random() < attackerAbility.extraAttackChance) {
      extraAttack = true;
      log.push({ type: 'ability', text: `⚔️ Multi Strike! Attacking twice!`, color: attacker.color });
    }
  }

  // King aura bonus
  const auraBonus = getKingAuraBonus(board, attackerRow, attackerCol, attacker.color);
  if (auraBonus > 0) {
    damage *= (1 + auraBonus);
    log.push({ type: 'ability', text: `👑 King's Aura! +10% damage!`, color: attacker.color });
  }

  // Target (defender) abilities
  const defenderAbility = ABILITIES[target.type];
  if (defenderAbility && defenderAbility.defenseMultiplier && target.type === 'rook') {
    damage *= defenderAbility.defenseMultiplier;
    log.push({ type: 'ability', text: `🛡️ Fortify! Damage reduced by 30%!`, color: target.color });
  }

  damage = Math.round(damage);
  return { damage, extraAttack, log };
}

// ============ APPLY COMBAT ============

function applyCombat(gameState, fromRow, fromCol, toRow, toCol) {
  const { board } = gameState;
  const attacker = board[fromRow][fromCol];
  const target = board[toRow][toCol];

  if (!attacker || !target || attacker.color === target.color) {
    return { gameState, combatResult: null };
  }

  const { damage, extraAttack, log: abilityLog } = calculateDamage(
    attacker, target, board, fromRow, fromCol, toRow, toCol
  );

  let totalDamage = damage;
  if (extraAttack) totalDamage += damage;

  const newTarget = { ...target, hp: target.hp - totalDamage };
  const captured = newTarget.hp <= 0;

  const combatResult = {
    attacker: { ...attacker },
    target: { ...target },
    damage: totalDamage,
    extraAttack,
    captured,
    abilityLog,
    newTargetHP: Math.max(0, newTarget.hp)
  };

  return { combatResult, damage: totalDamage, captured };
}

// ============ CHECK FOR PIECE SURVIVAL ============

function pieceAliveAfterCombat(hp) {
  return hp > 0;
}

module.exports = {
  ABILITIES,
  calculateDamage,
  applyCombat,
  getKingAuraBonus,
  pieceAliveAfterCombat
};
