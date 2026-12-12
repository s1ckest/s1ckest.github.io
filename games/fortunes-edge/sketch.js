// =====================================================================
//  sketch.js — p5.js rendering, procedural art, animation, input and
//  HTML UI glue. All game rules live in game.js; numbers in config.js.
// =====================================================================

let S;          // saved game state (see newGameState in game.js)
let cnv, audioCtx;
let tab = 'battle';
let DLG = null; // active dialog { lines, i, done, typing, timer }
let resetArmedUntil = 0, restartArmedUntil = 0;
let lastPanelHtml = '';
let menuMode = 'adventure', menuCancelable = false;

// Visual-only state. Never saved; safe to lose on reload.
const V = {
  shownStage: 0,     // which monster/background is on screen (lags S.stage during transitions)
  spawnT: 0, dying: null, intro: null,
  lockUntil: 0,      // input lock during defeat / stage transitions
  shake: 0, flash: 0, hit: 0, recoil: 0, swingT: -9999,
  slashes: [], parts: [], coins: [], texts: [],
  coinShown: 0, hudH: 80, navH: 70, drawerW: 0,
  hpShown: 3,        // hearts on screen (update when the counterattack animation lands)
  counterT: -9999, hurtT: -9999, redFlash: 0, timerText: '',
};

const OUT = '#1b1424';             // outline colour for all art
const $ = sel => document.querySelector(sel);
const RM = () => S.settings.reducedMotion;
// Tiny odds get extra decimals (0.25%, not 0.3%); trailing zeros are trimmed.
const pct = (x, d = 1) => (x * 100).toFixed(x >= 0.995 || x === 0 ? 0 : x < 0.01 ? 2 : d).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + '%';
const pp = x => +(x * 100).toFixed(2) + 'pp';   // percentage points
const wait = ms => new Promise(r => setTimeout(r, ms));
const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const easeOut = k => 1 - Math.pow(1 - k, 3);
const easeOutBack = k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);

// =====================================================================
//  p5 lifecycle
// =====================================================================

function setup() {
  S = loadGame(activeMode());
  if (!S.introSeen && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) S.settings.reducedMotion = true;
  document.title = CONFIG.title;

  pixelDensity(Math.min(2, displayDensity()));
  cnv = createCanvas(windowWidth, windowHeight);
  cnv.parent('stage');
  cnv.elt.addEventListener('pointerdown', onCanvasPointer);

  V.shownStage = S.stage;
  V.coinShown = S.coins;
  V.hpShown = S.hp;
  bindUI();
  measureChrome();
  refreshUI();

  if (S.won) showVictory();
  else if (!S.difficulty) openMenu(false);
  else startGame();
}

async function startGame() {
  // The clock starts the first time the run is on screen and is saved at once,
  // so refreshing can't restart it.
  if (S.runStart == null) { S.runStart = Date.now(); saveGame(S); }
  if (!S.introSeen) {
    await showDialog(STORY.opening);
    S.introSeen = true;
    saveGame(S);
  }
  showTutorial();
  if (S.dead) showDefeatScreen();   // refreshing doesn't skip the defeat (or its coin penalty)
  else startIntro();
}

// Story is skipped in speedruns: nothing should stand between a runner and the clock.
const story = lines => S.mode === 'speedrun' ? Promise.resolve() : showDialog(lines);

// ---------- Main menu: mode (Adventure / Speedrun) + difficulty ----------

function openMenu(cancelable, mode = S.mode) {
  menuMode = mode;
  menuCancelable = cancelable;
  renderMenu();
  $('#victory').hidden = true;
  $('#difficultyPick').hidden = false;
}

function renderMenu() {
  const slot = loadGame(menuMode), sr = menuMode === 'speedrun';
  $('#pickTitle').textContent = CONFIG.title;
  $('#menuModes').innerHTML = [['adventure', '📜 Adventure'], ['speedrun', '⏱️ Speedrun']]
    .map(([m, label]) => `<button class="mode-btn ${m === menuMode ? 'active' : ''}" data-mode="${m}">${label}</button>`).join('');
  $('#menuNote').textContent = sr
    ? 'No story and no pauses. The clock starts with the run and only stops when the Hollow King falls. Every run starts from Stage 1 with default gear.'
    : 'The full story with tutorial and no clock. Kept in its own save, separate from speedruns.';
  $('#menuContinue').innerHTML = slot.difficulty && !slot.won && !isGameOver(slot)
    ? `<button class="btn-gold" data-continue="${menuMode}">▶ Continue ${sr ? 'speedrun' : 'adventure'}: ${difficultyOf(slot).name}, Stage ${slot.stage + 1}${sr ? ` · ${formatTime(elapsed(slot))}` : ''}</button>
       <small>Starting a new ${sr ? 'speedrun' : 'adventure'} below replaces this save. Records are never erased.</small>`
    : '';
  $('#diffCards').innerHTML = Object.entries(CONFIG.difficulties).map(([id, d]) => {
    const odds = CONFIG.stages.map((st, i) => `<li><span>${st.name}</span><b>${pct(d.p ? d.p[i] : st.p)}</b></li>`).join('');
    const pb = sr && topRecords(id, 1)[0];
    return `<button class="diff-card ${id}" data-diff="${id}"><div class="d-name">${d.icon} ${sr ? 'New ' : ''}${d.name}</div>
      <div class="d-desc">${d.desc}${pb ? `<br>🏆 Best: <b>${formatTime(pb.time)}</b>` : ''}</div><ul>${odds}</ul></button>`;
  }).join('');
  $('#menuBack').hidden = !menuCancelable;
}

function onMenuClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  ensureAudio();
  if (b.dataset.mode) { menuMode = b.dataset.mode; sfx.blip(); renderMenu(); }
  else if (b.dataset.continue) { setActiveMode(b.dataset.continue); location.reload(); }
  else if (b.dataset.diff) { sfx.buy(); beginRun(menuMode, b.dataset.diff); }
  else if (b.id === 'menuBack') { $('#difficultyPick').hidden = true; if (S.won) showVictory(); }
}

// Every new run starts from scratch in its own slot; reloading gives a clean slate.
function beginRun(mode, difficulty) {
  saveGame(startRun(mode, difficulty, S.settings));
  setActiveMode(mode);
  location.reload();
}

function restartSpeedrun() {
  if (S.mode !== 'speedrun') return openMenu(true, 'speedrun');
  beginRun('speedrun', S.difficulty);
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); measureChrome(); }

function draw() {
  const now = millis(), dt = Math.min(deltaTime, 50) / 1000;
  V.drawerW = lerp(V.drawerW, tab !== 'battle' && width >= 900 ? $('#panel').offsetWidth : 0, Math.min(1, dt * 10));
  const L = layout();

  push();
  if (V.shake > 0 && !RM()) translate(random(-V.shake, V.shake), random(-V.shake, V.shake));
  const bg = CONFIG.stages[V.shownStage].id;
  BG[bg](L, now / 1000);
  drawMonster(L, now);
  drawPlayer(L, now);
  drawSlashes(L, now);
  drawParticles(dt);
  pop();

  drawCounterMeter(L, now);
  drawPlayerHearts(L);
  drawCoins(dt);
  drawTexts(now);
  drawIntro(L, now);
  if (V.flash > 0 && !RM()) { noStroke(); fill(255, 250, 230, V.flash * 140); rect(0, 0, width, height); }
  if (V.redFlash > 0 && !RM()) { noStroke(); fill(200, 20, 30, V.redFlash * 90); rect(0, 0, width, height); }

  if (S.mode === 'speedrun') {
    const t = formatTime(elapsed(S));
    if (t !== V.timerText) {
      V.timerText = t;
      $('#hudTimer').textContent = t;
      if (!$('#defeat').hidden) $('#defeatClock').textContent = `⏱ The clock is still running: ${t}`;
    }
  }

  V.shake = V.shake > 0.3 ? V.shake * 0.86 : 0;
  V.flash = Math.max(0, V.flash - dt * 3);
  V.redFlash = Math.max(0, V.redFlash - dt * 2.5);
  V.hit = Math.max(0, V.hit - dt * 6);
  V.recoil *= 0.82;
  tweenCoinCounter(dt);
  cursor(canAttack() && overMonster(mouseX, mouseY, L) ? HAND : ARROW);
}

// Combat area = window minus HUD, bottom nav and an open side panel.
function layout() {
  const narrow = width < 700;
  const top = V.hudH + (narrow ? 70 : 30);
  const ground = height - V.navH - (narrow ? 150 : 80);   // phones: stand above the odds card
  const aw = width - V.drawerW;
  const st = CONFIG.stages[V.dying ? V.dying.stage : V.shownStage];
  const u = Math.max(0.35, Math.min(aw * (narrow ? 0.5 : 0.36) / 200, (ground - top) / 215));
  return {
    top, ground, aw, narrow, u,
    mx: aw * (narrow ? 0.64 : 0.62), mu: Math.min(u * st.size, (ground - top) / (st.boss ? 265 : 230)),
    px: aw * (narrow ? 0.2 : 0.27), pu: u * (narrow ? 0.62 : 0.72),
    get my() { return this.ground - 90 * this.mu; },
  };
}

function overMonster(x, y, L) { return dist(x, y, L.mx, L.my) < 105 * L.mu; }
function canAttack() {
  return S && S.difficulty && !S.won && !S.dead && !DLG && !V.dying && millis() >= V.lockUntil && $('#difficultyPick').hidden;
}

function measureChrome() {
  V.hudH = $('#hud').offsetHeight;
  V.navH = $('#nav').offsetHeight;
  document.documentElement.style.setProperty('--hud-h', V.hudH + 'px');
  document.documentElement.style.setProperty('--nav-h', V.navH + 'px');
}

// =====================================================================
//  Combat flow (visuals around game.js attack())
// =====================================================================

function onCanvasPointer(e) {
  const r = cnv.elt.getBoundingClientRect();
  if (overMonster(e.clientX - r.left, e.clientY - r.top, layout())) doAttack();
}

function doAttack() {
  if (!canAttack()) return;
  ensureAudio();
  const ev = attack(S);
  if (!ev) return;
  // Block extra clicks until the defeat transition / defeated screen takes over.
  if (ev.defeated || ev.playerDefeated) V.lockUntil = Infinity;
  // Record the finish immediately, so a refresh during the celebration can't lose (or repeat) it.
  if (ev.won && S.mode === 'speedrun' && !S.result) S.result = recordRun(S);
  saveGame(S);

  const gap = RM() ? 50 : 85, last = (ev.attempts.length - 1) * gap;
  ev.attempts.forEach((a, i) => setTimeout(() => showAttempt(a, i, ev), i * gap));
  if (ev.defeated) setTimeout(() => onDefeat(ev), last + 140);
  if (ev.counter) setTimeout(() => showCounter(ev), last + 150);   // player's hits resolve first
  sfx.coin();
  refreshUI();
  tutorialEvent('attack');
}

