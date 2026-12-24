/**
 * The simulation. Knows nothing about the DOM, canvas or audio: it takes input,
 * advances by fixed ticks and appends to an event queue that presentation layers
 * drain. Everything random goes through the world's seeded RNG, so a seed plus
 * the same inputs always replays the same run (and it runs headless in Node).
 */
import { Rng } from '../core/rng.js';
import { Pool } from '../core/pool.js';
import { Grid } from '../core/grid.js';
import { BIOMES } from '../data/biomes.js';
import { HEROES } from '../data/heroes.js';
import { recalcStats, xpForLevel } from './stats.js';
import { createEnemy, updateEnemies } from './enemies.js';
import { createShot, createBolt, updateShots, updateBolts } from './shots.js';
import { createZone, createTele, updateZones, updateTeles } from './zones.js';
import { createGem, createPickup, updateGems, updatePickups } from './pickups.js';
import { updateWeapons, makeWeapon } from './weapons.js';
import { updateReactions } from './reactions.js';
import { createDirector, updateDirector } from './director.js';
import { updateHazards } from './hazards.js';
import { updatePlayer } from './player.js';

export const TICK = 1 / 60;

export const CAPS = { enemies: 1200, shots: 900, bolts: 300, zones: 260, teles: 80, gems: 900, pickups: 80 };

export function createWorld({ biome = 'graveyard', hero = 'gunner', seed = 1, meta = {} } = {}) {
    const w = {
        seed, rng: new Rng(seed),
        biomeId: biome, biome: BIOMES[biome],
        time: 0, minutes: 0, tick: 0,
        meta,
        view: { hw: 640, hh: 360 },
        player: {
            hero, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: 13,
            hp: 0, maxHp: 0, inv: 0, aim: 0, faceX: 1, moving: false,
            dashT: 0, dashCdT: 0, dashX: 1, dashY: 0, rooted: 0, frenzy: 0,
            level: 1, xp: 0, xpNext: xpForLevel(1), kills: 0, gold: 0,
            weapons: [], passives: [], rerolls: 0, banishes: 0, revives: 0, banned: [],
        },
        enemies: new Pool(createEnemy, CAPS.enemies),
        shots: new Pool(createShot, CAPS.shots),
        bolts: new Pool(createBolt, CAPS.bolts),
        zones: new Pool(createZone, CAPS.zones),
        teles: new Pool(createTele, CAPS.teles),
        gems: new Pool(createGem, CAPS.gems),
        pickups: new Pool(createPickup, CAPS.pickups),
        grid: new Grid(48, CAPS.enemies),
        beams: [],          // rebuilt each tick by beam weapons, read by the renderer
        queue: [],          // delayed reactions, so cascades ripple outward
        chain: { n: 0, t: 0, best: 0 },
        streak: { n: 0, best: 0 } /* kills since last taking damage */,
        nextUid: 1,
        boss: null,
        pendingLevels: 0, pendingChests: 0,
        dead: false, won: false, endless: false,
        found: new Set(),   // reactions triggered this run
        stats: { damage: {}, taken: 0, healed: 0, reactions: 0, bosses: 0, elites: 0, killedBy: null },
        events: [], eventCount: 0,
    };
    w.director = createDirector(w);
    w.player.weapons.push(makeWeapon(HEROES[hero].weapon));
    recalcStats(w);
    const p = w.player;
    p.hp = p.maxHp;
    p.rerolls = p.baseRerolls;
    p.banishes = p.baseBanishes;
    p.revives = p.baseRevives;
    return w;
}

/** Append a presentation event. Objects are recycled between drains. */
export function emit(w, type, x = 0, y = 0, a = 0, b = 0, c = 0, d = 0) {
    if (w.eventCount >= 2000) return;
    const e = w.events[w.eventCount] || (w.events[w.eventCount] = {});
    e.type = type; e.x = x; e.y = y; e.a = a; e.b = b; e.c = c; e.d = d;
    w.eventCount++;
}

export function drainEvents(w, fn) {
    for (let i = 0; i < w.eventCount; i++) fn(w.events[i]);
    w.eventCount = 0;
}

/** True when the app must resolve a level-up or chest before stepping again. */
export const isWaiting = (w) => w.pendingLevels > 0 || w.pendingChests > 0;

/**
 * Advance one tick.
 * input: { mx, my, aim, auto, dash }  move vector, aim angle, auto-aim flag, dash pressed
 */
export function step(w, input) {
    if (w.dead) return;
    const dt = TICK;
    w.time += dt;
    w.minutes = w.time / 60;
    w.tick++;

    // Enemies are only ever released here, so grid indices stay valid all tick.
    for (let i = w.enemies.count - 1; i >= 0; i--) {
        if (w.enemies.items[i].dead) w.enemies.release(w.enemies.items[i]);
    }
    w.grid.rebuild(w.enemies);

    updatePlayer(w, input, dt);
    updateDirector(w, dt);
    updateHazards(w, dt);
    updateWeapons(w, dt);
    updateShots(w, dt);
    updateZones(w, dt);
    updateTeles(w, dt);
    updateReactions(w, dt);
    updateEnemies(w, dt);
    updateBolts(w, dt);
    updateGems(w, dt);
    updatePickups(w, dt);
}

/** Everything needed to resume a run. Enemies are not stored; the horde refills. */
export function snapshot(w) {
    const p = w.player;
    return {
        v: 2, seed: w.rng.s, biome: w.biomeId, time: w.time, endless: w.endless, won: w.won,
        pending: [w.pendingLevels, w.pendingChests],
        director: w.director.save(),
        found: [...w.found], stats: w.stats, best: { chain: w.chain.best, streak: w.streak.best },
        player: {
            hero: p.hero, hp: p.hp, level: p.level, xp: p.xp, kills: p.kills, gold: p.gold,
            rerolls: p.rerolls, banishes: p.banishes, revives: p.revives, banned: p.banned,
            weapons: p.weapons.map((i) => ({ id: i.id, level: i.level })),
            passives: p.passives.map((i) => ({ id: i.id, level: i.level })),
        },
    };
}

export function restore(snap, meta) {
    const w = createWorld({ biome: snap.biome, hero: snap.player.hero, seed: snap.seed, meta });
    const { weapons, passives, ...rest } = snap.player;
    const p = w.player;
    p.weapons = weapons.map((i) => makeWeapon(i.id, i.level));
    p.passives = passives.map((i) => ({ ...i }));
    recalcStats(w);
    Object.assign(p, rest);
    p.xpNext = xpForLevel(p.level);
    p.inv = 2;
    w.time = snap.time;
    w.minutes = w.time / 60;
    w.endless = snap.endless;
    w.won = snap.won;
    [w.pendingLevels, w.pendingChests] = snap.pending || [0, 0];
    w.found = new Set(snap.found);
    w.stats = snap.stats;
    w.chain.best = snap.best.chain;
    w.streak.best = snap.best.streak;
    w.director.load(snap.director);
    return w;
}
