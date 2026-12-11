import { StigmaDefinition, StigmaId } from '../types';

export const MAX_EQUIPPED_STIGMAS = 2;

export const STIGMA_CATALOG: StigmaDefinition[] = [
  {
    id: 'stigma-abyssal-hunger',
    name: 'Abyssal Hunger',
    constellationTitle: 'Abyssal Black Flame Dragon',
    type: 'cursed',
    iconKey: 'abyssal-eye',
    unlockRequirementLabel: 'Win 1 battle with 1 WILL remaining',
    featKey: 'oneWillWins',
    featTarget: 1,
    triggerConditionLabel: 'Triggers automatically at ≤ 25% WILL (once per match)',
    effectDescription:
      'Inverts the arena in monochrome wrath: drains 4 WILL from the enemy, surges +6 PWR, and halves incoming blow.',
    triggerWillPctThreshold: 25,
    triggerOnLethal: true,
    pwrBonus: 6,
    damageEnemyWil: 4,
    negateIncomingDamage: true,
  },
  {
    id: 'stigma-pale-guillotine',
    name: 'Pale Guillotine',
    constellationTitle: 'Monarch of Silent Execution',
    type: 'cursed',
    iconKey: 'pale-blade',
    unlockRequirementLabel: 'Claim 10 Kills during Judgment',
    featKey: 'totalKills',
    featTarget: 10,
    triggerConditionLabel: 'Triggers automatically at ≤ 30% WILL or Lethal Clash',
    effectDescription:
      'Drops the executioner seal in blinding monochrome: inflicts 5 piercing WILL rupture and grants +5 PWR.',
    triggerWillPctThreshold: 30,
    triggerOnLethal: true,
    pwrBonus: 5,
    damageEnemyWil: 5,
  },
  {
    id: 'stigma-uriel-aegis',
    name: 'Emerald Halo',
    constellationTitle: 'Demon-Like Judge of Fire',
    type: 'blessed',
    iconKey: 'emerald-halo',
    unlockRequirementLabel: 'Block 5 incoming attacks with Shield / Guard',
    featKey: 'totalBlocks',
    featTarget: 5,
    triggerConditionLabel: 'Triggers automatically at ≤ 30% WILL or Lethal Blow',
    effectDescription:
      'Golden sanctum light negates lethal harm, restores +6 WILL, and fortifies +5 SHD for the rest of the clash.',
    triggerWillPctThreshold: 30,
    triggerOnLethal: true,
    shdBonus: 5,
    healWil: 6,
    negateIncomingDamage: true,
  },
  {
    id: 'stigma-morning-star',
    name: 'Dawn Covenant',
    constellationTitle: 'Scribe of Heaven',
    type: 'blessed',
    iconKey: 'dawn-star',
    unlockRequirementLabel: 'Spare 3 defeated contenders in Judgment',
    featKey: 'totalSpares',
    featTarget: 3,
    triggerConditionLabel: 'Triggers automatically at ≤ 35% WILL',
    effectDescription:
      'Radiant gold particles renew endurance: heals +7 WILL and restores +2 Stamina immediately.',
    triggerWillPctThreshold: 35,
    healWil: 7,
    staminaRestore: 2,
    shdBonus: 3,
  },
  {
    id: 'stigma-chronos-fracture',
    name: 'Unwritten Revision',
    constellationTitle: 'Plotter of Split Timelines',
    type: 'legendary',
    iconKey: 'chronos-crack',
    unlockRequirementLabel: 'Land 1 Trap Reversal against an attacker',
    featKey: 'trapReversals',
    featTarget: 1,
    triggerConditionLabel: 'Triggers automatically at ≤ 30% WILL',
    effectDescription:
      'Warps probability lines: negates turn damage, restores +4 WILL, and empowers +6 GUI for devastating traps.',
    triggerWillPctThreshold: 30,
    triggerOnLethal: true,
    guiBonus: 6,
    healWil: 4,
    negateIncomingDamage: true,
  },
  {
    id: 'stigma-fourth-wall',
    name: 'Fourth Wall Gaze',
    constellationTitle: 'The Oldest Dream',
    type: 'legendary',
    iconKey: 'fourth-wall',
    unlockRequirementLabel: 'Awaken 1 Giant Story in the Codex',
    featKey: 'storiesAwakened',
    featTarget: 1,
    triggerConditionLabel: 'Triggers automatically on Shield Shatter or ≤ 30% WILL',
    effectDescription:
      'Cracks the boundary of reality: inflicts 5 reality fracture damage, grants +4 PWR / +4 GUI, and draws 1 card.',
    triggerWillPctThreshold: 30,
    triggerOnShieldBreak: true,
    pwrBonus: 4,
    guiBonus: 4,
    damageEnemyWil: 5,
    drawExtraCard: true,
  },
];

export const STIGMA_BY_ID: Record<StigmaId, StigmaDefinition> = STIGMA_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<StigmaId, StigmaDefinition>
);