// The monster lunges; the hearts only drop when the blow lands on screen.
function showCounter(ev) {
  const L = layout(), now = millis(), c = ev.counter;
  V.counterT = now;
  V.slashes.push({ t0: now + 120, ang: random(-0.5, 0.5) + PI, col: c.hit ? '#ff4d4d' : '#cfd8e8', big: c.hit, at: 'player' });
  setTimeout(() => {
    const py = L.ground - 130 * L.pu;
    if (c.hit) {
      V.hurtT = millis();
      V.shake = Math.max(V.shake, 9);
      V.redFlash = 0.8;
      V.hpShown = S.hp;
      refreshHearts('hurt');
      sparks(L.px, L.ground - 55 * L.pu, RM() ? 6 : 22, '#ff5a5a');
      addText(L.px, py, '−1 ♥', '#ff6b6b', 30, 1.1);
      sfx.hurt();
      if (S.hp === 1 && difficultyOf(S).permadeath) toast(`Last heart! On ${difficultyOf(S).name}, losing it ends the run.`, 'err');
    } else {
      addText(L.px, py, 'MISS!', '#bfe3ff', 30, 0.9);
      sfx.whoosh();
    }
    tutorialEvent('counter');
    if (ev.playerDefeated) setTimeout(() => showDefeatScreen(ev.coinsLost), RM() ? 250 : 650);
  }, 130);
}

function showDefeatScreen(lost) {
  const st = currentStage(S), over = isGameOver(S), sr = S.mode === 'speedrun';
  V.hpShown = S.hp;
  refreshHearts();
  $('#defeatIcon').textContent = over ? '💀' : '💔';
  $('#defeatTitle').textContent = over ? 'Game Over' : 'You Were Defeated';
  $('#defeatSub').textContent = over
    ? `${difficultyOf(S).name} mode has no second chances. The ${st.name} ended your run, so you start again from Stage 1.`
    : `The ${st.name} knocked you out. Your weapons, armor, upgrades and cleared stages are safe.`;
  $('#defeatStats').innerHTML = over ? `
    <span>Reached</span><b>Stage ${S.stage + 1} / ${CONFIG.stages.length}: ${st.name}</b>
    <span>Monsters defeated</span><b>${S.stats.defeats}</b>
    <span>Total attacks</span><b>${S.stats.clicks.toLocaleString()}</b>
    <span>Coins earned</span><b>${S.stats.coinsEarned.toLocaleString()}</b>` + (sr ? `
    <span>Time survived</span><b>${formatTime(elapsed(S))} (not recorded)</b>` : '') : `
    <span>Coins lost (${CONFIG.combat.deathCoinPenalty * 100}%)</span><b class="loss">${lost != null ? '−' + lost.toLocaleString() : 'paid'}</b>
    <span>Coins left</span><b>${S.coins.toLocaleString()}</b>
    <span>Total deaths</span><b>${S.stats.deaths}</b>
    <span>${st.name} progress kept</span><b>${S.defeatsInStage} / ${st.defeats}</b>`;
  $('#retryLabel').textContent = over ? '⟳ Start Over from Stage 1' : `⟳ Retry the ${st.name}`;
  $('#defeatMenuBtn').hidden = !over;
  $('#defeatClock').hidden = !sr || over;
  $('#defeatClock').textContent = `⏱ The clock is still running: ${formatTime(elapsed(S))}`;
  $('#defeat').hidden = false;
  sfx.dead();
  refreshUI();
  setTimeout(() => $('#retryBtn').focus(), 50);   // Enter / Space retries
}

function doRetry() {
  if (isGameOver(S)) return beginRun(S.mode, S.difficulty);   // permadeath: fresh run, same mode + difficulty
  if (!retry(S)) return;
  saveGame(S);
  ensureAudio();
  $('#defeat').hidden = true;
  V.hpShown = S.hp;
  refreshHearts('heal');
  V.spawnT = millis();
  V.lockUntil = millis() + 350;
  sfx.intro();
  refreshUI();
}

function doHeal() {
  ensureAudio();
  const r = useHeal(S);
  if (!r.ok) { toast(r.reason, 'err'); sfx.error(); return; }
  saveGame(S);
  V.hpShown = S.hp;
  refreshHearts('heal');
  healFx(layout(), 1);
  sfx.heal();
  refreshUI();
}

function healFx(L, strength) {
  const n = RM() ? 6 : Math.round(26 * strength);
  for (let i = 0; i < n; i++) {
    V.parts.push({ x: L.px + random(-34, 34) * L.pu, y: L.ground - random(10, 100) * L.pu, vx: random(-0.4, 0.4), vy: random(-2.6, -0.8),
                   g: -0.02, life: 0, max: random(0.6, 1.1), size: random(4, 9), col: random(['#ff8fc7', '#9effa0', '#fff3b0']) });
  }
  addText(L.px, L.ground - 130 * L.pu, '+1 ♥', '#8dff9a', 28, 1);
}

function showAttempt(a, i, ev) {
  const L = layout(), now = millis(), w = weaponOf(S);
  V.swingT = now;
  V.slashes.push({ t0: now, ang: random(-0.7, 0.7) + (i % 2 ? PI : 0), col: w.slash, big: a.success || a.crit });
  V.hit = a.success ? 1 : 0.7;
  V.recoil = 1;
  V.shake = Math.max(V.shake, a.success ? 12 : a.crit ? 7 : 3);
  sparks(L.mx + random(-30, 30) * L.mu, L.my + random(-40, 20) * L.mu, a.success ? 26 : a.crit ? 16 : 7, a.crit ? '#d59bff' : w.slash);
  spawnCoins(L.mx, L.my, RM() ? 1 : 2 + (a.crit ? 1 : 0));
  addText(L.mx + random(-50, 50) * L.mu, L.my - 60 * L.mu, '+' + a.coins, '#ffd75e', 20);
  sfx.hit(i);
  if (a.success) {
    addText(L.mx, L.my - 120 * L.mu, 'DEFEATED!', '#fff1a8', 46, 1.4);
  } else if (a.crit) {
    addText(L.mx - 70 * L.mu, L.my - 100 * L.mu, 'CRIT! +' + CONFIG.critBonusRolls + ' rolls', '#e0b0ff', 26);
    addText(L.mx + 60 * L.mu, L.my - 20 * L.mu, 'Resisted', '#d8d8e8', 18);
    sfx.crit();
  } else {
    addText(L.mx + random(-60, 60) * L.mu, L.my - random(0, 70) * L.mu, random(['Resisted!', 'Glancing blow', 'Shrugged off', 'Not this time!', 'So close!']), '#e6e6f0', 18);
  }
}

async function onDefeat(ev) {
  const L = layout();
  V.dying = { stage: ev.prevStage, t0: millis() };
  V.flash = 0.7;
  sparks(L.mx, L.my, RM() ? 12 : 60, '#fff3b0');
  spawnCoins(L.mx, L.my, RM() ? 3 : 10);
  addText(L.mx, L.my - 40 * L.mu, `+${ev.reward} bonus!`, '#ffd75e', 30, 1.6);
  sfx.defeat();
  if (ev.healed) { V.hpShown = S.hp; refreshHearts('heal'); healFx(L, 0.5); }
  tutorialEvent('defeat');
  await wait(RM() ? 350 : 800);
  V.dying = null;

  if (!ev.stageCleared) {           // same foe again
    V.spawnT = millis();
    V.lockUntil = millis() + 300;
    refreshUI();
    return;
  }
  sfx.win();
  addText(width / 2 - V.drawerW / 2, L.top + (L.ground - L.top) * 0.35, 'STAGE CLEAR!', '#ffe27a', 54, 1.6);
  refreshUI();
  await wait(RM() ? 300 : 1000);
  if (ev.won) {
    await story(STORY.ending);
    showVictory();
    return;
  }
  await story(STORY.afterStage[ev.prevStage]);
  if (currentStage(S).boss) await story(STORY.bossIntro);
  startIntro();
  refreshUI();
}

function startIntro() {
  V.shownStage = S.stage;
  V.spawnT = millis();
  V.intro = { t0: millis() };
  V.lockUntil = millis() + (RM() ? 200 : 900);
  sfx.intro();
}

// =====================================================================
//  Effects: slashes, particles, flying coins, floating text, intro banner
// =====================================================================

function drawSlashes(L, now) {
  V.slashes = V.slashes.filter(s => now - s.t0 < 260);
  for (const s of V.slashes) {
    const k = (now - s.t0) / 260;
    if (k < 0) continue;                       // scheduled slightly in the future
    const u = s.at ? L.pu * 0.75 : L.mu;       // at: 'player' = monster's counterattack
    const R = 90 * u * (s.big ? 1.3 : 1);
    const sweep = Math.min(1, k * 3.5), alpha = 255 * (1 - k);
    push();
    if (s.at) translate(L.px, L.ground - 55 * L.pu); else translate(L.mx, L.my);
    rotate(s.ang);
    noFill();
    const c = color(s.col); c.setAlpha(alpha);
    stroke(c); strokeWeight((s.big ? 18 : 12) * u * (1 - k * 0.7));
    arc(0, 0, R * 2, R * 1.1, -PI * 0.9, -PI * 0.9 + PI * 0.95 * sweep);
    stroke(255, 255, 255, alpha); strokeWeight(4 * u * (1 - k));
    arc(0, 0, R * 2, R * 1.1, -PI * 0.9, -PI * 0.9 + PI * 0.95 * sweep);
    pop();
  }
}

function sparks(x, y, n, col) {
  for (let i = 0; i < n; i++) {
    const a = random(TWO_PI), sp = random(2, 9);
    V.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 0, max: random(0.35, 0.8), size: random(3, 8), col });
  }
}

function drawParticles(dt) {
  noStroke();
  V.parts = V.parts.filter(p => (p.life += dt) < p.max);
  for (const p of V.parts) {
    p.x += p.vx; p.y += p.vy; p.vy += p.g ?? 0.25; p.vx *= 0.96;   // heal sparkles float up (g < 0)
    const c = color(p.col); c.setAlpha(255 * (1 - p.life / p.max));
    fill(c);
    circle(p.x, p.y, p.size * (1 - p.life / p.max * 0.5));
  }
}

