import { PlayerStats } from '../types';

export interface ScriptExecutionContext {
  selfHp: number;
  selfMaxHp: number;
  enemyHp: number;
  enemyMaxHp: number;
}

export interface ScriptExecutionResult {
  bonusDamage: number;
  selfRecoilDamage: number;
  healSelf: number;
  healEnemy: number;
  drawCards: number;
  discardEnemyCards: number;
  reflectPercent: number;
  burnEnemyDamage: number;
  stunEnemy: boolean;
  summonHp: number;
  summonDamage: number;
  statBuffs: Partial<PlayerStats>;
  appliedDescriptions: string[];
  errors: string[];
}

export interface ScriptCheatSheetItem {
  syntax: string;
  snippet: string;
  description: string;
}

export const SCRIPT_CHEAT_SHEET: ScriptCheatSheetItem[] = [
  {
    syntax: 'DAMAGE(TARGET, X)',
    snippet: 'DAMAGE(TARGET, 8);',
    description: 'Deals X bonus clash damage to target enemy (or SELF).',
  },
  {
    syntax: 'HEAL(SELF, X)',
    snippet: 'HEAL(SELF, 6);',
    description: 'Restores X WILL (HP) to you.',
  },
  {
    syntax: 'LIFESTEAL(X)',
    snippet: 'LIFESTEAL(5);',
    description: 'Deals X damage and restores X WILL.',
  },
  {
    syntax: 'BUFF(SELF, PWR|SHD|GUI|WIL, X)',
    snippet: 'BUFF(SELF, PWR, 4);',
    description: 'Boosts Power, Shield, Guile, or Will by X for this clash.',
  },
  {
    syntax: 'DRAW(X)',
    snippet: 'DRAW(1);',
    description: 'Draws X cards from your deck.',
  },
  {
    syntax: 'DISCARD(ENEMY, X)',
    snippet: 'DISCARD(ENEMY, 1);',
    description: 'Forces the enemy to discard X cards.',
  },
  {
    syntax: 'REFLECT(ENEMY, X)',
    snippet: 'REFLECT(ENEMY, 50);',
    description: 'Reflects X% of damage taken back at enemy.',
  },
  {
    syntax: 'BURN(ENEMY, X)',
    snippet: 'BURN(ENEMY, 4);',
    description: 'Enemy loses X WILL at the start of their turn.',
  },
  {
    syntax: 'STUN(ENEMY)',
    snippet: 'STUN(ENEMY);',
    description: 'Enemy skips their next turn.',
  },
  {
    syntax: 'IF(HP(SELF) < X) { ... }',
    snippet: 'IF(HP(SELF) < 8) { HEAL(SELF, 6); }',
    description: 'Executes nested commands if WILL condition passes.',
  },
  {
    syntax: 'SUMMON(HP, DMG)',
    snippet: 'SUMMON(6, 5);',
    description: 'Summons an astral construct with Shield ward and clash DMG.',
  },
];

function mapStatArgToKey(statArg: string): keyof PlayerStats | null {
  switch (statArg) {
    case 'PWR':
    case 'STR':
      return 'pwr';
    case 'SHD':
    case 'CHA':
      return 'shd';
    case 'GUI':
    case 'AGI':
    case 'WIS':
    case 'LUK':
      return 'gui';
    case 'WIL':
    case 'VIT':
      return 'wil';
    default:
      return null;
  }
}

function splitTopLevelStatements(source: string): string[] {
  const statements: string[] = [];
  let current = '';
  let braceDepth = 0;
  let parenDepth = 0;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '(') parenDepth += 1;
    if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    if (ch === '{') braceDepth += 1;
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      current += ch;
      if (braceDepth === 0) {
        const trimmed = current.trim();
        if (trimmed) statements.push(trimmed);
        current = '';
      }
      continue;
    }

    if ((ch === ';' || ch === '\n') && braceDepth === 0 && parenDepth === 0) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function evaluateIfCondition(
  conditionText: string,
  ctx: ScriptExecutionContext
): { valid: boolean; passed: boolean } {
  const normalized = conditionText.trim().toUpperCase();
  const match = normalized.match(
    /^(?:HP|WIL|WILL)\s*\(\s*(SELF|ENEMY|TARGET|OPPONENT)\s*\)\s*(<=|>=|==|<|>)\s*(-?\d+(?:\.\d+)?)$/
  );
  if (!match) {
    return { valid: false, passed: false };
  }

  const subject = match[1];
  const op = match[2];
  const threshold = Number(match[3]);
  const hpVal = subject === 'SELF' ? ctx.selfHp : ctx.enemyHp;

  switch (op) {
    case '<':
      return { valid: true, passed: hpVal < threshold };
    case '<=':
      return { valid: true, passed: hpVal <= threshold };
    case '>':
      return { valid: true, passed: hpVal > threshold };
    case '>=':
      return { valid: true, passed: hpVal >= threshold };
    case '==':
      return { valid: true, passed: hpVal === threshold };
    default:
      return { valid: false, passed: false };
  }
}

