export function renderAdminBotConsoleHtml(hasCustomSecret) {
  const hint = hasCustomSecret
    ? 'Enter your configured ADMIN_BOT_SECRET to unlock the God-Mode Bot Console.'
    : 'Dev Preview Mode: default passcode is "tide-god-admin" (configure ADMIN_BOT_SECRET in .env).';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>THE TIDE · God-Mode Admin Bot Console</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #07090f;
      --panel: #101421;
      --panel-alt: #161c2e;
      --border: rgba(148, 163, 184, 0.22);
      --accent: #38bdf8;
      --gold: #fbbf24;
      --rose: #f43f5e;
      --emerald: #34d399;
      --text: #f8fafc;
      --muted: #94a3b8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: radial-gradient(circle at top right, rgba(56, 189, 248, 0.14), transparent 40%), var(--bg);
      color: var(--text);
      min-height: 100vh;
    }
    .wrap { max-width: 1220px; margin: 0 auto; padding: 20px 16px 48px; }
    header {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 12px; padding: 14px 18px; border-radius: 16px;
      background: var(--panel); border: 1px solid var(--border); margin-bottom: 16px;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .badge {
      padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800;
      letter-spacing: 0.12em; text-transform: uppercase;
      background: rgba(251, 191, 36, 0.16); color: var(--gold); border: 1px solid rgba(251, 191, 36, 0.4);
    }
    .grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 14px; }
    .card {
      background: var(--panel); border: 1px solid var(--border); border-radius: 16px; padding: 16px;
    }
    .span-5 { grid-column: span 5; }
    .span-7 { grid-column: span 7; }
    .span-6 { grid-column: span 6; }
    .span-12 { grid-column: span 12; }
    @media (max-width: 960px) {
      .span-5, .span-7, .span-6 { grid-column: span 12; }
    }
    h2 {
      margin: 0 0 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.16em; color: var(--accent);
    }
    label { display: block; font-size: 11px; color: var(--muted); margin-bottom: 4px; font-weight: 600; }
    input, select, textarea {
      width: 100%; background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 10px; padding: 8px 10px; font-size: 13px; font-family: inherit;
    }
    .row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }
    .row-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 10px; }
    @media (max-width: 600px) {
      .row, .row-3 { grid-template-columns: 1fr; }
    }
    button {
      cursor: pointer; border: 1px solid transparent; border-radius: 10px; padding: 8px 14px;
      font-size: 12px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
      background: var(--accent); color: #050811; transition: opacity 0.15s;
    }
    button:hover { opacity: 0.9; }
    button.sec { background: var(--panel-alt); color: var(--text); border-color: var(--border); }
    button.warn { background: var(--rose); color: #fff; }
    button.gold { background: var(--gold); color: #09090b; }
    .terminal {
      background: #04060b; border: 1px solid var(--border); border-radius: 12px;
      height: 290px; overflow-y: auto; padding: 12px; font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 12px; line-height: 1.45; margin-bottom: 10px;
    }
    .log-entry { margin-bottom: 10px; border-bottom: 1px dashed rgba(148,163,184,0.14); padding-bottom: 8px; }
    .log-cmd { color: var(--gold); font-weight: 700; }
    .log-reply { color: #cbd5e1; white-space: pre-wrap; margin-top: 3px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .chip {
      padding: 5px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: var(--panel-alt); border: 1px solid var(--border); color: var(--text);
    }
    .list-item {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 9px 10px; border-radius: 10px; background: var(--bg); border: 1px solid var(--border); margin-bottom: 7px;
    }
    .status-line { font-size: 12px; color: var(--emerald); min-height: 18px; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">
        <span class="badge">EXTERNAL ADMIN BOT</span>
        <div>
          <div style="font-size:17px;font-weight:900;letter-spacing:0.06em;">THE TIDE · GOD CONTROL CONSOLE</div>
          <div style="font-size:12px;color:var(--muted);">Telegram Webhook: <code>/api/telegram/admin-webhook</code> · Separate from Mini App UI</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span id="cfg-version" class="badge">v1</span>
        <button id="btn-reset-god" class="warn" type="button">Reset Defaults</button>
      </div>
    </header>

    <div id="auth-gate" class="card" style="max-width:460px;margin:40px auto;">
      <h2>Authenticate Admin Bot Session</h2>
      <p style="font-size:12px;color:var(--muted);line-height:1.5;margin-top:0;">${hint}</p>
      <label for="admin-token-input">Admin Bot Passcode</label>
      <input id="admin-token-input" type="password" placeholder="Enter Admin Secret" style="margin-bottom:10px;" />
      <div id="auth-error" style="font-size:12px;color:var(--rose);margin-bottom:8px;"></div>
      <button id="btn-auth" type="button" style="width:100%;">Unlock God Console</button>
    </div>

    <div id="console-body" class="grid hidden">
      <!-- LEFT: BOT SLASH TERMINAL -->
      <section class="card span-5">
        <h2>Admin Bot Command Terminal</h2>
        <div id="terminal-log" class="terminal"></div>
        <form id="bot-cmd-form" style="display:flex;gap:8px;">
          <input id="bot-cmd-input" type="text" placeholder="/help or /trigger_scenario S-01" />
          <button type="submit">Send</button>
        </form>
        <div class="chips">
          <button type="button" class="chip" data-cmd="/status">/status</button>
          <button type="button" class="chip" data-cmd="/list_scenarios">/list_scenarios</button>
          <button type="button" class="chip" data-cmd="/trigger_scenario scenario-blood-eclipse">Trigger Blood Moon</button>
          <button type="button" class="chip" data-cmd="/broadcast DOUBLE REWARDS ACTIVE!">Broadcast 2x</button>
        </div>
        <p id="save-status" class="status-line" style="margin-top:10px;"></p>
      </section>

      <!-- RIGHT: SCENARIO FORGE & LIVE TRIGGER -->
      <section class="card span-7">
        <h2>Scenario Control &amp; Instant Mid-Battle Trigger</h2>
        <div id="scenario-list" style="max-height:185px;overflow-y:auto;margin-bottom:12px;"></div>
        <div style="border-top:1px solid var(--border);padding-top:12px;">
          <h2 style="margin-bottom:8px;">Create Custom Scenario</h2>
          <div class="row">
            <div>
              <label for="sc-name">Scenario Name</label>
              <input id="sc-name" type="text" placeholder="e.g. Eclipse of the Outer God" />
            </div>
            <div>
              <label for="sc-sub">Subtitle</label>
              <input id="sc-sub" type="text" placeholder="e.g. Heavy strike multiplier active" />
            </div>
          </div>
          <div class="row-3">
            <div>
              <label for="sc-accent">Accent Hex</label>
              <input id="sc-accent" type="text" value="#f43f5e" />
            </div>
            <div>
              <label for="sc-dmg">DMG Multiplier</label>
              <input id="sc-dmg" type="number" step="0.05" min="0.5" max="2.5" value="1.35" />
            </div>
            <div>
              <label for="sc-motif">Omen Visual Motif</label>
              <select id="sc-motif">
                <option value="void-tear">Void Tear</option>
                <option value="blood-moon">Blood Moon</option>
                <option value="starfall">Starfall</option>
                <option value="glacial-rift">Glacial Rift</option>
                <option value="astral-eye">Astral Eye</option>
                <option value="wyrm-wings">Wyrm Wings</option>
              </select>
            </div>
          </div>
          <button id="btn-add-scenario" class="gold" type="button">Add Custom Scenario</button>
        </div>
      </section>

      <!-- UI CUSTOMIZATION -->
      <section class="card span-6">
        <h2>Live Game UI Customization</h2>
        <div class="row">
          <div>
            <label for="ui-title">App Header Title</label>
            <input id="ui-title" type="text" />
          </div>
          <div>
            <label for="ui-theme">Theme Preset</label>
            <select id="ui-theme">
              <option value="abyss">Abyss (Obsidian + Cyan)</option>
              <option value="crimson">Crimson Eclipse</option>
              <option value="cyber">Neon Astral</option>
              <option value="solar">Solar Constellation</option>
            </select>
          </div>
        </div>
        <div class="row-3">
          <div>
            <label for="ui-accent">Primary Accent (#Hex)</label>
            <input id="ui-accent" type="text" />
          </div>
          <div>
            <label for="ui-glow">Card Glow (0.2 - 2.5)</label>
            <input id="ui-glow" type="number" step="0.1" min="0.2" max="2.5" />
          </div>
          <div>
            <label for="ui-arena-override">Default PvP Arena Override</label>
            <select id="ui-arena-override">
              <option value="">Default Obsidian Pit</option>
            </select>
          </div>
        </div>
        <div class="row">
          <div>
            <label for="ui-find-label">Find Match Button Text</label>
            <input id="ui-find-label" type="text" />
          </div>
          <div>
            <label for="ui-pvm-label">PVM Hunt Button Text</label>
            <input id="ui-pvm-label" type="text" />
          </div>
        </div>
        <div style="margin-bottom:10px;">
          <label for="ui-banner">Live Global Event Banner (blank = hidden)</label>
          <input id="ui-banner" type="text" placeholder="e.g. Constellation Festival: +50% Rewards" />
        </div>
        <div class="row">
          <div>
            <label for="forced-monster">PVM Monster Matchmaking Override</label>
            <select id="forced-monster">
              <option value="random">Random Matchmaking (Default)</option>
            </select>
          </div>
          <div style="display:flex;align-items:flex-end;">
            <button id="btn-save-ui" type="button" style="width:100%;">Apply UI &amp; Encounter Overrides</button>
          </div>
        </div>
      </section>

      <!-- GAME ENGINE CUSTOMIZATION -->
      <section class="card span-6">
        <h2>Game Engine Rules &amp; Stat Weights</h2>
        <div class="row-3">
          <div><label for="eng-baseWil">Base WILL</label><input id="eng-baseWil" type="number" step="1" /></div>
          <div><label for="eng-hpPerWil">HP per WIL</label><input id="eng-hpPerWil" type="number" step="0.5" /></div>
          <div><label for="eng-customStatPool">Custom Stat Pool</label><input id="eng-customStatPool" type="number" step="1" /></div>
        </div>
        <div class="row-3">
          <div><label for="eng-pwrAttackFactor">PWR Attack Factor</label><input id="eng-pwrAttackFactor" type="number" step="0.05" /></div>
          <div><label for="eng-shdBlockFactor">SHD Block Factor</label><input id="eng-shdBlockFactor" type="number" step="0.05" /></div>
          <div><label for="eng-guiTrapFactor">GUI Trap Factor</label><input id="eng-guiTrapFactor" type="number" step="0.05" /></div>
        </div>
        <div class="row-3">
          <div><label for="eng-fleeBaseChance">Flee Base Chance</label><input id="eng-fleeBaseChance" type="number" step="0.02" /></div>
          <div><label for="eng-fleeGuiFactor">Flee GUI Factor</label><input id="eng-fleeGuiFactor" type="number" step="0.005" /></div>
          <div><label for="eng-startingStamina">Start Stamina</label><input id="eng-startingStamina" type="number" step="1" /></div>
        </div>
        <div class="row-3">
          <div><label for="eng-maxStamina">Max Stamina</label><input id="eng-maxStamina" type="number" step="1" /></div>
          <div><label for="eng-staminaRegenPerTurn">Stamina / Turn</label><input id="eng-staminaRegenPerTurn" type="number" step="1" /></div>
          <div><label for="eng-statPointsPerLevel">Stat Pts / Lv</label><input id="eng-statPointsPerLevel" type="number" step="1" /></div>
        </div>
        <div class="row-3">
          <div><label for="eng-coinRewardMultiplier">Coin Multiplier</label><input id="eng-coinRewardMultiplier" type="number" step="0.1" /></div>
          <div><label for="eng-xpRewardMultiplier">XP Multiplier</label><input id="eng-xpRewardMultiplier" type="number" step="0.1" /></div>
          <div><label for="eng-xpPerLevel">Char XP / Lv</label><input id="eng-xpPerLevel" type="number" step="10" /></div>
        </div>
        <div class="row-3">
          <div><label for="eng-marketFeeRate">Market Fee Rate</label><input id="eng-marketFeeRate" type="number" step="0.01" /></div>
          <div><label for="eng-skillXpPerUse">Skill XP / Use</label><input id="eng-skillXpPerUse" type="number" step="5" /></div>
          <div><label for="eng-skillXpPerLevel">Skill XP / Lv</label><input id="eng-skillXpPerLevel" type="number" step="10" /></div>
        </div>
        <button id="btn-save-engine" type="button" style="width:100%;">Save Engine Rules</button>
      </section>

      <!-- SKILL CATEGORIES & CUSTOM SKILL CARD FORGE -->
      <section class="card span-12">
        <h2>Skill Categories &amp; Custom Skill Card Forge</h2>
        <div class="grid" style="margin-top:8px;">
          <div class="span-5">
            <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:var(--gold);margin-bottom:8px;">Create Skill Category</div>
            <div class="row">
              <div>
                <label for="cat-name">Category Name</label>
                <input id="cat-name" type="text" placeholder="e.g. Blood Arts" />
              </div>
              <div>
                <label for="cat-accent">Accent Hex</label>
                <input id="cat-accent" type="text" value="#a855f7" />
              </div>
            </div>
            <div style="margin-bottom:8px;">
              <label for="cat-desc">Category Description</label>
              <input id="cat-desc" type="text" placeholder="Short discipline description" />
            </div>
            <button id="btn-add-category" class="gold" type="button" style="width:100%;margin-bottom:12px;">Create Category</button>
            <div id="category-list" style="max-height:190px;overflow-y:auto;"></div>
          </div>

          <div class="span-7">
            <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:var(--accent);margin-bottom:8px;">Forge Custom Skill Card (With Image &amp; Buff Description)</div>
            <div class="row-3">
              <div>
                <label for="sk-name">Skill Card Name</label>
                <input id="sk-name" type="text" placeholder="e.g. Abyssal Severance" />
              </div>
              <div>
                <label for="sk-category">Category</label>
                <select id="sk-category">
                  <option value="Attack">Attack</option>
                  <option value="Guard">Guard</option>
                  <option value="Utility">Utility</option>
                  <option value="Cursed">Cursed</option>
                </select>
              </div>
              <div>
                <label for="sk-rarity">Rarity Visual Tier</label>
                <select id="sk-rarity">
                  <option value="Common">Common (Static)</option>
                  <option value="Rare" selected>Rare (Chamfered)</option>
                  <option value="Epic">Epic (Holo)</option>
                  <option value="Mythic">Mythic (Animated)</option>
                </select>
              </div>
            </div>
            <div class="row-3">
              <div>
                <label for="sk-type">Combat Role</label>
                <select id="sk-type">
                  <option value="attack">Attack (+DMG)</option>
                  <option value="guard">Guard (Block)</option>
                  <option value="utility">Utility (Buff)</option>
                </select>
              </div>
              <div>
                <label for="sk-cost">Cost (1-5)</label>
                <input id="sk-cost" type="number" min="1" max="5" value="2" />
              </div>
              <div>
                <label for="sk-bonus">Buff Value (+DMG / Block)</label>
                <input id="sk-bonus" type="number" min="1" max="40" value="6" />
              </div>
            </div>
            <div class="row">
              <div>
                <label for="sk-effect">Short Effect Tag</label>
                <input id="sk-effect" type="text" placeholder="e.g. +6 DMG · Pierces Iron" />
              </div>
              <div>
                <label for="sk-image-url">Artwork URL (or Upload File Below)</label>
                <input id="sk-image-url" type="text" placeholder="https://... or upload image" />
              </div>
            </div>
            <div style="margin-bottom:8px;">
              <label for="sk-buff-desc">Full Skill Buff Description &amp; Lore</label>
              <textarea id="sk-buff-desc" rows="2" placeholder="Describe the buff effect, stat scaling, or tactical role..."></textarea>
            </div>
            <div class="row" style="align-items:center;">
              <div>
                <label for="sk-image-file">Send / Upload Artwork Image</label>
                <input id="sk-image-file" type="file" accept="image/*" />
              </div>
              <div style="display:flex;align-items:center;gap:12px;">
                <img id="sk-image-preview" alt="Skill artwork preview" style="width:48px;height:48px;border-radius:10px;object-fit:cover;border:1px solid var(--border);display:none;" />
                <label style="display:flex;align-items:center;gap:6px;margin:0;color:var(--text);font-size:12px;cursor:pointer;">
                  <input id="sk-cursed" type="checkbox" style="width:auto;" />
                  Cursed Card (1X + Penalty)
                </label>
              </div>
            </div>
            <div id="sk-curse-row" style="margin-bottom:8px;display:none;">
              <label for="sk-curse-penalty">Curse Penalty Text</label>
              <input id="sk-curse-penalty" type="text" placeholder="e.g. Drains 15% Max HP on use" />
            </div>
            <button id="btn-add-skill" type="button" style="width:100%;margin-bottom:12px;">Forge &amp; Sync Skill Card to Players</button>
            <div id="custom-skill-list" style="max-height:210px;overflow-y:auto;"></div>
          </div>
        </div>
      </section>
    </div>
  </div>

  <script>
    (function () {
      var token = sessionStorage.getItem('tide_admin_token') || '';
      var authGate = document.getElementById('auth-gate');
      var consoleBody = document.getElementById('console-body');
      var statusEl = document.getElementById('save-status');

      function setStatus(msg) {
        statusEl.textContent = msg;
      }

      async function api(path, opts) {
        var headers = Object.assign({ 'Content-Type': 'application/json', 'x-admin-token': token }, (opts && opts.headers) || {});
        var res = await fetch(path, Object.assign({}, opts || {}, { headers: headers }));
        var data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
      }

      function renderState(s) {
        document.getElementById('cfg-version').textContent = 'v' + s.version;
        document.getElementById('ui-title').value = s.ui.appTitle || '';
        document.getElementById('ui-theme').value = s.ui.themePreset || 'abyss';
        document.getElementById('ui-accent').value = s.ui.primaryAccent || '#38bdf8';
        document.getElementById('ui-glow').value = s.ui.cardGlowIntensity ?? 1;
        document.getElementById('ui-find-label').value = s.ui.findMatchLabel || 'FIND MATCH';
        document.getElementById('ui-pvm-label').value = s.ui.pvmHuntLabel || 'PVM HUNT';
        document.getElementById('ui-banner').value = s.ui.activeEventBanner || '';

        var arenaSel = document.getElementById('ui-arena-override');
        while (arenaSel.options.length > 1) arenaSel.remove(1);
        var allScenarios = (s.builtinScenarios || []).concat(s.customScenarios || []);
        allScenarios.forEach(function (sc) {
          var opt = document.createElement('option');
          opt.value = sc.id;
          opt.textContent = sc.name + ' (' + sc.id + ')';
          arenaSel.appendChild(opt);
        });
        arenaSel.value = s.ui.globalArenaOverrideId || '';

        var monSel = document.getElementById('forced-monster');
        while (monSel.options.length > 1) monSel.remove(1);
        (s.monsters || []).forEach(function (m) {
          var opt = document.createElement('option');
          opt.value = m.id;
          opt.textContent = m.name;
          monSel.appendChild(opt);
        });
        monSel.value = s.forcedMonsterId || 'random';

        Object.keys(s.engine || {}).forEach(function (key) {
          var el = document.getElementById('eng-' + key);
          if (el) el.value = s.engine[key];
        });

        var scList = document.getElementById('scenario-list');
        scList.replaceChildren();
        allScenarios.forEach(function (sc) {
          var row = document.createElement('div');
          row.className = 'list-item';

          var info = document.createElement('div');
          var title = document.createElement('div');
          title.style.fontWeight = '800';
          title.style.fontSize = '12px';
          title.textContent = (sc.code ? sc.code + ' · ' : 'CUSTOM · ') + sc.name;
          var sub = document.createElement('div');
          sub.style.fontSize = '11px';
          sub.style.color = '#94a3b8';
          sub.textContent = sc.id + (sc.damageMultiplier ? ' · ' + sc.damageMultiplier + 'x DMG' : '');
          info.appendChild(title);
          info.appendChild(sub);

          var btns = document.createElement('div');
          btns.style.display = 'flex';
          btns.style.gap = '6px';

          var trigBtn = document.createElement('button');
          trigBtn.type = 'button';
          trigBtn.textContent = 'Trigger Now';
          trigBtn.onclick = function () {
            api('/api/admin/trigger-scenario', {
              method: 'POST',
              body: JSON.stringify({ scenarioId: sc.id }),
            }).then(function (r) {
              setStatus('Triggered ' + sc.name + '!');
              renderState(r.state);
            }).catch(function (e) { setStatus(e.message); });
          };
          btns.appendChild(trigBtn);

          if (sc.createdByAdmin) {
            var delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'warn';
            delBtn.textContent = 'Delete';
            delBtn.onclick = function () {
              api('/api/admin/scenarios/' + encodeURIComponent(sc.id), {
                method: 'DELETE',
              }).then(function (r) {
                setStatus('Deleted ' + sc.name);
                renderState(r.state);
              }).catch(function (e) { setStatus(e.message); });
            };
            btns.appendChild(delBtn);
          }

          row.appendChild(info);
          row.appendChild(btns);
          scList.appendChild(row);
        });

        var term = document.getElementById('terminal-log');
        term.replaceChildren();
        (s.botLogs || []).forEach(function (entry) {
          var box = document.createElement('div');
          box.className = 'log-entry';
          var cmdLine = document.createElement('div');
          cmdLine.className = 'log-cmd';
          cmdLine.textContent = '> ' + entry.command + ' [' + entry.source + ']';
          var repLine = document.createElement('div');
          repLine.className = 'log-reply';
          repLine.textContent = entry.reply;
          box.appendChild(cmdLine);
          box.appendChild(repLine);
          term.appendChild(box);
        });

        // Categories dropdown & list
        var catSel = document.getElementById('sk-category');
        var prevCat = catSel.value;
        while (catSel.options.length > 4) catSel.remove(4);
        (s.customCategories || []).forEach(function (cat) {
          var opt = document.createElement('option');
          opt.value = cat.name;
          opt.textContent = cat.name;
          catSel.appendChild(opt);
        });
        if (prevCat) catSel.value = prevCat;

        var catList = document.getElementById('category-list');
        catList.replaceChildren();
        (s.customCategories || []).forEach(function (cat) {
          var row = document.createElement('div');
          row.className = 'list-item';
          var info = document.createElement('div');
          var t = document.createElement('div');
          t.style.fontWeight = '800';
          t.style.fontSize = '12px';
          t.textContent = cat.name + ' (' + cat.accentColor + ')';
          var d = document.createElement('div');
          d.style.fontSize = '11px';
          d.style.color = '#94a3b8';
          d.textContent = cat.description || '';
          info.appendChild(t);
          info.appendChild(d);
          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'warn';
          delBtn.textContent = 'Delete';
          delBtn.onclick = function () {
            api('/api/admin/categories/' + encodeURIComponent(cat.id), { method: 'DELETE' })
              .then(function (r) { setStatus('Deleted category ' + cat.name); renderState(r.state); })
              .catch(function (e) { setStatus(e.message); });
          };
          row.appendChild(info);
          row.appendChild(delBtn);
          catList.appendChild(row);
        });

        // Custom skill cards list
        var skList = document.getElementById('custom-skill-list');
        skList.replaceChildren();
        (s.customSkillCards || []).forEach(function (sk) {
          var row = document.createElement('div');
          row.className = 'list-item';
          var left = document.createElement('div');
          left.style.display = 'flex';
          left.style.alignItems = 'center';
          left.style.gap = '10px';
          if (sk.imageUrl) {
            var img = document.createElement('img');
            img.src = sk.imageUrl;
            img.alt = sk.name;
            img.style.width = '36px';
            img.style.height = '36px';
            img.style.borderRadius = '8px';
            img.style.objectFit = 'cover';
            left.appendChild(img);
          }
          var info = document.createElement('div');
          var t = document.createElement('div');
          t.style.fontWeight = '800';
          t.style.fontSize = '12px';
          t.textContent = sk.name + ' [' + (sk.category || sk.type) + ' · ' + sk.rarity + (sk.isCursed ? ' · CURSED' : '') + ']';
          var d = document.createElement('div');
          d.style.fontSize = '11px';
          d.style.color = '#94a3b8';
          d.textContent = sk.effect + (sk.buffDescription ? ' — ' + sk.buffDescription : '');
          info.appendChild(t);
          info.appendChild(d);
          left.appendChild(info);

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'warn';
          delBtn.textContent = 'Delete';
          delBtn.onclick = function () {
            api('/api/admin/skills/' + encodeURIComponent(sk.id), { method: 'DELETE' })
              .then(function (r) { setStatus('Deleted skill ' + sk.name); renderState(r.state); })
              .catch(function (e) { setStatus(e.message); });
          };
          row.appendChild(left);
          row.appendChild(delBtn);
          skList.appendChild(row);
        });
      }

      async function unlock() {
        var errEl = document.getElementById('auth-error');
        errEl.textContent = '';
        try {
          var data = await api('/api/admin/state', { method: 'GET' });
          sessionStorage.setItem('tide_admin_token', token);
          authGate.classList.add('hidden');
          consoleBody.classList.remove('hidden');
          renderState(data);
        } catch (err) {
          errEl.textContent = err.message;
        }
      }

      document.getElementById('btn-auth').onclick = function () {
        token = document.getElementById('admin-token-input').value.trim();
        unlock();
      };

      document.getElementById('bot-cmd-form').onsubmit = function (e) {
        e.preventDefault();
        var inp = document.getElementById('bot-cmd-input');
        var cmd = inp.value.trim();
        if (!cmd) return;
        api('/api/admin/bot-command', {
          method: 'POST',
          body: JSON.stringify({ command: cmd }),
        }).then(function (r) {
          inp.value = '';
          setStatus(r.ok ? 'Command executed' : r.reply);
          renderState(r.state);
        }).catch(function (err) { setStatus(err.message); });
      };

      document.querySelectorAll('[data-cmd]').forEach(function (btn) {
        btn.onclick = function () {
          var cmd = btn.getAttribute('data-cmd');
          api('/api/admin/bot-command', {
            method: 'POST',
            body: JSON.stringify({ command: cmd }),
          }).then(function (r) {
            setStatus('Ran ' + cmd);
            renderState(r.state);
          }).catch(function (err) { setStatus(err.message); });
        };
      });

      document.getElementById('btn-add-scenario').onclick = function () {
        api('/api/admin/scenarios', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('sc-name').value,
            subtitle: document.getElementById('sc-sub').value,
            accentColor: document.getElementById('sc-accent').value,
            damageMultiplier: Number(document.getElementById('sc-dmg').value),
            omenMotif: document.getElementById('sc-motif').value,
          }),
        }).then(function (r) {
          document.getElementById('sc-name').value = '';
          document.getElementById('sc-sub').value = '';
          setStatus('Custom scenario added!');
          renderState(r.state);
        }).catch(function (err) { setStatus(err.message); });
      };

      document.getElementById('btn-save-ui').onclick = async function () {
        try {
          await api('/api/admin/ui', {
            method: 'PUT',
            body: JSON.stringify({
              appTitle: document.getElementById('ui-title').value,
              themePreset: document.getElementById('ui-theme').value,
              primaryAccent: document.getElementById('ui-accent').value,
              cardGlowIntensity: Number(document.getElementById('ui-glow').value),
              findMatchLabel: document.getElementById('ui-find-label').value,
              pvmHuntLabel: document.getElementById('ui-pvm-label').value,
              activeEventBanner: document.getElementById('ui-banner').value,
              globalArenaOverrideId: document.getElementById('ui-arena-override').value || null,
            }),
          });
          var r = await api('/api/admin/force-monster', {
            method: 'POST',
            body: JSON.stringify({ monsterId: document.getElementById('forced-monster').value }),
          });
          setStatus('UI & Encounter settings live!');
          renderState(r.state);
        } catch (err) {
          setStatus(err.message);
        }
      };

      document.getElementById('btn-save-engine').onclick = function () {
        var patch = {};
        document.querySelectorAll('[id^="eng-"]').forEach(function (el) {
          var key = el.id.replace('eng-', '');
          patch[key] = Number(el.value);
        });
        api('/api/admin/engine', {
          method: 'PUT',
          body: JSON.stringify(patch),
        }).then(function (r) {
          setStatus('Game Engine math saved live!');
          renderState(r.state);
        }).catch(function (err) { setStatus(err.message); });
      };

      document.getElementById('btn-reset-god').onclick = function () {
        api('/api/admin/reset', { method: 'POST' })
          .then(function (r) {
            setStatus('Factory defaults restored.');
            renderState(r.state);
          })
          .catch(function (err) { setStatus(err.message); });
      };

      var uploadedSkillDataUri = '';
      document.getElementById('sk-cursed').onchange = function (e) {
        document.getElementById('sk-curse-row').style.display = e.target.checked ? 'block' : 'none';
      };

      document.getElementById('sk-image-file').onchange = function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var img = new Image();
          img.onload = function () {
            var canvas = document.createElement('canvas');
            var maxSide = 320;
            var ratio = Math.min(maxSide / img.width, maxSide / img.height, 1);
            canvas.width = Math.max(64, Math.round(img.width * ratio));
            canvas.height = Math.max(64, Math.round(img.height * ratio));
            var ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              uploadedSkillDataUri = canvas.toDataURL('image/jpeg', 0.84);
              var prev = document.getElementById('sk-image-preview');
              prev.src = uploadedSkillDataUri;
              prev.style.display = 'block';
              setStatus('Artwork compressed & ready (' + file.name + ')');
            }
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      };

      document.getElementById('btn-add-category').onclick = function () {
        api('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('cat-name').value,
            accentColor: document.getElementById('cat-accent').value,
            description: document.getElementById('cat-desc').value,
          }),
        }).then(function (r) {
          document.getElementById('cat-name').value = '';
          document.getElementById('cat-desc').value = '';
          setStatus('Category created & synced!');
          renderState(r.state);
        }).catch(function (err) { setStatus(err.message); });
      };

      document.getElementById('btn-add-skill').onclick = function () {
        var imgUrl = uploadedSkillDataUri || document.getElementById('sk-image-url').value.trim();
        api('/api/admin/skills', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('sk-name').value,
            category: document.getElementById('sk-category').value,
            rarity: document.getElementById('sk-rarity').value,
            type: document.getElementById('sk-type').value,
            cost: Number(document.getElementById('sk-cost').value),
            bonusValue: Number(document.getElementById('sk-bonus').value),
            effect: document.getElementById('sk-effect').value,
            buffDescription: document.getElementById('sk-buff-desc').value,
            imageUrl: imgUrl || undefined,
            isCursed: document.getElementById('sk-cursed').checked,
            cursePenaltyText: document.getElementById('sk-curse-penalty').value,
            autoGrantToPlayers: true,
          }),
        }).then(function (r) {
          document.getElementById('sk-name').value = '';
          document.getElementById('sk-effect').value = '';
          document.getElementById('sk-buff-desc').value = '';
          document.getElementById('sk-image-url').value = '';
          document.getElementById('sk-image-file').value = '';
          uploadedSkillDataUri = '';
          var prev = document.getElementById('sk-image-preview');
          prev.style.display = 'none';
          setStatus('Custom Skill Card forged & synced to players!');
          renderState(r.state);
        }).catch(function (err) { setStatus(err.message); });
      };

      if (token) unlock();
    })();
  </script>
</body>
</html>`;
}