function coinTarget() {
  const r = $('#coinIcon').getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function spawnCoins(x, y, n) {
  for (let i = 0; i < n; i++) {
    V.coins.push({ x: x + random(-20, 20), y: y + random(-20, 20), vx: random(-5, 5), vy: random(-9, -4), t: 0, fly: null, spin: random(TWO_PI) });
  }
}

function drawCoins(dt) {
  const tgt = coinTarget();
  V.coins = V.coins.filter(c => {
    c.t += dt; c.spin += dt * 12;
    if (!c.fly && c.t > (RM() ? 0 : 0.35)) c.fly = { x: c.x, y: c.y, t0: c.t };
    if (c.fly) {
      const k = Math.min(1, (c.t - c.fly.t0) / 0.5), e = k * k * k;
      c.x = lerp(c.fly.x, tgt.x, e); c.y = lerp(c.fly.y, tgt.y, e) - Math.sin(k * PI) * 60;
      if (k >= 1) { bumpCoins(); return false; }
    } else { c.x += c.vx; c.y += c.vy; c.vy += 0.6; }
    drawCoin(c.x, c.y, 9, c.spin);
    return true;
  });
}

function drawCoin(x, y, r, spin) {
  const w = Math.max(0.15, Math.abs(Math.cos(spin))) * r;
  stroke('#7a4a0e'); strokeWeight(1.5); fill('#f2c14e');
  ellipse(x, y, w * 2, r * 2);
  noStroke(); fill(255, 250, 210, 200);
  ellipse(x - w * 0.3, y - r * 0.3, w * 0.6, r * 0.6);
}

function addText(x, y, txt, col, size, life = 0.9) {
  V.texts.push({ x, y, txt, col, size, life, t0: millis() });
}

function drawTexts(now) {
  textAlign(CENTER, CENTER);
  textFont('Cinzel');
  textStyle(BOLD);
  V.texts = V.texts.filter(t => (now - t.t0) / 1000 < t.life);
  for (const t of V.texts) {
    const k = (now - t.t0) / 1000 / t.life;
    const popIn = k < 0.15 ? easeOutBack(k / 0.15) : 1;
    const a = 255 * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1);
    push();
    translate(t.x, t.y - (RM() ? 0 : k * 40));
    scale(popIn);
    textSize(t.size);
    stroke(20, 10, 30, a); strokeWeight(t.size / 6);
    const c = color(t.col); c.setAlpha(a); fill(c);
    text(t.txt, 0, 0);
    pop();
  }
}

// Approximate height of each monster's art above its feet (drawing units), to sit the meter on top.
const MONSTER_TOP = { slime: 135, goblin: 165, orc: 210, knight: 228, beast: 215, boss: 250 };

// Counterattack meter: one pip per click; it attacks when they're all full.
function drawCounterMeter(L, now) {
  if (!S.difficulty || S.won || S.dead || V.dying || V.shownStage !== S.stage) return;
  const st = currentStage(S), n = counterEvery(S), filled = S.counter, danger = filled === n - 1;
  const label = danger ? `⚠ ATTACKS NEXT CLICK · ${pct(enemyHitChance(S))} to hit` : `⚔ Counter in ${n - filled} · ${pct(enemyHitChance(S))} to hit`;
  textFont('Nunito'); textStyle(BOLD); textSize(L.narrow ? 11 : 12);
  const pipW = Math.min(18, 150 / n), gap = n > 6 ? 3 : 5, pw = n * pipW + (n - 1) * gap;
  const bw = Math.max(pw, textWidth(label)) + 20;
  const y = Math.max(L.top + 30, L.ground - MONSTER_TOP[st.id] * L.mu - 22);
  const pulse = danger && !RM() ? 0.5 + 0.5 * Math.sin(now / 80) : 0;
  noStroke();
  fill(10, 8, 20, 185); rect(L.mx - bw / 2, y - 22, bw, 38, 8);
  if (danger) { stroke(255, 90, 70, 120 + 120 * pulse); strokeWeight(2); noFill(); rect(L.mx - bw / 2, y - 22, bw, 38, 8); noStroke(); }
  fill(danger ? color(255, 130 + 70 * pulse, 110) : color(242, 193, 78));
  textAlign(CENTER, CENTER);
  text(label, L.mx, y - 10);
  for (let i = 0; i < n; i++) {
    fill(i < filled ? (danger ? '#ff5a4a' : '#f2c14e') : 'rgba(255,255,255,0.16)');
    rect(L.mx - pw / 2 + i * (pipW + gap), y + 2, pipW, 7, 3);
  }
}

// Small hearts over the hero's head, so health is visible where the action is.
function drawPlayerHearts(L) {
  if (!S.difficulty || S.won) return;
  const n = CONFIG.combat.maxHp, sz = Math.max(14, 20 * L.pu), y = L.ground - 122 * L.pu;
  textFont('Nunito'); textStyle(BOLD); textSize(sz); textAlign(CENTER, CENTER);
  stroke(20, 10, 30); strokeWeight(3);
  for (let i = 0; i < n; i++) {
    fill(i < V.hpShown ? '#ff4d6d' : '#3a3046');
    text('♥', L.px + (i - (n - 1) / 2) * sz * 0.95, y);
  }
}

function drawIntro(L, now) {
  if (!V.intro) return;
  const k = (now - V.intro.t0) / 2200;
  if (k >= 1) { V.intro = null; return; }
  const st = currentStage(S), cx = L.aw / 2, y = L.top + (L.ground - L.top) * 0.18 + ($("#tutorial").hidden ? 0 : 60);
  const slide = RM() ? 1 : easeOut(Math.min(1, k * 4));
  const a = k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1;
  push();
  drawingContext.globalAlpha = a;
  translate(lerp(-L.aw, 0, slide), 0);
  noStroke();
  fill(10, 8, 20, 210); rect(0, y - 46, L.aw, 92);
  fill(242, 193, 78); rect(0, y - 46, L.aw, 3); rect(0, y + 43, L.aw, 3);
  textAlign(CENTER, CENTER); textFont('Cinzel'); textStyle(BOLD);
  fill(242, 193, 78); textSize(L.narrow ? 14 : 16);
  text(st.boss ? 'FINAL STAGE' : `STAGE ${S.stage + 1} — ${st.area.toUpperCase()}`, cx, y - 20);
  fill(255, 246, 224); textSize(L.narrow ? 26 : 36);
  text(st.boss ? st.name : `A wild ${st.name} appears!`, cx, y + 12);
  pop();
}

// =====================================================================
//  Monster drawing. Each monster is drawn in a ~200-unit box centred on
//  (0,0) with its feet at y = +90. F() tints colours toward white on hit.
// =====================================================================

let FLASH = 0;
function F(hex, a = 255) {
  let c = color(hex);
  if (FLASH > 0) c = lerpColor(c, color(255), FLASH * 0.75);
  c.setAlpha(a);
  return c;
}

function drawMonster(L, now) {
  if (S.won && !V.dying) return;
  const t = now / 1000;
  let id = CONFIG.stages[V.shownStage].id, s = 1, alpha = 1, rot = 0;
  if (V.dying) {
    const k = Math.min(1, (now - V.dying.t0) / 750);
    id = CONFIG.stages[V.dying.stage].id;
    s = RM() ? 1 : 1 + k * 0.25; alpha = 1 - k; rot = RM() ? 0 : k * 0.5;
  } else if (now - V.spawnT < 450 && !RM()) {
    s = Math.max(0.01, easeOutBack((now - V.spawnT) / 450));
  }
  noStroke(); fill(0, 0, 0, 70 * alpha);
  ellipse(L.mx, L.ground + 2, 150 * L.mu * s, 22 * L.mu * s);

  const ck = (now - V.counterT) / 300;                       // counterattack lunge toward the hero
  const lunge = ck >= 0 && ck < 1 && !RM() ? -Math.sin(ck * PI) * 55 * L.mu : 0;
  push();
  drawingContext.globalAlpha = alpha;
  translate(L.mx + V.recoil * 10 * L.mu + lunge, L.ground);
  rotate(rot);
  scale(L.mu * s);
  translate(0, -90);
  FLASH = V.dying ? 1 - alpha : V.hit;
  stroke(OUT); strokeWeight(4); strokeJoin(ROUND);
  MONSTERS[id](t);
  FLASH = 0;
  pop();
}

