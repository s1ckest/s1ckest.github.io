// =====================================================================
//  game.js — pure game rules: state, combat math, economy, shop, saves,
//  health/counterattacks and speedrun records.
//  No drawing and no p5 here, so it can be tested in Node (tests.js).
// =====================================================================

function newGameState(mode = 'adventure') {
  return {
    mode,                     // 'adventure' | 'speedrun' (separate save slots)
    stage: 0,                 // index into CONFIG.stages
    defeatsInStage: 0,
    coins: 0,
    owned: { wood: true },
    weapon: 'wood',
    armor: 'none',
    levels: { charm: 0, pouch: 0, crit: 0 },
    potionClicks: 0,
    heals: 0,                 // healing potions carried
    healUsed: false,          // one healing potion per monster encounter
    hp: CONFIG.combat.maxHp,
    counter: 0,               // clicks toward the monster's next counterattack
    dead: false,              // on the "defeated" screen until retry
    difficulty: null,         // 'easy' | 'hard'; null until the player picks
    won: false,
    introSeen: false,
    tutorialStep: 0,
    runStart: null,           // wall-clock ms; set when the run first appears on screen
    runEnd: null,
    result: null,             // speedrun result, stored so a refresh shows the same screen
    stats: { clicks: 0, attempts: 0, defeats: 0, coinsEarned: 0, crits: 0, deaths: 0 },
    settings: { sound: true, reducedMotion: false },
  };
}

// A fresh run: default equipment, zero coins, full hearts.
function startRun(mode, difficulty, settings) {
  const s = newGameState(mode);
  s.difficulty = difficulty;
  if (settings) s.settings = { ...s.settings, ...settings };
  if (mode === 'speedrun') { s.introSeen = true; s.tutorialStep = 99; }  // no story/tutorial on the clock
  return s;
}

const clamp01 = x => Math.min(1, Math.max(0, x));

// ---------- Combat math ----------

// Chance that at least one of n independent rolls with chance p succeeds.
function perClickChance(p, n) { return 1 - Math.pow(1 - clamp01(p), n); }

// One hit attempt succeeds on its main roll, OR fails it, crits (chance c),
// and then one of the bonus rolls succeeds.
function perAttemptChance(p, c, bonusRolls) {
  return 1 - (1 - p) * (1 - c * perClickChance(p, bonusRolls));
}

function currentStage(s) { return CONFIG.stages[Math.min(s.stage, CONFIG.stages.length - 1)]; }
function weaponOf(s) { return CONFIG.weapons.find(w => w.id === s.weapon) || CONFIG.weapons[0]; }
function armorOf(s) { return CONFIG.armors.find(a => a.id === s.armor) || CONFIG.armors[0]; }
function difficultyOf(s) { return CONFIG.difficulties[s.difficulty] || CONFIG.difficulties.easy; }
function baseChance(s) { const d = difficultyOf(s); return d.p ? d.p[Math.min(s.stage, d.p.length - 1)] : currentStage(s).p; }
function charmBonus(s) { return s.levels.charm * difficultyOf(s).charmPerLevel; }
function potionBonus(s) { return s.potionClicks > 0 ? difficultyOf(s).potionBonus : 0; }
function hitChance(s) { return clamp01(baseChance(s) + charmBonus(s) + potionBonus(s)); }
function critChance(s) { return clamp01(s.levels.crit * CONFIG.upgrades.crit.perLevel); }
function coinMultiplier(s) { return 1 + s.levels.pouch * CONFIG.upgrades.pouch.perLevel; }
function coinsPerAttempt(s) { return Math.max(1, Math.round(currentStage(s).coinsPerHit * coinMultiplier(s) * difficultyOf(s).coinScale)); }
function clickChance(s) {
  return perClickChance(perAttemptChance(hitChance(s), critChance(s), CONFIG.critBonusRolls), weaponOf(s).hits);
}

// Monster's chance to land a counterattack: armor subtracts percentage points,
// but never below the floor (and armor never makes it higher than the base).
function enemyHitChance(s) {
  const base = currentStage(s).counterChance;
  return Math.min(base, Math.max(CONFIG.combat.minEnemyHit, base - armorOf(s).reduction));
}

function counterEvery(s) { return Math.round(currentStage(s).counterEvery * (difficultyOf(s).counterEveryScale || 1)); }

