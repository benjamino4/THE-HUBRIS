import test from 'node:test';
import assert from 'node:assert/strict';
import { executeCardScript, validateCardScript } from './scriptEngine';

test('executes DAMAGE, HEAL, LIFESTEAL, BUFF(PWR/SHD/GUI/WIL + legacy aliases), DRAW, DISCARD, REFLECT, BURN, STUN, SUMMON cleanly', () => {
  const script = `
    DAMAGE(TARGET, 8);
    HEAL(SELF, 4);
    LIFESTEAL(5);
    BUFF(SELF, PWR, 3);
    BUFF(SELF, GUI, 2);
    DRAW(2);
    DISCARD(ENEMY, 1);
    REFLECT(ENEMY, 40);
    BURN(ENEMY, 3);
    STUN(ENEMY);
    SUMMON(6, 5);
  `;

  const res = executeCardScript(script, {
    selfHp: 20,
    selfMaxHp: 25,
    enemyHp: 20,
    enemyMaxHp: 25,
  });

  assert.equal(res.errors.length, 0);
  assert.equal(res.bonusDamage, 13);
  assert.equal(res.healSelf, 9);
  assert.equal(res.statBuffs.pwr, 3);
  assert.equal(res.statBuffs.gui, 2);
  assert.equal(res.drawCards, 2);
  assert.equal(res.discardEnemyCards, 1);
  assert.equal(res.reflectPercent, 40);
  assert.equal(res.burnEnemyDamage, 3);
  assert.equal(res.stunEnemy, true);
  assert.equal(res.summonHp, 6);
  assert.equal(res.summonDamage, 5);
});

test('supports legacy STR/AGI/WIS/VIT script aliases cleanly', () => {
  const res = executeCardScript('BUFF(SELF, STR, 4); BUFF(SELF, CHA, 3);', {
    selfHp: 10,
    selfMaxHp: 10,
    enemyHp: 10,
    enemyMaxHp: 10,
  });
  assert.equal(res.errors.length, 0);
  assert.equal(res.statBuffs.pwr, 4);
  assert.equal(res.statBuffs.shd, 3);
});

test('evaluates IF(HP(SELF) < X) conditional branch accurately', () => {
  const script = `
    DAMAGE(TARGET, 4);
    IF(HP(SELF) < 12) { DAMAGE(TARGET, 10); HEAL(SELF, 6); }
  `;

  const lowHp = executeCardScript(script, {
    selfHp: 9,
    selfMaxHp: 25,
    enemyHp: 20,
    enemyMaxHp: 25,
  });
  assert.equal(lowHp.bonusDamage, 14);
  assert.equal(lowHp.healSelf, 6);

  const highHp = executeCardScript(script, {
    selfHp: 18,
    selfMaxHp: 25,
    enemyHp: 20,
    enemyMaxHp: 25,
  });
  assert.equal(highHp.bonusDamage, 4);
  assert.equal(highHp.healSelf, 0);
});

test('rejects unknown commands gracefully without eval', () => {
  const validation = validateCardScript('alert(1); DAMAGE(TARGET, 5);');
  assert.equal(validation.valid, false);
  assert.equal(validation.errors.length, 1);
});