const MONSTERS = {
  slime(t) {
    const sq = Math.sin(t * 3) * 0.06;
    translate(0, 90); scale(1 + sq, 1 - sq); translate(0, -90);
    fill(F('#5fd068'));
    beginShape(); vertex(-72, 88); bezierVertex(-86, 10, -40, -38, 0, -38); bezierVertex(40, -38, 86, 10, 72, 88); endShape(CLOSE);
    noStroke();
    fill(F('#3da54a')); ellipse(0, 80, 128, 14);
    fill(F('#9ef59a', 200)); ellipse(-30, -8, 20, 30); ellipse(-14, -22, 9, 9);
    const blink = (t % 4) < 0.12;
    fill(F(OUT));
    if (blink) { rect(-29, 30, 14, 3); rect(15, 30, 14, 3); }
    else { ellipse(-22, 30, 15, 21); ellipse(22, 30, 15, 21); fill(255); ellipse(-19, 25, 5, 6); ellipse(25, 25, 5, 6); }
    fill(F('#ff9aa2', 150)); ellipse(-40, 46, 15, 8); ellipse(40, 46, 15, 8);
    noFill(); stroke(OUT); strokeWeight(3); arc(0, 47, 18, 12, 0.2, PI - 0.2);
  },

  goblin(t) {
    const b = Math.sin(t * 5) * 3;
    fill(F('#4a3423')); rect(-24, 55, 14, 30, 4); rect(10, 55, 14, 30, 4);
    fill(F('#2e2018')); ellipse(-18, 86, 26, 10); ellipse(18, 86, 26, 10);
    translate(0, b);
    fill(F('#8a5a2b')); beginShape(); vertex(-30, 2); vertex(30, 2); vertex(40, 62); vertex(-40, 62); endShape(CLOSE);
    fill(F('#5b3a1a')); rect(-36, 38, 72, 9, 2);
    fill(F('#d9a441')); rect(-6, 36, 12, 13, 2);
    fill(F('#7dbb48')); ellipse(-42, 26, 18, 38);
    push(); translate(44, 12); rotate(-0.35 + Math.sin(t * 5) * 0.12);
    fill(F('#c9d1d9')); triangle(-5, -8, 5, -8, 0, -52);
    fill(F('#5b3a1a')); rect(-9, -10, 18, 5, 2); rect(-3, -5, 6, 13, 2);
    pop();
    fill(F('#7dbb48')); circle(44, 14, 18);
    // ears, head, face
    fill(F('#7dbb48'));
    triangle(-36, -44, -98, -66, -44, -18); triangle(36, -44, 98, -66, 44, -18);
    noStroke(); fill(F('#c27a6b')); triangle(-42, -38, -80, -56, -46, -26); triangle(42, -38, 80, -56, 46, -26);
    stroke(OUT); fill(F('#8fd15a')); ellipse(0, -36, 92, 80);
    fill(F('#ffe14d')); ellipse(-19, -44, 24, 18); ellipse(19, -44, 24, 18);
    noStroke(); fill(F(OUT)); ellipse(-15, -43, 8, 11); ellipse(23, -43, 8, 11);
    stroke(OUT); strokeWeight(5); line(-32, -58, -8, -52); line(32, -58, 8, -52); strokeWeight(4);
    fill(F('#6fae3c')); triangle(0, -40, -9, -24, 9, -24);
    fill(F('#3a1a1a')); arc(0, -16, 48, 24, 0, PI, CHORD);
    fill(255); noStroke(); triangle(-14, -16, -8, -16, -11, -9); triangle(8, -16, 14, -16, 11, -9);
  },

  orc(t) {
    const br = Math.sin(t * 2) * 2;
    fill(F('#4a3a2c')); rect(-46, 46, 32, 42, 6); rect(14, 46, 32, 42, 6);
    fill(F('#2a1f17')); rect(-50, 78, 40, 12, 4); rect(10, 78, 40, 12, 4);
    // club arm (behind)
    push(); translate(70, 2); rotate(-0.5 + Math.sin(t * 2) * 0.06);
    fill(F('#7a5230')); quad(-8, 14, 8, 14, 18, -88, -18, -88);
    fill(F('#b8bcc4')); for (let i = 0; i < 4; i++) { triangle(15, -80 + i * 20, 15, -70 + i * 20, 26, -75 + i * 20); triangle(-15, -80 + i * 20, -15, -70 + i * 20, -26, -75 + i * 20); }
    pop();
    fill(F('#6e8f4e')); ellipse(0, 14 + br, 146, 112 + br);
    noStroke(); fill(F('#5c7a40')); ellipse(0, 26 + br, 90, 50); stroke(OUT);
    fill(F('#5b3a1a')); rect(-60, 42, 120, 16, 4);
    fill(F('#8a6a3a')); rect(-14, 40, 28, 20, 3);
    fill(F('#6e8f4e')); ellipse(-76, 30, 36, 74); ellipse(72, 6, 36, 36);
    fill(F('#8a8f99')); ellipse(-60, -26, 56, 40); ellipse(60, -26, 56, 40);
    fill(F('#c9ccd2')); triangle(-74, -40, -66, -40, -70, -62); triangle(66, -40, 74, -40, 70, -62);
    // head
    fill(F('#7fa35a')); rect(-34, -86, 68, 62, 20);
    fill(F('#6e8f4e')); rect(-40, -46, 80, 30, 12);
    fill(F('#2b2b2b')); triangle(-12, -84, 0, -112, 12, -84); triangle(-24, -80, -16, -104, -4, -82); triangle(4, -82, 16, -104, 24, -80);
    fill(F('#4d6634')); rect(-34, -68, 68, 10, 4);
    noStroke(); fill(255, 80, 40); ellipse(-14, -54, 11, 8); ellipse(14, -54, 11, 8);
    stroke(OUT); fill(F('#f3ead2')); triangle(-26, -32, -16, -32, -22, -58); triangle(26, -32, 16, -32, 22, -58);
    noFill(); strokeWeight(2); line(-24, -78, -14, -62); strokeWeight(4);
  },

  knight(t) {
    rotate(Math.sin(t * 1.5) * 0.025);
    const wave = Math.sin(t * 2.5) * 6;
    fill(F('#5a1020')); quad(-46, -40, 46, -40, 64 + wave, 88, -64 + wave, 88);
    fill(F('#2c3044')); rect(-32, 38, 24, 48, 4); rect(8, 38, 24, 48, 4);
    fill(F('#1d2030')); rect(-36, 78, 32, 12, 3); rect(4, 78, 32, 12, 3);
    fill(F('#3a4058')); beginShape(); vertex(-46, -42); vertex(46, -42); vertex(36, 44); vertex(-36, 44); endShape(CLOSE);
    fill(F('#555d7a')); beginShape(); vertex(-28, -32); vertex(28, -32); vertex(20, 14); vertex(0, 24); vertex(-20, 14); endShape(CLOSE);
    fill(F('#7a1a2a')); rect(-38, 30, 76, 10, 3);
    fill(F('#4a5170')); ellipse(-50, -38, 46, 34); ellipse(50, -38, 46, 34);
    // greatsword planted point-down
    fill(F('#aab3c5')); beginShape(); vertex(56, -12); vertex(68, -12); vertex(68, 76); vertex(62, 90); vertex(56, 76); endShape(CLOSE);
    fill(F('#2a2f45')); rect(42, -18, 40, 8, 3); rect(58, -46, 8, 28, 2); circle(62, -50, 13);
    fill(F('#3a4058')); ellipse(62, -24, 20, 18);
    // kite shield
    fill(F('#2a2f45')); beginShape(); vertex(-90, -22); vertex(-46, -22); vertex(-46, 28); vertex(-68, 62); vertex(-90, 28); endShape(CLOSE);
    fill(F('#9c1c2c')); ellipse(-68, 8, 22, 28); noStroke(); fill(F('#ffd0d0')); ellipse(-68, 6, 6, 10); stroke(OUT);
    // helmet + plume + horns
    fill(F('#8b1e2e')); beginShape(); vertex(-4, -98); bezierVertex(-30 + wave, -130, -60, -110, -64 + wave, -70); bezierVertex(-40, -98, -20, -96, 4, -90); endShape(CLOSE);
    fill(F('#bfb6a6')); triangle(-26, -92, -46, -118, -18, -98); triangle(26, -92, 46, -118, 18, -98);
    fill(F('#3a4058')); rect(-28, -102, 56, 64, 16, 16, 8, 8);
    fill(F('#0a0a12')); rect(-21, -78, 42, 9, 3);
    const g = 160 + 90 * Math.sin(t * 4);
    noStroke(); fill(255, 40, 60, g * 0.4); ellipse(-9, -74, 18, 12); ellipse(9, -74, 18, 12);
    fill(255, 80, 90, g); ellipse(-9, -74, 8, 5); ellipse(9, -74, 8, 5);
  },

  beast(t) {
    noStroke();
    for (let i = 0; i < 8; i++) {
      const a = t * 0.8 + i * TWO_PI / 8, r = 100 + Math.sin(t * 2 + i) * 8;
      fill(170, 80, 255, 70); circle(Math.cos(a) * r, Math.sin(a) * r * 0.5 + 10, 10 + 4 * Math.sin(t * 3 + i));
    }
    stroke(OUT);
    const br = Math.sin(t * 2.2) * 3;
    fill(F('#2b1f3a')); ellipse(0, 36, 180, 104 + br);
    fill(F('#241830')); rect(-66, 40, 30, 50, 10); rect(36, 40, 30, 50, 10);
    fill(F('#e8e0d0')); for (const x of [-62, -51, -40, 40, 51, 62]) triangle(x - 4, 88, x + 4, 88, x, 98);
    noFill(); stroke(176, 102, 255, 160 + 80 * Math.sin(t * 3)); strokeWeight(3);
    line(-50, 20, -30, 40); line(-30, 40, -40, 60); line(40, 14, 58, 36); line(58, 36, 50, 52);
    stroke(OUT); strokeWeight(4);
    fill(F('#1c1428'));
    for (let i = 0; i < 9; i++) { const a = PI + i * PI / 8; triangle(Math.cos(a - 0.15) * 58, -24 + Math.sin(a - 0.15) * 50, Math.cos(a + 0.15) * 58, -24 + Math.sin(a + 0.15) * 50, Math.cos(a) * 92, -24 + Math.sin(a) * 82); }
    fill(F('#d8cfc0'));
    beginShape(); vertex(-30, -58); bezierVertex(-60, -80, -90, -84, -96, -118); bezierVertex(-70, -100, -44, -88, -20, -66); endShape(CLOSE);
    beginShape(); vertex(30, -58); bezierVertex(60, -80, 90, -84, 96, -118); bezierVertex(70, -100, 44, -88, 20, -66); endShape(CLOSE);
    fill(F('#3a2a50')); ellipse(0, -24, 112, 92);
    fill(F('#4a3664')); ellipse(0, 4, 74, 46);
    fill(F('#1a0d1a')); arc(0, 14, 54, 30, 0, PI, CHORD);
    fill(255); noStroke();
    for (const x of [-18, -6, 6, 18]) triangle(x - 4, 14, x + 4, 14, x, 25);
    triangle(-22, 29, -14, 29, -18, 20); triangle(14, 29, 22, 29, 18, 20);
    const g = 150 + 100 * Math.sin(t * 3);
    fill(200, 110, 255, g * 0.35); ellipse(-26, -34, 34, 22); ellipse(26, -34, 34, 22);
    fill(F('#e2a8ff')); ellipse(-26, -34, 20, 11); ellipse(26, -34, 20, 11);
    fill(30, 0, 40); ellipse(-26, -34, 5, 10); ellipse(26, -34, 5, 10);
  },

  boss(t) {
    const fl = Math.sin(t * 1.2) * 6;
    // magic circle
    noFill(); stroke(220, 40, 70, 140); strokeWeight(3);
    ellipse(0, 90, 220, 34); ellipse(0, 90, 170, 24);
    for (let i = 0; i < 12; i++) { const a = t * 0.6 + i * TWO_PI / 12; point(Math.cos(a) * 98, 90 + Math.sin(a) * 15); }
    stroke(OUT); strokeWeight(4);
    translate(0, fl - 8);
    fill(F('#3a1d4a')); beginShape(); vertex(-40, -50); vertex(40, -50); vertex(96, 86); vertex(60, 74); vertex(30, 90); vertex(0, 76); vertex(-30, 90); vertex(-60, 74); vertex(-96, 86); endShape(CLOSE);
    fill(F('#1d1230')); beginShape(); vertex(-26, -46); vertex(26, -46); vertex(54, 80); vertex(0, 70); vertex(-54, 80); endShape(CLOSE);
    noFill(); stroke(F('#e8b730')); strokeWeight(3); line(0, -40, 0, 70); line(-26, -46, -54, 80); line(26, -46, 54, 80);
    stroke(OUT); strokeWeight(4);
    fill(F('#4b2a5e')); ellipse(0, -44, 130, 52);
    // orb hand
    const og = 0.6 + 0.4 * Math.sin(t * 4);
    noStroke(); fill(255, 70, 50, 80 * og); circle(-82, 0, 64); fill(255, 140, 60, 200); circle(-82, 0, 30); fill(255, 230, 160); circle(-84, -3, 12);
    stroke(OUT); fill(F('#d9ceb6')); ellipse(-82, 18, 22, 14); ellipse(82, 10, 22, 14);
    fill(F('#5a2a2a')); rect(78, -70, 8, 150, 3);
    fill(F('#e8b730')); circle(82, -76, 22); noStroke(); fill(F('#c4202f')); circle(82, -76, 10); stroke(OUT);
    // hood + skull
    fill(F('#140b20')); ellipse(0, -80, 92, 104);
    fill(F('#e8dcc4')); ellipse(0, -78, 50, 54); rect(-15, -60, 30, 16, 4);
    fill(F('#120814')); ellipse(-11, -82, 16, 18); ellipse(11, -82, 16, 18); triangle(-4, -66, 4, -66, 0, -72);
    noStroke(); fill(255, 40, 40, 200 + 55 * Math.sin(t * 5)); circle(-11, -82, 6); circle(11, -82, 6);
    stroke(OUT); strokeWeight(2); for (const x of [-8, 0, 8]) line(x, -60, x, -46); strokeWeight(4);
    // crown
    fill(F('#e8b730')); beginShape(); vertex(-30, -108); vertex(-34, -138); vertex(-18, -120); vertex(0, -146); vertex(18, -120); vertex(34, -138); vertex(30, -108); endShape(CLOSE);
    noStroke(); fill(F('#c4202f')); circle(0, -122, 9); fill(F('#3a7bd5')); circle(-20, -114, 6); circle(20, -114, 6);
  },
};