function newEncounter(s) { s.counter = 0; s.healUsed = false; }

// Resolve one click. The player's rolls come first and stop at the first success.
// Only if the monster survives does the click count toward its counterattack
// (one click = one tick, however many hits the sword makes).
// Mutates state and returns an event describing what happened (for the UI).
function attack(s, rng = Math.random, now = Date.now()) {
  if (s.won || s.dead) return null;
  const st = currentStage(s), p = hitChance(s), c = critChance(s), n = weaponOf(s).hits;
  const attempts = [];
  let defeated = false, coins = 0;

  for (let i = 0; i < n && !defeated; i++) {
    const a = { coins: coinsPerAttempt(s), crit: false, success: false };
    coins += a.coins;
    if (rng() < p) a.success = true;
    else if (rng() < c) {
      a.crit = true;
      s.stats.crits++;
      for (let b = 0; b < CONFIG.critBonusRolls && !a.success; b++) if (rng() < p) a.success = true;
    }
    defeated = a.success;
    attempts.push(a);
  }

  s.coins += coins;
  s.stats.coinsEarned += coins;
  s.stats.clicks++;
  s.stats.attempts += attempts.length;
  if (s.potionClicks > 0) s.potionClicks--;

  const ev = { attempts, coins, defeated, prevStage: s.stage, reward: 0, stageCleared: false, won: false, chance: p,
               healed: 0, counter: null, playerDefeated: false, coinsLost: 0 };
  if (defeated) {
    s.stats.defeats++;
    s.defeatsInStage++;
    ev.reward = Math.round(st.defeatReward * difficultyOf(s).coinScale);
    if (s.defeatsInStage >= st.defeats) {
      ev.stageCleared = true;
      ev.reward += Math.round(st.clearReward * difficultyOf(s).coinScale);
      s.defeatsInStage = 0;
      if (st.boss || s.stage >= CONFIG.stages.length - 1) { s.won = ev.won = true; s.runEnd = now; }
      else s.stage++;
    }
    s.coins += ev.reward;
    s.stats.coinsEarned += ev.reward;
    const hp0 = s.hp;
    s.hp = Math.min(CONFIG.combat.maxHp, s.hp + CONFIG.combat.healOnDefeat);
    ev.healed = s.hp - hp0;
    newEncounter(s);
    return ev;
  }

  // Monster survived: tick its counterattack meter.
  if (++s.counter >= counterEvery(s)) {
    s.counter = 0;
    const chance = enemyHitChance(s), hit = rng() < chance;
    ev.counter = { hit, chance };
    if (hit && --s.hp <= 0) {
      s.hp = 0;
      s.dead = true;
      s.stats.deaths++;
      ev.playerDefeated = true;
      if (difficultyOf(s).permadeath) { ev.gameOver = true; s.runEnd = now; }   // run over: no retry, clock stops
      else {
        ev.coinsLost = Math.floor(s.coins * CONFIG.combat.deathCoinPenalty);
        s.coins -= ev.coinsLost;
      }
    }
  }
  return ev;
}

// A dead player on a permadeath difficulty can only start a new run.
function isGameOver(s) { return s.dead && difficultyOf(s).permadeath; }

// Retry the current monster: full hearts, fresh meter. Everything bought is kept.
function retry(s) {
  if (!s.dead || isGameOver(s)) return false;
  s.dead = false;
  s.hp = CONFIG.combat.maxHp;
  newEncounter(s);
  return true;
}

// ---------- Healing potions ----------

function healCheck(s) {
  if (s.dead || s.won) return { ok: false, reason: 'Not now' };
  if (s.heals <= 0) return { ok: false, reason: 'No healing potions. Buy some in the shop.' };
  if (s.hp >= CONFIG.combat.maxHp) return { ok: false, reason: 'Already at full health' };
  if (s.healUsed) return { ok: false, reason: 'Only one potion per monster' };
  return { ok: true };
}

function useHeal(s) {
  const c = healCheck(s);
  if (!c.ok) return c;
  s.heals--;
  s.hp++;
  s.healUsed = true;
  return { ok: true };
}

// ---------- Shop ----------
// Keys: 'weapon:<id>', 'armor:<id>', 'charm', 'pouch', 'crit', 'potion', 'heal'.
// state: locked | available | owned | maxed | active

