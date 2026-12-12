gdjs.EndingPromiseCode = {};
gdjs.EndingPromiseCode.localVariables = [];
gdjs.EndingPromiseCode.idToCallbackMap = new Map();

gdjs.EndingPromiseCode.userFunc0 = function GDJSInlineCode(runtimeScene) {
"use strict";
if (!gdjs.__hm || gdjs.__hm.version !== "a17bbc28dc") {
gdjs.__hm = (function () {
const HM_BUILD = {"sounds":{"ui":"audio/ui.wav","hit":"audio/hit.wav","swing":"audio/swing.wav","hurt":"audio/hurt.wav","dash":"audio/dash.wav","slash":"audio/slash.wav","pierce":"audio/pierce.wav","pickup":"audio/pickup.wav","discover":"audio/discover.wav","warn":"audio/warn.wav","loss":"audio/loss.wav","memory":"audio/memory.wav","step":"audio/step.wav","defeat":"audio/defeat.wav","guard":"audio/guard.wav","doc":"audio/doc.wav","door":"audio/door.wav","phase":"audio/phase.wav","heartbeat":"audio/heartbeat.wav","amb_forest":"audio/amb_forest.wav","amb_village":"audio/amb_village.wav","amb_compound":"audio/amb_compound.wav","amb_workshop":"audio/amb_workshop.wav","mus_title":"audio/bgm.wav","mus_boss":"audio/mus_boss.wav","mus_boss_hahoe":"audio/mus_boss_hahoe.wav","mus_boss_hannya":"audio/mus_boss_hannya.wav","mus_boss_chhau":"audio/mus_boss_chhau.wav","mus_hollow":"audio/mus_hollow.wav","mus_promise":"audio/mus_promise.wav"},"placeholders":0,"showcase":false,"buildId":"a17bbc28dc"};
// Hollow Mask balance and rule configuration. Every tuning value lives here.
// PROVISIONAL values are marked; the team should tune them in playtests (see docs/DECISIONS.md).
const HM_CONFIG = {
  // Set to false by `node build.mjs --showcase`. Debug tools need this AND ?debug=1 (or F9 in preview).
  debugAllowed: true,

  view: { w: 960, h: 540, tile: 32 },

  player: {
    maxHp: 10,
    speed: 150, // px/s, frame-rate independent
    attackCd: 0.32,
    attackLock: 0.16,
    attackDamage: 1,
    attackReach: 26, // distance from body center to the hit point
    attackRadius: 28,
    iframes: 0.8,
    knockback: 22,
    healOnAreaEntry: true,
    chainWindow: 0.5, // a second strike within this many seconds of the first is the heavier follow-up
    chainDamage: 1.5,
    chainKnock: 2.2, // knockback multiplier on the follow-up
  },

  // Memory: cumulative successful mask-ability activations (maskUses) → tier 0..3.
  memory: {
    tierThresholds: [1, 6, 12], // PROVISIONAL: tier1 at first use, tier2 at 6, tier3 at 12
    hollowThreshold: 6, // PROVISIONAL: maskUses >= this → Hollow Ending. 0 uses always → Promise.
    fragmentEvery: 38, // seconds between faint memory fragments at tier >= 2
  },

  masks: {
    hahoe: { cd: 1.4, speedBonus: 1.12, dashDistance: 170, dashSpeed: 900, damage: 2 },
    hannya: { cd: 3.0, windup: 0.15, radius: 96, damage: 3 },
    chhau: { cd: 1.8, length: 116, width: 34, damage: 3, damageTaken: 0.75 },
  },

  foes: {
    follower: {
      object: "Follower", hp: 3, speed: 62, aggro: 230, radius: 12, body: 22, knock: 12, stun: 0.25,
      attacks: [{ kind: "lunge", windup: 0.5, active: 0.16, recover: 0.55, range: 44, damage: 1, lungeSpeed: 260 }],
    },
    // Elite follower: same sprite, red-tinted, faster and tougher. Map character 'e'.
    elite: {
      object: "Follower", tint: "255;150;140", hp: 4, speed: 80, aggro: 250, radius: 12, body: 22, knock: 9, stun: 0.2,
      attacks: [{ kind: "lunge", windup: 0.42, active: 0.16, recover: 0.5, range: 48, damage: 1, lungeSpeed: 320 }],
    },
    armored: {
      object: "Armored", hp: 6, speed: 40, aggro: 200, radius: 13, body: 22, knock: 4, stun: 0.15, guard: true,
      attacks: [{ kind: "melee", windup: 0.75, active: 0.12, recover: 1.1, range: 48, damage: 2 }],
    },
    hahoe: {
      object: "BossHahoe", boss: true, name: "Hahoe Guardian", hp: 16, speed: 72, aggro: 360, radius: 18, body: 34, knock: 2,
      attacks: [
        { kind: "melee", windup: 0.45, active: 0.12, recover: 0.6, range: 54, damage: 1, near: true },
        { kind: "dash", windup: 0.85, active: 0.4, recover: 0.95, dist: 250, speed: 680, damage: 2, tele: "line", far: true },
      ],
    },
    hannya: {
      object: "BossHannya", boss: true, name: "Hannya Guardian", hp: 20, speed: 66, aggro: 360, radius: 18, body: 34, knock: 2,
      summonAt: [0.5], // calls two followers at half HP: Rage Circle clears them at once, the sword has to manage them
      attacks: [
        { kind: "melee", windup: 0.5, active: 0.12, recover: 0.6, range: 54, damage: 1, near: true },
        { kind: "sweep", windup: 0.95, active: 0.14, recover: 0.95, radius: 112, damage: 2, tele: "arc", near: true },
        { kind: "ring", windup: 0.85, active: 0.1, recover: 0.6, radius: 56, damage: 2, tele: "ring", at: "player", far: true },
      ],
    },
    chhau: {
      object: "BossChhau", boss: true, name: "Chhau Guardian", hp: 26, speed: 40, aggro: 360, radius: 20, body: 36, knock: 1, guard: true,
      phaseAt: 0.5, transform: 1.7,
      attacks: [
        { kind: "melee", windup: 0.85, active: 0.14, recover: 1.25, range: 60, damage: 2, near: true },
        { kind: "slam", windup: 1.0, active: 0.14, recover: 1.25, radius: 92, damage: 2, tele: "ring", at: "self", near: true },
      ],
      phase2: {
        speed: 74,
        attacks: [
          { kind: "combo", windup: 0.45, active: 0.12, recover: 0.85, range: 58, damage: 1, hits: 2, gap: 0.24, near: true },
          { kind: "dash", windup: 0.6, active: 0.35, recover: 0.85, dist: 210, speed: 650, damage: 2, tele: "line", far: true },
          { kind: "slam", windup: 0.7, active: 0.14, recover: 0.95, radius: 100, damage: 2, tele: "ring", at: "self", near: true },
        ],
      },
    },
    leader: {
      object: "Leader", boss: true, name: "Society Leader", hp: 32, speed: 56, aggro: 420, radius: 20, body: 40, knock: 1,
      summonAt: [0.7, 0.35],
      attacks: [
        { kind: "melee", windup: 0.5, active: 0.12, recover: 0.65, range: 58, damage: 1, near: true },
        { kind: "sweep", windup: 0.9, active: 0.14, recover: 0.9, radius: 124, damage: 2, tele: "arc", near: true },
        { kind: "dash", windup: 0.75, active: 0.4, recover: 0.95, dist: 270, speed: 700, damage: 2, tele: "line", far: true },
      ],
    },
  },

  // Hit feel. Hit-stop freezes the world briefly on impact; kick nudges the camera (off with Reduced Flashing).
  feel: { hitstop: 0.045, hitstopHeavy: 0.085, hitstopKill: 0.11, hitstopHurt: 0.06, hitstopGuard: 0.03, kick: 3, attackBuffer: 0.18, lowHp: 3 },

  // Shift: a short dodge step for everyone, mask or not. Never counts as a mask use and never crosses water.
  step: { distance: 72, speed: 540, cd: 0.7 },

  // Lighting layer: ambient RGB per scene (255 = no darkening). Lanterns and the player's light cut through it.
  // PROVISIONAL: tune by eye on the showcase screen.
  light: {
    ambient: {
      Opening: [185, 170, 160], Prologue: [128, 134, 165], Stage1: [136, 144, 166], Stage2: [146, 134, 136],
      Stage3: [128, 124, 150], Workshop: [148, 124, 122], EndingHollow: [134, 108, 124], EndingPromise: [134, 128, 152],
    },
    player: 3.4, // scale of the warm light that follows the player
    lantern: 1.7, // scale of each lantern's light relative to its glow sprite
  },

  // ?kiosk=1 (showcase booth): return to the title after this many seconds without input. Off otherwise.
  kiosk: { idleReset: 90 },

  ui: { textSpeed: 75, toastTime: 3.2, barkTime: 3.0 },
  audio: {
    music: 38, ambience: 30, sfx: 70, step: 16,
    // Per-track loudness trims (the tracks come from different composers; measured RMS in docs/CREDITS.md).
    trim: { mus_boss: 0.4, mus_boss_hahoe: 0.85, mus_boss_hannya: 0.85, mus_boss_chhau: 0.8, mus_title: 1.2, mus_hollow: 1.15, mus_promise: 1.5 },
  },
};

if (typeof module === "object" && module && module.exports && typeof gdjs === "undefined") module.exports = HM_CONFIG;

// All player-facing text. Draft copy from the Complete Game Blueprint, for team (Varun) review.
const HM_CONTENT = {
  title: "HOLLOW MASK",
  tagline: "What is the value of reaching your goal if you forget why you began?",

  scenes: {
    Opening: { title: "The Promise", zone: "home", music: "mus_title", cinematic: true },
    Prologue: { title: "Dark Forest", subtitle: "The Pursuit", zone: "forest", music: "amb_forest" },
    Stage1: { title: "Forest Clearing", subtitle: "The First Temptation", zone: "forest", music: "amb_forest", boss: "hahoe" },
    Stage2: { title: "Society Village", subtitle: "The Second Mask", zone: "village", music: "amb_village", boss: "hannya" },
    Stage3: { title: "Inner Compound", subtitle: "The Mask-Making Truth", zone: "compound", music: "amb_compound", boss: "chhau" },
    Workshop: { title: "Mask Workshop", subtitle: "The Leader", zone: "workshop", music: "amb_workshop", boss: "leader" },
    EndingHollow: { title: "", zone: "workshop", music: "mus_hollow", cinematic: true, tint: "92;78;92" },
    EndingPromise: { title: "", zone: "compound", music: "mus_promise", cinematic: true },
    Dawn: { title: "", zone: "dawn", music: "mus_promise", cinematic: true, bright: true },
  },
  order: ["Opening", "Prologue", "Stage1", "Stage2", "Stage3", "Workshop"],

  masks: {
    hahoe: {
      name: "Hahoe Mask",
      key: "1",
      ability: "Swift Dash",
      abilityText: "Press F to dash-strike the way you are facing. You move a little faster while it is worn.",
      fact: "Hahoe masks (Hahoe-tal) come from Hahoe Village near Andong, Korea, where they are worn in the Hahoe Byeolsingut Talnori masked dance-drama. Each carved wooden mask is a distinct character, such as the yangban (aristocrat); the set is a National Treasure of Korea.",
      lore: "The Society calls it the Smiling Guardian. It kept the laughter of a man who ran to save his village and never stopped running.",
      pickup: "HAHOE MASK — Swift Dash. Move faster while equipped. Press F to dash-strike.",
    },
    hannya: {
      name: "Hannya Mask",
      key: "2",
      ability: "Rage Circle",
      abilityText: "Press F to unleash a wide circular slash that strikes every enemy around you.",
      fact: "In Japanese Noh theatre, the Hannya mask portrays a woman transformed by jealousy and resentment into a demon. Its carving shows anguish as well as rage: tilted one way it looks furious, tilted the other, sorrowful.",
      lore: "The Society keeps it for the anger of a woman who came to take her daughter home. The anger remained. The daughter's name did not.",
      pickup: "HANNYA MASK — Rage Circle. Press F to unleash a wide slash.",
    },
    chhau: {
      name: "Chhau Mask",
      key: "3",
      ability: "Piercing Strike",
      abilityText: "Press F for a focused thrust that breaks a guarded stance. Hits taken hurt a little less while it is worn.",
      fact: "Purulia Chhau is a vigorous masked dance from the Purulia district of West Bengal, India, often telling episodes from the Ramayana and Mahabharata. Its large, ornate masks are made by artisans in the village of Charida; Chhau dance is on UNESCO's Intangible Cultural Heritage list (2010).",
      lore: "The Society says it holds the devotion of a guard who swore to protect one door. It still guards. It no longer knows whose.",
      pickup: "CHHAU MASK — Piercing Strike. Press F to break a guarded stance.",
    },
  },
  fictionNote: "The Mask Society, its rituals and every mask power in this game are fiction. They are not part of the real traditions that inspired the masks.",

  // Memory tier texts (index = tier 0..3)
  monologue: [
    "I have to save my sister.",
    "I have to save... my sister. Yes.",
    "Who was it...? My sister. I'm coming.",
    "I forgot something important.",
  ],
  keepsakeCaption: [
    "She drew us together. I promised I would come back.",
    "She drew us together. I promised... I would come back. Didn't I?",
    "She drew us... together? Someone I promised. I'm coming.",
    "Two figures. One must be me. I forgot something important.",
  ],
  tierCue: [
    "",
    "Her voice... I know I heard it just now.",
    "Who was it...? Ah... my sister. Wait... I'm coming.",
    "I forgot something important.",
  ],

  documents: {
    satchel: {
      title: "Follower's Satchel",
      body: "Orders, folded twice:\n\n\"The chosen child has been taken beyond the tiled gate. No one enters without the guardians' leave.\"\n\nA rough map marks a clearing to the east, with a smiling mask drawn beside it.",
    },
    hahoe_warning: {
      title: "Weathered Tablet",
      body: "\"This mask offers the strength of another. Whether you wear it is your choice. Its price is not always visible.\"\n\nSomeone has scratched a tally beneath the words, then given up counting.",
    },
    village_record: {
      title: "Society Notice",
      body: "\"The Society preserves what time destroys: sorrow, rage, devotion, joy. The vessels remember what their bearers forget.\"\n\nBelow is a list of names. Beside each, one word: GRIEF. ENVY. LONGING.",
    },
    ledger: {
      title: "Collection Ledger",
      body: "Vessels sorted by feeling.\nRage: three. Sorrow: eleven. Devotion: two. Joy: none this season.\n\n\"Joy is rare. When it is found, it must be brought to the Workshop whole.\"",
    },
    selection_note: {
      title: "Keeper's Note",
      body: "\"The guardians were seekers once. Each came here to take someone back. Each borrowed a face to do it. The masks keep what the seekers spent.\"",
    },
    inner_record: {
      title: "Ritual Record",
      body: "\"A rare vessel requires a rare feeling. The child's affection is unusually pure. Prepare the final chamber.\"\n\nIn the margin, in a child's hand: two small figures holding hands.",
    },
  },

  warningModal: "A mask lends the strength of another. You may take it, or leave it unworn. Its gift is yours to choose; its price may not be.",

  barks: {
    hannya_summon: "Rise. Hold the wanderer for me.",
    prologue_start: "I cannot lose her. Not to them.",
    prologue_clear: "The trail goes on. Toward the lanterns.",
    hahoe_intro: "Turn back. The tiled gate is not for you.",
    hannya_intro: "So much feeling in you. They will want it too.",
    chhau_intro: "Another face to keep.",
    chhau_phase: "I have no name left to give you. Only the mask remains.",
    leader_half: "Every borrowed face leaves less room for your own.",
    stream_plain: "Too wide to wade. The footpath bends south.",
    stream_mask: "Too wide to wade... the mask could carry me across. Or the footpath south.",
    mask_left: "Something still lies where the guardian fell.",
    // area-entry lines by memory tier
    enter_Stage1: ["She's close. I can feel it.", "She's close... I think.", "Who was it...? Ah... my sister. Wait... I'm coming.", "I forgot something important."],
    enter_Stage2: ["Tiled walls. She is somewhere inside.", "Her voice... I know I heard it just now.", "Who was it...? Ah... my sister. Wait... I'm coming.", "I forgot something important."],
    enter_Stage3: ["Her drawing is still in my pocket. Still clear.", "I keep checking the drawing. Why do I keep checking?", "Who was it...? Ah... my sister. Wait... I'm coming.", "I forgot something important."],
    enter_Workshop: ["I'm here. I'm bringing you home.", "I'm here... for her. For her.", "I came for... my sister. My sister.", "Why did I come here?"],
  },

  tutorial: {
    move: "WASD  Move",
    strike: "Left Click  strike toward the cursor     Space  strike where you face",
    hp: "Your HP is top-left. Enemies flash and show ! before they strike.",
    interact: "E  Interact with documents, items and exits",
    keepsake: "Tab  Inventory. Open the Keepsake tab to look at Our Picture.",
    follow: "Follow the lanterns to the ruined gate.",
    mask: "Tab  read about the mask.  1 2 3  wear or remove a mask.  F  use the worn mask.",
    guard: "Its guard turns your blade aside. Strike after it attacks, or from behind.",
    step: "Shift  quick step. Dodge through a strike. It costs nothing.",
  },

  objective: {
    clear: "Clear the road",
    gate: "Go through the gate  (E)",
    find: "Find the guardian",
    defeat: "Defeat the ",
    examine: "Examine the mask  (E)",
  },

  stats: (s) => "Time  " + s.time + "\nDeaths  " + s.deaths + "\nMask uses  " + s.maskUses + "\nDocuments read  " + s.docs + " / 6",

  ui: {
    sealed: "The gate is sealed.",
    clearFirst: "Society followers still block the road.",
    equipQ: "Equip this mask now?",
    yes: "YES",
    no: "NO",
    tabs: ["Masks", "Keepsake", "Documents"],
    shrine: "Rest at the lantern shrine",
    shrineRest: "The lantern steadies your breath. If you fall, you will wake here.",
    pause: ["Resume", "Restart Area", "Fullscreen", "Quit to Title"],
    deathTitle: "You fell.",
    deathBody: "R  Rise again at the area entrance",
    deathMemory: "What the masks took stays taken.",
    noMask: "No mask worn.",
    replayHollow: "Another path remains. Try again?",
    replayPromise: "Play again?",
  },

  leader: {
    reveal: [
      ["leader", "Society Leader", "You came for the child. They all come for someone."],
      ["leader", "Society Leader", "You call them monsters. They once came here for someone, just as you did."],
    ],
    usedMasks: "I can see the faces you borrowed. Each one left less room for your own.",
    noMasks: "Not one borrowed face. How stubborn. How rare.",
    heroReply: ["Where is my sister?", "Where is she? My sister.", "Where is... my sister. Yes. My sister.", "I came here for... someone."],
    defeat: "The vessel... will remember... what you forget...",
  },

  credits: [
    "HOLLOW MASK",
    "",
    "The Fractured Minds",
    "Aditya  —  Lead Programmer",
    "Minho Jang  —  Visual & UI/UX Design",
    "Varun  —  Game Design & Narrative",
    "Matthew Lee  —  Level Design & Development Support",
    "",
    "Built with GDevelop 5 (open-source game engine)",
    "Character and asset designs by Minho Jang; sprite sheets and animation frames generated from them with AI tools (OpenAI).",
    "Code by Aditya and Matthew Lee, written with AI assistance (Claude).",
    "Sound effects by Kenney (kenney.nl, CC0)  ·  Font: Pixelify Sans (SIL OFL 1.1)",
    "Music: \"Asian String Suite\" by BossLevelVGM (CC-BY 3.0) · \"Desolate\" by Matthew Pablo (CC-BY 3.0)",
    "\"Sanchon Drum\" by RTB45 (CC-BY 4.0) · \"Taiko drums\" by jobro, edit by congusbongus (CC-BY 3.0)",
    "\"A Newcomer\" by Emmntt (CC0)",
    "\"Epic Boss Battle\" by Juhani Junkala · \"Ending Scene\" by nene · ambience and cues from OpenGameArt (CC0)",
    "",
    "Hahoe-tal, the Hannya of Noh theatre and Purulia Chhau are real living arts.",
    "The Mask Society and every mask power in this game are fiction.",
  ],
};

if (typeof module === "object" && module && module.exports && typeof gdjs === "undefined") module.exports = HM_CONTENT;

// Pure game rules (no GDevelop calls) so they can be unit-tested in Node. See test/rules.test.mjs.
const HM_RULES = (function () {
  const MASK_IDS = ["hahoe", "hannya", "chhau"];

  function memoryTier(uses, thresholds) {
    let tier = 0;
    for (let i = 0; i < thresholds.length; i++) if (uses >= thresholds[i]) tier = i + 1;
    return tier;
  }

  function endingFor(uses, memoryCfg) {
    return uses >= memoryCfg.hollowThreshold ? "hollow" : "promise";
  }

  function freshRun(cfg, sceneId) {
    return {
      sceneId: sceneId || "Opening",
      hp: cfg.player.maxHp,
      maxHp: cfg.player.maxHp,
      masks: { hahoe: false, hannya: false, chhau: false }, // acquiredMasks
      equipped: null, // equippedMask
      maskUses: 0,
      memoryTier: 0,
      cuesFired: [], // tiers whose one-time cue already played
      bossDefeated: { hahoe: false, hannya: false, chhau: false, leader: false },
      documentsRead: [],
      tutorial: {},
      flags: {},
      deaths: 0,
      shrine: null, // { scene, x, y }: where a restart puts you after resting at a lantern shrine
      time: 0, // seconds played, kept across deaths (shown on the end-of-run card)
      ending: null,
      checkpoint: null,
    };
  }

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  // Taken when the player arrives in an area. Full HP if the config heals on entry.
  function makeCheckpoint(run, cfg) {
    const snap = clone(run);
    snap.checkpoint = null;
    if (cfg.player.healOnAreaEntry) snap.hp = snap.maxHp;
    return snap;
  }

  // Death / restart: the area resets to its checkpoint, but memory cost is NEVER refunded.
  function restoreCheckpoint(run, cfg) {
    const cp = run.checkpoint || makeCheckpoint(run, cfg);
    const next = clone(cp);
    next.checkpoint = clone(cp);
    next.maskUses = Math.max(run.maskUses, cp.maskUses);
    next.memoryTier = memoryTier(next.maskUses, cfg.memory.tierThresholds);
    next.cuesFired = Array.from(new Set(cp.cuesFired.concat(run.cuesFired)));
    next.deaths = run.deaths + 1;
    next.time = run.time || 0;
    next.documentsRead = Array.from(new Set(cp.documentsRead.concat(run.documentsRead)));
    next.tutorial = Object.assign({}, cp.tutorial, run.tutorial);
    next.hp = next.maxHp;
    return next;
  }

  // Lantern shrine: full HP and the checkpoint moves here. Memory is untouched (never refunded).
  function restAtShrine(run, cfg, at) {
    run.shrine = { scene: at.scene, x: at.x, y: at.y };
    run.hp = run.maxHp;
    run.checkpoint = makeCheckpoint(run, cfg);
    return run;
  }

  function acquireMask(run, id, equip) {
    if (MASK_IDS.indexOf(id) < 0) return false;
    run.masks[id] = true;
    if (equip) run.equipped = id;
    return true; // never touches maskUses
  }

  // Pressing the worn mask's number again removes it.
  function toggleEquip(run, id) {
    if (!run.masks[id]) return { ok: false, reason: "not_owned" };
    run.equipped = run.equipped === id ? null : id;
    return { ok: true, equipped: run.equipped };
  }

  // Decide whether F may activate. ctx: { mode, cooldown, busy }.
  function canActivate(run, ctx) {
    if (ctx.mode !== "play") return { ok: false, reason: "not_playing" };
    if (!run.equipped) return { ok: false, reason: "no_mask" };
    if (!run.masks[run.equipped]) return { ok: false, reason: "not_owned" };
    if (ctx.cooldown > 0) return { ok: false, reason: "cooldown" };
    if (ctx.busy) return { ok: false, reason: "busy" };
    return { ok: true };
  }

  // Call ONLY after the ability actually activated.
  function recordMaskUse(run, cfg) {
    const before = run.memoryTier;
    run.maskUses += 1;
    run.memoryTier = memoryTier(run.maskUses, cfg.memory.tierThresholds);
    const crossed = run.memoryTier > before && run.cuesFired.indexOf(run.memoryTier) < 0;
    if (crossed) run.cuesFired.push(run.memoryTier);
    return { tier: run.memoryTier, crossed };
  }

  function readDocument(run, id) {
    if (run.documentsRead.indexOf(id) < 0) run.documentsRead.push(id);
  }

  return { MASK_IDS, memoryTier, endingFor, freshRun, makeCheckpoint, restoreCheckpoint, restAtShrine, acquireMask, toggleEquip, canActivate, recordMaskUse, readDocument, clone };
})();

if (typeof module === "object" && module && module.exports && typeof gdjs === "undefined") module.exports = HM_RULES;

// Hollow Mask runtime (GDevelop 5 JavaScript). build.mjs bundles config + content + rules + this file
// into one JS code event per scene. The engine is defined once per session as gdjs.__hm.
// eslint-disable-next-line no-unused-vars
const HM_ENGINE = (function () {
  const C = HM_CONFIG;
  const T = HM_CONTENT;
  const R = HM_RULES;
  const B = typeof HM_BUILD !== "undefined" ? HM_BUILD : { sounds: {}, placeholders: 0, buildId: "dev" };
  const VW = C.view.w;
  const VH = C.view.h;
  const TILE = C.view.tile;
  const STORE = "hollowmask.v1";
  const DIRS = { down: [0, 1], up: [0, -1], side: [1, 0] };
  const INK = "231;215;193";
  const GOLD = "217;164;65";
  const DIM = "150;140;130";

  // ------------------------------------------------------------------ small helpers
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const len = (x, y) => Math.hypot(x, y) || 1;
  const input = () => gdjs.evtTools.input;
  // Key taps shorter than one frame are released before the scene sees them; count those too.
  let frameNo = 0;
  const keyCache = new Map();
  const prevHeld = new Map();
  function keyJust(rs, k) {
    const c = keyCache.get(k);
    if (c && c.f === frameNo) return c.v;
    const inp = input();
    const v = inp.wasKeyJustPressed(rs, k) || (inp.wasKeyReleased(rs, k) && !prevHeld.get(k));
    keyCache.set(k, { f: frameNo, v });
    return v;
  }
  function keysFrameEnd(rs) {
    for (const k of keyCache.keys()) prevHeld.set(k, input().isKeyPressed(rs, k));
    frameNo++;
  }
  const just = (rs, ...keys) => keys.some((k) => keyJust(rs, k));
  const held = (rs, ...keys) => keys.some((k) => input().isKeyPressed(rs, k));
  const shift = (rs) => held(rs, "LShift", "RShift");
  const rand = (a, b) => a + Math.random() * (b - a);

  function make(rs, name, layer, z) {
    const o = rs.createObject(name);
    if (!o) return null;
    if (layer) o.setLayer(layer);
    if (z != null) o.setZOrder(z);
    return o;
  }
  function vars(obj, name) {
    const v = obj.getVariables();
    return v.has(name) ? v.get(name).getAsString() : "";
  }
  function sfx(rs, key, vol, pitch) {
    const file = B.sounds[key];
    if (!file) return;
    gdjs.evtTools.sound.playSound(rs, file, false, vol == null ? C.audio.sfx : vol, pitch || 1);
  }
  function music(rs, key, channel, vol) {
    const file = B.sounds[key];
    if (!file) return;
    const trim = (C.audio.trim && C.audio.trim[key]) || 1;
    gdjs.evtTools.sound.playMusicOnChannel(rs, file, channel || 0, true, Math.min(100, (vol == null ? C.audio.music : vol) * trim), 1);
  }
  function wrapLines(text) {
    return String(text == null ? "" : text);
  }

  // ------------------------------------------------------------------ persistence + game state
  function loadPersist() {
    const def = { endings: { hollow: false, promise: false }, save: null };
    try {
      const raw = globalThis.localStorage && localStorage.getItem(STORE);
      if (!raw) return def;
      const p = JSON.parse(raw);
      const save = p.save && typeof p.save === "object" && typeof p.save.sceneId === "string" && C.foes && T.scenes[p.save.sceneId] ? p.save : null;
      return { endings: Object.assign(def.endings, p.endings), save };
    } catch (e) {
      return def;
    }
  }
  function savePersist(G) {
    try {
      if (globalThis.localStorage) localStorage.setItem(STORE, JSON.stringify(G.persist));
    } catch (e) {
      /* storage blocked: endings and the saved run last for this session only */
    }
  }
  // Continue: the last checkpoint (area entry or shrine) is kept in localStorage.
  function saveRun(G) {
    if (!G.run || !G.run.checkpoint || G.debug.on) return;
    G.persist.save = R.clone(G.run.checkpoint);
    savePersist(G);
  }
  function clearSave(G) {
    G.persist.save = null;
    savePersist(G);
  }

  function gameOf(rs) {
    const game = rs.getGame();
    if (!game._hm) {
      let debug = false;
      try {
        debug = C.debugAllowed && /[?&]debug=1/.test(String(globalThis.location && globalThis.location.search));
      } catch (e) {
        debug = false;
      }
      game._hm = { run: null, persist: loadPersist(), debug: { on: debug, god: false }, preset: null };
    }
    return game._hm;
  }
  // Flashes, glitches and shake follow the computer's own "reduce motion" accessibility setting.
  const reduceMotion = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const reduced = () => reduceMotion.matches;

  // ------------------------------------------------------------------ immediate-mode UI (HUD layer)
  function uiBegin(S) {
    S.ui.frame++;
  }
  function uiImg(S, id, obj, anim, x, y, o) {
    o = o || {};
    let e = S.ui.els[id];
    if (!e) {
      e = S.ui.els[id] = { o: make(S.rs, obj, "HUD", (o.z != null ? o.z : 10)) };
      if (!e.o) return null;
    }
    const ob = e.o;
    e.used = S.ui.frame;
    if (anim && e.anim !== anim) {
      ob.setAnimationName(anim);
      e.anim = anim;
    }
    ob.setX(x);
    ob.setY(y);
    ob.setZOrder((o.z != null ? o.z : 10));
    ob.setScaleX(o.sx != null ? o.sx : o.s != null ? o.s : 1);
    ob.setScaleY(o.sy != null ? o.sy : o.s != null ? o.s : 1);
    ob.setOpacity(o.a != null ? clamp(o.a, 0, 255) : 255);
    ob.setAngle(o.angle || 0);
    const col = o.color || "255;255;255";
    if (e.color !== col) {
      ob.setColor(col);
      e.color = col;
    }
    ob.hide(false);
    return ob;
  }
  function uiText(S, id, str, x, y, o) {
    o = o || {};
    let e = S.ui.els[id];
    if (!e) {
      e = S.ui.els[id] = { o: make(S.rs, "Txt", "HUD", (o.z != null ? o.z : 20)) };
      if (!e.o) return null;
    }
    const ob = e.o;
    e.used = S.ui.frame;
    const s = wrapLines(str);
    if (e.str !== s) {
      ob.setText(s);
      e.str = s;
    }
    const size = o.size || 16;
    if (e.size !== size) {
      ob.setCharacterSize(size);
      e.size = size;
    }
    const col = o.color || INK;
    if (e.color !== col) {
      ob.setColor(col);
      e.color = col;
    }
    const wrap = o.wrap || 0;
    if (e.wrap !== wrap) {
      ob.setWrapping(!!wrap);
      if (wrap) ob.setWrappingWidth(wrap);
      e.wrap = wrap;
    }
    const align = o.align || "left";
    if (e.align !== align) {
      ob.setTextAlignment(align);
      e.align = align;
    }
    const outline = o.outline !== false;
    if (e.outline !== outline) {
      ob.setOutlineEnabled(outline);
      e.outline = outline;
    }
    ob.setX(x);
    ob.setY(y);
    ob.setZOrder((o.z != null ? o.z : 20));
    ob.setOpacity(o.a != null ? clamp(o.a, 0, 255) : 255);
    ob.hide(false);
    return ob;
  }
  function uiEnd(S) {
    for (const id in S.ui.els) {
      const e = S.ui.els[id];
      if (e.used !== S.ui.frame && e.o && !e.hidden) e.o.hide(true);
    }
  }
  // A click counts on the press edge, or on release if the press happened between frames.
  function clickEdge(rs, S) {
    const down = input().isMouseButtonPressed(rs, "Left");
    const up = input().isMouseButtonReleased(rs, "Left");
    let click = false;
    if (down && !S.mouseWas) {
      click = !S.ignoreFirst;
      S.sawPress = true;
    } else if (up && !S.sawPress) click = !S.ignoreFirst;
    if (up) S.sawPress = false;
    S.ignoreFirst = false;
    S.mouseWas = down;
    return click;
  }
  function cursorHud(rs) {
    return { x: input().getCursorX(rs, "HUD", 0), y: input().getCursorY(rs, "HUD", 0) };
  }
  function inBox(p, x, y, w, h) {
    return p.x >= x && p.y >= y && p.x <= x + w && p.y <= y + h;
  }
  function screenFill(S, id, anim, a, z) {
    uiImg(S, id, "Screen", anim, 0, 0, { sx: VW / 8, sy: VH / 8 + 1, a, z });
  }

  // ------------------------------------------------------------------ scene state + boot
  function newState(rs) {
    return {
      rs, name: rs.getName(), t: 0, ui: { els: {}, frame: 0 }, mouseWas: true, ignoreFirst: true, overlay: null,
      toasts: [], barks: [], vfx: [], ghosts: [], foes: [], npcs: [], docs: [], signs: [], shrines: [], portals: [], glows: [], triggers: [],
      fired: {}, flags: {}, fadeIn: 0.6, cam: { x: VW / 2, y: VH / 2 }, shake: 0, duckT: 0, glitchT: 0, flashT: 0,
    };
  }

  function bootMap(rs, G) {
    const S = newState(rs);
    S.sc = T.scenes[S.name] || { title: S.name, zone: "forest" };
    const v = rs.getVariables();
    S.grid = v.has("Grid") ? v.get("Grid").getAsString().split("|") : [];
    S.gh = S.grid.length;
    S.gw = S.gh ? S.grid[0].length : 0;
    S.worldW = S.gw * TILE;
    S.worldH = S.gh * TILE;
    try {
      S.triggers = v.has("Triggers") ? JSON.parse(v.get("Triggers").getAsString()) : [];
    } catch (e) {
      S.triggers = [];
    }
    S.bossKind = v.has("Boss") ? v.get("Boss").getAsString() : "";

    // run state: arriving here (new area, restart, or started directly from the editor)
    if (!G.run) G.run = R.freshRun(C, S.name);
    if (G.preset) applyPreset(G);
    G.run.sceneId = S.name;
    if (!S.sc.cinematic) {
      if (C.player.healOnAreaEntry) G.run.hp = G.run.maxHp;
      G.run.checkpoint = R.makeCheckpoint(G.run, C);
      saveRun(G);
    }

    // actors
    const pl = rs.getObjects("Player")[0];
    S.player = actor(S, pl, "player", { radius: 10, body: 24 });
    S.player.attackCd = 0;
    S.player.abilityCd = 0;
    S.player.invuln = 0;
    S.player.castT = 0;
    S.player.attackT = 0;
    S.player.hurtT = 0;
    for (const kind of ["follower", "armored"]) {
      for (const o of rs.getObjects(C.foes[kind].object)) {
        const role = vars(o, "Role");
        if (role) S.npcs.push(actor(S, o, role, { radius: 10, body: 22 }));
        else S.foes.push(foe(S, o, kind === "follower" && vars(o, "Elite") ? "elite" : kind));
      }
    }
    for (const kind of ["hahoe", "hannya", "chhau", "leader"]) {
      for (const o of rs.getObjects(C.foes[kind].object)) S.foes.push(foe(S, o, kind));
    }
    for (const name of ["Sister", "Parent"]) {
      for (const o of rs.getObjects(name)) S.npcs.push(actor(S, o, name.toLowerCase(), { radius: 10, body: 22 }));
    }
    S.boss = S.foes.find((f) => f.cfg.boss) || null;
    // restarting after resting at a lantern shrine in this area: start beside it
    const sh = G.run.shrine;
    if (sh && sh.scene === S.name && !S.sc.cinematic) {
      S.player.x = sh.x;
      S.player.y = sh.y + 30;
    }
    for (const o of rs.getObjects("Prop")) {
      const doc = vars(o, "Doc");
      if (doc) S.docs.push({ o, id: doc, x: o.getX(), y: o.getY() });
      const sign = vars(o, "Sign");
      if (sign) S.signs.push({ o, text: sign, x: o.getX(), y: o.getY() });
      if (vars(o, "Shrine")) S.shrines.push({ o, x: o.getX(), y: o.getY() });
    }
    for (const o of rs.getObjects("Portal")) {
      S.portals.push({ o, x: o.getX(), y: o.getY(), target: vars(o, "Target"), label: vars(o, "Label"), requires: vars(o, "Requires") });
    }
    // Lighting: the "Light" layer multiplies the world by a dark ambient colour; additive glows on it cut light back in.
    const amb = C.light.ambient[S.name];
    const lit = !!amb && rs.hasLayer("Light");
    if (rs.hasLayer("Light")) rs.getLayer("Light").setClearColor(...(amb || [255, 255, 255]));
    if (rs.hasLayer("Fx")) S.fxLayer = "Fx"; // effects draw above the darkness so hits stay readable
    for (const o of rs.getObjects("Glow").slice()) { // copy: the loop creates more Glow objects
      o.setBlendMode(1);
      const g = { o, base: o.getOpacity(), seed: Math.random() * 10 };
      if (lit) {
        g.l = make(rs, "Glow", "Light", 0);
        if (g.l) {
          g.l.setAnimationName(o.getAnimationName());
          g.l.setBlendMode(1);
          g.l.setScale(o.getScaleX() * C.light.lantern);
          g.l.setX(o.getX());
          g.l.setY(o.getY());
        }
      }
      S.glows.push(g);
    }
    if (lit) {
      S.playerLight = make(rs, "Glow", "Light", 0);
      if (S.playerLight) {
        S.playerLight.setAnimationName("warm");
        S.playerLight.setBlendMode(1);
        S.playerLight.setScale(C.light.player);
      }
      S.playerCore = make(rs, "Glow", "Light", 1);
      if (S.playerCore) {
        S.playerCore.setAnimationName("warm");
        S.playerCore.setBlendMode(1);
        S.playerCore.setScale(C.light.player * 0.45);
      }
    }
    if (S.sc.tint) for (const name of ["Tile", "Prop"]) for (const o of rs.getObjects(name)) o.setColor(S.sc.tint);
    for (let i = 0; i < 12; i++) {
      const f = make(rs, "Fog", "HUD", 2);
      if (f) {
        f.setScale(2);
        f.setOpacity(S.sc.zone === "forest" ? 255 : S.sc.zone === "dawn" ? 150 : 110);
        f._ox = (i % 4) * 512;
        f._oy = Math.floor(i / 4) * 512;
      }
    }
    S.hud = !S.sc.cinematic;
    S.cam.x = S.player.x;
    S.cam.y = S.player.y - 20;
    clampCam(S);
    music(rs, S.sc.music, 0, S.sc.music && S.sc.music.startsWith("amb") ? C.audio.ambience : C.audio.music);
    if (S.boss) S.bossMusic = false;
    S.banner = S.sc.title && !S.sc.cinematic ? 3.2 : 0;
    const hook = SCENES[S.name];
    if (hook && hook.boot) hook.boot(S, G);
    return S;
  }

  function actor(S, obj, kind, opt) {
    const e = {
      obj, kind, x: obj.getX(), y: obj.getY(), radius: opt.radius || 10, body: opt.body || 22,
      dir: "down", fx: 0, fy: 1, flip: false, moving: false, animName: "", goal: null, alpha: 255, flash: 0,
    };
    const sh = make(S.rs, "Shadow", "", -60000);
    if (sh) sh.setAnimationName(opt.big ? "big" : "small");
    e.shadow = sh;
    return e;
  }

  function foe(S, obj, kind) {
    const cfg = C.foes[kind];
    const e = actor(S, obj, kind, { radius: cfg.radius, body: cfg.body, big: !!cfg.boss });
    Object.assign(e, {
      cfg, hp: cfg.hp, maxHp: cfg.hp, state: "idle", t: 0, cool: rand(0.3, 0.9), active: false, dead: false, deadT: 0,
      homeX: e.x, homeY: e.y, phase: 1, attacks: cfg.attacks, speed: cfg.speed, last: null, summoned: 0, dir: "side",
    });
    if (cfg.boss) {
      e.shadow && e.shadow.setAnimationName("big");
    }
    return e;
  }

  function applyPreset(G) {
    const p = G.preset;
    G.preset = null;
    if (p.masks) for (const id of R.MASK_IDS) if (p.masks.indexOf(id) >= 0) G.run.masks[id] = true;
    if (p.equipped) G.run.equipped = p.equipped;
    if (p.uses != null) {
      G.run.maskUses = p.uses;
      G.run.memoryTier = R.memoryTier(p.uses, C.memory.tierThresholds);
      G.run.cuesFired = [1, 2, 3].filter((t) => t <= G.run.memoryTier);
    }
    if (p.bosses) for (const b of p.bosses) G.run.bossDefeated[b] = true;
  }

  // ------------------------------------------------------------------ collision on the baked grid
  function cellAt(S, px, py) {
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    if (tx < 0 || ty < 0 || tx >= S.gw || ty >= S.gh) return "#";
    return S.grid[ty][tx];
  }
  function solid(S, px, py, water) {
    const c = cellAt(S, px, py);
    return c === "#" || (c === "~" && !water);
  }
  function boxFree(S, x, y, hw, water) {
    return !solid(S, x - hw, y - 9, water) && !solid(S, x + hw, y - 9, water) && !solid(S, x - hw, y - 1, water) && !solid(S, x + hw, y - 1, water);
  }
  function moveActor(S, e, dx, dy, water) {
    const hw = e.cfg && e.cfg.boss ? 13 : 8;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
    let blocked = false;
    for (let i = 0; i < steps; i++) {
      const nx = e.x + dx / steps;
      if (boxFree(S, nx, e.y, hw, water)) e.x = nx;
      else blocked = true;
      const ny = e.y + dy / steps;
      if (boxFree(S, e.x, ny, hw, water)) e.y = ny;
      else blocked = true;
    }
    return blocked;
  }
  const bodyY = (e) => e.y - e.body;
  const distE = (a, b) => Math.hypot(a.x - b.x, bodyY(a) - bodyY(b));
  function setFace(e, x, y) {
    const l = len(x, y);
    e.fx = x / l;
    e.fy = y / l;
    if (Math.abs(e.fx) > Math.abs(e.fy) * 1.05) {
      e.dir = "side";
      e.flip = e.fx < 0;
    } else e.dir = e.fy < 0 ? "up" : "down";
  }

  // ------------------------------------------------------------------ VFX pools
  function vfx(S, anim, x, y, o) {
    o = o || {};
    let v = S.vfx.find((q) => !q.live && q.obj === "Vfx");
    if (!v) {
      const ob = make(S.rs, "Vfx", S.fxLayer || "", 50000);
      if (!ob) return null;
      v = { o: ob, obj: "Vfx" };
      S.vfx.push(v);
    }
    v.live = true;
    v.life = o.life || 0.3;
    v.max = v.life;
    v.follow = o.follow || null;
    v.fade = o.fade !== false;
    v.vx = o.vx || 0;
    v.vy = o.vy || 0;
    v.a = o.a || 255;
    const ob = v.o;
    ob.setAnimationName(anim);
    ob.setAnimationFrame(0);
    ob.resumeAnimation();
    ob.setX(x);
    ob.setY(y);
    ob.setAngle(o.angle || 0);
    ob.setScaleX(o.sx || o.s || 1);
    ob.setScaleY(o.sy || o.s || 1);
    ob.setColor(o.color || "255;255;255");
    ob.setOpacity(v.a);
    ob.setZOrder(o.z || 50000);
    ob.hide(false);
    return v;
  }
  function tickVfx(S, dt) {
    for (const v of S.vfx) {
      if (!v.live) continue;
      v.life -= dt;
      if (v.follow) {
        v.o.setX(v.follow.x);
        v.o.setY(bodyY(v.follow));
      }
      if (v.life <= 0) {
        v.live = false;
        v.o.hide(true);
        continue;
      }
      if (v.vx || v.vy) {
        v.o.setX(v.o.getX() + v.vx * dt);
        v.o.setY(v.o.getY() + v.vy * dt);
        const drag = Math.max(0, 1 - dt * 7);
        v.vx *= drag;
        v.vy *= drag;
      }
      if (v.fade) v.o.setOpacity(Math.round(v.a * Math.min(1, (v.life / v.max) * 2.2)));
    }
    for (const g of S.ghosts) {
      if (!g.live) continue;
      g.life -= dt;
      g.o.setOpacity(Math.max(0, Math.round(140 * (g.life / 0.3))));
      if (g.life <= 0) {
        g.live = false;
        g.o.hide(true);
      }
    }
  }
  function ghost(S, e) {
    let g = S.ghosts.find((q) => !q.live);
    if (!g) {
      const ob = make(S.rs, "Player", "", 0);
      if (!ob) return;
      g = { o: ob };
      S.ghosts.push(g);
    }
    g.live = true;
    g.life = 0.3;
    g.o.setAnimationName(e.obj.getAnimationName());
    g.o.setAnimationFrame(e.obj.getAnimationFrame());
    g.o.pauseAnimation();
    g.o.flipX(e.flip);
    g.o.setX(e.x);
    g.o.setY(e.y);
    g.o.setZOrder(Math.round(e.y) - 1);
    g.o.setColor("150;200;255");
    g.o.setOpacity(140);
    g.o.hide(false);
  }

  // ------------------------------------------------------------------ hit feel
  function hitStop(S, t) {
    S.hitstop = Math.max(S.hitstop || 0, t);
  }
  function kick(S, G, dx, dy, amt) {
    if (reduced(G)) return;
    const l = len(dx, dy);
    S.kickX = (dx / l) * amt;
    S.kickY = (dy / l) * amt;
  }
  function sparks(S, x, y, dx, dy, n) {
    const base = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const a = base + rand(-0.9, 0.9);
      const sp = rand(110, 200);
      vfx(S, "spark", x, y, { life: rand(0.16, 0.26), s: rand(0.4, 0.65), angle: rand(0, 360), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
    }
  }
  // Pure-white silhouette for a couple of frames on hit (sprite tint can only darken).
  let whiteFilter = null;
  function setWhite(o, on) {
    const r = o.getRendererObject && o.getRendererObject();
    if (!r) return;
    if (!on) {
      r.filters = null;
      return;
    }
    if (!whiteFilter) {
      const F = typeof PIXI !== "undefined" && (PIXI.ColorMatrixFilter || (PIXI.filters && PIXI.filters.ColorMatrixFilter));
      if (!F) return;
      whiteFilter = new F();
      whiteFilter.matrix = [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0];
    }
    r.filters = [whiteFilter];
  }

  function toast(S, text, time) {
    S.toasts = [{ text, t: time || C.ui.toastTime }];
  }
  function bark(S, who, text, time) {
    if (!text) return;
    S.barks = S.barks.filter((b) => b.who !== who);
    S.barks.push({ who, text, t: time || C.ui.barkTime });
  }

  // ------------------------------------------------------------------ main frame
  // Last line of defence at a showcase: an engine error never freezes the screen.
  // The scene stops, the error is logged, and R restarts the area (Esc returns to the title).
  function frame(rs) {
    if (!rs.__hmCrashed) {
      try {
        return frameInner(rs);
      } catch (err) {
        rs.__hmCrashed = err || true;
        console.error("[Hollow Mask] engine error:", err);
      }
    }
    try {
      crashScreen(rs);
    } catch (e) {
      /* nothing left to do */
    }
  }
  function crashScreen(rs) {
    const G = gameOf(rs);
    let t = rs.__hmCrashTxt;
    if (!t) {
      t = rs.__hmCrashTxt = make(rs, "Txt", "HUD", 99999);
      t.setCharacterSize(18);
      t.setColor("255;225;205");
      t.setOutlineEnabled(true);
      t.setWrapping(true);
      t.setWrappingWidth(640);
      t.setTextAlignment("center");
      t.setText("Something went wrong.\nPress R to restart this area, or Esc for the title.");
      t.setX(VW / 2 - 320);
      t.setY(VH / 2 - 24);
      rs.getLayer("HUD").setCameraX(VW / 2);
      rs.getLayer("HUD").setCameraY(VH / 2);
    }
    if (rs.__hmCrashSent) return;
    const target = input().isKeyPressed(rs, "r") ? rs.getName() : input().isKeyPressed(rs, "Escape") ? "Title" : null;
    if (!target) return;
    rs.__hmCrashSent = true;
    if (G.run) G.run = target === "Title" ? R.freshRun(C, "Title") : R.restoreCheckpoint(G.run, C);
    rs.requestChange(gdjs.SceneChangeRequest.REPLACE_SCENE, target);
  }

  // Gamepad (standard mapping): buttons and the left stick press the keyboard keys the game already reads,
  // so every menu and prompt works unchanged.
  // A strike/confirm  B step  X mask power  Y interact  LB/RB/RT masks 1/2/3  View inventory  Menu pause
  const PAD_KEYS = { 0: ["Space", "Return"], 1: ["LShift"], 2: ["f"], 3: ["e"], 4: ["Num1"], 5: ["Num2"], 7: ["Num3"], 8: ["Tab"], 9: ["Escape"], 12: ["Up"], 13: ["Down"], 14: ["Left"], 15: ["Right"] };
  function pollPad(rs, G) {
    const im = rs.getGame().getInputManager();
    let pad = null;
    try {
      const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) if (p && p.connected) pad = pad || p;
    } catch (e) {
      pad = null; // gamepads blocked by the browser
    }
    const want = {};
    if (pad) {
      for (const b in PAD_KEYS) if (pad.buttons[b] && pad.buttons[b].pressed) for (const k of PAD_KEYS[b]) want[k] = true;
      const ax = pad.axes[0] || 0;
      const ay = pad.axes[1] || 0;
      if (ax < -0.35) want.Left = true;
      if (ax > 0.35) want.Right = true;
      if (ay < -0.35) want.Up = true;
      if (ay > 0.35) want.Down = true;
    }
    const held = G.padHeld || (G.padHeld = {});
    const code = (k) => input().keysNameToCode[k];
    for (const k in held) {
      if (!want[k]) {
        im.onKeyReleased(code(k), 0);
        delete held[k];
      }
    }
    for (const k in want) {
      if (!held[k]) {
        im.onKeyPressed(code(k), 0);
        held[k] = true;
      }
    }
  }

  function frameInner(rs) {
    const G = gameOf(rs);
    pollPad(rs, G);
    G.frames = (G.frames || 0) + 1;
    if (C.debugAllowed && globalThis.__hmDebug) globalThis.__hmDebug.game = rs.getGame();
    if (rs.getName() === "Title") return titleFrame(rs, G);
    if (!rs.__hm) rs.__hm = bootMap(rs, G);
    const S = rs.__hm;
    const dt = Math.min(rs.getElapsedTime() / 1000, 0.05);
    S.t += dt;
    S.click = clickEdge(rs, S);
    uiBegin(S);
    debugKeys(S, G);
    const frozen = S.hitstop > 0; // hit-stop: input still buffers, the world waits
    S.hitstop = Math.max(0, (S.hitstop || 0) - dt);
    if (G.run && !S.sc.cinematic) G.run.time = (G.run.time || 0) + dt;
    kioskIdle(S, G, dt);

    if (S.trans) {
      S.trans.t += dt;
      if (S.trans.t >= S.trans.dur && !S.trans.sent) {
        S.trans.sent = true;
        rs.requestChange(gdjs.SceneChangeRequest.REPLACE_SCENE, S.trans.target);
      }
    } else {
      const hook = SCENES[S.name];
      if (hook && hook.pre) hook.pre(S, G);
      runScript(S, dt);
      if (S.overlay) overlayInput(S, G, dt);
      else if (!S.cine) playInput(S, G, frozen ? 0 : dt);
    }
    const worldOn = (!S.overlay || S.overlay === "dead") && !frozen;
    if (worldOn) worldStep(S, G, dt);
    renderWorld(S, G, frozen ? 0 : dt);
    camera(S, dt);
    drawUI(S, G, dt);
    uiEnd(S);
    publish(S, G);
    keysFrameEnd(rs);
  }

  // Showcase booth (?kiosk=1): an abandoned run fades back to the title.
  const KIOSK = typeof location !== "undefined" && /[?&]kiosk=1/.test(location.search || "");
  function kioskIdle(S, G, dt) {
    if (!KIOSK || S.trans) return;
    const rs = S.rs;
    const mx = input().getCursorX(rs, "", 0);
    const my = input().getCursorY(rs, "", 0);
    const active = input().anyKeyPressed(rs) || input().isMouseButtonPressed(rs, "Left") || mx !== G.idleMx || my !== G.idleMy;
    G.idleMx = mx;
    G.idleMy = my;
    G.idle = active ? 0 : (G.idle || 0) + dt;
    if (G.idle > C.kiosk.idleReset) {
      G.idle = 0;
      replayOrTitle(S, G, false);
    }
  }

  function playInput(S, G, dt) {
    const rs = S.rs;
    const P = S.player;
    const run = G.run;
    if (P.dead) return;
    if (just(rs, "Escape")) {
      S.overlay = "pause";
      S.pauseSel = 0;
      sfx(rs, "ui", 50);
      return;
    }
    if (just(rs, "Tab")) {
      S.overlay = "inventory";
      S.inv = S.inv || { tab: 0, sel: [0, 0, 0] };
      sfx(rs, "ui", 50);
      return;
    }
    for (const id of R.MASK_IDS) {
      const k = T.masks[id].key;
      if (just(rs, "Num" + k, "Numpad" + k)) equipKey(S, G, id);
    }
    // movement (frame-rate independent)
    let mx = (held(rs, "d", "Right") ? 1 : 0) - (held(rs, "a", "Left") ? 1 : 0);
    let my = (held(rs, "s", "Down") ? 1 : 0) - (held(rs, "w", "Up") ? 1 : 0);
    if (mx && my) {
      mx *= Math.SQRT1_2;
      my *= Math.SQRT1_2;
    }
    if (dt > 0) P.moving = false; // dt is 0 during hit-stop: keep the pose, buffer the input
    if (just(rs, "LShift", "RShift")) tryStep(S, G, mx, my);
    if (dt > 0 && !P.dash && !P.step && P.castT <= 0 && P.attackT <= 0 && (mx || my)) {
      let sp = C.player.speed;
      if (run.equipped === "hahoe") sp *= C.masks.hahoe.speedBonus;
      if (P.knockT > 0) sp *= 0.4;
      moveActor(S, P, mx * sp * dt, my * sp * dt, false);
      setFace(P, mx, my);
      P.moving = true;
      P.walked = (P.walked || 0) + sp * dt;
      P.stepT = (P.stepT || 0) - dt;
      if (P.stepT <= 0) {
        P.stepT = 0.34;
        sfx(rs, "step", C.audio.step, rand(0.9, 1.1));
        vfx(S, "dust", P.x - mx * 6, P.y, { life: 0.3, s: 0.55, a: 120 });
      }
    }
    // attacks
    if (S.click || just(rs, "Space")) {
      let dx = P.fx;
      let dy = P.fy;
      if (S.click) {
        const cx = input().getCursorX(rs, "", 0) - P.x;
        const cy = input().getCursorY(rs, "", 0) - bodyY(P);
        if (Math.hypot(cx, cy) > 4) {
          dx = cx;
          dy = cy;
        }
      }
      P.atkBuf = C.feel.attackBuffer; // a press slightly early still lands when the cooldown ends
      P.atkDir = [dx, dy];
    }
    if (P.atkBuf > 0 && P.attackCd <= 0 && !P.dash && !P.step && P.castT <= 0) {
      P.atkBuf = 0;
      playerAttack(S, G, P.atkDir[0], P.atkDir[1]);
    }
    if (just(rs, "f")) useAbility(S, G, mx, my);
    if (just(rs, "e")) interact(S, G);
  }

  // Where the character is looking: the held movement keys, else the way the sprite faces. Never the cursor.
  function lookDir(P, mx, my) {
    if (mx || my) {
      const l = len(mx, my);
      return [mx / l, my / l];
    }
    return P.dir === "side" ? [P.flip ? -1 : 1, 0] : [0, P.dir === "up" ? -1 : 1];
  }

  // Shift dodge step: short, brief invulnerability, cannot cross water, never a mask use.
  function tryStep(S, G, mx, my) {
    const P = S.player;
    if (P.dead || P.dash || P.step || P.castT > 0 || (P.stepCd || 0) > 0) return false;
    const [dx, dy] = lookDir(P, mx, my);
    setFace(P, dx, dy);
    P.step = { dx, dy, left: C.step.distance, ghostAt: 0 };
    P.stepCd = C.step.cd;
    P.attackT = 0;
    sfx(S.rs, "dash", 40, 1.3);
    vfx(S, "dust", P.x, P.y, { life: 0.26, s: 0.8 });
    G.run.tutorial.step = true;
    return true;
  }

  function equipKey(S, G, id) {
    const res = R.toggleEquip(G.run, id);
    if (!res.ok) {
      toast(S, "You have not found the " + T.masks[id].name + ".");
      return;
    }
    sfx(S.rs, "ui", 55);
    toast(S, res.equipped ? T.masks[id].name + " worn.  F: " + T.masks[id].ability : T.masks[id].name + " removed.");
  }

  // ------------------------------------------------------------------ player combat
  function playerAttack(S, G, dx, dy) {
    const P = S.player;
    const l = len(dx, dy);
    dx /= l;
    dy /= l;
    setFace(P, dx, dy);
    P.attackCd = C.player.attackCd;
    P.attackT = C.player.attackLock;
    // two-strike rhythm: a quick second press is a heavier follow-up, then the chain resets
    const follow = P.chainT > 0 && P.chain === 1;
    P.chain = follow ? 0 : 1;
    P.chainT = follow ? 0 : C.player.chainWindow;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const tier = G.run.memoryTier;
    vfx(S, "slash", P.x + dx * 14, bodyY(P) + dy * 14, { angle: follow ? angle + 180 : angle, life: 0.18, s: follow ? 1.3 : 1, sy: follow ? -1.3 : 1, color: tier >= 2 ? "230;190;190" : "255;255;255" });
    sfx(S.rs, "swing", follow ? 55 : 45, follow ? rand(0.8, 0.88) : rand(0.95, 1.08));
    const hx = P.x + dx * C.player.attackReach;
    const hy = bodyY(P) + dy * C.player.attackReach;
    for (const f of S.foes) {
      if (f.dead) continue;
      if (Math.hypot(f.x - hx, bodyY(f) - hy) <= C.player.attackRadius + f.radius) {
        damageFoe(S, G, f, follow ? C.player.chainDamage : C.player.attackDamage, { fx: P.x, fy: bodyY(P), dx, dy, heavy: follow });
      }
    }
  }

  function useAbility(S, G, mx, my) {
    const P = S.player;
    const run = G.run;
    const check = R.canActivate(run, { mode: S.overlay || S.cine ? "blocked" : "play", cooldown: P.abilityCd, busy: P.dead || !!P.dash || P.castT > 0 });
    if (!check.ok) {
      if (check.reason === "no_mask") toast(S, R.MASK_IDS.some((m) => run.masks[m]) ? "No mask worn. Press 1, 2 or 3." : T.ui.noMask);
      return false;
    }
    const id = run.equipped;
    const rs = S.rs;
    const [dx, dy] = lookDir(P, mx, my);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (id === "hahoe") {
      if (!boxFree(S, P.x + dx * 8, P.y + dy * 8, 8, true)) return false; // facing a wall: cannot activate
      setFace(P, dx, dy);
      P.dash = { dx, dy, left: C.masks.hahoe.dashDistance, hit: [], ghostAt: 0, safeX: P.x, safeY: P.y };
      P.invuln = Math.max(P.invuln, 0.3);
      sfx(rs, "dash", 75);
      vfx(S, "streak", P.x, bodyY(P), { angle, sx: 1.9, life: 0.28 });
      vfx(S, "dust", P.x, P.y, { life: 0.24 });
    } else if (id === "hannya") {
      setFace(P, dx, dy);
      P.castT = C.masks.hannya.windup;
      P.castKind = "hannya";
    } else if (id === "chhau") {
      setFace(P, dx, dy);
      P.castT = 0.16;
      P.castKind = "chhau";
      sfx(rs, "pierce", 80);
      vfx(S, "pierce", P.x + dx * 6, bodyY(P) + dy * 6, { angle, life: 0.22 });
      const cfg = C.masks.chhau;
      for (const f of S.foes) {
        if (f.dead) continue;
        const rx = f.x - P.x;
        const ry = bodyY(f) - bodyY(P);
        const along = rx * dx + ry * dy;
        const across = Math.abs(rx * -dy + ry * dx);
        if (along > -6 && along < cfg.length && across < cfg.width / 2 + f.radius) damageFoe(S, G, f, cfg.damage, { fx: P.x, fy: bodyY(P), dx, dy, pierce: true });
      }
    }
    P.abilityCd = C.masks[id].cd;
    const res = R.recordMaskUse(run, C);
    onMaskUsed(S, G, res);
    return true;
  }

  function onMaskUsed(S, G, res) {
    S.keepPulse = res.crossed ? 1.6 : 1; // the HUD keepsake reacts to every use
    if (res.crossed) {
      bark(S, "player", T.tierCue[res.tier], 3.4);
      S.player.clutchT = 1.4;
      sfx(S.rs, "loss", 80);
      sfx(S.rs, "memory", 70);
      S.duckT = 1.4;
      S.glitchT = reduced(G) ? 0 : 0.6;
      setTimeout0(S, 1.6, () => toast(S, "Our Picture has changed.  (Tab)"));
    } else if (res.tier >= 1) {
      S.duckT = 0.5;
      sfx(S.rs, "memory", 30);
      if (!reduced(G) && res.tier >= 2) S.glitchT = 0.18;
    }
  }
  function setTimeout0(S, delay, fn) {
    (S.timers = S.timers || []).push({ t: delay, fn });
  }

  function stepPlayer(S, G, dt) {
    const P = S.player;
    P.attackCd = Math.max(0, P.attackCd - dt);
    P.attackT = Math.max(0, (P.attackT || 0) - dt);
    P.abilityCd = Math.max(0, P.abilityCd - dt);
    P.invuln = Math.max(0, P.invuln - dt);
    P.hurtT = Math.max(0, (P.hurtT || 0) - dt);
    P.knockT = Math.max(0, (P.knockT || 0) - dt);
    P.clutchT = Math.max(0, (P.clutchT || 0) - dt);
    P.atkBuf = Math.max(0, (P.atkBuf || 0) - dt);
    P.chainT = Math.max(0, (P.chainT || 0) - dt);
    P.stepCd = Math.max(0, (P.stepCd || 0) - dt);
    if (P.step) {
      const St = P.step;
      const mv = Math.min(St.left, C.step.speed * dt);
      St.left -= mv;
      const ox = P.x;
      const oy = P.y;
      moveActor(S, P, St.dx * mv, St.dy * mv, false);
      if (mv > 0 && Math.hypot(P.x - ox, P.y - oy) < mv * 0.3) St.left = 0; // ran into a wall or water
      St.ghostAt += mv;
      if (St.ghostAt > 26) {
        St.ghostAt = 0;
        ghost(S, P);
      }
      if (St.left <= 0) P.step = null;
    }
    // memory acting: the longer he stands still, the more often his hand drifts to his head
    const tier = G.run.memoryTier;
    const still = !P.moving && !P.dash && !P.step && P.attackT <= 0 && P.castT <= 0 && !S.cine && !S.overlay;
    P.idleT = still ? (P.idleT || 0) + dt : 0;
    if (tier >= 1 && P.idleT > [99, 9, 6, 4][tier]) {
      P.idleT = 0;
      P.clutchT = 1.2;
      if (tier >= 2) sfx(S.rs, "memory", 18);
    }
    if (P.castT > 0) {
      P.castT -= dt;
      if (P.castT <= 0 && P.castKind === "hannya") {
        const cfg = C.masks.hannya;
        sfx(S.rs, "slash", 85);
        vfx(S, "rage", P.x, bodyY(P), { life: 0.3, s: cfg.radius / 100 });
        for (const f of S.foes) if (!f.dead && distE(P, f) < cfg.radius + f.radius) damageFoe(S, G, f, cfg.damage, { fx: P.x, fy: bodyY(P), dx: f.x - P.x, dy: bodyY(f) - bodyY(P) });
        S.shake = Math.max(S.shake, reduced(G) ? 0 : 4);
      }
    } else P.castT = 0;
    if (P.dash) {
      const D = P.dash;
      let step = Math.min(D.left, C.masks.hahoe.dashSpeed * dt);
      D.left -= step;
      while (step > 0) {
        const s = Math.min(6, step);
        step -= s;
        const nx = P.x + D.dx * s;
        const ny = P.y + D.dy * s;
        if (!boxFree(S, nx, ny, 8, true)) {
          D.left = 0;
          break;
        }
        P.x = nx;
        P.y = ny;
        if (boxFree(S, P.x, P.y, 8, false)) {
          D.safeX = P.x;
          D.safeY = P.y;
        }
        D.ghostAt += s;
        if (D.ghostAt > 30) {
          D.ghostAt = 0;
          ghost(S, P);
        }
        for (const f of S.foes) {
          if (f.dead || D.hit.indexOf(f) >= 0) continue;
          if (distE(P, f) < f.radius + 14) {
            D.hit.push(f);
            damageFoe(S, G, f, C.masks.hahoe.damage, { fx: P.x, fy: bodyY(P), dx: D.dx, dy: D.dy });
          }
        }
      }
      if (D.left <= 0) {
        if (!boxFree(S, P.x, P.y, 8, false)) {
          P.x = D.safeX; // never end a dash standing in water
          P.y = D.safeY;
        }
        P.dash = null;
      }
    }
  }

  function hurtPlayer(S, G, dmg, fromX, fromY) {
    const P = S.player;
    if (P.dead || P.invuln > 0 || P.dash || P.step || G.debug.god || S.cine) return false;
    if (G.run.equipped === "chhau") dmg *= C.masks.chhau.damageTaken;
    G.run.hp = Math.max(0, G.run.hp - dmg);
    P.invuln = C.player.iframes;
    P.hurtT = 0.35;
    P.knockT = 0.15;
    sfx(S.rs, "hurt", 75);
    const dx = P.x - fromX;
    const dy = bodyY(P) - fromY;
    const l = len(dx, dy);
    moveActor(S, P, (dx / l) * C.player.knockback, (dy / l) * C.player.knockback, false);
    S.shake = Math.max(S.shake, reduced(G) ? 0 : 5);
    S.flashT = reduced(G) ? 0 : 0.12;
    hitStop(S, C.feel.hitstopHurt);
    if (!G.run.tutorial.hp && S.name === "Prologue") {
      G.run.tutorial.hp = true;
      S.tutHpT = 5;
    }
    if (G.run.hp <= 0) {
      P.dead = true;
      P.deadT = 0;
      P.dash = null;
      sfx(S.rs, "loss", 60);
    }
    return true;
  }

  function facing(f, x, y) {
    const dx = x - f.x;
    const dy = y - bodyY(f);
    const l = len(dx, dy);
    return (dx / l) * f.fx + (dy / l) * f.fy > 0.2;
  }

  function damageFoe(S, G, f, dmg, hit) {
    if (f.dead || f.state === "transform" || f.state === "dormant") return false;
    if (!f.active) activate(S, f);
    if (f.cfg.guard && !hit.pierce && f.state !== "recover" && f.state !== "stun" && facing(f, hit.fx, hit.fy)) {
      vfx(S, "guard", f.x - f.fx * -8, bodyY(f), { life: 0.18 });
      sfx(S.rs, "guard", 60);
      hitStop(S, C.feel.hitstopGuard);
      sparks(S, f.x + f.fx * 10, bodyY(f), -hit.dx, -hit.dy, 2);
      if (!G.run.tutorial.guard) {
        G.run.tutorial.guard = true;
        S.tutGuardT = 5;
      }
      return false;
    }
    f.hp -= dmg;
    f.flash = 0.12;
    f.whiteT = 0.07;
    S.flags.landedHit = true;
    sfx(S.rs, "hit", 60, rand(0.9, 1.1));
    vfx(S, "spark", f.x, bodyY(f), { life: 0.16 });
    sparks(S, f.x, bodyY(f), hit.dx, hit.dy, 3);
    hitStop(S, f.cfg.boss || hit.pierce || hit.heavy ? C.feel.hitstopHeavy : C.feel.hitstop);
    kick(S, G, hit.dx, hit.dy, C.feel.kick);
    if (!f.cfg.boss) {
      const l = len(hit.dx, hit.dy);
      const kn = f.cfg.knock * (hit.heavy ? C.player.chainKnock : 1);
      moveActor(S, f, (hit.dx / l) * kn, (hit.dy / l) * kn, false);
      if (f.state !== "active" && f.cfg.stun) {
        f.state = "stun";
        f.t = f.cfg.stun;
      }
    }
    if (f.kind === "chhau" && f.phase === 1 && f.hp > 0 && f.hp <= f.maxHp * f.cfg.phaseAt) {
      f.phase = 2;
      f.state = "transform";
      f.t = f.cfg.transform;
      f.hp = Math.ceil(f.maxHp * f.cfg.phaseAt);
      sfx(S.rs, "phase", 85);
      vfx(S, "burst", f.x, bodyY(f), { life: 0.5, s: 1.2 });
      bark(S, f, T.barks.chhau_phase, 3.6);
      S.shake = reduced(G) ? 0 : 6;
    }
    if (f.cfg.summonAt && f.hp > 0) {
      for (let i = 0; i < f.cfg.summonAt.length; i++) {
        if (f.summoned <= i && f.hp <= f.maxHp * f.cfg.summonAt[i]) {
          f.summoned = i + 1;
          summon(S, f);
          if (f.kind === "hannya") bark(S, f, T.barks.hannya_summon, 3.2);
        }
      }
    }
    if (f.kind === "leader") {
      if (!f.halfBark && f.hp <= f.maxHp / 2) {
        f.halfBark = true;
        bark(S, f, T.barks.leader_half, 3.6);
      }
    }
    if (f.hp <= 0) killFoe(S, G, f);
    return true;
  }

  function killFoe(S, G, f) {
    f.dead = true;
    f.hp = 0;
    f.state = "dead";
    f.deadT = 0;
    hideTele(f);
    sfx(S.rs, "defeat", 65);
    hitStop(S, C.feel.hitstopKill);
    for (let i = 0; i < 5; i++) vfx(S, "dust", f.x, f.y - 4, { life: 0.4, s: rand(0.7, 1.1), vx: rand(-90, 90), vy: rand(-50, 20) });
    if (f.cfg.boss) onBossDefeated(S, G, f);
  }

  function summon(S, f) {
    for (const side of [-1, 1]) {
      const x = f.x + side * 70;
      const y = f.y + 30;
      const o = make(S.rs, "Follower", "", Math.round(y));
      if (!o) continue;
      o.setX(x);
      o.setY(y);
      if (!boxFree(S, x, y, 8, false)) {
        o.setX(f.x);
        o.setY(f.y + 20);
      }
      const m = foe(S, o, "follower");
      m.active = true;
      m.cool = 0.8;
      S.foes.push(m);
      vfx(S, "smoke", m.x, m.y, { life: 0.5 });
    }
    sfx(S.rs, "warn", 60);
  }

  function activate(S, f) {
    if (f.active || f.state === "dormant") return;
    f.active = true;
    if (f.cfg.boss) {
      S.bossEngaged = f;
      if (!S.bossMusic) {
        S.bossMusic = true;
        S.bossTrack = B.sounds["mus_boss_" + f.kind] ? "mus_boss_" + f.kind : "mus_boss"; // each guardian has its own culture's music
        music(S.rs, S.bossTrack, 0, C.audio.music);
      }
      const intro = { hahoe: T.barks.hahoe_intro, hannya: T.barks.hannya_intro, chhau: T.barks.chhau_intro }[f.kind];
      if (intro) bark(S, f, intro, 3.2);
    }
  }

  // ------------------------------------------------------------------ enemy AI
  function teleObj(S, f) {
    if (!f.tele) f.tele = make(S.rs, "Telegraph", "", -70000);
    return f.tele;
  }
  function hideTele(f) {
    if (f.tele) f.tele.hide(true);
    if (f.excl) f.excl.hide(true);
  }

  function chooseAttack(f, d) {
    const near = f.attacks.filter((a) => (a.near || !a.far) && d < (a.range || a.radius || 60) + 26);
    const far = f.attacks.filter((a) => a.far && d >= 90 && d < 330);
    let pool = near.length ? near : far;
    if (!f.cfg.boss) pool = f.attacks.filter((a) => d < a.range + 4);
    if (!pool.length) return null;
    if (pool.length > 1 && f.last) pool = pool.filter((a) => a !== f.last);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function stepFoe(S, G, f, dt) {
    if (f.dead) {
      f.deadT += dt;
      if (f.deadT > 0.7 && !f.smoked) {
        f.smoked = true;
        vfx(S, "smoke", f.x, f.y, { life: 0.5 });
      }
      f.alpha = Math.max(0, 255 - Math.max(0, f.deadT - 0.7) * 320);
      return;
    }
    const P = S.player;
    f.flash = Math.max(0, f.flash - dt);
    const dx = P.x - f.x;
    const dy = bodyY(P) - bodyY(f);
    const d = Math.hypot(dx, dy);
    if (f.state === "dormant") return;
    if (!f.active) {
      f.moving = false;
      if (d < f.cfg.aggro && !P.dead) activate(S, f);
      return;
    }
    if (P.dead) {
      f.moving = false;
      if (f.state !== "idle") {
        f.state = "idle";
        hideTele(f);
      }
      return;
    }
    const A = f.atk;
    switch (f.state) {
      case "transform":
        f.t -= dt;
        f.moving = false;
        if (f.t <= 0) {
          f.state = "chase";
          f.attacks = f.cfg.phase2.attacks;
          f.speed = f.cfg.phase2.speed;
          f.cool = 0.4;
        }
        return;
      case "stun":
        f.t -= dt;
        f.moving = false;
        hideTele(f);
        if (f.t <= 0) f.state = "chase";
        return;
      case "windup": {
        f.t -= dt;
        f.moving = false;
        if (A.kind !== "ring" && f.t > A.windup * 0.4) {
          f.aimX = dx;
          f.aimY = dy;
          setFace(f, dx, dy);
        }
        showTelegraph(S, f, A);
        if (f.t <= 0) {
          f.state = "active";
          f.t = A.kind === "dash" ? A.dist / A.speed : A.kind === "combo" ? A.active + A.gap * (A.hits - 1) : A.active;
          f.didHit = false;
          f.hits = 0;
          f.combo = 0;
          hideTele(f);
          sfx(S.rs, "swing", 55, 0.8);
          resolveStrike(S, G, f, A, true);
        }
        return;
      }
      case "active":
        f.t -= dt;
        resolveStrike(S, G, f, A, false, dt);
        if (f.t <= 0) {
          f.state = "recover";
          f.t = A.recover;
          f.moving = false;
        }
        return;
      case "recover":
        f.t -= dt;
        f.moving = false;
        if (f.t <= 0) {
          f.state = "chase";
          f.cool = f.cfg.boss ? rand(0.35, 0.9) : rand(0.3, 0.6);
        }
        return;
      default: {
        f.state = "chase";
        setFace(f, dx, dy);
        f.cool -= dt;
        const keep = f.cfg.boss ? 46 : 26;
        f.moving = false;
        if (d > keep) {
          const before = { x: f.x, y: f.y };
          moveActor(S, f, (dx / d) * f.speed * dt, (dy / d) * f.speed * dt, false);
          f.moving = Math.abs(f.x - before.x) + Math.abs(f.y - before.y) > 0.01;
        }
        if (f.cool <= 0) {
          const a = chooseAttack(f, d);
          if (a) {
            f.atk = a;
            f.last = a;
            f.state = "windup";
            f.t = a.windup;
            f.aimX = dx;
            f.aimY = dy;
            if (a.at === "player") {
              f.ringX = P.x;
              f.ringY = P.y;
            } else {
              f.ringX = f.x;
              f.ringY = f.y;
            }
            if (a.tele) sfx(S.rs, "warn", 55);
          }
        }
      }
    }
  }

  function showTelegraph(S, f, A) {
    const u = 1 - f.t / A.windup;
    if (!f.excl) f.excl = make(S.rs, "Exclaim", "", 60000);
    if (f.excl) {
      f.excl.hide(false);
      f.excl.setX(f.x);
      f.excl.setY(f.y - (f.cfg.boss ? 84 : 58) - Math.sin(S.t * 18) * 2);
      f.excl.setZOrder(60000);
    }
    if (!A.tele) return;
    const tl = teleObj(S, f);
    if (!tl) return;
    tl.hide(false);
    tl.setOpacity(Math.round(110 + 120 * u));
    const ang = (Math.atan2(f.aimY, f.aimX) * 180) / Math.PI;
    if (A.tele === "ring") {
      tl.setAnimationName("ring");
      tl.setX(f.ringX);
      tl.setY(f.ringY - 4);
      tl.setScale(A.radius / 62);
      tl.setAngle(0);
    } else if (A.tele === "arc") {
      tl.setAnimationName("arc");
      tl.setX(f.x);
      tl.setY(bodyY(f) + 10);
      tl.setScale(A.radius / 124);
      tl.setAngle(ang);
    } else if (A.tele === "line") {
      tl.setAnimationName("line");
      tl.setX(f.x);
      tl.setY(f.y - 8);
      tl.setScaleX(A.dist / 64);
      tl.setScaleY(1.2);
      tl.setAngle(ang);
    }
  }

  function resolveStrike(S, G, f, A, first, dt) {
    const P = S.player;
    const l = len(f.aimX, f.aimY);
    const ax = f.aimX / l;
    const ay = f.aimY / l;
    const ang = (Math.atan2(ay, ax) * 180) / Math.PI;
    const toP = () => {
      const dx = P.x - f.x;
      const dy = bodyY(P) - bodyY(f);
      const d = len(dx, dy);
      return { d, dot: (dx / d) * ax + (dy / d) * ay };
    };
    if (A.kind === "melee" || A.kind === "combo") {
      if (A.kind === "combo" && !first) {
        f.combo += dt;
        if (f.combo < A.gap || f.hits >= A.hits) return;
        f.combo = 0;
      } else if (!first) return;
      f.hits += 1;
      vfx(S, "slash", f.x + ax * 16, bodyY(f) + ay * 16, { angle: ang, life: 0.18, s: f.cfg.boss ? 1.4 : 1, color: "255;150;140" });
      const t = toP();
      if (t.d < A.range + P.radius && t.dot > 0.3) hurtPlayer(S, G, A.damage, f.x, bodyY(f));
    } else if (A.kind === "lunge" || A.kind === "dash") {
      const sp = A.kind === "dash" ? A.speed : A.lungeSpeed;
      const blocked = moveActor(S, f, ax * sp * (dt || 0.016), ay * sp * (dt || 0.016), false);
      f.moving = true;
      if (A.kind === "dash" && Math.random() < 0.5) ghostFoe(S, f);
      if (!f.didHit && distE(f, P) < f.radius + P.radius + 8) {
        f.didHit = hurtPlayer(S, G, A.damage, f.x, bodyY(f)) || f.didHit;
      }
      if (blocked && A.kind === "dash") f.t = 0;
    } else if (first && (A.kind === "sweep" || A.kind === "ring" || A.kind === "slam")) {
      if (A.kind === "sweep") {
        vfx(S, "rage", f.x, bodyY(f), { life: 0.26, s: A.radius / 100, color: "255;120;100" });
        const t = toP();
        if (t.d < A.radius + P.radius && t.dot >= -0.05) hurtPlayer(S, G, A.damage, f.x, bodyY(f));
      } else {
        vfx(S, "burst", f.ringX, f.ringY - 6, { life: 0.3, s: A.radius / 70, color: "255;140;110" });
        if (Math.hypot(P.x - f.ringX, P.y - f.ringY) < A.radius + P.radius - 4) hurtPlayer(S, G, A.damage, f.ringX, f.ringY);
        S.shake = Math.max(S.shake, reduced(G) ? 0 : 4);
      }
    }
  }
  function ghostFoe(S, f) {
    vfx(S, "dust", f.x, f.y, { life: 0.24 });
  }

  function separate(S) {
    const list = S.foes.filter((f) => !f.dead);
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.radius + b.radius + 4;
        if (d > 0 && d < min) {
          const push = (min - d) / 2;
          moveActor(S, a, (-dx / d) * push, (-dy / d) * push, false);
          moveActor(S, b, (dx / d) * push, (dy / d) * push, false);
        }
      }
  }

  // ------------------------------------------------------------------ world step
  function worldStep(S, G, dt) {
    const P = S.player;
    if (S.timers) {
      for (const tm of S.timers) {
        tm.t -= dt;
        if (tm.t <= 0 && !tm.done) {
          tm.done = true;
          tm.fn();
        }
      }
      S.timers = S.timers.filter((tm) => !tm.done);
    }
    stepPlayer(S, G, dt);
    if (P.dead) {
      P.deadT += dt;
      if (P.deadT > 1.3 && S.overlay !== "dead") S.overlay = "dead";
    }
    if (!S.cine || S.foesInCine) {
      for (const f of S.foes) stepFoe(S, G, f, dt);
      separate(S);
    }
    for (const n of S.npcs) stepGoal(S, n, dt);
    if (S.cine) stepGoal(S, P, dt);
    // triggers
    for (const tr of S.triggers) {
      const inside = P.x >= tr.x * TILE && P.x < (tr.x + tr.w) * TILE && P.y >= tr.y * TILE && P.y < (tr.y + tr.h) * TILE;
      if (inside && !S.fired[tr.id]) {
        S.fired[tr.id] = true;
        const hook = SCENES[S.name];
        if (hook && hook.trigger) hook.trigger(S, G, tr.id);
      }
    }
    const hook = SCENES[S.name];
    if (hook && hook.update) hook.update(S, G, dt);
    memoryFragments(S, G, dt);
    // timers for UI feedback
    S.toasts.forEach((t) => (t.t -= dt));
    S.toasts = S.toasts.filter((t) => t.t > 0);
    S.barks.forEach((b) => (b.t -= dt));
    S.barks = S.barks.filter((b) => b.t > 0);
    S.duckT = Math.max(0, S.duckT - dt);
    S.glitchT = Math.max(0, S.glitchT - dt);
    S.flashT = Math.max(0, S.flashT - dt);
    S.tutHpT = Math.max(0, (S.tutHpT || 0) - dt);
    S.tutGuardT = Math.max(0, (S.tutGuardT || 0) - dt);
    S.tutMaskT = Math.max(0, (S.tutMaskT || 0) - dt);
    S.banner = Math.max(0, S.banner - dt);
    if (S.pickup) S.pickup.bob += dt;
  }

  function stepGoal(S, e, dt) {
    if (!e.goal) {
      e.moving = false;
      return;
    }
    const dx = e.goal.x - e.x;
    const dy = e.goal.y - e.y;
    const d = Math.hypot(dx, dy);
    const sp = e.goal.speed || 70;
    if (d < 2) {
      e.x = e.goal.x;
      e.y = e.goal.y;
      e.goal = null;
      e.moving = false;
      if (e.faceAfter) setFace(e, e.faceAfter[0], e.faceAfter[1]);
      return;
    }
    const st = Math.min(d, sp * dt);
    e.x += (dx / d) * st;
    e.y += (dy / d) * st;
    setFace(e, dx, dy);
    e.moving = true;
  }

  function memoryFragments(S, G, dt) {
    if (S.cine || S.overlay || G.run.memoryTier < 2 || S.bossEngaged) return;
    S.fragT = (S.fragT == null ? C.memory.fragmentEvery * 0.5 : S.fragT) - dt;
    if (S.fragT > 0) return;
    S.fragT = C.memory.fragmentEvery;
    const P = S.player;
    if (!S.fragment) {
      const o = make(S.rs, "Sister", "", 0);
      if (!o) return;
      S.fragment = { o, t: 0 };
    }
    const ang = Math.random() * Math.PI * 2;
    S.fragment.x = P.x + Math.cos(ang) * 110;
    S.fragment.y = P.y + Math.sin(ang) * 70;
    S.fragment.t = 2.4;
    sfx(S.rs, "memory", 25);
  }

  // ------------------------------------------------------------------ interactions
  function interactables(S, G) {
    const P = S.player;
    const out = [];
    for (const d of S.docs) out.push({ kind: "doc", ref: d, x: d.x, y: d.y, r: 50, label: "Read" });
    for (const s of S.signs) out.push({ kind: "sign", ref: s, x: s.x, y: s.y, r: 44, label: "Read sign" });
    for (const s of S.shrines) out.push({ kind: "shrine", ref: s, x: s.x, y: s.y, r: 48, label: T.ui.shrine });
    if (S.pickup && !S.pickup.taken) out.push({ kind: "pickup", ref: S.pickup, x: S.pickup.x, y: S.pickup.y, r: 44, label: "Examine" });
    for (const p of S.portals) out.push({ kind: "portal", ref: p, x: p.x, y: p.y, r: 46, label: "Enter " + p.label });
    let best = null;
    let bd = 1e9;
    for (const it of out) {
      const d = Math.hypot(it.x - P.x, it.y - P.y);
      if (d < it.r && d < bd) {
        best = it;
        bd = d;
      }
    }
    return best;
  }
  function portalOpen(S, G, p) {
    if (p.requires === "clear") return S.foes.every((f) => f.dead || f.cfg.boss);
    if (p.requires === "boss") return !!S.bossDead && (!S.pickup || S.pickup.taken);
    return true;
  }
  function interact(S, G) {
    const it = interactables(S, G);
    if (!it) return;
    if (it.kind === "doc") {
      S.overlay = "document";
      S.docId = it.ref.id;
      R.readDocument(G.run, it.ref.id);
      sfx(S.rs, "doc", 60);
    } else if (it.kind === "shrine") {
      R.restAtShrine(G.run, C, { scene: S.name, x: it.ref.x, y: it.ref.y });
      saveRun(G);
      toast(S, T.ui.shrineRest, 3.2);
      sfx(S.rs, "memory", 45);
      vfx(S, "burst", it.ref.x, it.ref.y - 30, { life: 0.5, s: 0.6, color: "255;220;160" });
    } else if (it.kind === "sign") {
      toast(S, it.ref.text, 3.6);
      sfx(S.rs, "ui", 40);
    } else if (it.kind === "pickup") {
      S.overlay = "modal";
      S.modal = { mask: it.ref.mask, sel: 0 };
      sfx(S.rs, "discover", 80);
    } else if (it.kind === "portal") {
      if (!portalOpen(S, G, it.ref)) {
        toast(S, it.ref.requires === "clear" ? T.ui.clearFirst : S.bossDead ? T.barks.mask_left : T.ui.sealed);
        return;
      }
      goScene(S, it.ref.target);
    }
  }
  function goScene(S, target, dur) {
    if (S.trans) return;
    S.trans = { t: 0, dur: dur == null ? 0.5 : dur, target };
    sfx(S.rs, "door", 55);
  }

  function onBossDefeated(S, G, f) {
    S.bossDead = true;
    S.bossEngaged = null;
    G.run.bossDefeated[f.kind] = true;
    music(S.rs, S.sc.music, 0, C.audio.ambience);
    if (f.kind === "leader") {
      if (SCENES.Workshop.leaderDown) SCENES.Workshop.leaderDown(S, G, f);
      return;
    }
    if (!R.MASK_IDS.includes(f.kind)) return;
    if (G.run.masks[f.kind]) {
      S.pickup = null;
      return;
    }
    const o = make(S.rs, "Pickup", "", 0);
    const g = make(S.rs, "Glow", S.fxLayer || "", 59000);
    if (o) o.setAnimationName(f.kind);
    if (g) {
      g.setAnimationName("cold");
      g.setBlendMode(1);
      g.setScale(0.7);
    }
    let px = f.x;
    let py = f.y;
    if (!boxFree(S, px, py, 8, false)) {
      px = S.player.x;
      py = S.player.y - 20;
    }
    S.pickup = { o, g, mask: f.kind, x: px, y: py, bob: 0, taken: false };
    sfx(S.rs, "pickup", 70);
    toast(S, "Something fell from the guardian's face.");
  }

  // ------------------------------------------------------------------ overlays (paused world)
  function overlayInput(S, G, dt) {
    const rs = S.rs;
    const ok = () => just(rs, "Return", "NumpadReturn") || S.click;
    if (S.overlay === "dialogue") {
      const D = S.dlg;
      const line = D.lines[D.i];
      D.chars += C.ui.textSpeed * dt;
      if (just(rs, "Return", "NumpadReturn", "Space", "e") || S.click) {
        if (D.chars < line.text.length) D.chars = line.text.length;
        else {
          D.i++;
          D.chars = 0;
          sfx(rs, "ui", 35);
          if (D.i >= D.lines.length) {
            S.dlg = null;
            S.overlay = null;
          }
        }
      }
    } else if (S.overlay === "document") {
      if (just(rs, "e", "Escape", "Return", "Space") || S.click) {
        S.overlay = null;
        sfx(rs, "ui", 40);
        const hook = SCENES[S.name];
        if (hook && hook.docClosed) hook.docClosed(S, G, S.docId);
      }
    } else if (S.overlay === "modal") {
      const M = S.modal;
      if (just(rs, "a", "Left", "d", "Right")) {
        M.sel = 1 - M.sel;
        sfx(rs, "ui", 40);
      }
      if (just(rs, "y")) M.sel = 0;
      if (just(rs, "n")) M.sel = 1;
      let pick = just(rs, "Return", "NumpadReturn", "Space", "y", "n") ? M.sel : -1;
      if (S.click) {
        const c = cursorHud(rs);
        if (inBox(c, 290, 404, 150, 40)) pick = 0;
        else if (inBox(c, 520, 404, 150, 40)) pick = 1;
      }
      if (pick >= 0) {
        R.acquireMask(G.run, M.mask, pick === 0);
        S.pickup.taken = true;
        if (S.pickup.o) S.pickup.o.hide(true);
        if (S.pickup.g) S.pickup.g.hide(true);
        S.overlay = null;
        S.modal = null;
        sfx(rs, "pickup", 80);
        toast(S, pick === 0 ? T.masks[M.mask].name + " worn. It has not cost you anything. Yet." : T.masks[M.mask].name + " kept in your inventory, unworn.");
        S.tutMaskT = 8;
      }
    } else if (S.overlay === "inventory") inventoryInput(S, G);
    else if (S.overlay === "pause") pauseInput(S, G);
    else if (S.overlay === "dead") {
      if (just(rs, "r") || ok()) restartArea(S, G);
    } else if (S.overlay === "card") {
      if (S.card && S.card.t > 0.8 && (ok() || just(rs, "Space"))) S.card.done = true;
      if (S.card) S.card.t += dt;
    } else if (S.overlay === "choice") {
      const Ch = S.choice;
      if (just(rs, "a", "Left", "d", "Right", "w", "Up", "s", "Down")) {
        Ch.sel = 1 - Ch.sel;
        sfx(rs, "ui", 40);
      }
      let pick = just(rs, "Return", "NumpadReturn", "Space") ? Ch.sel : -1;
      if (S.click) {
        const c = cursorHud(rs);
        if (inBox(c, 290, 330, 150, 40)) pick = 0;
        else if (inBox(c, 520, 330, 150, 40)) pick = 1;
      }
      if (pick >= 0) {
        Ch.result = pick;
        S.overlay = null;
        sfx(rs, "ui", 60);
      }
    }
  }

  function inventoryInput(S, G) {
    const rs = S.rs;
    const I = S.inv;
    if (just(rs, "Tab", "Escape")) {
      S.overlay = null;
      sfx(rs, "ui", 40);
      return;
    }
    if (just(rs, "d", "Right")) I.tab = (I.tab + 1) % 3;
    if (just(rs, "a", "Left")) I.tab = (I.tab + 2) % 3;
    if (S.click) {
      const c = cursorHud(rs);
      for (let i = 0; i < 3; i++) if (inBox(c, 84 + i * 190, 48, 180, 34)) I.tab = i;
      if (I.tab === 0) for (let i = 0; i < 3; i++) if (inBox(c, 84, 100 + i * 118, 300, 100)) I.sel[0] = i;
      if (I.tab === 2) {
        const docs = G.run.documentsRead;
        for (let i = 0; i < docs.length; i++) if (inBox(c, 84, 104 + i * 34, 290, 30)) I.sel[2] = i;
      }
    }
    if (I.tab === 1) G.run.tutorial.keepsake = true;
    const count = I.tab === 0 ? 3 : I.tab === 2 ? Math.max(1, G.run.documentsRead.length) : 1;
    if (just(rs, "s", "Down")) I.sel[I.tab] = (I.sel[I.tab] + 1) % count;
    if (just(rs, "w", "Up")) I.sel[I.tab] = (I.sel[I.tab] + count - 1) % count;
    if (I.tab === 0 && just(rs, "Return", "NumpadReturn")) equipKey(S, G, R.MASK_IDS[I.sel[0]]);
    for (const id of R.MASK_IDS) {
      const k = T.masks[id].key;
      if (just(rs, "Num" + k, "Numpad" + k)) {
        I.sel[0] = R.MASK_IDS.indexOf(id);
        equipKey(S, G, id);
      }
    }
  }

  const PAUSE_IDS = ["resume", "restart", "full", "quit"];
  function pauseLabel(S, G, id, i) {
    const label = T.ui.pause[i];
    if (id === "full") return label + ": " + (gdjs.evtTools.window.isFullScreen(S.rs) ? "On" : "Off");
    return label;
  }
  function pauseInput(S, G) {
    const rs = S.rs;
    const n = PAUSE_IDS.length;
    if (just(rs, "Escape")) {
      S.overlay = null;
      return;
    }
    if (just(rs, "s", "Down")) S.pauseSel = (S.pauseSel + 1) % n;
    if (just(rs, "w", "Up")) S.pauseSel = (S.pauseSel + n - 1) % n;
    let pick = just(rs, "Return", "NumpadReturn") ? S.pauseSel : -1;
    if (S.click) {
      const c = cursorHud(rs);
      for (let i = 0; i < n; i++) if (inBox(c, 330, 186 + i * 50, 300, 40)) pick = i;
    }
    if (pick < 0) return;
    const id = PAUSE_IDS[pick];
    if (id === "resume") S.overlay = null;
    else if (id === "restart") restartArea(S, G);
    else if (id === "full") {
      const win = gdjs.evtTools.window;
      win.setFullScreen(rs, !win.isFullScreen(rs), true);
    } else if (id === "quit") {
      S.overlay = null;
      goScene(S, "Title");
    }
    sfx(rs, "ui", 55);
  }

  function restartArea(S, G) {
    G.run = R.restoreCheckpoint(G.run, C);
    S.overlay = null;
    goScene(S, S.name, 0.3);
  }

  // ------------------------------------------------------------------ cutscene scripting (generators)
  function runScript(S, dt) {
    if (!S.script) return;
    if (S.wait != null) {
      if (typeof S.wait === "number") {
        S.wait -= dt;
        if (S.wait > 0) return;
      } else if (!S.wait()) return;
      S.wait = null;
    }
    const r = S.script.next();
    if (r.done) {
      S.script = null;
      S.cine = false;
      return;
    }
    S.wait = r.value == null ? 0 : r.value;
  }
  function startScript(S, gen) {
    S.script = gen;
    S.cine = true;
    S.wait = null;
  }
  function say(S, lines) {
    S.dlg = { lines: lines.map((l) => ({ who: l[0], name: l[1], text: l[2] })), i: 0, chars: 0 };
    S.overlay = "dialogue";
    return () => !S.dlg;
  }
  function card(S, text, sub, hold) {
    S.card = { text, sub: sub || "", t: 0, done: false, hold };
    S.overlay = "card";
    return () => {
      if (S.card && (S.card.done || (hold && S.card.t > hold))) {
        S.card = null;
        S.overlay = null;
        return true;
      }
      return false;
    };
  }
  function choice(S, question, yes, no) {
    S.choice = { q: question, opts: [yes, no], sel: 0, result: -1 };
    S.overlay = "choice";
    return () => S.choice.result >= 0;
  }
  function walk(e, x, y, speed, faceAfter) {
    e.goal = { x, y, speed: speed || 70 };
    e.faceAfter = faceAfter || null;
    return () => !e.goal;
  }
  function throne(S) {
    const o = S.rs.getObjects("Prop").find((p) => p.getAnimationName() === "throne");
    return o ? { x: o.getX(), y: o.getY() } : null;
  }
  function npc(S, role, i) {
    return S.npcs.filter((n) => n.kind === role)[i || 0];
  }

  // ------------------------------------------------------------------ per-scene logic
  const SCENES = {
    Opening: {
      boot(S, G) {
        G.run = R.freshRun(C, "Opening");
        startScript(S, openingScript(S, G));
      },
      pre(S, G) {
        if (S.cine && !S.skipping && just(S.rs, "Escape")) {
          S.skipping = true;
          S.dlg = null;
          S.overlay = null;
          startScript(S, (function* () {
            yield* pictureCard(S, G);
          })());
        }
      },
    },
    Prologue: {
      boot(S, G) {
        if (!G.run.flags.prologueBark) {
          G.run.flags.prologueBark = true;
          setTimeout0(S, 1.2, () => bark(S, "player", T.barks.prologue_start, 3.4));
        }
        S.spawnX = S.player.x;
        S.spawnY = S.player.y;
      },
      update(S, G) {
        const tut = G.run.tutorial;
        const P = S.player;
        if (!tut.move && Math.hypot(P.x - S.spawnX, P.y - S.spawnY) > 56) tut.move = true;
        if (!tut.strike && S.flags.landedHit) tut.strike = true;
        if (!S.flags.cleared && S.foes.every((f) => f.dead)) {
          S.flags.cleared = true;
          bark(S, "player", T.barks.prologue_clear, 3);
        }
        if (S.flags.cleared && !tut.follow) {
          const p = S.portals[0];
          if (p && Math.hypot(p.x - P.x, p.y - P.y) < 120) tut.follow = true;
        }
      },
      tutorial(S, G) {
        const tut = G.run.tutorial;
        const P = S.player;
        if (!tut.move) return T.tutorial.move;
        const near = S.foes.some((f) => !f.dead && distE(f, P) < 260);
        if (!tut.strike && near) return T.tutorial.strike;
        if (tut.strike && !tut.step && near) return T.tutorial.step;
        if (S.tutHpT > 0) return T.tutorial.hp;
        const doc = S.docs[0];
        if (!tut.interactDone && doc && Math.hypot(doc.x - P.x, doc.y - P.y) < 120) return T.tutorial.interact;
        if (tut.interactDone && !tut.keepsake) return T.tutorial.keepsake;
        if (S.flags.cleared && !tut.follow) return T.tutorial.follow;
        return "";
      },
      docClosed(S, G) {
        G.run.tutorial.interactDone = true;
      },
    },
    Stage1: {
      boot(S, G) {
        setTimeout0(S, 1.2, () => bark(S, "player", T.barks.enter_Stage1[G.run.memoryTier], 3.4));
      },
      trigger(S, G, id) {
        if (id === "fork" && S.bossDead) bark(S, "player", G.run.masks.hahoe ? T.barks.stream_mask : T.barks.stream_plain, 3.8);
        if (id === "fork" && !S.bossDead) S.fired.fork = false;
      },
    },
    Stage2: {
      boot(S, G) {
        setTimeout0(S, 1.2, () => bark(S, "player", T.barks.enter_Stage2[G.run.memoryTier], 3.4));
      },
    },
    Stage3: {
      boot(S, G) {
        setTimeout0(S, 1.2, () => bark(S, "player", T.barks.enter_Stage3[G.run.memoryTier], 3.4));
      },
    },
    Workshop: {
      boot(S, G) {
        setTimeout0(S, 1.0, () => bark(S, "player", T.barks.enter_Workshop[G.run.memoryTier], 3.4));
        const th = throne(S);
        if (S.boss && th) {
          S.boss.state = "dormant";
          S.boss.seated = true;
          S.boss.x = th.x;
          S.boss.y = th.y + 2;
        }
      },
      trigger(S, G, id) {
        if (id === "arena" && S.boss && S.boss.state === "dormant") startScript(S, leaderIntro(S, G));
      },
      leaderDown(S, G, f) {
        startScript(S, (function* () {
          S.foes.forEach((m) => {
            if (!m.dead) killFoe(S, G, m);
          });
          yield 1.0;
          yield say(S, [["leader", "Society Leader", T.leader.defeat]]);
          yield 0.6;
          const ending = R.endingFor(G.run.maskUses, C.memory);
          G.run.ending = ending;
          clearSave(G); // a finished run can't be continued
          goScene(S, ending === "hollow" ? "EndingHollow" : "EndingPromise", 1.2);
          yield 99;
        })());
      },
    },
    EndingHollow: {
      boot(S, G) {
        S.hud = false;
        startScript(S, hollowScript(S, G));
      },
    },
    EndingPromise: {
      boot(S, G) {
        S.hud = false;
        startScript(S, promiseScript(S, G));
      },
    },
    Dawn: {
      boot(S, G) {
        S.hud = false;
        startScript(S, dawnScript(S, G));
      },
    },
  };

  function* openingScript(S, G) {
    const P = S.player;
    const sis = npc(S, "sister");
    const p1 = npc(S, "parent", 0);
    const p2 = npc(S, "parent", 1);
    setFace(P, 1, 0);
    setFace(sis, -1, 0);
    if (p1) setFace(p1, 0, 1);
    if (p2) setFace(p2, 0, 1);
    yield 1.0;
    yield card(S, "Dusk. The Mask Society comes to the house.", "", 2.6);
    const ems = [];
    for (const side of [-1, 1]) {
      const o = make(S.rs, "Follower", "", 0);
      if (!o) continue;
      o.setX(480 + side * 18);
      o.setY(104);
      const e = actor(S, o, "emissary", { radius: 10, body: 22 });
      S.npcs.push(e);
      ems.push(e);
    }
    if (ems[0]) {
      walk(ems[0], 440, 200, 55);
      walk(ems[1], 520, 200, 55);
    }
    yield 2.2;
    yield say(S, [
      ["emissary", "Society Emissary", "The Society has chosen the child. The offering leaves tonight."],
      ["parent", "Parent", "The Society has chosen her. We must not refuse."],
      ["hero", "You", "She is not an offering. She is my sister."],
      ["emissary", "Society Emissary", "The family has given its answer."],
    ]);
    yield walk(sis, P.x + 34, P.y, 50, [-1, 0]);
    yield say(S, [
      ["sister", "Sister", "I drew us. Keep it, so you remember me."],
      ["sister", "Sister", "You'll come for me, won't you?"],
      ["hero", "You", "I promise. I'll bring you home."],
    ]);
    if (ems[0]) {
      walk(ems[0], sis.x - 20, sis.y - 30, 55);
      walk(ems[1], sis.x + 20, sis.y - 30, 55);
    }
    yield 1.6;
    walk(sis, 480, 110, 45);
    if (ems[0]) {
      walk(ems[0], 456, 104, 45);
      walk(ems[1], 504, 104, 45);
    }
    yield 2.4;
    for (const e of [sis].concat(ems)) e.fadeOut = true;
    yield 1.4;
    yield* pictureCard(S, G);
  }

  function* pictureCard(S, G) {
    S.keepsakeShow = { tier: 0, caption: T.keepsakeCaption[0], title: "Obtained: Our Picture" };
    yield card(S, "", "Tab opens your inventory at any time. Our Picture is in the Keepsake tab.");
    S.keepsakeShow = null;
    goScene(S, "Prologue", 1.0);
    yield 99;
  }

  function* leaderIntro(S, G) {
    const f = S.boss;
    S.camTarget = { x: f.x, y: (f.y + S.player.y) / 2 - 30 };
    yield 0.8;
    yield say(S, T.leader.reveal.concat([
      ["leader", "Society Leader", G.run.maskUses > 0 ? T.leader.usedMasks : T.leader.noMasks],
      ["hero", "You", T.leader.heroReply[G.run.memoryTier]],
    ]));
    f.seated = false;
    f.y += 40;
    vfx(S, "burst", f.x, bodyY(f), { life: 0.4, s: 0.8 });
    yield 0.5;
    S.camTarget = null;
    f.state = "idle";
    activate(S, f);
  }

  function* hollowScript(S, G) {
    const P = S.player;
    const sis = npc(S, "sister");
    const tier = Math.max(2, G.run.memoryTier);
    setFace(P, 1, 0);
    setFace(sis, -1, 0);
    S.letterbox = true;
    sfx(S.rs, "heartbeat", 50);
    yield 0.8;
    S.keepsakeShow = { tier, caption: T.keepsakeCaption[tier] };
    yield 1.4;
    yield say(S, [["hero", "You", "Who was it...? I think I forgot something important."]]);
    S.keepsakeShow = { tier: 3, caption: T.keepsakeCaption[3] };
    sfx(S.rs, "memory", 60);
    yield 1.6;
    S.keepsakeShow = null;
    yield walk(P, 330, P.y, 55);
    P.clutchT = 1.6;
    S.glitchT = reduced(G) ? 0 : 0.7;
    sfx(S.rs, "heartbeat", 60);
    S.fragmentText = { text: "\"You'll come for me, won't you?\"", t: 2.4 };
    yield 2.0;
    yield walk(P, sis.x - 60, sis.y - 12, 50, [1, 0]);
    yield say(S, [
      ["sister", "Sister", "You came back!"],
      ["hero", "You", "Who... are you?"],
      ["sister", "Sister", "It's me. Brother... it's me."],
    ]);
    S.ritual = 0.01;
    sfx(S.rs, "phase", 50);
    yield 1.2;
    yield say(S, [["", "", "The empty seat does not stay empty."]]);
    const th = throne(S);
    yield walk(P, th ? th.x : P.x, th ? th.y + 2 : P.y, 40);
    P.seated = true;
    sis.fadeOut = true;
    yield 1.8;
    S.ritual = 0;
    S.letterbox = false;
    S.hollowBar = true;
    yield 3.2;
    yield card(S, "You reached her. You forgot why.", "", 4.5);
    G.persist.endings.hollow = true;
    savePersist(G);
    yield card(S, statsText(G), "", 5);
    yield choice(S, T.ui.replayHollow, T.ui.yes, T.ui.no);
    replayOrTitle(S, G, S.choice.result === 0);
    yield 99;
  }

  function* promiseScript(S, G) {
    const P = S.player;
    const sis = npc(S, "sister");
    const tier = Math.min(1, G.run.memoryTier);
    setFace(P, 1, 0);
    S.letterbox = true;
    yield 0.8;
    S.keepsakeShow = { tier, caption: T.keepsakeCaption[tier] };
    yield 1.4;
    yield say(S, [["hero", "You", "Her face. I still know her face."]]);
    S.keepsakeShow = null;
    yield walk(P, 640, P.y, 60, [1, -1]);
    yield say(S, [
      ["sister", "Sister", "Brother...? You came!"],
      ["hero", "You", "I told you I would come."],
      ["sister", "Sister", "You remembered."],
      ["hero", "You", "I promised I would."],
    ]);
    for (const o of S.rs.getObjects("Prop")) if (o.getAnimationName() === "cell" && Math.abs(o.getX() - sis.x) < 60 && o.getY() > sis.y) o.hide(true);
    sfx(S.rs, "door", 60);
    yield walk(sis, P.x + 30, P.y, 50, [-1, 0]);
    yield 0.6;
    goScene(S, "Dawn", 1.4);
    yield 99;
  }

  function* dawnScript(S, G) {
    const P = S.player;
    const sis = npc(S, "sister");
    S.letterbox = true;
    yield 1.0;
    walk(P, 1180, P.y, 46);
    walk(sis, 1150, sis.y + 10, 46);
    yield 3.0;
    S.keepsakeShow = { tier: Math.min(1, G.run.memoryTier), caption: T.keepsakeCaption[0] };
    yield 3.0;
    S.keepsakeShow = null;
    yield 2.0;
    yield card(S, "Some promises are worth carrying without borrowed power.", "", 5);
    G.persist.endings.promise = true;
    savePersist(G);
    yield card(S, T.credits.join("\n"), "", 9);
    yield card(S, statsText(G), "", 5);
    yield choice(S, T.ui.replayPromise, T.ui.yes, T.ui.no);
    replayOrTitle(S, G, S.choice.result === 0);
    yield 99;
  }

  function statsText(G) {
    const r = G.run;
    const t = Math.round(r.time || 0);
    return T.stats({ time: Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"), deaths: r.deaths, maskUses: r.maskUses, docs: r.documentsRead.length });
  }
  function replayOrTitle(S, G, again) {
    G.run = R.freshRun(C, again ? "Opening" : "Title"); // never null: this scene keeps rendering during the fade
    goScene(S, again ? "Opening" : "Title", 1.0);
  }

  // ------------------------------------------------------------------ rendering
  function animFor(S, G, e) {
    const P = S.player;
    if (e === P) {
      const d = e.dir;
      if (e.seated) return G.run.memoryTier >= 2 || S.name === "EndingHollow" ? "hollow" : "seated";
      if (e.dead) return "death";
      if (e.dash || e.step) return "dash_" + d;
      if (e.castT > 0) return "cast_" + d;
      if (e.attackT > 0) return "attack_" + d;
      if (e.hurtT > 0.15) return "hurt";
      if (e.moving) return "walk_" + d;
      if (e.clutchT > 0) return "clutch";
      if (G.run.memoryTier >= 3) return "strained";
      return "idle_" + d;
    }
    if (e.cfg) {
      const p2 = e.phase === 2 && e.kind === "chhau" ? "p2_" : "";
      if (e.seated) return "seated";
      if (e.dead) return "death";
      if (e.state === "transform") return "transform";
      if (e.state === "stun") return p2 + "hurt";
      if (e.flash > 0.04) return p2 + "hurt";
      if (e.state === "windup") return p2 + "windup";
      if (e.state === "active") {
        const k = e.atk && e.atk.kind;
        if (k === "dash") return e.kind === "chhau" ? p2 + "walk" : "dash";
        if (k === "sweep") return "sweep";
        if (k === "slam" || k === "ring") return e.kind === "chhau" ? p2 + "slam" : "attack";
        return p2 + "attack";
      }
      if (e.moving) return p2 + "walk";
      return p2 + "idle";
    }
    const d = e.dir === "up" ? "down" : e.dir;
    if (e.kind === "emissary") return e.moving ? "walk" : "idle";
    return (e.moving ? "walk_" : "idle_") + (e.kind === "parent" ? (d === "side" ? "side" : "down") : d);
  }

  function syncActor(S, G, e, dt) {
    const o = e.obj;
    const a = animFor(S, G, e);
    if (a !== e.animName) {
      o.setAnimationName(a);
      e.animName = a;
    }
    o.flipX(!!e.flip);
    o.setX(Math.round(e.x));
    o.setY(Math.round(e.y));
    o.setZOrder(Math.round(e.y));
    if (e.fadeOut) e.alpha = Math.max(0, e.alpha - 255 * dt);
    let col = (e.cfg && e.cfg.tint) || "255;255;255";
    if (e.flash > 0) col = "255;170;160";
    if (e === S.player) {
      if (e.invuln > 0 && !e.dash && Math.floor(e.invuln * 14) % 2 === 0 && !reduced(G)) col = "255;140;150";
      if (G.run.memoryTier >= 3 && S.name !== "EndingPromise" && S.name !== "Dawn") col = col === "255;255;255" ? "205;200;210" : col;
      if (S.ritual) col = "20;10;14";
    } else if (S.ritual) col = "20;10;14";
    o.setColor(col);
    o.setOpacity(e.alpha);
    const white = e.whiteT > 0 && !e.dead;
    if (e.whiteT > 0) e.whiteT -= dt; // dt is 0 during hit-stop, so the flash holds through the freeze
    if (white !== !!e.isWhite) {
      setWhite(o, white);
      e.isWhite = white;
    }
    if (e.shadow) {
      e.shadow.setX(Math.round(e.x));
      e.shadow.setY(Math.round(e.y));
      e.shadow.setOpacity(e.alpha * 0.8);
      e.shadow.hide(e.alpha < 10 || !!e.seated);
    }
  }

  function renderWorld(S, G, dt) {
    syncActor(S, G, S.player, dt);
    for (const f of S.foes) syncActor(S, G, f, dt);
    for (const n of S.npcs) syncActor(S, G, n, dt);
    if (S.player.seated) {
      S.player.obj.setZOrder(100000);
    }
    tickVfx(S, dt);
    for (const g of S.glows) {
      const k = 0.85 + 0.15 * Math.sin(S.t * 3 + g.seed) + (reduced(G) ? 0 : 0.05 * Math.sin(S.t * 17 + g.seed));
      g.o.setOpacity(clamp(g.base * k, 0, 255));
      if (g.l) g.l.setOpacity(clamp(255 * k, 0, 255));
    }
    if (S.playerLight) {
      const P = S.player;
      S.playerLight.setX(P.x);
      S.playerLight.setY(bodyY(P));
      S.playerLight.setOpacity(P.alpha == null ? 255 : P.alpha);
      if (S.playerCore) {
        S.playerCore.setX(P.x);
        S.playerCore.setY(bodyY(P));
        S.playerCore.setOpacity(P.alpha == null ? 255 : P.alpha);
      }
    }
    if (S.pickup && !S.pickup.taken) {
      const k = S.pickup;
      if (k.o) {
        k.o.setX(k.x);
        k.o.setY(k.y - Math.sin(k.bob * 3) * 3);
        k.o.setZOrder(Math.round(k.y));
      }
      if (k.g) {
        k.g.setX(k.x);
        k.g.setY(k.y - 12);
        k.g.setOpacity(140 + 60 * Math.sin(k.bob * 4));
      }
    }
    for (const p of S.portals) p.o.setAnimationName(portalOpen(S, G, p) ? "open" : "locked");
    if (S.fragment && S.fragment.t > 0) {
      const fr = S.fragment;
      fr.t -= dt;
      fr.o.hide(false);
      fr.o.setX(fr.x);
      fr.o.setY(fr.y);
      fr.o.setZOrder(Math.round(fr.y));
      fr.o.setColor("200;210;230");
      fr.o.setOpacity(Math.round(80 * Math.sin(Math.PI * clamp(fr.t / 2.4, 0, 1))));
      if (fr.t <= 0) fr.o.hide(true);
    }
    // music duck (memory disturbance)
    const want = S.duckT > 0 ? 0.3 : 1;
    if (S.duckLevel !== want) {
      S.duckLevel = want;
      const base = S.bossMusic ? C.audio.music : S.sc.music && S.sc.music.startsWith("amb") ? C.audio.ambience : C.audio.music;
      const track = S.bossMusic ? S.bossTrack : S.sc.music;
      const trim = (C.audio.trim && C.audio.trim[track]) || 1;
      gdjs.evtTools.sound.setMusicOnChannelVolume(S.rs, 0, Math.min(100, base * trim) * want);
    }
  }

  function clampCam(S) {
    const hw = VW / 2;
    const hh = VH / 2;
    S.cam.x = S.worldW <= VW ? S.worldW / 2 : clamp(S.cam.x, hw, S.worldW - hw);
    S.cam.y = S.worldH <= VH ? S.worldH / 2 : clamp(S.cam.y, hh, S.worldH - hh);
  }
  function camera(S, dt) {
    const P = S.player;
    const tx = S.camTarget ? S.camTarget.x : P.x;
    const ty = S.camTarget ? S.camTarget.y : P.y - 20;
    const k = Math.min(1, dt * 7);
    S.cam.x += (tx - S.cam.x) * k;
    S.cam.y += (ty - S.cam.y) * k;
    clampCam(S);
    S.shake = Math.max(0, S.shake - dt * 30);
    const decay = Math.max(0, 1 - dt * 16);
    S.kickX = (S.kickX || 0) * decay;
    S.kickY = (S.kickY || 0) * decay;
    const sx = (S.shake ? rand(-S.shake, S.shake) : 0) + S.kickX;
    const sy = (S.shake ? rand(-S.shake, S.shake) : 0) + S.kickY;
    for (const name of ["", "Light", "Fx"]) {
      if (name && !S.rs.hasLayer(name)) continue;
      const L = S.rs.getLayer(name);
      L.setCameraX(Math.round(S.cam.x + sx));
      L.setCameraY(Math.round(S.cam.y + sy));
    }
    const hud = S.rs.getLayer("HUD");
    hud.setCameraX(VW / 2);
    hud.setCameraY(VH / 2);
    // fog drifts in screen space against camera movement
    const fog = S.rs.getObjects("Fog");
    for (const f of fog) {
      const x = ((((f._ox - S.cam.x * 0.3 + S.t * 8) % 2048) + 2048) % 2048) - 512;
      const y = ((((f._oy - S.cam.y * 0.3) % 1536) + 1536) % 1536) - 512;
      f.setX(x);
      f.setY(y);
    }
  }
  const toScreen = (S, x, y) => ({ x: x - S.cam.x + VW / 2, y: y - S.cam.y + VH / 2 });

  // ------------------------------------------------------------------ UI drawing
  function drawUI(S, G, dt) {
    const run = G.run;
    const P = S.player;
    uiImg(S, "vignette", "Screen", "vignette", 0, 0, { z: 3, a: S.sc.bright ? 120 : 255 });
    if (S.ritual) screenFill(S, "ritual", "red", 95 + 25 * Math.sin(S.t * 3), 4);
    if (S.sc.bright) screenFill(S, "dawnwash", "dawn", 40, 4);
    if (S.glitchT > 0) uiImg(S, "glitch", "Screen", "glitch", rand(-6, 6), 0, { s: 4, a: 255 * Math.min(1, S.glitchT * 3), z: 5 });
    if (S.flashT > 0) screenFill(S, "hurtflash", "red", 90, 6);
    if (S.hud && run.hp > 0 && run.hp <= C.feel.lowHp && !P.dead && !S.cine) {
      screenFill(S, "lowhp", "red", reduced(G) ? 30 : 26 + 16 * Math.sin(S.t * 4), 4);
      if (!S.overlay) {
        S.beatT = (S.beatT || 0) - dt;
        if (S.beatT <= 0) {
          S.beatT = 1.1;
          sfx(S.rs, "heartbeat", 45);
        }
      }
    }

    // world-anchored texts: barks, prompt
    for (const b of S.barks) {
      const who = b.who === "player" ? P : b.who;
      if (!who) continue;
      const p = toScreen(S, who.x, who.y - (who.cfg && who.cfg.boss ? 100 : 74));
      uiText(S, "bark_" + (who === P ? "p" : who.kind), b.text, clamp(p.x - 170, 8, VW - 348), clamp(p.y - 20, 8, VH - 60), { size: 15, wrap: 340, align: "center", color: who === P ? "236;226;210" : "240;170;150", a: 255 * Math.min(1, b.t * 2), z: 30 });
    }
    if (S.fragmentText && S.fragmentText.t > 0) {
      S.fragmentText.t -= dt;
      uiText(S, "fragment", S.fragmentText.text, 180, 210 + rand(-1, 1), { size: 22, wrap: 600, align: "center", color: "200;190;200", a: 200 * Math.sin(Math.PI * clamp(S.fragmentText.t / 2.4, 0, 1)), z: 40 });
    }

    const canPlay = !S.overlay && !S.cine && !P.dead;
    if (canPlay) {
      const it = interactables(S, G);
      if (it) {
        const p = toScreen(S, P.x, P.y - 84);
        let label = "E   " + it.label;
        let col = "126;200;195";
        if (it.kind === "portal" && !portalOpen(S, G, it.ref)) {
          label = it.ref.requires === "clear" ? T.ui.clearFirst : S.bossDead ? T.barks.mask_left : T.ui.sealed;
          col = "220;150;140";
        }
        uiImg(S, "prompt_bg", "UiPanel", "prompt", p.x - 150, p.y - 4, { z: 25, a: 230 });
        uiText(S, "prompt", label, p.x - 150, p.y + 3, { size: 15, wrap: 300, align: "center", color: col, z: 26 });
      }
    }

    if (S.hud) drawHud(S, G);
    if (S.hollowBar) {
      uiText(S, "hollow_name", "THE HOLLOW MASK", 220, 10, { size: 20, wrap: 520, align: "center", color: "236;226;210", z: 30 });
      uiImg(S, "hollow_frame", "UiBar", "boss_frame", 220, 38, { z: 30 });
      uiImg(S, "hollow_fill", "UiBar", "hollow_fill", 224, 42, { z: 31 });
    }
    if (S.letterbox) {
      uiImg(S, "lb_top", "Screen", "black", 0, 0, { sx: VW / 8, sy: 6, z: 50 });
      uiImg(S, "lb_bot", "Screen", "black", 0, VH - 48, { sx: VW / 8, sy: 6, z: 50 });
    }
    if (S.banner > 0) {
      const a = 255 * Math.min(1, S.banner, (3.2 - S.banner) * 3);
      uiImg(S, "banner", "UiPanel", "banner", 220, 70, { z: 40, a: a * 0.9 });
      uiText(S, "banner_t", S.sc.title, 220, 78, { size: 24, wrap: 520, align: "center", color: GOLD, a, z: 41 });
      uiText(S, "banner_s", S.sc.subtitle || "", 220, 108, { size: 14, wrap: 520, align: "center", color: DIM, a, z: 41 });
    }
    if (S.toasts.length && !S.overlay) {
      const t = S.toasts[0];
      uiText(S, "toast", t.text, 130, 456, { size: 16, wrap: 700, align: "center", color: "244;236;220", a: 255 * Math.min(1, t.t * 2), z: 42 });
    }
    // tutorial / contextual hints
    if (canPlay) {
      let tip = "";
      const hook = SCENES[S.name];
      if (hook && hook.tutorial) tip = hook.tutorial(S, G);
      if (!tip && S.tutGuardT > 0) tip = T.tutorial.guard;
      if (!tip && S.tutMaskT > 0) tip = T.tutorial.mask;
      if (tip) {
        uiImg(S, "tut_bg", "UiPanel", "banner", 16, 462, { z: 40, a: 220 });
        uiText(S, "tut", tip, 30, 474, { size: 15, wrap: 492, color: "236;226;210", z: 41 });
      }
    }
    if (S.keepsakeShow) drawKeepsakeShow(S);
    switch (S.overlay) {
      case "dialogue": drawDialogue(S, G); break;
      case "document": drawDocument(S); break;
      case "modal": drawModal(S, G); break;
      case "inventory": drawInventory(S, G); break;
      case "pause": drawPause(S, G); break;
      case "dead": drawDead(S, G); break;
      case "card": drawCard(S); break;
      case "choice": drawChoice(S); break;
    }
    if (G.debug.on) drawDebug(S, G);
    // fades
    if (S.fadeIn > 0) {
      S.fadeIn = Math.max(0, S.fadeIn - dt);
      screenFill(S, "fade_in", "black", 255 * (S.fadeIn / 0.6), 1000);
    }
    if (S.trans) screenFill(S, "fade_out", "black", 255 * Math.min(1, S.trans.t / S.trans.dur), 1001);
  }

  function objective(S, G) {
    const O = T.objective;
    if (S.portals.some((p) => p.requires === "clear")) {
      if (S.foesTotal == null) S.foesTotal = S.foes.filter((f) => !f.cfg.boss).length;
      const left = S.foes.filter((f) => !f.dead && !f.cfg.boss).length;
      return left ? O.clear + "  (" + (S.foesTotal - left) + "/" + S.foesTotal + ")" : O.gate;
    }
    if (!S.bossKind) return "";
    if (!S.bossDead) return S.bossEngaged || S.bossKind === "leader" ? O.defeat + C.foes[S.bossKind].name : O.find;
    if (S.pickup && !S.pickup.taken) return O.examine;
    return S.portals.length ? O.gate : "";
  }

  function drawHud(S, G) {
    const run = G.run;
    const P = S.player;
    uiText(S, "hp_l", "HP", 16, 13, { size: 15, color: GOLD });
    uiImg(S, "hp_frame", "UiBar", "hp_frame", 46, 12);
    uiImg(S, "hp_fill", "UiBar", "hp_fill", 50, 16, { sx: Math.max(0, run.hp / run.maxHp), z: 11 });
    uiText(S, "hp_n", (Math.round(run.hp * 10) / 10) + " / " + run.maxHp, 274, 12, { size: 15 });
    // equipped mask + cooldown
    uiImg(S, "slot", "UiPanel", "slot", 16, 42);
    const id = run.equipped;
    uiImg(S, "slot_icon", "Icon", id || "none", 28, 54, { z: 11 });
    if (id && P.abilityCd > 0) {
      const r = P.abilityCd / C.masks[id].cd;
      uiImg(S, "slot_cd", "UiBar", "cd_fill", 24, 50 + 40 * (1 - r), { sy: r, z: 12 });
    }
    uiText(S, "slot_key", "F", 20, 42, { size: 13, color: GOLD, z: 13 });
    uiText(S, "mask_name", id ? T.masks[id].name + "  ·  " + T.masks[id].ability : "No mask worn", 80, 46, { size: 15, color: id ? "126;200;195" : DIM });
    uiText(S, "mask_cd", id ? (P.abilityCd > 0 ? "Recovering  " + P.abilityCd.toFixed(1) + "s" : "Ready  —  F") : "Basic sword only", 80, 66, { size: 13, color: DIM });
    let ox = 80;
    for (const m of R.MASK_IDS) {
      if (!run.masks[m]) continue;
      uiText(S, "own_" + m, T.masks[m].key, ox, 86, { size: 12, color: run.equipped === m ? GOLD : DIM });
      uiImg(S, "owni_" + m, "Icon", m, ox + 10, 84, { s: 0.55, a: run.equipped === m ? 255 : 150 });
      ox += 40;
    }
    const tierCols = ["236;226;210", "214;204;196", "180;170;175", "150;145;155"];
    uiText(S, "monologue", T.monologue[run.memoryTier], 16, 106, { size: 14, color: tierCols[run.memoryTier] });
    const goal = objective(S, G);
    if (goal && !S.overlay && !S.cine) uiText(S, "objective", "» " + goal, 16, 128, { size: 14, color: GOLD });
    // Our Picture, always in view: it pulses on every mask use and fades with each memory tier
    S.keepPulse = Math.max(0, (S.keepPulse || 0) - 1 / 60);
    const kp = S.keepPulse;
    const ks = 0.34 * (1 + 0.18 * Math.min(1, kp));
    uiImg(S, "keep_hud", "Keepsake", "tier" + run.memoryTier, VW - 58, 48, { s: ks, z: 11, color: kp > 0.05 ? "255;" + Math.round(255 - 70 * Math.min(1, kp)) + ";" + Math.round(255 - 90 * Math.min(1, kp)) : "255;255;255", angle: kp > 0.05 && !reduced(G) ? rand(-2, 2) * kp : 0 });
    uiText(S, "keep_l", "Our Picture", VW - 140, 82, { size: 11, wrap: 164, align: "center", color: DIM, z: 11 });
    // boss
    const b = S.bossEngaged;
    if (b && !b.dead) {
      uiText(S, "boss_n", b.cfg.name + (b.phase === 2 ? "  —  Awakened" : ""), 220, 488, { size: 16, wrap: 520, align: "center", color: "240;200;180", z: 30 });
      uiImg(S, "boss_frame", "UiBar", "boss_frame", 220, 508, { z: 30 });
      uiImg(S, "boss_fill", "UiBar", "boss_fill", 224, 512, { sx: Math.max(0, b.hp / b.maxHp), z: 31 });
    }
  }

  function portraitFor(G, who) {
    if (who === "hero") return "hero_" + G.run.memoryTier;
    return who || null;
  }
  function drawDialogue(S, G) {
    const D = S.dlg;
    const line = D.lines[D.i];
    uiImg(S, "dlg_bg", "UiPanel", "dialogue", 40, 396, { z: 60 });
    const por = portraitFor(G, line.who);
    const tx = por ? 170 : 70;
    if (por) uiImg(S, "dlg_por", "Portrait", por, 58, 414, { z: 61 });
    if (line.name) uiText(S, "dlg_name", line.name, tx, 408, { size: 16, color: GOLD, z: 62 });
    uiText(S, "dlg_text", line.text.slice(0, Math.floor(D.chars)), tx, line.name ? 432 : 420, { size: 18, wrap: por ? 720 : 820, color: line.who ? "244;236;220" : "210;200;190", z: 62 });
    if (D.chars >= line.text.length) uiText(S, "dlg_hint", "Enter ▸", 850, 500, { size: 13, color: DIM, z: 62, a: 150 + 100 * Math.sin(S.t * 5) });
  }
  function drawDocument(S) {
    const d = T.documents[S.docId] || { title: "?", body: "" };
    screenFill(S, "doc_dim", "black", 140, 59);
    uiImg(S, "doc_bg", "UiPanel", "document", 180, 80, { z: 60 });
    uiText(S, "doc_title", d.title, 200, 100, { size: 22, wrap: 560, align: "center", color: "60;36;20", outline: false, z: 61 });
    uiText(S, "doc_body", d.body, 216, 146, { size: 17, wrap: 528, color: "50;32;20", outline: false, z: 61 });
    uiText(S, "doc_hint", "E / Enter  close", 200, 430, { size: 13, wrap: 560, align: "center", color: "90;66;44", outline: false, z: 61 });
  }
  function drawModal(S, G) {
    const M = S.modal;
    const m = T.masks[M.mask];
    screenFill(S, "modal_dim", "black", 150, 59);
    uiImg(S, "modal_bg", "UiPanel", "modal", 180, 70, { z: 60 });
    uiImg(S, "modal_icon", "IconLarge", M.mask, 480, 142, { s: 1.6, z: 61 });
    uiText(S, "modal_name", m.name.toUpperCase(), 200, 200, { size: 24, wrap: 560, align: "center", color: GOLD, z: 61 });
    uiText(S, "modal_ab_l", "FICTIONAL ABILITY — " + m.ability, 210, 236, { size: 14, color: "126;200;195", z: 61 });
    uiText(S, "modal_ab", m.abilityText, 210, 256, { size: 15, wrap: 540, z: 61 });
    uiText(S, "modal_warn", T.warningModal, 210, 304, { size: 14, wrap: 540, color: "220;160;150", z: 61 });
    uiText(S, "modal_q", T.ui.equipQ, 200, 372, { size: 17, wrap: 560, align: "center", z: 61 });
    uiImg(S, "modal_yes", "UiPanel", M.sel === 0 ? "button_sel" : "button", 290, 404, { z: 61 });
    uiImg(S, "modal_no", "UiPanel", M.sel === 1 ? "button_sel" : "button", 520, 404, { z: 61 });
    uiText(S, "modal_yes_t", T.ui.yes, 290, 413, { size: 17, wrap: 150, align: "center", color: M.sel === 0 ? GOLD : INK, z: 62 });
    uiText(S, "modal_no_t", T.ui.no + "  (keep it)", 520, 413, { size: 17, wrap: 150, align: "center", color: M.sel === 1 ? GOLD : INK, z: 62 });
  }

  function drawInventory(S, G) {
    const run = G.run;
    const I = S.inv;
    screenFill(S, "inv_dim", "black", 140, 59);
    uiImg(S, "inv_bg", "UiPanel", "inventory", 60, 34, { z: 60 });
    for (let i = 0; i < 3; i++) {
      uiImg(S, "inv_tab" + i, "UiPanel", I.tab === i ? "tab_on" : "tab_off", 84 + i * 190, 48, { z: 61 });
      uiText(S, "inv_tabt" + i, T.ui.tabs[i], 84 + i * 190, 55, { size: 16, wrap: 180, align: "center", color: I.tab === i ? GOLD : DIM, z: 62 });
    }
    if (I.tab === 0) {
      R.MASK_IDS.forEach((id, i) => {
        const y = 100 + i * 118;
        const own = run.masks[id];
        if (I.sel[0] === i) uiImg(S, "inv_row" + i, "UiPanel", "row", 80, y - 4, { sx: 1.05, sy: 3.6, z: 61 });
        uiImg(S, "inv_slot" + i, "UiPanel", run.equipped === id ? "slot_sel" : "slot", 90, y + 10, { z: 62 });
        uiImg(S, "inv_icon" + i, "Icon", own ? id : "none", 102, y + 22, { z: 63 });
        uiText(S, "inv_name" + i, own ? T.masks[id].key + "   " + T.masks[id].name : T.masks[id].key + "   ???", 160, y + 14, { size: 17, color: own ? INK : DIM, z: 62 });
        uiText(S, "inv_stat" + i, own ? (run.equipped === id ? "Worn" : "Kept, not worn") : "Held by a guardian", 160, y + 40, { size: 13, color: run.equipped === id ? GOLD : DIM, z: 62 });
      });
      const id = R.MASK_IDS[I.sel[0]];
      const m = T.masks[id];
      if (run.masks[id]) {
        uiImg(S, "inv_big", "IconLarge", id, 432, 132, { z: 62 });
        uiText(S, "inv_bname", m.name, 476, 108, { size: 20, color: GOLD, z: 62 });
        uiText(S, "inv_bab", "FICTIONAL ABILITY — " + m.ability + "  ·  cooldown " + C.masks[id].cd + "s", 476, 136, { size: 13, wrap: 400, color: "126;200;195", z: 62 });
        uiText(S, "inv_babt", m.abilityText, 410, 176, { size: 14, wrap: 460, z: 62 });
        uiText(S, "inv_fact_l", "CULTURAL INSPIRATION (FACT)", 410, 230, { size: 12, color: GOLD, z: 62 });
        uiText(S, "inv_fact", m.fact, 410, 248, { size: 13, wrap: 460, z: 62 });
        uiText(S, "inv_lore_l", "SOCIETY LORE (FICTION)", 410, 344, { size: 12, color: "220;150;140", z: 62 });
        uiText(S, "inv_lore", m.lore, 410, 362, { size: 13, wrap: 460, color: "214;200;190", z: 62 });
      } else uiText(S, "inv_unknown", "You have not found this mask.", 410, 120, { size: 15, color: DIM, z: 62 });
      uiText(S, "inv_note", T.fictionNote, 84, 452, { size: 11, wrap: 790, color: DIM, z: 62 });
    } else if (I.tab === 1) {
      uiImg(S, "inv_keep", "Keepsake", "tier" + run.memoryTier, 262, 270, { s: 1.4, z: 62 });
      uiText(S, "inv_keep_t", "Our Picture", 480, 120, { size: 22, color: GOLD, z: 62 });
      uiText(S, "inv_keep_c", "\"" + T.keepsakeCaption[run.memoryTier] + "\"", 480, 160, { size: 16, wrap: 380, z: 62 });
      uiText(S, "inv_keep_m", T.monologue[run.memoryTier], 480, 260, { size: 14, wrap: 380, color: DIM, z: 62 });
    } else {
      const docs = run.documentsRead;
      if (!docs.length) uiText(S, "inv_nodocs", "No documents found yet. Press E near papers, tablets and notices.", 90, 110, { size: 15, wrap: 760, color: DIM, z: 62 });
      docs.forEach((id, i) => {
        if (I.sel[2] === i) uiImg(S, "inv_drow" + i, "UiPanel", "row", 84, 104 + i * 34, { z: 61 });
        uiText(S, "inv_doc" + i, T.documents[id].title, 96, 109 + i * 34, { size: 15, color: I.sel[2] === i ? GOLD : INK, z: 62 });
      });
      const sel = docs[Math.min(I.sel[2], docs.length - 1)];
      if (sel) uiText(S, "inv_docb", T.documents[sel].body, 410, 110, { size: 14, wrap: 460, z: 62 });
    }
    uiText(S, "inv_help", "A / D  tabs     W / S  select     Enter or 1 2 3  wear / remove     Tab  close", 84, 476, { size: 12, wrap: 790, color: DIM, z: 62 });
  }

  function drawPause(S, G) {
    screenFill(S, "pause_dim", "black", 150, 59);
    uiImg(S, "pause_bg", "UiPanel", "pause", 290, 110, { z: 60 });
    uiText(S, "pause_t", "PAUSED", 290, 128, { size: 24, wrap: 380, align: "center", color: GOLD, z: 61 });
    PAUSE_IDS.forEach((id, i) => {
      uiImg(S, "pause_b" + i, "UiPanel", S.pauseSel === i ? "button_sel" : "button", 330, 186 + i * 50, { sx: 2, z: 61 });
      uiText(S, "pause_l" + i, pauseLabel(S, G, id, i), 330, 195 + i * 50, { size: 16, wrap: 300, align: "center", color: S.pauseSel === i ? GOLD : INK, z: 62 });
    });
    uiText(S, "pause_h", "W / S  select     Enter  confirm     Esc  resume", 290, 400, { size: 12, wrap: 380, align: "center", color: DIM, z: 62 });
  }
  function drawDead(S, G) {
    screenFill(S, "dead_dim", "black", 170, 59);
    uiImg(S, "dead_bg", "UiPanel", "pause", 290, 130, { z: 60 });
    uiText(S, "dead_t", T.ui.deathTitle, 290, 170, { size: 28, wrap: 380, align: "center", color: "220;150;140", z: 61 });
    uiText(S, "dead_b", T.ui.deathBody, 300, 240, { size: 17, wrap: 360, align: "center", z: 61 });
    if (G.run.maskUses > 0) uiText(S, "dead_m", T.ui.deathMemory, 300, 300, { size: 14, wrap: 360, align: "center", color: DIM, z: 61 });
  }
  function drawCard(S) {
    screenFill(S, "card_bg", "black", 255 * Math.min(1, S.card.t * 2), 70);
    if (S.card.text) uiText(S, "card_t", S.card.text, S.card.text.length > 200 ? 30 : 120, S.card.text.length > 200 ? 60 : 230, { size: S.card.text.length > 200 ? 16 : 24, wrap: S.card.text.length > 200 ? 900 : 720, align: "center", color: "236;226;210", a: 255 * Math.min(1, S.card.t * 1.5), z: 71 });
    if (S.card.sub) uiText(S, "card_s", S.card.sub, 120, 470, { size: 15, wrap: 720, align: "center", color: DIM, a: 255 * Math.min(1, S.card.t), z: 71 });
    if (S.card.t > 1) uiText(S, "card_h", "Enter ▸", 860, 510, { size: 13, color: DIM, z: 71 });
    if (S.keepsakeShow) drawKeepsakeShow(S, 72);
  }
  function drawKeepsakeShow(S, z) {
    const K = S.keepsakeShow;
    z = z || 55;
    uiImg(S, "ks_img", "Keepsake", "tier" + K.tier, 480, 220, { s: 1.5, z });
    if (K.title) uiText(S, "ks_title", K.title, 120, 60, { size: 24, wrap: 720, align: "center", color: GOLD, z: z + 1 });
    uiText(S, "ks_cap", "\"" + K.caption + "\"", 150, 370, { size: 17, wrap: 660, align: "center", color: "236;226;210", z: z + 1 });
  }
  function drawChoice(S) {
    const Ch = S.choice;
    screenFill(S, "ch_bg", "black", 255, 70);
    uiText(S, "ch_q", Ch.q, 120, 250, { size: 24, wrap: 720, align: "center", color: "236;226;210", z: 71 });
    for (let i = 0; i < 2; i++) {
      uiImg(S, "ch_b" + i, "UiPanel", Ch.sel === i ? "button_sel" : "button", i === 0 ? 290 : 520, 330, { z: 71 });
      uiText(S, "ch_t" + i, Ch.opts[i], i === 0 ? 290 : 520, 339, { size: 17, wrap: 150, align: "center", color: Ch.sel === i ? GOLD : INK, z: 72 });
    }
  }

  // ------------------------------------------------------------------ debug (dev builds only)
  function debugKeys(S, G) {
    if (!C.debugAllowed) return;
    const rs = S.rs;
    if (just(rs, "F9")) G.debug.on = !G.debug.on;
    if (!G.debug.on) return;
    if (just(rs, "F2")) {
      if (shift(rs)) G.debug.god = !G.debug.god;
      else for (const id of R.MASK_IDS) G.run.masks[id] = true;
    }
    if (just(rs, "F4")) {
      if (shift(rs)) {
        G.run.maskUses = 0;
        G.run.memoryTier = 0;
        G.run.cuesFired = [];
      } else onMaskUsed(S, G, R.recordMaskUse(G.run, C));
    }
    if (just(rs, "F8")) {
      if (shift(rs)) {
        const i = T.order.indexOf(S.name);
        goScene(S, T.order[i + 1] || "Title");
      } else for (const f of S.foes) if (!f.dead && f.state !== "dormant") killFoe(S, G, f);
    }
  }
  function drawDebug(S, G) {
    const run = G.run;
    const txt = "DEBUG  " + S.name + "\nmaskUses " + run.maskUses + "  tier " + run.memoryTier + "\nending → " + R.endingFor(run.maskUses, C.memory) + "\nhp " + run.hp + (G.debug.god ? "  GOD" : "") + "\nF2 masks  ⇧F2 god  F4 +use  ⇧F4 reset\nF8 clear area  ⇧F8 next area  F9 hide";
    uiText(S, "dbg", txt, 590, 8, { size: 11, wrap: 250, color: "255;220;120", z: 2000 });
  }
  function publish(S, G) {
    if (!C.debugAllowed) return;
    const run = G.run;
    globalThis.__hm = {
      frame: G.frames, scene: S.name, overlay: S.overlay, cine: !!S.cine, x: Math.round(S.player ? S.player.x : 0), y: Math.round(S.player ? S.player.y : 0),
      hp: run ? run.hp : 0, maskUses: run ? run.maskUses : 0, tier: run ? run.memoryTier : 0, masks: run ? Object.assign({}, run.masks) : {},
      equipped: run ? run.equipped : null, abilityCd: S.player ? S.player.abilityCd : 0, foesAlive: S.foes ? S.foes.filter((f) => !f.dead).length : 0,
      boss: S.boss ? { kind: S.boss.kind, hp: S.boss.hp, phase: S.boss.phase, state: S.boss.state, dead: S.boss.dead } : null,
      pickup: S.pickup ? { mask: S.pickup.mask, taken: S.pickup.taken } : null, dead: !!(S.player && S.player.dead),
      portals: S.portals ? S.portals.map((p) => ({ target: p.target, open: portalOpen(S, G, p) })) : [], ending: run ? run.ending : null,
      docs: run ? run.documentsRead.slice() : [], deaths: run ? run.deaths : 0, anim: S.player ? S.player.animName : "",
      stepping: !!(S.player && S.player.step), hitstop: S.hitstop || 0, objective: S.player && S.portals ? objective(S, G) : "",
    };
  }

  // ------------------------------------------------------------------ title
  function titleFrame(rs, G) {
    G.frames = (G.frames || 0) + 1;
    if (!rs.__hm) {
      const S = newState(rs);
      S.sel = 0;
      S.mode = "menu";
      S.fadeIn = 0.8;
      rs.__hm = S;
      music(rs, "mus_title", 0, C.audio.music);
      for (let i = 0; i < 8; i++) {
        const f = make(rs, "Fog", "HUD", 2);
        if (f) {
          f.setScale(2);
          f._ox = (i % 4) * 512;
          f._oy = Math.floor(i / 4) * 512;
        }
      }
    }
    const S = rs.__hm;
    const dt = Math.min(rs.getElapsedTime() / 1000, 0.05);
    S.t += dt;
    S.click = clickEdge(rs, S);
    uiBegin(S);
    rs.getLayer("HUD").setCameraX(VW / 2);
    rs.getLayer("HUD").setCameraY(VH / 2);
    rs.getLayer("").setCameraX(VW / 2);
    rs.getLayer("").setCameraY(VH / 2);
    if (just(rs, "F9") && C.debugAllowed) G.debug.on = !G.debug.on;
    for (const f of rs.getObjects("Fog")) {
      f.setX(((f._ox + S.t * 10) % 2048) - 512);
      f.setY(f._oy - 256);
    }
    screenFill(S, "bg", "black", 255, 0);
    uiImg(S, "emblem", "TitleArt", "emblem", 760, 250, { z: 3, a: 200 + 30 * Math.sin(S.t) });
    uiImg(S, "logo", "TitleArt", "logo", 300, 120, { z: 4, a: 220 });
    uiText(S, "title", T.title, 40, 92, { size: 58, wrap: 520, align: "center", color: "244;236;220", z: 6 });
    uiText(S, "tag", T.tagline, 60, 182, { size: 15, wrap: 480, align: "center", color: DIM, z: 6 });
    uiImg(S, "vig", "Screen", "vignette", 0, 0, { z: 5 });

    const menu = [];
    if (G.persist.save) menu.push(["continue", "Continue  —  " + (T.scenes[G.persist.save.sceneId].title || G.persist.save.sceneId)]);
    menu.push(["new", "New Game"]);
    if (G.debug.on) menu.push(["debug", "Debug: Stage Select"]);
    const items = menu.map((m) => m[1]);
    if (S.mode === "menu") {
      if (just(rs, "s", "Down")) S.sel = (S.sel + 1) % items.length;
      if (just(rs, "w", "Up")) S.sel = (S.sel + items.length - 1) % items.length;
      let pick = just(rs, "Return", "NumpadReturn", "Space") ? S.sel : -1;
      items.forEach((label, i) => {
        const y = 240 + i * 42;
        const c = cursorHud(rs);
        if (inBox(c, 150, y, 300, 40)) {
          S.sel = i;
          if (S.click) pick = i;
        }
        uiImg(S, "mb" + i, "UiPanel", S.sel === i ? "button_sel" : "button", 150, y, { sx: 2, z: 6 });
        uiText(S, "ml" + i, label, 150, y + 9, { size: 17, wrap: 300, align: "center", color: S.sel === i ? GOLD : INK, z: 7 });
      });
      const act = pick >= 0 ? menu[pick][0] : null;
      if (act === "continue") {
        const save = G.persist.save;
        G.run = R.clone(save);
        G.run.checkpoint = R.clone(save);
        sfx(rs, "ui", 70);
        S.trans = { t: 0, dur: 0.8, target: save.sceneId };
        S.mode = "go";
      } else if (act === "new") {
        G.run = R.freshRun(C, "Opening");
        sfx(rs, "ui", 70);
        S.trans = { t: 0, dur: 0.8, target: "Opening" };
        S.mode = "go";
      } else if (act === "debug") {
        S.mode = "debug";
        S.dsel = 0;
        sfx(rs, "ui", 50);
      }
      const seen = G.persist.endings;
      uiText(S, "endings", "Endings seen:   Promise " + (seen.promise ? "◆" : "◇") + "     Hollow " + (seen.hollow ? "◆" : "◇"), 60, 470, { size: 13, color: DIM, z: 6 });
      uiText(S, "controls", "WASD move · Click/Space strike · Shift dash · E interact · Tab inventory · 1 2 3 masks · F mask power · Esc pause", 60, 500, { size: 12, wrap: 860, color: DIM, z: 6 });
      uiText(S, "build", "build " + B.buildId, 760, 518, { size: 10, wrap: 190, align: "right", color: DIM, z: 6 });
      if (B.placeholders > 0) uiText(S, "devnote", "Development build — " + B.placeholders + " temporary placeholder assets", 600, 8, { size: 11, wrap: 350, align: "right", color: "200;150;120", z: 6 });
    } else if (S.mode === "debug") {
      const opts = DEBUG_STARTS;
      if (just(rs, "s", "Down")) S.dsel = (S.dsel + 1) % opts.length;
      if (just(rs, "w", "Up")) S.dsel = (S.dsel + opts.length - 1) % opts.length;
      screenFill(S, "dbg_bg", "black", 220, 8);
      uiText(S, "dbg_t", "DEBUG — start anywhere (not part of normal progression)", 120, 40, { size: 16, wrap: 720, align: "center", color: "255;220;120", z: 9 });
      opts.forEach((o, i) => uiText(S, "dbg_o" + i, (S.dsel === i ? "▸ " : "   ") + o.label, 260, 80 + i * 26, { size: 15, color: S.dsel === i ? GOLD : INK, z: 9 }));
      if (just(rs, "Escape")) S.mode = "menu";
      if (just(rs, "Return", "NumpadReturn")) debugStart(rs, G, opts[S.dsel], S);
    }
    if (S.fadeIn > 0) {
      S.fadeIn = Math.max(0, S.fadeIn - dt);
      screenFill(S, "fade_in", "black", 255 * (S.fadeIn / 0.8), 1000);
    }
    if (S.trans) {
      S.trans.t += dt;
      screenFill(S, "fade_out", "black", 255 * Math.min(1, S.trans.t / S.trans.dur), 1001);
      if (S.trans.t >= S.trans.dur && !S.trans.sent) {
        S.trans.sent = true;
        rs.requestChange(gdjs.SceneChangeRequest.REPLACE_SCENE, S.trans.target);
      }
    }
    uiEnd(S);
    keysFrameEnd(rs);
    if (C.debugAllowed) globalThis.__hm = { frame: G.frames, scene: "Title", mode: S.mode, sel: S.sel };
  }

  const DEBUG_STARTS = [
    { label: "Opening", scene: "Opening" },
    { label: "Prologue (no masks)", scene: "Prologue" },
    { label: "Stage 1 (no masks)", scene: "Stage1" },
    { label: "Stage 2 (Hahoe owned)", scene: "Stage2", masks: ["hahoe"], bosses: ["hahoe"] },
    { label: "Stage 3 (Hahoe, Hannya owned)", scene: "Stage3", masks: ["hahoe", "hannya"], bosses: ["hahoe", "hannya"] },
    { label: "Workshop, 0 mask uses", scene: "Workshop", masks: ["hahoe", "hannya", "chhau"], uses: 0, bosses: ["hahoe", "hannya", "chhau"] },
    { label: "Workshop, 12 mask uses (tier 3)", scene: "Workshop", masks: ["hahoe", "hannya", "chhau"], uses: 12, equipped: "hannya", bosses: ["hahoe", "hannya", "chhau"] },
    { label: "Hollow Ending (12 uses)", scene: "EndingHollow", uses: 12 },
    { label: "Promise Ending (0 uses)", scene: "EndingPromise", uses: 0 },
  ];
  function debugStart(rs, G, o, S) {
    G.run = R.freshRun(C, o.scene);
    G.preset = { masks: o.masks, uses: o.uses, equipped: o.equipped, bosses: o.bosses };
    S.trans = { t: 0, dur: 0.3, target: o.scene };
  }

  // test/automation API (dev builds only)
  if (C.debugAllowed && typeof globalThis !== "undefined") {
    globalThis.__hmDebug = {
      game: null,
      keyDown(name) {
        const code = gdjs.evtTools.input.keysNameToCode[name];
        this.game.getInputManager().onKeyPressed(code, 0);
      },
      keyUp(name) {
        const code = gdjs.evtTools.input.keysNameToCode[name];
        this.game.getInputManager().onKeyReleased(code, 0);
      },
      start(scene, preset) {
        const G = this.game._hm;
        G.run = R.freshRun(C, scene);
        G.preset = preset || null;
        this.game.getSceneStack().replace(scene, true);
      },
      scene() {
        return this.game.getSceneStack().getCurrentScene();
      },
      state() {
        return globalThis.__hm;
      },
      run() {
        return this.game._hm.run;
      },
      killAll(includeBoss) {
        const S = this.scene().__hm;
        for (const f of S.foes) if (!f.dead && (includeBoss || !f.cfg.boss)) killFoe(S, this.game._hm, f);
      },
      teleport(x, y) {
        const S = this.scene().__hm;
        S.player.x = x;
        S.player.y = y;
        S.cam.x = x;
        S.cam.y = y - 20;
        clampCam(S);
      },
      aim(x, y) {
        // put the cursor at a world position (for click/ability tests)
        const S = this.scene().__hm;
        const im = this.game.getInputManager();
        const p = toScreen(S, x, y);
        im.onMouseMove(p.x, p.y);
      },
    };
  }

  return { frame, version: B.buildId };
})();

return HM_ENGINE;
})();
}
gdjs.__hm.frame(runtimeScene);

};

gdjs.EndingPromiseCode.eventsList0 = function(runtimeScene) {
gdjs.EndingPromiseCode.userFunc0(runtimeScene);
};

gdjs.EndingPromiseCode.func = function(runtimeScene) {
runtimeScene.getOnceTriggers().startNewFrame();
gdjs.EndingPromiseCode.eventsList0(runtimeScene);
return;
}

gdjs['EndingPromiseCode'] = gdjs.EndingPromiseCode;