// =====================================================================
//  Player + swords
// =====================================================================

function drawPlayer(L, now) {
  const w = weaponOf(S);
  const k = (now - V.swingT) / (RM() ? 90 : 130);
  let theta, lunge = 0;
  if (k < 1) { theta = lerp(-0.6, 2.5, easeOut(k)); lunge = Math.sin(k * PI) * 12; }
  else if (k < 2.7) theta = lerp(2.5, 0.85, easeOut((k - 1) / 1.7));
  else theta = 0.85 + Math.sin(now / 700) * 0.06;
  const bob = Math.sin(now / 350) * 1.2;
  const ar = armorOf(S);
  const hk = (now - V.hurtT) / 420;                          // knocked back + flicker when hit
  const knock = hk >= 0 && hk < 1 ? -Math.sin(hk * PI) * 16 : 0;

  push();
  translate(L.px + lunge + knock, L.ground);
  if (hk >= 0 && hk < 1 && !RM() && Math.floor(hk * 10) % 2 === 0) drawingContext.globalAlpha = 0.45;
  if (S.dead && !(hk >= 0 && hk < 1)) rotate(-HALF_PI * 0.92);   // down until retry
  scale(L.pu);
  noStroke(); fill(0, 0, 0, 70); ellipse(0, 2, 64, 11);
  stroke(OUT); strokeWeight(3); strokeJoin(ROUND);
  fill('#b33a3a'); beginShape(); vertex(-6, -62 + bob); vertex(-34 - Math.sin(now / 260) * 5, -6); vertex(-4, -14); endShape(CLOSE);
  fill('#3d3a5c'); rect(-12, -30, 9, 26, 2); rect(3, -30, 9, 26, 2);
  fill('#5a3b22'); rect(-15, -8, 14, 9, 3); rect(1, -8, 15, 9, 3);
  translate(0, bob);
  fill('#e9c39b'); ellipse(-15, -42, 9, 20);
  fill('#3f6fb5'); rect(-15, -64, 30, 38, 7);
  fill('#2e5590'); rect(-15, -64, 30, 8, 7, 7, 0, 0);
  if (ar.body) {                                             // armor chest plate
    fill(ar.body); rect(-16, -63, 32, 27, 7);
    fill(ar.trim); rect(-16, -51, 32, 3); circle(-8, -57, 4); circle(8, -57, 4);
    fill(ar.body); ellipse(-14, -60, 14, 11);
  }
  fill('#6b4423'); rect(-15, -36, 30, 6);
  fill('#e0b44a'); rect(-3, -38, 7, 9, 1);
  fill('#e9c39b'); ellipse(3, -80, 32, 31);
  fill('#6b3e1f');
  beginShape(); vertex(-14, -82); vertex(-16, -98); vertex(-6, -92); vertex(-2, -104); vertex(6, -94); vertex(16, -100); vertex(18, -84); vertex(8, -90); vertex(-4, -86); endShape(CLOSE);
  if (ar.helmet) {
    fill(ar.body); arc(3, -84, 38, 34, PI, TWO_PI, CHORD);
    fill(ar.trim); rect(-16, -86, 38, 4, 2);
    fill('#c4483e'); triangle(-2, -100, 6, -100, -10, -112);
  }
  noStroke(); fill(OUT); ellipse(11, -80, 4, 6);
  fill(240, 140, 130, 150); ellipse(13, -73, 7, 4);
  // sword arm, pivoting at the shoulder
  push();
  translate(9, -58);
  rotate(theta);
  stroke(OUT); strokeWeight(3);
  fill('#3f6fb5'); rect(-4.5, -16, 9, 18, 3);
  if (ar.body) { fill(ar.body); ellipse(0, -2, 15, 12); }   // pauldron on the sword arm
  translate(0, -18);
  drawSword(w, now);
  fill('#e9c39b'); stroke(OUT); strokeWeight(3); circle(0, 0, 10);
  pop();
  pop();
}

function drawSword(w, now) {
  const L = w.len;
  if (w.glow) {
    noStroke();
    const g = color(w.glow); g.setAlpha(70 + 40 * Math.sin(now / 200));
    fill(g); ellipse(0, -L * 0.55, 24, L * 1.25);
  }
  stroke(OUT); strokeWeight(2.5);
  fill(w.grip); rect(-3, -2, 6, 13, 2);
  fill(w.guard); circle(0, 13, 8);
  rect(-w.guardW / 2, -7, w.guardW, 6, 2);
  fill(w.blade);
  beginShape(); vertex(-4.5, -7); vertex(4.5, -7); vertex(4.5, -L + 10); vertex(0, -L); vertex(-4.5, -L + 10); endShape(CLOSE);
  noStroke(); fill(255, 255, 255, 110); rect(-1.5, -L + 12, 2, L - 20);
  if (w.glow) { fill('#ff4f8b'); circle(0, -4, 5); }
}

// =====================================================================
//  Backgrounds. (L, t) -> draws the whole canvas. L.ground = floor line.
// =====================================================================

function sky(top, bottom) {
  const g = drawingContext.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  drawingContext.fillStyle = g;
  drawingContext.fillRect(-30, -30, width + 60, height + 60);
}

function hills(base, amp, freq, phase, col) {
  noStroke(); fill(col);
  beginShape(); vertex(-30, height + 30);
  for (let x = -30; x <= width + 30; x += 20) vertex(x, base - amp * (0.6 + 0.4 * Math.sin(x * freq + phase)) - amp * 0.3 * Math.sin(x * freq * 2.7 + phase * 3));
  vertex(width + 30, height + 30); endShape(CLOSE);
}

function drawFloor(G, col, edge) {
  noStroke(); fill(col); rect(-30, G - 8, width + 60, height);
  fill(edge); rect(-30, G - 8, width + 60, 5);
}

function pine(x, base, h, col) {
  fill(col); noStroke();
  for (let i = 0; i < 3; i++) triangle(x - h * (0.32 - i * 0.06), base - i * h * 0.26, x + h * (0.32 - i * 0.06), base - i * h * 0.26, x, base - h * (0.5 + i * 0.25));
  rect(x - h * 0.03, base - 2, h * 0.06, h * 0.12);
}

function deadTree(x, y, len, ang, depth, seed) {
  const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  strokeWeight(depth * 2.2); line(x, y, x2, y2);
  if (depth > 1) {
    deadTree(x2, y2, len * 0.72, ang - 0.35 - hash(seed) * 0.35, depth - 1, seed * 2 + 1);
    deadTree(x2, y2, len * 0.68, ang + 0.35 + hash(seed + 7) * 0.35, depth - 1, seed * 2 + 2);
  }
}

function torch(x, y, t, s) {
  noStroke();
  fill('#3a2a1a'); rect(x - 3 * s, y, 6 * s, 26 * s, 2);
  const f = 1 + 0.15 * Math.sin(t * 17 + x) + 0.1 * Math.sin(t * 29 + x);
  fill(255, 120, 30, 50); circle(x, y - 6 * s, 70 * s * f);
  fill('#ff7a1a'); ellipse(x, y - 8 * s, 16 * s, 26 * s * f);
  fill('#ffe27a'); ellipse(x, y - 5 * s, 8 * s, 13 * s * f);
}