// Weapons and armor are tiers: each needs the previous one and may need a stage.
function tierOffer(list, ownedIdx, i, s) {
  const it = list[i];
  if (i <= ownedIdx) return { cost: 0, state: 'owned' };
  if (i > ownedIdx + 1) return { cost: it.cost, state: 'locked', reason: `Requires ${list[i - 1].name}` };
  if (s.stage < it.unlockStage) return { cost: it.cost, state: 'locked', reason: `Unlocks at Stage ${it.unlockStage + 1}` };
  return { cost: it.cost, state: 'available' };
}

function offer(s, key) {
  if (key.startsWith('weapon:')) {
    const i = CONFIG.weapons.findIndex(w => w.id === key.slice(7));
    if (s.owned[key.slice(7)]) return { cost: 0, state: 'owned' };
    let top = 0; CONFIG.weapons.forEach((w, j) => { if (s.owned[w.id]) top = j; });
    return tierOffer(CONFIG.weapons, top, i, s);
  }
  if (key.startsWith('armor:')) {
    const i = CONFIG.armors.findIndex(a => a.id === key.slice(6));
    return tierOffer(CONFIG.armors, CONFIG.armors.indexOf(armorOf(s)), i, s);
  }
  if (key === 'potion') {
    const cost = CONFIG.potion.baseCost + CONFIG.potion.costPerStage * s.stage;
    return s.potionClicks > 0 ? { cost, state: 'active', reason: 'Already active' } : { cost, state: 'available' };
  }
  if (key === 'heal') {
    const h = CONFIG.healPotion, cost = h.baseCost + h.costPerStage * s.stage;
    return s.heals >= h.maxCarry ? { cost, state: 'maxed', reason: `Carrying the max (${h.maxCarry})` } : { cost, state: 'available' };
  }
  const u = CONFIG.upgrades[key], lv = s.levels[key];
  if (lv >= u.costs.length) return { cost: 0, state: 'maxed' };
  if (s.stage < u.unlockStage) return { cost: u.costs[lv], state: 'locked', reason: `Unlocks at Stage ${u.unlockStage + 1}` };
  return { cost: u.costs[lv], state: 'available' };
}

function buy(s, key) {
  const o = offer(s, key);
  if (o.state !== 'available') return { ok: false, reason: o.reason || 'Not available' };
  if (s.coins < o.cost) return { ok: false, reason: `Need ${o.cost - s.coins} more coins` };
  s.coins -= o.cost;
  if (key.startsWith('weapon:')) { const id = key.slice(7); s.owned[id] = true; s.weapon = id; }
  else if (key.startsWith('armor:')) s.armor = key.slice(6);
  else if (key === 'potion') s.potionClicks = CONFIG.potion.clicks;
  else if (key === 'heal') s.heals++;
  else s.levels[key]++;
  return { ok: true, cost: o.cost };
}

function equip(s, id) {
  if (!s.owned[id]) return false;
  s.weapon = id;
  return true;
}

// ---------- Speedrun timer ----------
// Wall-clock based, stored in the save: it keeps running through shopping,
// transitions, defeats and page refreshes, and there is no way to pause it.
// ponytail: trusts the system clock; changing the OS clock could skew a local record.

function elapsed(s, now = Date.now()) {
  if (s.runStart == null) return 0;
  return Math.max(0, (s.runEnd != null ? s.runEnd : now) - s.runStart);
}

function formatTime(ms) {
  const cs = Math.floor(ms / 10), m = Math.floor(cs / 6000), sec = Math.floor(cs / 100) % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
}

// ---------- Save / load (works without storage: just doesn't persist) ----------

function storageAvailable() {
  try { localStorage.setItem('__fe_test', '1'); localStorage.removeItem('__fe_test'); return true; } catch (e) { return false; }
}

const slotKey = mode => mode === 'speedrun' ? CONFIG.speedrunSaveKey : CONFIG.saveKey;

function activeMode() {
  try { return localStorage.getItem(CONFIG.activeKey) === 'speedrun' ? 'speedrun' : 'adventure'; } catch (e) { return 'adventure'; }
}

function setActiveMode(mode) {
  try { localStorage.setItem(CONFIG.activeKey, mode); } catch (e) { /* storage unavailable */ }
}

