// =====================================================================
//  config.js — every balance number and every line of story lives here.
//  No game logic in this file: tweak freely, then reload.
// =====================================================================

const CONFIG = {
  title: "Fortune's Edge",          // placeholder title, change any time
  subtitle: 'A Probability Clicker RPG',
  saveKey: 'fortunesEdge.save.v1',              // Adventure slot
  speedrunSaveKey: 'fortunesEdge.speedrun.v1',  // Speedrun slot (never overwrites the Adventure save)
  recordsKey: 'fortunesEdge.records.v1',        // personal bests, survive resets and new runs
  activeKey: 'fortunesEdge.activeSlot',

  // Player health and death rules.
  combat: { maxHp: 3, healOnDefeat: 1, minEnemyHit: 0.10, deathCoinPenalty: 0.20 },

  // Difficulty sets the per-hit odds. Lucky Charm and Luck Potion add flat
  // percentage points, so they're scaled down on Hard or they'd swamp its tiny odds.
  // p (optional) overrides stages[].p, in stage order. coinScale multiplies all coin income.
  // counterEveryScale stretches the clicks between counterattacks (Hard fights last far longer).
  // permadeath: losing all hearts ends the run; it must be restarted from Stage 1.
  difficulties: {
    easy: { name: 'Easy', icon: '🌿', desc: 'The intended adventure. Upgrades carry you through, and a defeat only costs coins.',
            charmPerLevel: 0.015, potionBonus: 0.10, coinScale: 1, counterEveryScale: 1, permadeath: false },
    hard: { name: 'Hard', icon: '💀', desc: 'Every roll is a long shot, and there are no retries: lose all your hearts and the run is over.',
            p: [0.10, 0.04, 0.015, 0.006, 0.0025, 0.001], charmPerLevel: 0.0008, potionBonus: 0.005, coinScale: 0.5, counterEveryScale: 3, permadeath: true },
  },

  // p = chance a single hit defeats the monster (Easy).
  // defeats = how many times you must defeat this foe to clear the stage.
  // size = drawing scale (bosses are bigger).
  // counterEvery = clicks between counterattacks; counterChance = chance it lands (before armor).
  stages: [
    { id: 'slime',  name: 'Slime',          area: 'Village Outskirts',  p: 0.40, defeats: 3, coinsPerHit: 1,  defeatReward: 4,   clearReward: 15,  size: 0.85, counterEvery: 5, counterChance: 0.20 },
    { id: 'goblin', name: 'Goblin',         area: 'Whispering Forest',  p: 0.25, defeats: 4, coinsPerHit: 2,  defeatReward: 8,   clearReward: 35,  size: 0.95, counterEvery: 4, counterChance: 0.30 },
    { id: 'orc',    name: 'Orc',            area: 'Echo Cave',          p: 0.15, defeats: 5, coinsPerHit: 3,  defeatReward: 15,  clearReward: 80,  size: 1.05, counterEvery: 4, counterChance: 0.40 },
    { id: 'knight', name: 'Dark Knight',    area: 'Ruined Castle',      p: 0.09, defeats: 5, coinsPerHit: 5,  defeatReward: 30,  clearReward: 160, size: 1.05, counterEvery: 3, counterChance: 0.45 },
    { id: 'beast',  name: 'Cursed Beast',   area: 'Cursed Lands',       p: 0.05, defeats: 5, coinsPerHit: 8,  defeatReward: 55,  clearReward: 320, size: 1.1,  counterEvery: 3, counterChance: 0.50 },
    { id: 'boss',   name: 'The Hollow King', area: "Hollow King's Keep", p: 0.02, defeats: 4, coinsPerHit: 12, defeatReward: 200, clearReward: 0,   size: 1.2,  counterEvery: 2, counterChance: 0.55, boss: true },
  ],

  // hits = independent defeat rolls per click. unlockStage is 0-based.
  weapons: [
    { id: 'wood',   name: 'Wooden Sword',    icon: '🪵', hits: 1, cost: 0,    unlockStage: 0, desc: 'A practice sword carved by your grandfather.',
      blade: '#b98a55', guard: '#6b4423', grip: '#4a2f1a', len: 42, guardW: 16, slash: '#f5deb3' },
    { id: 'iron',   name: 'Iron Sword',      icon: '🗡️', hits: 2, cost: 60,   unlockStage: 0, desc: 'Plain, sturdy steel. Strikes twice per click.',
      blade: '#b9c2cc', guard: '#6d6f73', grip: '#4a2f1a', len: 50, guardW: 20, slash: '#e6f0ff' },
    { id: 'knight', name: 'Knight Sword',    icon: '⚔️', hits: 3, cost: 400,  unlockStage: 2, desc: 'A royal guard blade. Strikes three times per click.',
      blade: '#e3e9f2', guard: '#d4a83a', grip: '#3b2a6b', len: 56, guardW: 24, slash: '#9fd4ff' },
    { id: 'legend', name: 'Legendary Sword', icon: '✨', hits: 5, cost: 2500, unlockStage: 3, desc: 'Hums with starlight. Strikes five times per click.',
      blade: '#c8f8ff', guard: '#f2c14e', grip: '#7a1f3d', len: 64, guardW: 28, slash: '#ffe27a', glow: '#7ff3ff' },
  ],

  // Armor tiers. reduction = percentage points taken off a monster's counterattack chance
  // (never below combat.minEnemyHit). body/trim/helmet are how it looks on the hero.
  armors: [
    { id: 'none',    name: 'No Armor',      icon: '👕', reduction: 0,    cost: 0,   unlockStage: 0, desc: 'Just your village tunic.' },
    { id: 'leather', name: 'Leather Armor', icon: '🧥', reduction: 0.10, cost: 45,  unlockStage: 0, desc: 'Boiled leather. Turns aside the clumsier blows.',
      body: '#8a5a2b', trim: '#5b3a1a' },
    { id: 'iron',    name: 'Iron Armor',    icon: '🛡️', reduction: 0.20, cost: 220, unlockStage: 1, desc: 'Riveted plates over chainmail.',
      body: '#9aa3ae', trim: '#5d646e' },
    { id: 'knight',  name: 'Knight Armor',  icon: '⚜️', reduction: 0.30, cost: 900, unlockStage: 3, desc: 'Polished royal plate with a full helm.',
      body: '#dfe6ee', trim: '#d4a83a', helmet: true },
  ],

  // Healing potions are carried and drunk during a fight (one per monster).
  healPotion: { name: 'Healing Potion', icon: '💖', baseCost: 20, costPerStage: 15, maxCarry: 3,
                desc: 'Restores one heart. Drink with the 💖 button or H. One per monster.' },

  // Levelled upgrades. costs.length = max level.
  upgrades: {
    charm: { name: 'Lucky Charm',     icon: '🍀', unlockStage: 0, costs: [60, 150, 350, 700, 1300],
             desc: 'Adds percentage points to EVERY hit\'s defeat chance (added, never multiplied).' },
    pouch: { name: 'Gold Pouch',      icon: '💰', perLevel: 0.5,  unlockStage: 0, costs: [40, 120, 300, 650, 1200],
             desc: '+50% coins earned per hit attempt, per level.' },
    crit:  { name: 'Critical Strike', icon: '💥', perLevel: 0.05, unlockStage: 1, costs: [120, 300, 650, 1100, 1700],
             desc: 'When a hit fails, a chance to Crit: that hit gets bonus defeat rolls. Separate from your sword\'s hits.' },
  },
  critBonusRolls: 2,

  // Temporary boost (strength set per difficulty) for `clicks` clicks. Price scales with stage.
  potion: { name: 'Luck Potion', icon: '🧪', clicks: 20, baseCost: 30, costPerStage: 30,
            desc: 'A fizzy brew that adds percentage points to every hit for a while.' },
};