const BG = {
  slime(L, t) {
    const G = L.ground;
    sky('#6fb7e8', '#d6f0ff');
    noStroke(); fill(255, 240, 180, 90); circle(width * 0.85, G * 0.3, 150); fill('#fff3b0'); circle(width * 0.85, G * 0.3, 80);
    for (let i = 0; i < 5; i++) {
      const x = ((hash(i) * width + t * 8 * (1 + i * 0.3)) % (width + 300)) - 150, y = G * (0.18 + hash(i + 9) * 0.3);
      fill(255, 255, 255, 220); ellipse(x, y, 120, 40); ellipse(x + 30, y - 14, 70, 44); ellipse(x - 34, y - 6, 60, 34);
    }
    hills(G - 40, 90, 0.004, 1, '#a3d38c');
    hills(G - 10, 50, 0.007, 3, '#82bd6a');
    for (let i = 0; i < 4; i++) {
      const x = width * [0.06, 0.16, 0.86, 0.95][i], s = 0.9 + hash(i + 3) * 0.4, y = G - 20 - hash(i) * 20;
      fill('#e8d3a8'); stroke('#5a3b22'); strokeWeight(2); rect(x - 22 * s, y - 32 * s, 44 * s, 32 * s);
      fill('#b5523b'); triangle(x - 30 * s, y - 32 * s, x + 30 * s, y - 32 * s, x, y - 60 * s);
      fill('#ffd86b'); rect(x + 6 * s, y - 24 * s, 9 * s, 9 * s); fill('#6b4423'); rect(x - 14 * s, y - 18 * s, 10 * s, 18 * s);
    }
    drawFloor(G, '#6b9c4a', '#4f7f36');
    noStroke(); fill('#c9a46a'); quad(L.px - 60, height, L.mx + 120, height, L.mx + 60, G - 6, L.px - 10, G - 6);
  },

  goblin(L, t) {
    const G = L.ground;
    sky('#1f3d33', '#a9cf9c');
    noStroke();
    for (let i = 0; i < 4; i++) { fill(255, 255, 210, 18); quad(width * (0.2 + i * 0.2), 0, width * (0.26 + i * 0.2), 0, width * (0.16 + i * 0.2) + 120, G, width * (0.1 + i * 0.2) + 120, G); }
    for (let layer = 0; layer < 3; layer++) {
      const col = ['#4e7a55', '#365c3f', '#21402b'][layer];
      for (let i = 0; i < 14; i++) {
        const x = (i + hash(i + layer * 20)) * width / 12 - 40, h = (140 + hash(i * 3 + layer) * 120) * (1 + layer * 0.25);
        pine(x, G - 30 + layer * 14, h, col);
      }
    }
    drawFloor(G, '#3e5f2e', '#2c4720');
    for (let i = 0; i < 18; i++) {
      const x = hash(i) * width + Math.sin(t * 0.7 + i) * 30, y = G * (0.35 + hash(i + 40) * 0.55) + Math.cos(t + i * 2) * 20;
      const a = 140 + 110 * Math.sin(t * 3 + i * 1.7);
      fill(220, 255, 120, a * 0.3); circle(x, y, 14); fill(240, 255, 170, a); circle(x, y, 4);
    }
  },

  orc(L, t) {
    const G = L.ground;
    sky('#120d0a', '#3d2e22');
    noStroke();
    for (let i = 0; i < 9; i++) { fill(30 + hash(i) * 20, 22 + hash(i) * 14, 16); ellipse(hash(i + 5) * width, G * (0.3 + hash(i + 2) * 0.5), 260, 200); }
    fill('#1a120c');
    for (let i = 0; i < 16; i++) { const x = (i + hash(i)) * width / 15, l = 40 + hash(i + 3) * 110; triangle(x - 18, 0, x + 18, 0, x, l + V.hudH); }
    for (let i = 0; i < 6; i++) {
      const x = width * [0.04, 0.1, 0.9, 0.96, 0.4, 0.5][i], s = 0.6 + hash(i) * 0.7, g = 0.6 + 0.4 * Math.sin(t * 2 + i);
      fill(80, 220, 255, 40 * g); circle(x, G - 20 * s, 90 * s);
      fill(110, 230, 255, 220); stroke('#2a6f8a'); strokeWeight(2);
      quad(x - 10 * s, G, x, G - 60 * s, x + 10 * s, G, x, G + 4); quad(x + 6 * s, G, x + 18 * s, G - 34 * s, x + 24 * s, G, x + 14 * s, G + 3);
      noStroke();
    }
    drawFloor(G, '#2a1f17', '#3d2e22');
    fill('#3a2c20'); for (let i = 0; i < 8; i++) ellipse(hash(i + 50) * width, G + 14 + hash(i) * 30, 40 + hash(i + 1) * 40, 14);
  },

  knight(L, t) {
    const G = L.ground;
    sky('#2b2452', '#e3927a');
    noStroke(); fill(255, 250, 230, 60); circle(width * 0.78, G * 0.32, 160); fill('#fff6dd'); circle(width * 0.78, G * 0.32, 90);
    hills(G - 60, 110, 0.003, 2, '#4a3d66');
    fill('#2e2440');
    for (let i = 0; i < 5; i++) {
      const x = width * (0.05 + i * 0.23) + hash(i) * 40, w = 50 + hash(i + 1) * 40, h = 160 + hash(i + 2) * 160;
      rect(x, G - h, w, h);
      for (let c = 0; c < 4; c++) if (hash(i * 10 + c) > 0.3) rect(x + c * w / 4, G - h - 14, w / 6, 14);
      triangle(x + w, G - h, x + w + 20, G - h + 30, x + w, G - h + 50);
      fill(255, 190, 90, 120 + 60 * Math.sin(t * 2 + i)); rect(x + w / 2 - 5, G - h * 0.6, 10, 16, 5, 5, 0, 0); fill('#2e2440');
    }
    drawFloor(G, '#3b3346', '#4c4258');
    fill('#2b2536'); for (let i = 0; i < 9; i++) rect(hash(i + 30) * width, G + 6 + hash(i) * 30, 20 + hash(i + 3) * 30, 10 + hash(i + 4) * 10, 3);
  },

  beast(L, t) {
    const G = L.ground;
    sky('#14070f', '#4a1424');
    noStroke(); fill(220, 40, 50, 50); circle(width * 0.25, G * 0.32, 220); fill('#c8323c'); circle(width * 0.25, G * 0.32, 120);
    hills(G - 30, 70, 0.005, 4, '#2a0c18');
    stroke('#120509');
    for (let i = 0; i < 5; i++) deadTree(width * (0.05 + i * 0.22 + hash(i) * 0.06), G - 6, 50 + hash(i + 3) * 30, -HALF_PI, 5, i + 1);
    drawFloor(G, '#1e0a12', '#3a1020');
    noStroke();
    for (let i = 0; i < 7; i++) { const x = ((hash(i) * width + t * 20 * (0.5 + hash(i + 1))) % (width + 400)) - 200; fill(160, 90, 180, 28); ellipse(x, G - 10 + hash(i + 2) * 30, 360, 50); }
    for (let i = 0; i < 20; i++) { const y = G - ((t * 30 * (0.5 + hash(i)) + hash(i + 9) * G) % G); fill(200, 120, 255, 160); circle(hash(i + 3) * width + Math.sin(t + i) * 10, y, 3); }
  },

  boss(L, t) {
    const G = L.ground;
    sky('#0a0610', '#2a0f1c');
    noStroke();
    const n = Math.max(4, Math.round(width / 260));
    for (let i = 0; i <= n; i++) {
      const x = i * width / n;
      fill('#1c1426'); rect(x - 26, 0, 52, G); fill('#2a2036'); rect(x - 26, 0, 10, G);
      if (i < n) {
        const bx = x + width / n / 2;
        fill('#6a1020'); beginShape(); vertex(bx - 26, V.hudH); vertex(bx + 26, V.hudH); vertex(bx + 26, G * 0.55 + Math.sin(t + i) * 3); vertex(bx, G * 0.5); vertex(bx - 26, G * 0.55); endShape(CLOSE);
        fill('#e8b730'); circle(bx, G * 0.32, 18);
        torch(x + 40, G * 0.42, t, 1);
      }
    }
    drawFloor(G, '#160d1c', '#2e1e36');
    fill('#5a0f1e'); quad(L.mx - 90, G - 4, L.mx + 90, G - 4, L.mx + 260, height, L.mx - 260, height);
    fill(220, 40, 60, 25 + 15 * Math.sin(t * 2)); ellipse(L.mx, G - 60, 500, 300);
  },
};

// =====================================================================
//  Audio — tiny WebAudio synth, no files needed
// =====================================================================

function ensureAudio() {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function tone(f, d, type = 'square', v = 0.06, f2 = 0, delay = 0) {
  if (!audioCtx || !S.settings.sound) return;
  const t0 = audioCtx.currentTime + delay, o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  g.gain.setValueAtTime(v, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g).connect(audioCtx.destination);
  o.start(t0); o.stop(t0 + d + 0.02);
}

const sfx = {
  hit: i => tone(260 + i * 50, 0.09, 'square', 0.05, 90),
  coin: () => { tone(1320, 0.05, 'square', 0.025); tone(1760, 0.08, 'square', 0.025, 0, 0.05); },
  crit: () => tone(500, 0.18, 'sawtooth', 0.05, 1400),
  defeat: () => { tone(220, 0.35, 'sawtooth', 0.06, 50); [784, 988, 1175].forEach((f, i) => tone(f, 0.12, 'triangle', 0.06, 0, 0.12 + i * 0.07)); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, 0, i * 0.11)),
  buy: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.1, 'triangle', 0.06, 0, i * 0.06)),
  error: () => tone(160, 0.18, 'square', 0.05, 110),
  intro: () => [392, 523].forEach((f, i) => tone(f, 0.25, 'triangle', 0.05, 0, i * 0.15)),
  blip: () => tone(660, 0.03, 'square', 0.02),
  hurt: () => { tone(150, 0.25, 'sawtooth', 0.08, 55); tone(90, 0.2, 'square', 0.05, 40, 0.03); },
  whoosh: () => tone(900, 0.14, 'triangle', 0.03, 250),
  heal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'sine', 0.07, 0, i * 0.06)),
  dead: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, 0, i * 0.18)),
};

// =====================================================================
//  HTML UI: HUD, odds card, panels, dialog, toasts, tutorial, victory
// =====================================================================

function bindUI() {
  $('#attackBtn').addEventListener('click', doAttack);
  document.querySelectorAll('#nav button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  $('#panelClose').addEventListener('click', () => setTab('battle'));
  $('#panelBody').addEventListener('click', onPanelClick);
  $('#panelBody').addEventListener('change', onPanelChange);
  $('#dialog').addEventListener('click', advanceDialog);
  $('#tutSkip').addEventListener('click', () => { S.tutorialStep = TUTORIAL.length; saveGame(S); showTutorial(); });
  $('#newGameBtn').addEventListener('click', () => openMenu(true));
  $('#restartRunBtn').addEventListener('click', restartSpeedrun);
  $('#difficultyPick').addEventListener('click', onMenuClick);
  $('#healBtn').addEventListener('click', doHeal);
  $('#retryBtn').addEventListener('click', doRetry);
  $('#defeatMenuBtn').addEventListener('click', () => { $('#defeat').hidden = true; openMenu(false); });

  // Mouse clicks shouldn't leave buttons or switches focused, otherwise Space would press/toggle them
  // instead of attacking. (Keyboard users keep focus: those clicks have detail 0.)
  document.addEventListener('click', e => {
    const el = document.activeElement;
    if (e.detail > 0 && el && el.matches('button, input')) el.blur();
  });

  document.addEventListener('keydown', e => {
    if (DLG) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) advanceDialog(); } return; }
    const el = document.activeElement, tag = el && el.tagName;
    if (tag === 'BUTTON' || tag === 'INPUT') return;   // let the focused control handle the key
    if (!$('#defeat').hidden) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); doRetry(); } return; }
    if (!$('#difficultyPick').hidden || !$('#victory').hidden) return;
    if (e.key === ' ') { e.preventDefault(); if (!e.repeat) doAttack(); }   // works with Shop/Equipment/etc. open too
    else if (e.key === 'h' || e.key === 'H') { if (!e.repeat) doHeal(); }
    else if (e.key === 'Escape') setTab('battle');
    else if ('12345'.includes(e.key) && e.key.length === 1) setTab(['battle', 'shop', 'equip', 'records', 'settings'][+e.key - 1]);
  });
  new ResizeObserver(measureChrome).observe($('#hud'));
}

function setTab(name) {
  tab = name;
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  const open = name !== 'battle';
  $('#panel').classList.toggle('open', open);
  $('#panel').setAttribute('aria-hidden', String(!open));
  $('#battleUI').style.right = open && width >= 900 ? $('#panel').offsetWidth + 'px' : '0';
  if (open) { $('#panelTitle').textContent = { shop: "Bram's Shop", equip: 'Equipment', records: 'Speedrun Records', settings: 'Settings' }[name]; lastPanelHtml = ''; renderPanel(); $('#panelBody').scrollTop = 0; }
  if (name === 'shop') tutorialEvent('shop');
  sfx.blip();
}