function executeStatementList(
  source: string,
  ctx: ScriptExecutionContext,
  out: ScriptExecutionResult,
  depth = 0
): void {
  if (depth > 4) {
    out.errors.push('Maximum IF nesting depth exceeded.');
    return;
  }

  const statements = splitTopLevelStatements(source);
  for (const rawStmt of statements) {
    const stmt = rawStmt.trim();
    if (!stmt || stmt.startsWith('//') || stmt.startsWith('#')) {
      continue;
    }

    if (/^IF\s*\(/i.test(stmt)) {
      const firstParen = stmt.indexOf('(');
      const braceStart = stmt.indexOf('{');
      const braceEnd = stmt.lastIndexOf('}');
      if (firstParen === -1 || braceStart === -1 || braceEnd <= braceStart) {
        out.errors.push(`Invalid IF block syntax: "${stmt}"`);
        continue;
      }

      let parenClose = -1;
      let pDepth = 0;
      for (let i = firstParen; i < braceStart; i += 1) {
        if (stmt[i] === '(') pDepth += 1;
        else if (stmt[i] === ')') {
          pDepth -= 1;
          if (pDepth === 0) {
            parenClose = i;
            break;
          }
        }
      }

      if (parenClose === -1) {
        out.errors.push(`Unclosed condition in IF: "${stmt}"`);
        continue;
      }

      const condStr = stmt.slice(firstParen + 1, parenClose);
      const innerBlock = stmt.slice(braceStart + 1, braceEnd);
      const condRes = evaluateIfCondition(condStr, ctx);
      if (!condRes.valid) {
        out.errors.push(`Unsupported condition "${condStr}". Use HP(SELF) < X or HP(ENEMY) < X.`);
        continue;
      }
      if (condRes.passed) {
        executeStatementList(innerBlock, ctx, out, depth + 1);
      }
      continue;
    }

    const callMatch = stmt.match(/^([A-Z_]+)\s*\(([^)]*)\)$/i);
    if (!callMatch) {
      out.errors.push(`Unrecognized command: "${stmt}"`);
      continue;
    }

    const cmd = callMatch[1].toUpperCase();
    const args = callMatch[2]
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    switch (cmd) {
      case 'DAMAGE': {
        const target = (args[0] || 'TARGET').toUpperCase();
        const rawAmt = Number(args.length === 1 ? args[0] : args[1]);
        const amount = clampNumber(rawAmt, 0, 120);
        if (!Number.isFinite(rawAmt)) {
          out.errors.push(`DAMAGE requires a numeric amount: "${stmt}"`);
          break;
        }
        if (target === 'SELF') {
          out.selfRecoilDamage += amount;
          out.appliedDescriptions.push(`Self Recoil -${amount} WIL`);
        } else {
          out.bonusDamage += amount;
          out.appliedDescriptions.push(`+${amount} Script DMG`);
        }
        break;
      }

      case 'HEAL': {
        const target = args.length >= 2 ? args[0].toUpperCase() : 'SELF';
        const rawAmt = Number(args.length === 1 ? args[0] : args[1]);
        const amount = clampNumber(rawAmt, 0, 120);
        if (!Number.isFinite(rawAmt)) {
          out.errors.push(`HEAL requires a numeric amount: "${stmt}"`);
          break;
        }
        if (target === 'ENEMY' || target === 'TARGET' || target === 'OPPONENT') {
          out.healEnemy += amount;
          out.appliedDescriptions.push(`Enemy Heal +${amount}`);
        } else {
          out.healSelf += amount;
          out.appliedDescriptions.push(`Restore +${amount} WIL`);
        }
        break;
      }

      case 'LIFESTEAL': {
        const rawAmt = Number(args[0]);
        const amount = clampNumber(rawAmt, 0, 100);
        if (!Number.isFinite(rawAmt)) {
          out.errors.push(`LIFESTEAL requires a numeric amount: "${stmt}"`);
          break;
        }
        out.bonusDamage += amount;
        out.healSelf += amount;
        out.appliedDescriptions.push(`Lifesteal ${amount} WIL`);
        break;
      }

      case 'BUFF': {
        const target = args.length >= 3 ? args[0].toUpperCase() : 'SELF';
        const statArg = (args.length >= 3 ? args[1] : args[0] || '').toUpperCase();
        const rawAmt = Number(args.length >= 3 ? args[2] : args[1]);
        if (target !== 'SELF') {
          out.errors.push(`BUFF currently supports SELF target: "${stmt}"`);
          break;
        }
        const statKey = mapStatArgToKey(statArg);
        if (!statKey || !Number.isFinite(rawAmt)) {
          out.errors.push(`BUFF expects BUFF(SELF, PWR|SHD|GUI|WIL, X): "${stmt}"`);
          break;
        }
        const amount = clampNumber(rawAmt, 0, 60);
        out.statBuffs[statKey] = (out.statBuffs[statKey] ?? 0) + amount;
        out.appliedDescriptions.push(`+${amount} ${statKey.toUpperCase()}`);
        break;
      }

      case 'DRAW': {
        const rawAmt = Number(args[0]);
        const amount = clampNumber(rawAmt, 0, 5);
        if (!Number.isFinite(rawAmt)) {
          out.errors.push(`DRAW requires a numeric count: "${stmt}"`);
          break;
        }
        out.drawCards += amount;
        out.appliedDescriptions.push(`Draw ${amount}`);
        break;
      }

      case 'DISCARD': {
        const rawAmt = Number(args.length >= 2 ? args[1] : args[0]);
        const amount = clampNumber(rawAmt, 0, 5);
        if (!Number.isFinite(rawAmt)) {
          out.errors.push(`DISCARD requires a numeric count: "${stmt}"`);
          break;
        }
        out.discardEnemyCards += amount;
        out.appliedDescriptions.push(`Enemy Discard ${amount}`);
        break;
      }

      case 'REFLECT': {
        const rawPct = Number(args.length >= 2 ? args[1] : args[0]);
        const pct = clampNumber(rawPct, 0, 200);
        if (!Number.isFinite(rawPct)) {
          out.errors.push(`REFLECT requires a numeric percentage: "${stmt}"`);
          break;
        }
        out.reflectPercent = Math.min(200, out.reflectPercent + pct);
        out.appliedDescriptions.push(`Reflect ${pct}%`);
        break;
      }

      case 'BURN': {
        const rawDmg = Number(args.length >= 2 ? args[1] : args[0]);
        const dmg = clampNumber(rawDmg, 0, 60);
        if (!Number.isFinite(rawDmg)) {
          out.errors.push(`BURN requires a numeric damage: "${stmt}"`);
          break;
        }
        out.burnEnemyDamage += dmg;
        out.appliedDescriptions.push(`Burn ${dmg}/turn`);
        break;
      }

      case 'STUN': {
        out.stunEnemy = true;
        out.appliedDescriptions.push('Stun Enemy (1 turn)');
        break;
      }

      case 'SUMMON': {
        const hp = clampNumber(Number(args[0]), 0, 100);
        const dmg = clampNumber(Number(args[1] ?? 0), 0, 100);
        if (!Number.isFinite(Number(args[0]))) {
          out.errors.push(`SUMMON expects SUMMON(HP, DMG): "${stmt}"`);
          break;
        }
        out.summonHp += hp;
        out.summonDamage += dmg;
        out.appliedDescriptions.push(`Summon ${dmg}/${hp}`);
        break;
      }

      default:
        out.errors.push(`Unknown script command "${cmd}"`);
        break;
    }
  }
}

