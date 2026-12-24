/**
 * Enemy definitions. Health is the value at minute 0; see scaling in sim/enemies.js.
 * `kbr` is knockback resistance (0 = flies everywhere, 1 = immovable).
 */
export const ENEMIES = {
    shambler:   { name: 'Shambler',   hp: 12, speed: 52,  dmg: 8,  r: 15, xp: 1,  kbr: 0,    ai: 'chase',  color: '#5fc24d', desc: 'Fodder. Comes in walls.' },
    runner:     { name: 'Runner',     hp: 8,  speed: 108, dmg: 6,  r: 12, xp: 1,  kbr: 0.1,  ai: 'chase',  color: '#ff5b52', desc: 'Lean and fast. Outflanks you.' },
    bat:        { name: 'Bat',        hp: 6,  speed: 92,  dmg: 5,  r: 11, xp: 1,  kbr: 0,    ai: 'weave',  color: '#b565e8', desc: 'Weaves, so it is hard to hit.', flying: true },
    swarmer:    { name: 'Swarmer',    hp: 4,  speed: 128, dmg: 3,  r: 8,  xp: 1,  kbr: 0,    ai: 'swarm',  color: '#5d6a8f', desc: 'Tiny. Never alone.' },
    spitter:    { name: 'Spitter',    hp: 18, speed: 50,  dmg: 8,  r: 14, xp: 3,  kbr: 0.2,  ai: 'ranged', color: '#b4d63c', desc: 'Keeps its distance and spits acid.', range: 330, cd: 3.0, shot: 190 },
    brute:      { name: 'Brute',      hp: 85, speed: 42,  dmg: 18, r: 25, xp: 8,  kbr: 0.75, ai: 'chase',  color: '#ff9330', desc: 'An armoured slab. Shoves the crowd ahead of it.' },
    exploder:   { name: 'Exploder',   hp: 14, speed: 86,  dmg: 10, r: 14, xp: 3,  kbr: 0,    ai: 'bomber', color: '#ff3b30', desc: 'Detonates near you. The blast hurts its friends more.', blast: 90, blastDmg: 17 },
    // One specialist per biome.
    bonecaller: { name: 'Bonecaller', hp: 40, speed: 46,  dmg: 8,  r: 16, xp: 8,  kbr: 0.3,  ai: 'summoner', color: '#e8dfc4', desc: 'Raises shamblers from a distance. Kill it first.', range: 360, cd: 5.5 },
    magmite:    { name: 'Magmite',    hp: 34, speed: 58,  dmg: 12, r: 16, xp: 5,  kbr: 0.4,  ai: 'chase',  color: '#ff6a1f', desc: 'Leaves burning ground where it walks and where it dies.', trail: true },
    blinker:    { name: 'Blinker',    hp: 22, speed: 62,  dmg: 10, r: 13, xp: 4,  kbr: 0.1,  ai: 'blink',  color: '#7d6bff', desc: 'Skips through space towards you.', cd: 2.6 },
    // Breakable scenery that drops pickups.
    urn:        { name: 'Urn',        hp: 1,  speed: 0,   dmg: 0,  r: 14, xp: 0,  kbr: 1,    ai: 'none',   color: '#c9a36a', prop: true },
};

export const BOSSES = {
    colossus: { name: 'Flesh Colossus',  title: 'The ground remembers its weight', hp: 1500, speed: 46, dmg: 24, r: 50, xp: 90,  kbr: 0.95, ai: 'colossus', color: '#d9764a' },
    queen:    { name: 'Hive Queen',      title: 'Mother of the swarm',             hp: 1350, speed: 62, dmg: 18, r: 42, xp: 100, kbr: 0.95, ai: 'queen',    color: '#a857d8' },
    knight:   { name: 'Infernal Knight', title: 'It only knows forward',           hp: 1600, speed: 64, dmg: 26, r: 38, xp: 110, kbr: 0.95, ai: 'knight',   color: '#ff5722' },
    elder:    { name: 'Elder Spitter',   title: 'Older than the graves',           hp: 1450, speed: 44, dmg: 20, r: 44, xp: 120, kbr: 0.95, ai: 'elder',    color: '#8fbf2f' },
    king:     { name: 'The Hollow King', title: 'The horde has a master',          hp: 5200, speed: 58, dmg: 32, r: 56, xp: 300, kbr: 1,    ai: 'king',     color: '#cfd6ff' },
};

/** Elites can carry one of these from minute 4. Each asks the player to pick a target. */
export const AFFIXES = {
    warden:   { name: 'Warden',   color: '#5fc7ff', radius: 190, desc: 'Shields everything near it. Kill it first.' },
    herald:   { name: 'Herald',   color: '#ff5a4a', radius: 210, desc: 'Drives the horde around it into a sprint.' },
    volatile: { name: 'Volatile', color: '#ff6fc0', radius: 0,   desc: 'Fires in every direction, and once more when it dies.' },
};
export const WARD = 0.4;   // damage taken under a Warden
export const HASTE = 1.5;  // speed near a Herald

for (const [id, d] of Object.entries(ENEMIES)) { d.id = id; d.boss = false; }
for (const [id, d] of Object.entries(BOSSES)) { d.id = id; d.boss = true; }

export const getEnemyDef = (id) => ENEMIES[id] || BOSSES[id];