// ---------------------------------------------------------------------
//  Story — fully replaceable. afterStage[i] plays after clearing stage i.
// ---------------------------------------------------------------------
const STORY = {
  hero: 'Rowan',
  portraits: { 'Elder Maren': '👵', 'Rowan': '🧑', 'Bram the Merchant': '🧔', '???': '❔', 'The Hollow King': '💀' },
  opening: [
    { who: 'Elder Maren', text: 'Rowan... the monsters grow bolder every night, and our village can no longer pay the guards.' },
    { who: 'Elder Maren', text: 'Strange thing, though. No blade truly wounds these creatures. One lucky strike and they simply vanish.' },
    { who: 'Rowan',       text: 'Then I\'ll keep swinging until luck is on my side. And every swing knocks a few coins loose, right?' },
    { who: 'Elder Maren', text: 'Ha! Gold for your trouble. Spend it well at Bram\'s shop. Fortune favours the prepared.' },
  ],
  afterStage: {
    0: [{ who: 'Rowan', text: 'The slimes are gone... but these coins they dropped bear the royal seal. Why would slimes carry the King\'s gold?' }],
    1: [{ who: 'Bram the Merchant', text: 'Goblin loot stamped with the King\'s crown? Something is rotten in the capital, lad. Try the orcs of Echo Cave.' }],
    2: [{ who: 'Rowan', text: 'The orcs were guarding a sealed door, marked with that same crown. It leads to the old castle.' }],
    3: [{ who: '???', text: 'You fight well, villager. But the curse on these lands answers only to its master.' }],
    4: [{ who: 'Rowan', text: 'Every monster I\'ve faced was bound to the same crown. The King himself is behind this.' }],
  },
  bossIntro: [
    { who: 'The Hollow King', text: 'So. The luckless villager reaches my keep at last.' },
    { who: 'The Hollow King', text: 'I traded my kingdom\'s fortune for eternity. Every coin you earned was once mine.' },
    { who: 'The Hollow King', text: 'Fate bends to my will. Strike me a hundred times. Your odds are nothing.' },
    { who: 'Rowan',           text: 'Then I\'ll strike a thousand times.' },
  ],
  ending: [
    { who: 'The Hollow King', text: 'Impossible... luck was never... yours to...' },
    { who: 'Elder Maren',     text: 'The curse is lifted! The kingdom\'s fortune flows back to its people.' },
    { who: 'Rowan',           text: 'Funny. I never had to be the strongest. Just stubborn enough to keep rolling the dice.' },
  ],
};