export function executeCardScript(
  scriptLogic: string | undefined | null,
  ctx: ScriptExecutionContext
): ScriptExecutionResult {
  const result: ScriptExecutionResult = {
    bonusDamage: 0,
    selfRecoilDamage: 0,
    healSelf: 0,
    healEnemy: 0,
    drawCards: 0,
    discardEnemyCards: 0,
    reflectPercent: 0,
    burnEnemyDamage: 0,
    stunEnemy: false,
    summonHp: 0,
    summonDamage: 0,
    statBuffs: {},
    appliedDescriptions: [],
    errors: [],
  };

  if (!scriptLogic || !scriptLogic.trim()) {
    return result;
  }

  executeStatementList(scriptLogic, ctx, result, 0);
  return result;
}

export function validateCardScript(scriptLogic: string | undefined | null): {
  valid: boolean;
  errors: string[];
  previewSummary: string;
} {
  if (!scriptLogic || !scriptLogic.trim()) {
    return { valid: true, errors: [], previewSummary: '' };
  }
  const probe = executeCardScript(scriptLogic, {
    selfHp: 10,
    selfMaxHp: 25,
    enemyHp: 15,
    enemyMaxHp: 25,
  });
  return {
    valid: probe.errors.length === 0,
    errors: probe.errors,
    previewSummary: probe.appliedDescriptions.join(' · '),
  };
}