function saveGame(s) {
  try { localStorage.setItem(slotKey(s.mode), JSON.stringify(s)); return true; } catch (e) { return false; }
}

function clearSave(mode = 'adventure') {
  try { localStorage.removeItem(slotKey(mode)); } catch (e) { /* storage unavailable */ }
}

// Only known fields are copied, and every number is clamped, so a corrupted
// or hand-edited save can't break the game.
function loadGame(mode = 'adventure') {
  const s = newGameState(mode);
  let d;
  try { d = JSON.parse(localStorage.getItem(slotKey(mode))); } catch (e) { return s; }
  if (!d || typeof d !== 'object') return s;
  const num = (v, lo, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : lo;
  const time = v => Number.isFinite(v) ? v : null;

  s.stage = num(d.stage, 0, CONFIG.stages.length - 1);
  s.defeatsInStage = num(d.defeatsInStage, 0, CONFIG.stages[s.stage].defeats - 1);
  s.coins = num(d.coins, 0, 1e12);
  for (const w of CONFIG.weapons) if (d.owned && d.owned[w.id]) s.owned[w.id] = true;
  if (s.owned[d.weapon]) s.weapon = d.weapon;
  if (CONFIG.armors.some(a => a.id === d.armor)) s.armor = d.armor;
  for (const k in s.levels) s.levels[k] = num(d.levels && d.levels[k], 0, CONFIG.upgrades[k].costs.length);
  s.potionClicks = num(d.potionClicks, 0, CONFIG.potion.clicks);
  s.heals = num(d.heals, 0, CONFIG.healPotion.maxCarry);
  s.healUsed = !!d.healUsed;
  s.hp = d.hp === undefined ? CONFIG.combat.maxHp : num(d.hp, 0, CONFIG.combat.maxHp);
  s.counter = d.counter;  // clamped below, once difficulty is known
  s.dead = !!d.dead || s.hp === 0;
  for (const k in s.stats) s.stats[k] = num(d.stats && d.stats[k], 0, 1e15);
  // Saves from before difficulty existed were Easy games.
  s.difficulty = CONFIG.difficulties[d.difficulty] ? d.difficulty : (d.introSeen ? 'easy' : null);
  s.counter = num(s.counter, 0, counterEvery(s) - 1);
  s.won = !!d.won;
  s.introSeen = !!d.introSeen;
  s.tutorialStep = num(d.tutorialStep, 0, 99);
  s.runStart = time(d.runStart);
  s.runEnd = time(d.runEnd);
  if (d.result && typeof d.result === 'object') s.result = { time: +d.result.time || 0, best: +d.result.best || 0, newPB: !!d.result.newPB };
  if (d.settings) {
    s.settings.sound = d.settings.sound !== false;
    s.settings.reducedMotion = !!d.settings.reducedMotion;
  }
  return s;
}

// ---------- Speedrun records (separate key: never touched by resets or new runs) ----------

function loadRecords() {
  try {
    const r = JSON.parse(localStorage.getItem(CONFIG.recordsKey));
    return Array.isArray(r) ? r.filter(x => x && Number.isFinite(x.time) && CONFIG.difficulties[x.difficulty]) : [];
  } catch (e) { return []; }
}

function topRecords(difficulty, n = 5, all = loadRecords()) {
  return all.filter(r => r.difficulty === difficulty).sort((a, b) => a.time - b.time).slice(0, n);
}

// Store a finished speedrun. Returns { time, best, newPB } for the completion screen.
function recordRun(s, now = Date.now()) {
  const all = loadRecords(), time = elapsed(s, now);
  const prev = topRecords(s.difficulty, 1, all)[0];
  all.push({ time, deaths: s.stats.deaths, clicks: s.stats.clicks, difficulty: s.difficulty, date: now });
  // Keep the 20 best per difficulty so storage can't grow forever.
  const kept = Object.keys(CONFIG.difficulties).flatMap(d => topRecords(d, 20, all));
  try { localStorage.setItem(CONFIG.recordsKey, JSON.stringify(kept)); } catch (e) { /* storage unavailable */ }
  return { time, best: prev ? Math.min(prev.time, time) : time, newPB: !prev || time < prev.time };
}
