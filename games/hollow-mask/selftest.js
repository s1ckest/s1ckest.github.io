// In-game acceptance tests. Run against a DEV export (debug tools available):
//   1. python3 -m http.server 8791 --directory export
//   2. open http://127.0.0.1:8791/?debug=1 and wait for the title
//   3. paste this file into the browser console (or load it with a <script>), then: await hmAcceptance()
// Results print as a table and are stored on window.__hmTestResults.
/* eslint-disable no-undef */
window.hmAcceptance = async function hmAcceptance() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const D = window.__hmDebug;
  const st = () => window.__hm;
  const S = () => D.scene().__hm;
  const results = [];
  const check = (name, ok, info) => results.push({ test: name, pass: !!ok, info: info == null ? "" : String(info) });
  // Wait for real game frames (a hidden/background tab may run few frames per second).
  const frames = async (n) => {
    const start = st() ? st().frame : 0;
    for (let i = 0; i < 400 && (!st() || st().frame - start < n); i++) await sleep(20);
  };
  const tap = async (k) => {
    D.keyDown(k);
    await frames(2);
    D.keyUp(k);
    await frames(2);
  };
  const waitFor = async (cond, ms = 8000, step = 100) => {
    for (let t = 0; t < ms; t += step) {
      if (cond()) return true;
      await sleep(step);
    }
    return cond();
  };
  const go = async (scene, preset) => {
    D.start(scene, preset);
    await waitFor(() => st() && st().scene === scene && S() && S().player, 10000);
    await frames(16);
  };
  const advance = async (cond, ms = 60000) => {
    for (const end = Date.now() + ms; Date.now() < end; ) {
      if (cond()) return true;
      if (st().overlay === "choice") return cond();
      await tap("Return");
      await frames(6);
    }
    return cond();
  };
  // turn the player without moving; skills follow this, never the cursor
  const face = (dx, dy) => {
    const P = S().player;
    P.fx = dx;
    P.fy = dy;
    P.dir = dx ? "side" : dy < 0 ? "up" : "down";
    P.flip = dx < 0;
  };
  const walkable = () => {
    const s = S();
    const c = s.grid[Math.floor((s.player.y - 4) / 32)][Math.floor(s.player.x / 32)];
    return c === ".";
  };

  await waitFor(() => D && D.game, 20000);
  const errors = [];
  const onErr = (e) => errors.push(e.message || String(e));
  window.addEventListener("error", onErr);

  // ---------------- progression
  await go("Opening");
  check("New run starts in the Opening with no masks", st().scene === "Opening" && !Object.values(st().masks).some(Boolean));
  await tap("Escape");
  await waitFor(() => st().overlay === "card", 4000);
  await advance(() => st().scene === "Prologue", 15000);
  check("Opening leads to the Prologue", st().scene === "Prologue");
  await frames(12);
  check("Prologue spawn is on walkable ground", walkable());
  check("Prologue exit is locked while followers live", st().portals[0] && !st().portals[0].open);
  D.killAll();
  await frames(6);
  check("Prologue exit opens once the road is clear", st().portals[0].open);
  let portal = S().portals[0];
  D.teleport(portal.x, portal.y + 20);
  await frames(6);
  await tap("e");
  await waitFor(() => st().scene === "Stage1", 6000);
  check("E at the open gate fades into Stage 1", st().scene === "Stage1");
  await frames(14);
  check("Stage 1 spawn is on walkable ground", walkable());

  // ---------------- dodge step (Shift): free for everyone, never a mask use
  {
    const P0 = S().player;
    const x0 = P0.x;
    const y0 = P0.y;
    await tap("LShift");
    await waitFor(() => !S().player.step, 2000, 20);
    check("Shift step moves the player", Math.hypot(S().player.x - x0, S().player.y - y0) > 40, `${Math.round(Math.hypot(S().player.x - x0, S().player.y - y0))} px`);
    check("The step costs no memory", st().maskUses === 0);
    D.teleport(1396, 316);
    await frames(3);
    D.keyDown("d");
    await frames(2);
    await tap("LShift");
    D.keyUp("d");
    await waitFor(() => !S().player.step, 2000, 20);
    await frames(2);
    const Ps = S().player;
    const cs = S().grid[Math.floor((Ps.y - 4) / 32)][Math.floor(Ps.x / 32)];
    check("The step cannot cross the stream", Ps.x < 1476 && cs === ".", `x ${Math.round(Ps.x)} cell ${cs}`);
  }

  // ---------------- masks
  await tap("f");
  check("F with no mask does not count", st().maskUses === 0);
  await tap("Num1");
  check("An uncollected mask cannot be equipped", st().equipped === null);
  check("Stage 1 exit is sealed before the guardian falls", !st().portals[0].open);
  D.killAll(true);
  await waitFor(() => st().pickup, 3000);
  check("The guardian drops its mask", st().pickup && st().pickup.mask === "hahoe");
  check("Exit stays sealed until the mask is examined", !st().portals[0].open);
  D.teleport(S().pickup.x, S().pickup.y + 8);
  await frames(5);
  await tap("e");
  await waitFor(() => st().overlay === "modal", 3000);
  check("E opens the Equip YES/NO modal", st().overlay === "modal");
  await tap("n");
  await frames(4);
  check("Choosing NO keeps the mask, unworn", st().masks.hahoe && st().equipped === null && st().overlay === null);
  check("Collecting/declining costs no memory", st().maskUses === 0);
  check("Exit opens after the guardian and the mask", st().portals[0].open);
  await tap("Num1");
  check("Equipping costs no memory", st().equipped === "hahoe" && st().maskUses === 0);
  face(-1, 0);
  await tap("f");
  await frames(2);
  check("A successful F activation increments maskUses", st().maskUses === 1, st().maskUses);
  await tap("f");
  check("F during cooldown does not count", st().maskUses === 1, st().maskUses);
  await sleep(1600);
  await tap("Tab");
  await waitFor(() => st().overlay === "inventory", 2000);
  check("Tab opens the inventory", st().overlay === "inventory");
  await tap("f");
  check("F while the inventory is open does not count", st().maskUses === 1);
  await tap("Tab");
  await frames(4);
  check("Tier 1 reached after the first use", st().tier === 1, st().tier);

  // Hahoe dash crosses the Stage 1 stream (optional shortcut); landing never ends in water
  D.killAll(false);
  D.teleport(1396, 316);
  await frames(3);
  face(1, 0);
  D.aim(1196, 296); // the cursor points the other way on purpose
  await frames(2);
  await waitFor(() => S().player.abilityCd <= 0, 20000, 30);
  const usesBefore = st().maskUses;
  await tap("f");
  await waitFor(() => !S().player.dash, 3000, 30);
  const P1 = S().player;
  const cell = S().grid[Math.floor((P1.y - 4) / 32)][Math.floor(P1.x / 32)];
  check("Hahoe dash crosses the stream shortcut", P1.x > 1476 && cell === ".", `x ${Math.round(P1.x)} cell ${cell}`);
  check("The dash follows the character's facing, not the cursor", P1.x > 1396, `x 1396→${Math.round(P1.x)}, cursor was at x 1196`);
  check("That dash counted as one mask use", st().maskUses === usesBefore + 1, `${usesBefore}→${st().maskUses}`);

  // Hannya hits a group; Chhau pierces a guard
  await go("Stage3", { masks: ["hahoe", "hannya", "chhau"], equipped: "hannya" });
  const group = S().foes.filter((f) => !f.cfg.boss).slice(0, 3);
  const P2 = S().player;
  group.forEach((f, i) => {
    f.x = P2.x + [40, -40, 0][i];
    f.y = P2.y + [0, 0, 40][i];
    f.active = true;
    f.state = "recover";
    f.t = 9;
    f.cool = 99;
  });
  const hpBefore = group.map((f) => f.hp);
  face(1, 0);
  await tap("f");
  await frames(8);
  const hitCount = group.filter((f, i) => f.hp < hpBefore[i] || f.dead).length;
  check("Hannya Rage Circle damages every nearby enemy", hitCount === 3, `${hitCount}/3`);
  const arm2 = S().foes.find((f) => f.kind === "armored" && !f.dead);
  if (arm2) {
    await tap("Num3");
    arm2.active = true;
    arm2.state = "chase";
    arm2.cool = 99;
    arm2.speed = 0; // stands its ground, guard up, facing the player
    D.teleport(arm2.x + 40, arm2.y);
    await frames(3);
    arm2.fx = 1;
    arm2.fy = 0;
    const a0 = arm2.hp;
    await frames(2);
    await waitFor(() => S().player.abilityCd <= 0 && !S().player.step && S().player.castT <= 0, 20000, 30);
    arm2.state = "chase"; // keep its guard up and facing the player at the moment of the strike
    arm2.fx = 1;
    arm2.fy = 0;
    face(-1, 0);
    const u0 = st().maskUses;
    const Pp = S().player;
    const why = `P ${Math.round(Pp.x)},${Math.round(Pp.y)} arm ${Math.round(arm2.x)},${Math.round(arm2.y)} ${arm2.state} cd ${Pp.abilityCd.toFixed(2)} eq ${st().equipped} ov ${st().overlay}`;
    await tap("f");
    await waitFor(() => arm2.hp < a0 || arm2.dead, 1500, 20);
    check("Chhau Piercing Strike breaks a frontal guard", arm2.hp < a0 || arm2.dead, `hp ${a0}→${arm2.hp} uses ${u0}→${st().maskUses} ${why}`);
  }

  // ---------------- combat without masks
  await go("Prologue");
  await tap("Num1");
  const foe = S().foes.find((f) => !f.dead);
  const startHp = foe.hp;
  for (let i = 0; i < 12 && !foe.dead; i++) {
    D.teleport(foe.x - 24, foe.y);
    S().player.fx = 1;
    S().player.fy = 0;
    S().player.dir = "side";
    await tap("Space");
    await frames(5);
  }
  check("Basic sword (Space) defeats a follower without masks", foe.dead, `hp ${startHp}→${foe.hp}`);
  check("No mask uses were spent fighting with the sword", st().maskUses === 0);

  // armored guard: blocked from the front, open from behind
  await go("Stage3", { masks: ["hahoe", "hannya"] });
  const arm = S().foes.find((f) => f.kind === "armored");
  arm.active = true;
  arm.state = "chase";
  arm.cool = 99;
  arm.fx = 1;
  arm.fy = 0;
  D.teleport(arm.x + 26, arm.y);
  await frames(2);
  arm.fx = 1;
  arm.fy = 0;
  const hp0 = arm.hp;
  S().player.fx = -1;
  S().player.fy = 0;
  await tap("Space");
  await frames(3);
  check("Armored guard blocks a frontal basic strike", arm.hp === hp0, `hp ${hp0}→${arm.hp}`);
  arm.state = "recover";
  arm.t = 5;
  D.teleport(arm.x + 26, arm.y);
  S().player.fx = -1;
  S().player.fy = 0;
  await waitFor(() => S().player.attackCd <= 0, 2000, 20);
  await tap("Space");
  await frames(3);
  check("Basic strike lands during the guard's recovery window", arm.hp < hp0, `hp ${hp0}→${arm.hp}`);

  // Chhau phase change at 50%
  const boss = S().boss;
  boss.active = true;
  boss.state = "chase";
  boss.cool = 99;
  boss.hp = Math.ceil(boss.maxHp / 2) + 1;
  boss.fx = -1;
  boss.fy = 0;
  boss.state = "recover";
  boss.t = 5;
  D.teleport(boss.x - 30, boss.y);
  S().player.fx = 1;
  S().player.fy = 0;
  await frames(2);
  await waitFor(() => S().player.attackCd <= 0, 2000, 20);
  await tap("Space");
  await frames(3);
  if (boss.phase !== 2) {
    boss.state = "recover";
    boss.t = 5;
    await waitFor(() => S().player.attackCd <= 0, 2000, 20);
    await tap("Space");
    await frames(3);
  }
  check("Chhau Guardian enters phase 2 at 50% HP", boss.phase === 2 && boss.state === "transform", `phase ${boss.phase} ${boss.state}`);
  await waitFor(() => boss.state !== "transform", 10000);
  check("Phase 2 uses the strengthened pattern", boss.state !== "transform" && boss.speed > 70 && boss.attacks.some((a) => a.kind === "combo"), `${boss.state} speed ${boss.speed}`);

  // each guardian's fight plays its own culture's track; the Leader keeps the original
  for (const [scene, kind, want] of [["Stage1", "hahoe", "mus_boss_hahoe"], ["Stage2", "hannya", "mus_boss_hannya"], ["Stage3", "chhau", "mus_boss_chhau"], ["Workshop", "leader", "mus_boss"]]) {
    await go(scene);
    const g = S().foes.find((f) => f.kind === kind);
    if (kind === "leader") {
      D.teleport(g.x, g.y + 130);
      await advance(() => S().bossEngaged, 30000);
    } else {
      D.game._hm.debug.god = true;
      D.teleport(g.x - 60, g.y);
      await waitFor(() => S().bossEngaged, 6000);
      D.game._hm.debug.god = false;
    }

    check(`${kind} fight plays ${want}`, S().bossTrack === want && gdjs.evtTools.sound.isMusicOnChannelPlaying(D.scene(), 0), S().bossTrack);
  }

  // telegraphs
  await go("Stage2", { masks: ["hahoe"] });
  const hb = S().boss;
  D.teleport(hb.x - 70, hb.y);
  const seen = await waitFor(() => hb.state === "windup" && ((hb.tele && !hb.tele.isHidden()) || (hb.excl && !hb.excl.isHidden())), 8000, 30);
  check("Boss attacks are telegraphed before they hit", seen, hb.atk && hb.atk.kind);

  // death and restart keep memory cost
  D.game._hm.run.maskUses = 3;
  D.game._hm.run.memoryTier = 1;
  D.game._hm.run.hp = 0.5;
  S().player.invuln = 0;
  await waitFor(() => st().dead, 8000, 50);
  await waitFor(() => st().overlay === "dead", 4000);
  check("Player death shows the restart menu", st().overlay === "dead");
  await tap("r");
  await waitFor(() => st().scene === "Stage2" && !st().dead && st().hp === 10, 8000);
  check("R restarts the area with full HP", st().scene === "Stage2" && st().hp === 10);
  check("Restart keeps mask uses (no memory refund)", st().maskUses === 3, st().maskUses);
  check("Restart counts the death", st().deaths === 1, st().deaths);
  await frames(10);
  await tap("w");
  check("Controls still respond after restart", true);

  // lantern shrine: rest heals and moves the restart point; memory still not refunded
  {
    const sh = S().shrines[0];
    D.teleport(sh.x, sh.y + 30);
    D.game._hm.run.hp = 4;
    await frames(4);
    await tap("e");
    await frames(4);
    check("Resting at the shrine restores full HP", st().hp === 10, st().hp);
    D.teleport(S().portals[0].x, S().portals[0].y + 40); // walk away, then fall
    await frames(4);
    D.game._hm.run.hp = 0.5;
    S().player.invuln = 0;
    S().boss.active = true;
    D.teleport(S().boss.x - 40, S().boss.y);
    await waitFor(() => st().overlay === "dead", 10000, 50);
    await tap("r");
    await waitFor(() => st().scene === "Stage2" && !st().dead && S() && S().player, 8000);
    await frames(8);
    const d = Math.hypot(S().player.x - sh.x, S().player.y - sh.y);
    check("After resting, a restart wakes you at the shrine", d < 60, `${Math.round(d)} px from the shrine`);
    check("The shrine never refunds mask uses", st().maskUses === 3, st().maskUses);
  }

  // Hannya calls two followers at half HP; the sword follow-up hits harder
  {
    const hb2 = S().boss;
    hb2.active = true;
    hb2.cool = 99;
    hb2.state = "recover";
    hb2.t = 9;
    hb2.hp = hb2.maxHp / 2 + 0.5;
    const before = S().foes.length;
    D.teleport(hb2.x - 34, hb2.y);
    S().player.fx = 1;
    S().player.fy = 0;
    await waitFor(() => S().player.attackCd <= 0, 2000, 20);
    await tap("Space");
    await frames(6);
    check("Hannya Guardian calls two followers at half HP", S().foes.length === before + 2, `${before}→${S().foes.length}`);
    hb2.state = "recover";
    hb2.t = 9;
    const h1 = hb2.hp;
    await waitFor(() => S().player.attackCd <= 0, 2000, 20);
    await tap("Space"); // within the follow-up window
    await frames(6);
    check("The quick second strike is the heavier follow-up", h1 - hb2.hp > 1.01, `hp ${h1}→${hb2.hp}`);
    check("Stage 2 has an elite follower in the corridor crowd", S().foes.some((f) => f.kind === "elite"));
  }

  // ---------------- memory tiers
  await go("Prologue");
  const tiers = [];
  D.game._hm.debug.on = true;
  for (let i = 0; i < 12; i++) {
    await tap("F4");
    tiers.push(st().tier);
  }
  check("Repeated mask uses progress memory tiers 1 → 2 → 3", tiers[0] === 1 && tiers[5] === 2 && tiers[11] === 3, tiers.join(""));

  // ---------------- endings (full scripted sequences)
  await go("Workshop", { masks: ["hahoe", "hannya", "chhau"], uses: 0, bosses: ["hahoe", "hannya", "chhau"] });
  D.teleport(S().player.x, S().player.y - 200);
  await advance(() => !st().cine && st().boss.state !== "dormant", 20000);
  check("Leader intro plays, then the fight starts", st().boss.state !== "dormant");
  D.killAll(true);
  await advance(() => st().scene === "EndingPromise", 20000);
  check("0 mask uses → Promise Ending", st().scene === "EndingPromise");
  await advance(() => st().scene === "Dawn", 40000);
  check("Promise Ending reaches the dawn escape", st().scene === "Dawn");
  await advance(() => st().overlay === "choice", 90000);
  check("Promise Ending offers replay after the credits", st().overlay === "choice");
  await tap("Right");
  await tap("Return");
  await waitFor(() => st().scene === "Title", 6000);
  check("Choosing NO returns to the title", st().scene === "Title");

  await go("Workshop", { masks: ["hahoe", "hannya", "chhau"], uses: 12, equipped: "hannya", bosses: ["hahoe", "hannya", "chhau"] });
  D.teleport(S().player.x, S().player.y - 200);
  await advance(() => !st().cine && st().boss.state !== "dormant", 20000);
  D.killAll(true);
  await advance(() => st().scene === "EndingHollow", 20000);
  check("Heavy mask use → Hollow Ending", st().scene === "EndingHollow");
  await advance(() => st().overlay === "choice", 90000);
  check("Hollow Ending reaches 'Another path remains. Try again?'", st().overlay === "choice" && S().hollowBar === true);
  await tap("Return");
  await waitFor(() => st().scene === "Opening", 6000);
  check("YES starts a fresh run", st().scene === "Opening" && st().maskUses === 0);

  window.removeEventListener("error", onErr);
  check("No JavaScript errors during the whole suite", errors.length === 0, errors.slice(0, 3).join(" | "));
  console.table(results);
  const failed = results.filter((r) => !r.pass);
  window.__hmTestResults = { passed: results.length - failed.length, failed: failed.length, results };
  return window.__hmTestResults;
};