function refreshUI() {
  const st = currentStage(S), w = weaponOf(S);
  $('#hudStage').innerHTML = `Stage ${S.stage + 1} / ${CONFIG.stages.length}` +
    (S.difficulty ? `<span class="diff-tag ${S.difficulty}">${difficultyOf(S).name}</span>` : '');
  $('#hudArea').textContent = st.area;
  $('#hudMonster').textContent = st.name;
  $('#pips').innerHTML = Array.from({ length: st.defeats }, (_, i) => `<i class="${i < S.defeatsInStage ? 'on' : ''}"></i>`).join('');
  $('#hudWeapon').textContent = `${w.icon} ${w.name}`;
  $('#hudHits').textContent = `${w.hits} hit${w.hits > 1 ? 's' : ''} / click`;
  $('#hudChance').textContent = pct(clickChance(S));
  $('#oddsBase').textContent = pct(baseChance(S));
  $('#oddsHit').textContent = pct(hitChance(S));
  $('#oddsHitsLbl').textContent = `Per click (× ${w.hits} hit${w.hits > 1 ? 's' : ''})`;
  $('#oddsClick').textContent = pct(clickChance(S));
  $('#oddsCritRow').hidden = critChance(S) === 0;
  $('#oddsCrit').textContent = pct(critChance(S));
  $('#potionBadge').hidden = S.potionClicks === 0;
  $('#potionLeft').textContent = S.potionClicks;
  const ar = armorOf(S), hc = healCheck(S);
  $('#hudArmor').textContent = `${ar.icon} ${ar.name}`;
  $('#oddsEnemyLbl').textContent = `Enemy hit${ar.reduction ? ` (${ar.icon} −${pp(ar.reduction)})` : ''}`;
  $('#oddsEnemy').textContent = pct(enemyHitChance(S));
  $('#healCount').textContent = S.heals;
  $('#healBtn').classList.toggle('off', !hc.ok);
  $('#healBtn').title = hc.ok ? 'Drink a Healing Potion: +1 heart (H)' : hc.reason;
  $('#timerBlock').hidden = S.mode !== 'speedrun';
  $('#hudTimer').textContent = V.timerText = formatTime(elapsed(S));
  refreshHearts();
  document.body.classList.toggle('reduced', RM());
  if (tab !== 'battle') renderPanel();
}

function refreshHearts(anim) {
  const el = $('#hearts');
  el.innerHTML = Array.from({ length: CONFIG.combat.maxHp }, (_, i) => `<i class="heart ${i < V.hpShown ? 'full' : 'empty'}">♥</i>`).join('');
  el.classList.toggle('low', V.hpShown === 1);
  if (anim && !RM()) { el.classList.remove('hurt', 'heal'); void el.offsetWidth; el.classList.add(anim); }
}

function tweenCoinCounter(dt) {
  const before = Math.round(V.coinShown);
  V.coinShown = Math.abs(S.coins - V.coinShown) < 0.5 ? S.coins : lerp(V.coinShown, S.coins, Math.min(1, dt * 8));
  if (Math.round(V.coinShown) !== before || $('#hudCoins').textContent === '') $('#hudCoins').textContent = Math.round(V.coinShown).toLocaleString();
}

function bumpCoins() {
  const el = $('.coin-block');
  el.classList.add('bump');
  clearTimeout(bumpCoins.t);
  bumpCoins.t = setTimeout(() => el.classList.remove('bump'), 90);
}

function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 2700);
}

// ---------- Panels ----------

function renderPanel() {
  const html = { shop: shopHTML, equip: equipHTML, records: recordsHTML, settings: settingsHTML }[tab]();
  if (html !== lastPanelHtml) { $('#panelBody').innerHTML = html; lastPanelHtml = html; }  // skip rebuild if nothing changed
}

const coin = n => `<span class="coin-sm"></span>${n.toLocaleString()}`;

// Hypothetical per-click chance if `key` were bought: run the real buy() on a copy.
function previewChance(key) {
  const t = JSON.parse(JSON.stringify(S));
  t.coins = 1e12;
  return buy(t, key).ok ? clickChance(t) : clickChance(S);
}

function card(key, icon, name, desc, lvl, effect, tip) {
  const o = offer(S, key), afford = S.coins >= o.cost;
  let btn;
  if (o.state === 'owned' || o.state === 'maxed') btn = `<span class="state-tag ${o.state}">${o.state === 'owned' ? 'Owned' : 'Max level'}</span>`;
  else if (o.state === 'locked') btn = `<span class="state-tag locked">🔒 ${o.reason}</span>`;
  else if (o.state === 'active') btn = `<span class="state-tag active">Active · ${S.potionClicks} left</span>`;
  else btn = `<button class="btn-gold buy" data-buy="${key}" ${afford ? '' : 'disabled'} title="${afford ? 'Buy' : `Need ${o.cost - S.coins} more coins`}">${coin(o.cost)}</button>`;
  return `<div class="card tip ${o.state}" data-card="${key}" data-tip="${tip}">
    <div class="icon">${icon}</div><div class="name">${name}</div><div class="lvl">${lvl}</div>
    <div class="desc">${desc}</div><div class="effect">${effect}</div>${btn}</div>`;
}

function shopHTML() {
  const now = clickChance(S);
  const arrow = key => { const p = previewChance(key); return p > now ? ` · click ${pct(now)} → ${pct(p)}` : ''; };
  let h = `<h3>Swords</h3>`;
  CONFIG.weapons.slice(1).forEach((w, i) => {
    h += card('weapon:' + w.id, w.icon, w.name, w.desc, `Tier ${i + 2}`, `${w.hits} hits / click${arrow('weapon:' + w.id)}`,
      `Each click makes ${w.hits} independent defeat rolls, stopping at the first success.`);
  });
  h += `<h3>Armor</h3>`;
  const base = currentStage(S).counterChance, floorHit = CONFIG.combat.minEnemyHit;
  CONFIG.armors.slice(1).forEach((a, i) => {
    const after = Math.min(base, Math.max(floorHit, base - a.reduction));
    h += card('armor:' + a.id, a.icon, a.name, a.desc, `Tier ${i + 1}`,
      `−${pp(a.reduction)} enemy hit · ${currentStage(S).name} ${pct(enemyHitChance(S))} → ${pct(after)}`,
      `Subtracts ${pp(a.reduction)} from every counterattack's chance to land, never below ${pct(floorHit)}. Kept forever, even after a defeat.`);
  });
  h += `<h3>Magic &amp; Charms</h3>`;
  const u = CONFIG.upgrades, lv = S.levels, max = k => u[k].costs.length;
  const nextLv = k => Math.min(lv[k] + 1, max(k));
  h += card('charm', u.charm.icon, u.charm.name, u.charm.desc, `Lv ${lv.charm}/${max('charm')}`,
    `+${pp(lv.charm * difficultyOf(S).charmPerLevel)} → +${pp(nextLv('charm') * difficultyOf(S).charmPerLevel)}${arrow('charm')}`,
    `Percentage points are ADDED to each hit: ${pct(baseChance(S))} base + bonus. Capped at 100%.`);
  h += card('pouch', u.pouch.icon, u.pouch.name, u.pouch.desc, `Lv ${lv.pouch}/${max('pouch')}`,
    `×${1 + lv.pouch * u.pouch.perLevel} → ×${1 + nextLv('pouch') * u.pouch.perLevel} coins (${coinsPerAttempt(S)}/hit now)`,
    'Coins are earned on every hit attempt, success or not. Long-term investment.');
  h += card('crit', u.crit.icon, u.crit.name, u.crit.desc, `Lv ${lv.crit}/${max('crit')}`,
    `${pct(lv.crit * u.crit.perLevel)} → ${pct(nextLv('crit') * u.crit.perLevel)} crit${arrow('crit')}`,
    `When a hit fails its roll, this is the chance it Crits and gets ${CONFIG.critBonusRolls} extra defeat rolls. Applies to each of your sword's hits separately.`);
  h += `<h3>Consumables</h3>`;
  const p = CONFIG.potion;
  h += card('potion', p.icon, p.name, p.desc, S.potionClicks ? 'Active' : 'Single use', `+${pp(difficultyOf(S).potionBonus)} for ${p.clicks} clicks${arrow('potion')}`,
    'Temporary boost. Great for pushing through a tough foe. Price rises with each stage.');
  const hp = CONFIG.healPotion;
  h += card('heal', hp.icon, hp.name, hp.desc, `Carrying ${S.heals}/${hp.maxCarry}`, `+1 ♥ (max ${CONFIG.combat.maxHp}) · one per monster`,
    'Buy now, drink mid-fight with the 💖 button or H. Price rises with each stage.');
  return h;
}

function equipHTML() {
  const st = currentStage(S), w = weaponOf(S), s = S.stats;
  let h = `<h3>Swords</h3>`;
  for (const x of CONFIG.weapons) {
    if (!S.owned[x.id]) continue;
    const eq = x.id === S.weapon;
    h += `<div class="card ${eq ? 'owned' : ''}"><div class="icon">${x.icon}</div><div class="name">${x.name}</div><div class="lvl">${x.hits} hit${x.hits > 1 ? 's' : ''}</div>
      <div class="desc">${x.desc}</div><div class="effect"></div>${eq ? '<span class="state-tag owned">Equipped</span>' : `<button class="btn-gold buy" data-equip="${x.id}">Equip</button>`}</div>`;
  }
  h += `<h3>Defeat odds vs ${st.name}</h3><div class="stat-grid">
    <span>Base chance per hit (${difficultyOf(S).name})</span><b>${pct(baseChance(S))}</b>
    <span>🍀 Lucky Charm</span><b>+${pp(charmBonus(S))}</b>
    <span>🧪 Luck Potion</span><b>${S.potionClicks ? `+${pp(potionBonus(S))} (${S.potionClicks} clicks)` : '—'}</b>
    <span>Chance per hit</span><b>${pct(hitChance(S))}</b>
    <span>💥 Crit chance on a failed hit</span><b>${pct(critChance(S))}</b>
    <span>Hits per click (${w.name})</span><b>× ${w.hits}</b>
    <span class="total">Defeat chance per click</span><b class="total">${pct(clickChance(S))}</b>
    <span>💰 Coins per hit attempt</span><b>${coinsPerAttempt(S)}</b></div>
    <div class="formula">Per click = <code>1 − (1 − p)<sup>n</sup></code> with p = per-hit chance (after crits) and n = hits.
    Rolls are made one by one and stop at the first success, so it's never just p × n.</div>
    <h3>Survival vs ${st.name}</h3><div class="stat-grid">
    <span>Hearts</span><b>${'♥'.repeat(S.hp)}${'♡'.repeat(CONFIG.combat.maxHp - S.hp)}</b>
    <span>Counterattacks every</span><b>${counterEvery(S)} clicks</b>
    <span>Base chance to land</span><b>${pct(st.counterChance)}</b>
    <span>${armorOf(S).icon} ${armorOf(S).name}</span><b>−${pp(armorOf(S).reduction)}</b>
    <span class="total">Enemy hit chance</span><b class="total">${pct(enemyHitChance(S))}</b>
    <span>💖 Healing potions</span><b>${S.heals}${S.healUsed ? ' (used one on this monster)' : ''}</b></div>
    <div class="formula">Your hits always resolve first; a monster you defeat can't strike back, and each defeat restores a heart.
    Armor can't push the enemy below <code>${pct(CONFIG.combat.minEnemyHit)}</code>.</div>
    <h3>${S.mode === 'speedrun' ? 'Run' : 'Adventure'} log</h3><div class="stat-grid">
    <span>Clicks</span><b>${s.clicks.toLocaleString()}</b><span>Hit attempts</span><b>${s.attempts.toLocaleString()}</b>
    <span>Monsters defeated</span><b>${s.defeats}</b><span>Critical strikes</span><b>${s.crits}</b>
    <span>Deaths</span><b>${s.deaths}</b>
    <span>Coins earned</span><b>${s.coinsEarned.toLocaleString()}</b></div>`;
  return h;
}

