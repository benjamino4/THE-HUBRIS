import {
  addCustomCategory,
  addCustomScenario,
  addCustomSkillCard,
  appendBotLog,
  BUILTIN_SCENARIO_IDS,
  getFullAdminState,
  MONSTER_IDS,
  pushAdminBroadcast,
  resetAllGodConfig,
  setForcedMonster,
  triggerScenarioByIdOrName,
  updateEngineConfig,
  updateUiConfig,
} from './gameConfigStore.js';

export function executeAdminBotCommand(rawCommand, source = 'admin-console') {
  const text = String(rawCommand || '').trim();
  if (!text) {
    return { ok: false, reply: 'Type /help to see all God-Mode Admin Bot commands.' };
  }

  const normalized = text.startsWith('/') ? text : `/${text}`;
  const firstSpace = normalized.indexOf(' ');
  const cmd = (firstSpace === -1 ? normalized : normalized.slice(0, firstSpace)).toLowerCase();
  const argString = firstSpace === -1 ? '' : normalized.slice(firstSpace + 1).trim();

  let result;

  switch (cmd) {
    case '/help':
    case '/start': {
      result = {
        ok: true,
        reply: [
          'THE TIDE · GOD-MODE ADMIN BOT COMMANDS:',
          '/status — View live UI, Engine, Scenarios & Custom Cards',
          '/set_ui <key> <value> — Customize UI title, theme, accent, banner',
          '/set_engine <key> <value> — e.g. /set_engine baseWil 0 | hpPerWil 1 | coinRewardMultiplier 2',
          '/add_category <name> | <accentHex> | <description>',
          '/add_skill <name> | <category> | <type> | <rarity> | <cost> | <bonusVal> | <effect> | <buffDesc> | <imageUrl>',
          '/list_skills — List Admin-forged Categories & Skill Cards',
          '/list_scenarios — List all built-in & custom Hidden Scenarios',
          '/add_scenario <name> | <subtitle> | <accentHex> | <dmgMult>',
          '/trigger_scenario <idOrName> — Force-trigger scenario mid-battle!',
          '/force_monster <idOrRandom> — Override PVM matchmaking target',
          '/broadcast <message> — Push live event banner to Mini App players',
          '/reset_god — Restore all settings to factory defaults',
        ].join('\n'),
      };
      break;
    }

    case '/status': {
      const s = getFullAdminState();
      result = {
        ok: true,
        reply: [
          `Config v${s.version} | Title: "${s.ui.appTitle}" | Theme: ${s.ui.themePreset} (${s.ui.primaryAccent})`,
          `WILL Formula: ${s.engine.baseWil} + WIL×${s.engine.hpPerWil} | Coin Mult: ${s.engine.coinRewardMultiplier}x | XP/Lv: ${s.engine.xpPerLevel}`,
          `Custom Categories: ${s.customCategories.length} | Custom Skills: ${s.customSkillCards.length} | Scenarios: ${s.customScenarios.length}`,
          `Pending Trigger: ${s.pendingForcedScenarioId || 'None'} | Forced Monster: ${s.forcedMonsterId || 'Random'}`,
        ].join('\n'),
      };
      break;
    }

    case '/add_category': {
      const parts = argString.split('|').map((p) => p.trim());
      if (!parts[0]) {
        result = {
          ok: false,
          reply: 'Usage: /add_category Name | #a855f7 | Description',
        };
        break;
      }
      const res = addCustomCategory({
        name: parts[0],
        accentColor: parts[1],
        description: parts[2],
      });
      result = res.ok
        ? {
            ok: true,
            reply: `Created Skill Category "${res.category.name}" (${res.category.accentColor}).`,
          }
        : { ok: false, reply: res.error };
      break;
    }

    case '/add_skill': {
      const parts = argString.split('|').map((p) => p.trim());
      if (!parts[0]) {
        result = {
          ok: false,
          reply:
            'Usage: /add_skill Name | Category | attack|guard|utility | Common|Rare|Epic|Mythic | Cost | Bonus | Short Effect | Buff Description | ImageURL (or send Telegram photo with caption!)',
        };
        break;
      }
      const res = addCustomSkillCard({
        name: parts[0],
        category: parts[1] || 'Attack',
        type: parts[2] || 'attack',
        rarity: parts[3] || 'Rare',
        cost: parts[4] ? Number(parts[4]) : 2,
        bonusValue: parts[5] ? Number(parts[5]) : 5,
        effect: parts[6],
        buffDescription: parts[7],
        imageUrl: parts[8],
        isCursed:
          (parts[1] || '').toLowerCase() === 'cursed' ||
          (parts[9] || '').toLowerCase() === 'cursed',
        cursePenaltyText: parts[10],
      });
      result = res.ok
        ? {
            ok: true,
            reply: `Forged Skill Card "${res.card.name}" [${res.card.category} · ${res.card.rarity}] and synced to players!`,
          }
        : { ok: false, reply: res.error };
      break;
    }

    case '/list_skills': {
      const s = getFullAdminState();
      const cats = s.customCategories.map((c) => `CAT: ${c.name} (${c.accentColor})`);
      const cards = s.customSkillCards.map(
        (c) => `SKILL: ${c.name} [${c.category} · ${c.rarity} · ${c.effect}]`
      );
      result = {
        ok: true,
        reply:
          cats.length + cards.length > 0
            ? [...cats, ...cards].join('\n')
            : 'No custom categories or skill cards forged yet.',
      };
      break;
    }

    case '/list_scenarios': {
      const s = getFullAdminState();
      const lines = [
        ...BUILTIN_SCENARIO_IDS.map((x) => `${x.code}: ${x.name} (${x.id})`),
        ...s.customScenarios.map((x) => `CUSTOM: ${x.name} (${x.id}, ${x.damageMultiplier || 1}x DMG)`),
      ];
      result = { ok: true, reply: lines.join('\n') };
      break;
    }

    case '/set_ui': {
      const sp = argString.indexOf(' ');
      if (sp === -1) {
        result = { ok: false, reply: 'Usage: /set_ui <key> <value>' };
        break;
      }
      const key = argString.slice(0, sp).trim();
      const val = argString.slice(sp + 1).trim();
      const updated = updateUiConfig({ [key]: val === 'null' ? null : val });
      result = {
        ok: true,
        reply: `UI updated: ${key} = ${JSON.stringify(updated[key])}`,
      };
      break;
    }

    case '/set_engine': {
      const parts = argString.split(/\s+/);
      if (parts.length < 2) {
        result = { ok: false, reply: 'Usage: /set_engine <key> <number>' };
        break;
      }
      const [key, val] = parts;
      const num = Number(val);
      if (!Number.isFinite(num)) {
        result = { ok: false, reply: `Value "${val}" must be a valid number.` };
        break;
      }
      const updated = updateEngineConfig({ [key]: num });
      if (updated[key] === undefined) {
        result = { ok: false, reply: `Unknown engine parameter "${key}".` };
        break;
      }
      result = {
        ok: true,
        reply: `Engine updated: ${key} = ${updated[key]}`,
      };
      break;
    }

    case '/add_scenario': {
      const parts = argString.split('|').map((p) => p.trim());
      if (!parts[0]) {
        result = {
          ok: false,
          reply: 'Usage: /add_scenario Name | Subtitle | #ef4444 | 1.35',
        };
        break;
      }
      const res = addCustomScenario({
        name: parts[0],
        subtitle: parts[1],
        accentColor: parts[2],
        damageMultiplier: parts[3] ? Number(parts[3]) : 1.3,
        omenMotif: parts[4] || 'void-tear',
      });
      result = res.ok
        ? {
            ok: true,
            reply: `Created Hidden Scenario "${res.scenario.name}" (${res.scenario.id})! Use /trigger_scenario ${res.scenario.id} to fire it now.`,
          }
        : { ok: false, reply: res.error };
      break;
    }

    case '/trigger_scenario': {
      if (!argString) {
        result = { ok: false, reply: 'Usage: /trigger_scenario <scenarioIdOrName>' };
        break;
      }
      const res = triggerScenarioByIdOrName(argString);
      result = res.ok
        ? {
            ok: true,
            reply: `LIVE SCENARIO TRIGGERED: "${res.scenarioName}" (${res.scenarioId}) dispatched to all active Arena battles!`,
          }
        : { ok: false, reply: res.error };
      break;
    }

    case '/force_monster': {
      if (!argString) {
        result = {
          ok: false,
          reply: `Usage: /force_monster <id|random>. Valid: ${MONSTER_IDS.map((m) => m.id).join(', ')}`,
        };
        break;
      }
      const res = setForcedMonster(argString);
      result = res.ok
        ? {
            ok: true,
            reply: res.forcedMonsterId
              ? `PVM Matchmaking overridden -> Next encounter: ${res.name} (${res.forcedMonsterId})`
              : 'PVM Matchmaking restored to Random Encounter rolls.',
          }
        : { ok: false, reply: res.error };
      break;
    }

    case '/broadcast': {
      const res = pushAdminBroadcast(argString);
      result = res.ok
        ? { ok: true, reply: `Broadcast live to Mini App: "${res.broadcast.message}"` }
        : { ok: false, reply: res.error };
      break;
    }

    case '/reset_god': {
      resetAllGodConfig();
      result = {
        ok: true,
        reply: 'God-Mode configuration reset to factory defaults.',
      };
      break;
    }

    default:
      result = {
        ok: false,
        reply: `Unknown command "${cmd}". Send /help for available commands.`,
      };
  }

  appendBotLog(source, text, result.reply);
  return { ...result, state: getFullAdminState() };
}

export async function sendTelegramAdminReply(chatId, text) {
  const token = process.env.TELEGRAM_ADMIN_BOT_TOKEN;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
      }),
    });
  } catch {
    // Ignore outbound Telegram failures in local preview
  }
}