function recordsHTML() {
  const all = loadRecords(), sr = S.mode === 'speedrun', armed = Date.now() < restartArmedUntil;
  let h = `<div class="setting"><div><b>${sr ? 'Restart Speedrun' : 'Start a Speedrun'}</b>
    <small>${sr ? `New ${difficultyOf(S).name} run from Stage 1` : 'Pick a difficulty and race the clock'}: default gear, 0 coins, 3 hearts.
    Records and your Adventure save are kept.</small></div>
    <button class="btn-gold" data-action="restart">${armed ? 'Click again to confirm' : sr ? '⟳ Restart' : '⏱ Start'}</button></div>`;
  for (const [id, d] of Object.entries(CONFIG.difficulties)) {
    const top = topRecords(id, 5, all);
    h += `<h3>${d.icon} ${d.name}: Top 5</h3>`;
    h += top.length
      ? `<ol class="records">${top.map((r, i) => `<li class="${i === 0 ? 'pb' : ''}"><span class="rank">${['🥇', '🥈', '🥉'][i] || '#' + (i + 1)}</span>
          <b class="rtime">${formatTime(r.time)}</b><span>${r.deaths} death${r.deaths === 1 ? '' : 's'}</span>
          <span class="rdate">${new Date(r.date).toLocaleDateString()}</span></li>`).join('')}</ol>`
      : `<div class="formula">No ${d.name} speedruns finished yet.</div>`;
  }
  return h + `<div class="formula">Times are real elapsed time from the first frame of the run to the Hollow King's defeat.
    Shopping, defeats and refreshes all count. Records are stored in this browser.</div>`;
}

function settingsHTML() {
  const armed = Date.now() < resetArmedUntil;
  return `<h3>Options</h3>
    <label class="setting"><div><b>Sound effects</b><small>Retro synth bleeps</small></div><input type="checkbox" class="switch" data-setting="sound" ${S.settings.sound ? 'checked' : ''}></label>
    <label class="setting"><div><b>Reduced motion</b><small>No screen shake, flashes or long animations</small></div><input type="checkbox" class="switch" data-setting="reducedMotion" ${RM() ? 'checked' : ''}></label>
    <h3>Help</h3>
    <div class="setting"><div><b>Replay tutorial</b><small>Show the tips again</small></div><button class="btn-gold" data-action="tutorial">Replay</button></div>
    <div class="formula"><b>Controls:</b> click the monster, the ⚔ Attack button, or press <code>Space</code>. <code>H</code> drinks a healing potion.
    Keys <code>1–5</code> switch tabs, <code>Esc</code> returns to battle.</div>
    <h3>Game mode</h3>
    <div class="formula">Playing: <b>${S.mode === 'speedrun' ? '⏱️ Speedrun' : '📜 Adventure'}</b> on <b>${difficultyOf(S).icon} ${difficultyOf(S).name}</b>.
    Adventure and Speedrun each keep their own save.</div>
    <div class="setting"><div><b>Main menu</b><small>Switch mode, continue the other save, or start a new run.</small></div><button class="btn-gold" data-action="menu">Open</button></div>
    <h3>Save data</h3>
    <div class="formula">${storageAvailable() ? '✅ Progress saves automatically in this browser.' : '⚠️ Browser storage is unavailable, so progress will not be kept after closing the page.'}</div>
    <div class="setting"><div><b>Reset ${S.mode === 'speedrun' ? 'speedrun' : 'adventure'}</b><small>Erases this mode's coins, items and stage. Records and the other mode's save are kept.</small></div>
    <button class="btn-gold btn-danger" data-action="reset">${armed ? 'Click again to confirm' : 'Reset'}</button></div>`;
}

function onPanelClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  ensureAudio();
  if (b.dataset.buy) {
    const key = b.dataset.buy, res = buy(S, key);
    if (res.ok) {
      saveGame(S);
      sfx.buy();
      const name = key.startsWith('weapon:') ? CONFIG.weapons.find(w => 'weapon:' + w.id === key).name
        : key.startsWith('armor:') ? armorOf(S).name
        : key === 'heal' ? CONFIG.healPotion.name : (CONFIG.upgrades[key] || CONFIG.potion).name;
      toast(`Purchased ${name}! −${res.cost} coins`, 'good');
      if (key.startsWith('weapon:') || key.startsWith('armor:')) V.swingT = millis();   // show off the new gear
      refreshUI();
      const c = document.querySelector(`[data-card="${key}"]`);
      if (c) c.classList.add('flash');
    } else {
      sfx.error();
      toast(res.reason, 'err');
      $('.coin-block').classList.remove('deny'); void $('.coin-block').offsetWidth; $('.coin-block').classList.add('deny');
    }
  } else if (b.dataset.equip) {
    equip(S, b.dataset.equip); saveGame(S); sfx.buy(); V.swingT = millis(); refreshUI();
  } else if (b.dataset.action === 'tutorial') {
    S.tutorialStep = 0; saveGame(S); setTab('battle'); showTutorial();
  } else if (b.dataset.action === 'reset') {
    if (Date.now() < resetArmedUntil) { clearSave(S.mode); location.reload(); return; }
    resetArmedUntil = Date.now() + 3000;
    renderPanel();
    setTimeout(() => tab === 'settings' && renderPanel(), 3100);
  } else if (b.dataset.action === 'menu') {
    setTab('battle');
    openMenu(true);
  } else if (b.dataset.action === 'restart') {
    // Restarting a speedrun that's still going needs a second click.
    const live = S.mode === 'speedrun' && !S.won;
    if (!live || Date.now() < restartArmedUntil) return restartSpeedrun();
    restartArmedUntil = Date.now() + 3000;
    renderPanel();
    setTimeout(() => tab === 'records' && renderPanel(), 3100);
  }
}

function onPanelChange(e) {
  const k = e.target.dataset.setting;
  if (!k) return;
  S.settings[k] = e.target.checked;
  saveGame(S);
  refreshUI();
}

// ---------- Tutorial (advances on game events) ----------

const TUTORIAL = [
  { until: 'attack', text: () => `Click the ${currentStage(S).name}, press Space, or hit ⚔ Attack to swing your sword!` },
  { until: 'defeat', text: () => `No HP bars here! Each hit has a ${pct(hitChance(S))} chance to defeat it outright, and every swing earns coins even when it fails. Keep swinging!` },
  { until: 'counter', text: () => `Careful, monsters fight back! The meter above the ${currentStage(S).name} fills with each click; when it's full, it counterattacks. Lose all ♥ and you're defeated.` },
  { until: 'shop', text: () => `Spend coins in the 🛒 Shop. Better swords roll more times per click; charms raise each roll's odds.`, highlight: '#tabShop' },
];

function showTutorial() {
  const step = TUTORIAL[S.tutorialStep];
  document.querySelectorAll('.pulse').forEach(el => el.classList.remove('pulse'));
  $('#tutorial').hidden = !step || S.won;
  if (!step) return;
  $('#tutText').textContent = step.text();
  if (step.highlight) $(step.highlight).classList.add('pulse');
}

function tutorialEvent(name) {
  const step = TUTORIAL[S.tutorialStep];
  if (!step || step.until !== name) return;
  S.tutorialStep++;
  saveGame(S);
  showTutorial();
}

// ---------- Dialog (story) ----------

function showDialog(lines) {
  return new Promise(resolve => {
    if (!lines || !lines.length) return resolve();
    DLG = { lines, i: 0, resolve };
    $('#dialog').hidden = false;
    showLine();
  });
}

function showLine() {
  const ln = DLG.lines[DLG.i];
  $('#dlgWho').textContent = ln.who;
  $('#dlgPortrait').textContent = STORY.portraits[ln.who] || '❔';
  clearInterval(DLG.timer);
  if (RM()) { $('#dlgText').textContent = ln.text; DLG.typing = false; return; }
  let n = 0;
  DLG.typing = true;
  const d = DLG;
  d.timer = setInterval(() => {
    $('#dlgText').textContent = ln.text.slice(0, ++n);
    if (n >= ln.text.length) { clearInterval(d.timer); d.typing = false; }
  }, 18);
}

function advanceDialog() {
  if (!DLG) return;
  ensureAudio();
  if (DLG.typing) { clearInterval(DLG.timer); DLG.typing = false; $('#dlgText').textContent = DLG.lines[DLG.i].text; return; }
  sfx.blip();
  if (++DLG.i < DLG.lines.length) return showLine();
  const done = DLG.resolve;
  clearInterval(DLG.timer);
  DLG = null;
  $('#dialog').hidden = true;
  done();
}

// ---------- Victory ----------

function showVictory() {
  const s = S.stats, sr = S.mode === 'speedrun';
  // Older finished runs may predate the stored result; fall back to the records.
  const r = S.result || { time: elapsed(S), best: (topRecords(S.difficulty, 1)[0] || { time: elapsed(S) }).time, newPB: false };
  $('#tutorial').hidden = true;
  $('#victoryTime').hidden = !sr;
  $('#victoryTime').textContent = formatTime(r.time);
  $('#pbBanner').hidden = !(sr && r.newPB);
  $('#restartRunBtn').hidden = !sr;
  $('#victoryStats').innerHTML = (sr ? `
    <span>Completion time</span><b>${formatTime(r.time)}</b>
    <span>Personal best (${difficultyOf(S).name})</span><b>${formatTime(r.best)}</b>` : '') + `
    <span>Total attacks</span><b>${s.clicks.toLocaleString()}</b>
    <span>Total deaths</span><b>${s.deaths}</b>
    <span>Coins earned</span><b>${s.coinsEarned.toLocaleString()}</b>
    <span>Stages completed</span><b>${CONFIG.stages.length} / ${CONFIG.stages.length}</b>
    <span>Difficulty</span><b>${difficultyOf(S).icon} ${difficultyOf(S).name}</b>
    <span>Final gear</span><b>${weaponOf(S).icon} ${armorOf(S).icon}</b>`;
  $('#victory').hidden = false;
  if (sr && r.newPB) sfx.win();
}
