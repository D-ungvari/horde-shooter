import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, snapshot, restore, isWaiting, drainEvents } from '../src/sim/world.js';
import { spawnEnemy } from '../src/sim/enemies.js';
import { hurt, applyStatus, kill } from '../src/sim/combat.js';
import { makeWeapon } from '../src/sim/weapons.js';
import { recalcStats } from '../src/sim/stats.js';
import { rollChoices, applyChoice, openChest, banish, MAX_WEAPONS } from '../src/sim/draft.js';
import { spawnPickup } from '../src/sim/pickups.js';
import { createBot } from '../src/sim/bot.js';
import { Pool } from '../src/core/pool.js';
import { Grid } from '../src/core/grid.js';
import { WEAPONS, EVOLUTIONS, MAX_WEAPON_LEVEL } from '../src/data/weapons.js';
import { REACTIONS } from '../src/data/reactions.js';
import { PASSIVES } from '../src/data/passives.js';
import { BOSSES } from '../src/data/enemies.js';
import { BIOMES } from '../src/data/biomes.js';
import { HEROES } from '../src/data/heroes.js';

const IDLE = { mx: 0, my: 0, aim: 0, auto: true, dash: false };

/** A world with no director, so tests control exactly what exists. */
function arena(opts) {
    const w = createWorld(opts);
    w.player.weapons = [];
    recalcStats(w);
    w.time = 0;
    return w;
}
const quiet = (w, n, input = IDLE) => { for (let i = 0; i < n; i++) { w.director.acc = -1e9; w.player.hp = w.player.maxHp; w.pendingLevels = 0; step(w, input); w.eventCount = 0; } };

function play(w, bot, seconds, immortal = false) {
    const end = w.time + seconds;
    while (w.time < end && !w.dead) {
        if (isWaiting(w)) bot.resolve(w);
        if (immortal) w.player.hp = w.player.maxHp;
        step(w, bot.input(w));
        w.eventCount = 0;
    }
    return w;
}
const sane = (w) => {
    for (const k of ['x', 'y', 'hp', 'xp', 'gold']) assert.ok(Number.isFinite(w.player[k]), `player.${k}`);
    for (let i = 0; i < w.enemies.count; i++) { const e = w.enemies.items[i]; assert.ok(Number.isFinite(e.x + e.y + e.hp), `${e.def.id} at ${e.x},${e.y} hp ${e.hp}`); }
};

test('pool: released objects are reused and the pool never overflows', () => {
    const p = new Pool(() => ({}), 3);
    const [a, b] = [p.acquire(), p.acquire()]; p.acquire();
    assert.equal(p.acquire(), null);
    p.release(a);
    assert.equal(p.count, 2);
    assert.equal(p.acquire(), a);
    assert.notEqual(a, b);
});

test('grid finds exactly the neighbours a brute-force search finds', () => {
    const w = arena({ seed: 5 });
    for (let i = 0; i < 300; i++) spawnEnemy(w, 'shambler', w.rng.range(-500, 500), w.rng.range(-500, 500));
    const g = new Grid(48, 1200);
    g.rebuild(w.enemies);
    for (let i = 0; i < 40; i++) {
        const x = w.rng.range(-500, 500), y = w.rng.range(-500, 500), r = w.rng.range(10, 200);
        const want = w.enemies.items.slice(0, w.enemies.count).filter((e) => Math.hypot(e.x - x, e.y - y) < r + e.r).length;
        assert.equal(g.query(x, y, r, []).length, want);
    }
});

test('the same seed replays the same run', () => {
    const run = () => { const w = play(createWorld({ seed: 42 }), createBot(), 100); return JSON.stringify([w.time, w.player.x, w.player.y, w.player.kills, w.player.xp, w.enemies.count, w.player.weapons.map((i) => i.id + i.level)]); };
    assert.equal(run(), run());
});

for (const [id, level] of [...Object.keys(WEAPONS).flatMap((k) => [[k, 1], [k, MAX_WEAPON_LEVEL]]), ...Object.keys(EVOLUTIONS).map((k) => [k, MAX_WEAPON_LEVEL])]) {
    test(`${id} level ${level} damages the horde`, () => {
        const w = arena({ seed: 9 });
        w.player.weapons = [makeWeapon(id, level)];
        recalcStats(w);
        for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; spawnEnemy(w, 'shambler', Math.cos(a) * (90 + i * 3), Math.sin(a) * (90 + i * 3)); }
        for (let i = 0; i < 60 * 9; i++) { const a = i / 90; quiet(w, 1, { ...IDLE, mx: Math.cos(a), my: Math.sin(a) }); }
        assert.ok(w.stats.damage[id] > 0, JSON.stringify(w.stats.damage));
        sane(w);
    });
}

test('all seven reactions can be triggered', () => {
    const w = arena({ seed: 3 });
    const at = (n) => { const e = spawnEnemy(w, 'brute', (n % 4) * 330 - 500, n < 4 ? -240 : 240); spawnEnemy(w, 'brute', (n % 4) * 330 - 460, n < 4 ? -240 : 240); return e; };
    const pairs = [['freeze', 'burn'], ['poison', 'burn'], ['freeze', 'poison'], ['shock', 'shock']];
    const es = Array.from({ length: 7 }, (_, i) => at(i));
    quiet(w, 25); // enemies are untouchable while they spawn in
    pairs.forEach(([a, b], i) => { applyStatus(w, es[i], a); applyStatus(w, es[i], b); });
    applyStatus(w, es[4], 'shock'); hurt(w, es[4], 1, 'pistol', 1);
    applyStatus(w, es[5], 'freeze'); kill(w, es[5], 'pistol');
    applyStatus(w, es[6], 'poison'); kill(w, es[6], 'pistol');
    quiet(w, 30);
    assert.deepEqual([...w.found].sort(), Object.keys(REACTIONS).sort());
});

test('frozen crowds shatter in a chain that ends', () => {
    const w = arena({ seed: 3 });
    for (let i = 0; i < 30; i++) { const e = spawnEnemy(w, 'swarmer', 300 + i * 30, 0); e.freeze = 60; e.hp = 1; }
    quiet(w, 1);
    kill(w, w.enemies.items[0], 'pistol');
    quiet(w, 240);
    assert.ok(w.chain.best >= 25, `chain ${w.chain.best}`);
    assert.equal(w.chain.n, 0);
});

test('a level 8 weapon plus its passive offers, then becomes, its evolution', () => {
    for (const id in WEAPONS) {
        const w = arena();
        w.player.weapons = [makeWeapon(id, MAX_WEAPON_LEVEL)];
        assert.ok(!rollChoices(w).some((c) => c.type === 'evolve'));
        w.player.passives = [{ id: WEAPONS[id].needs, level: 1 }];
        const c = rollChoices(w)[0];
        assert.equal(c.type, 'evolve');
        applyChoice(w, c);
        assert.deepEqual(w.player.weapons.map((i) => i.id), [WEAPONS[id].evolvesTo]);
    }
});

test('drafts respect slots, bans and running out of choices', () => {
    const w = createWorld({ seed: 1 });
    banish(w, 'lightning');
    for (let i = 0; i < 400; i++) {
        const cs = rollChoices(w);
        assert.ok(cs.length >= 1 && !cs.some((c) => c.id === 'lightning'));
        assert.equal(new Set(cs.map((c) => c.id)).size, cs.length);
        applyChoice(w, w.rng.pick(cs));
        assert.ok(w.player.weapons.length <= MAX_WEAPONS && w.player.passives.length <= 6);
    }
    assert.equal(rollChoices(w)[0].type, 'heal');
    w.pendingChests = 1;
    assert.ok(openChest(w).gold > 0);
    assert.equal(w.pendingChests, 0);
});

test('every passive changes a stat', () => {
    for (const id in PASSIVES) {
        const w = arena(), before = JSON.stringify(w.player);
        w.player.passives = [{ id, level: 1 }]; recalcStats(w);
        const after = JSON.stringify({ ...w.player, passives: [] });
        assert.notEqual(after, before, id);
    }
});

test('each boss fights, takes damage and dies, and the king ends the run', () => {
    for (const id in BOSSES) {
        const w = arena({ seed: 11 });
        w.boss = spawnEnemy(w, id, 320, 0);
        for (const f of [0.9, 0.6, 0.3]) { w.boss.hp = w.boss.maxHp * f; quiet(w, 60 * 8); sane(w); }
        hurt(w, w.boss, 1e9, 'pistol');
        assert.equal(w.boss, null);
        assert.equal(w.won, id === 'king');
        quiet(w, 5);
        assert.ok(w.pickups.count > 0);
    }
});

test('elite affixes: wardens shield, heralds hurry, volatiles burst', () => {
    const w = arena({ seed: 4 });
    const a = spawnEnemy(w, 'shambler', 400, 0), far = spawnEnemy(w, 'shambler', -400, 0);
    const boss = spawnEnemy(w, 'brute', 430, 30, { elite: true, affix: 'warden' });
    quiet(w, 40);
    assert.ok(a.ward > 0 && far.ward <= 0 && boss.ward <= 0);
    kill(w, boss, 'pistol'); quiet(w, 40);
    assert.ok(a.ward <= 0, 'shield lapses');
    const h = spawnEnemy(w, 'brute', a.x, 40, { elite: true, affix: 'herald' });
    quiet(w, 40); assert.ok(a.haste > 0);
    kill(w, h, 'pistol');
    kill(w, spawnEnemy(w, 'brute', 300, 40, { elite: true, affix: 'volatile' }), 'pistol');
    assert.equal(w.bolts.count, 16);
});

test('pickups do what they say', () => {
    const w = arena({ seed: 2 });
    for (let i = 0; i < 20; i++) spawnEnemy(w, 'shambler', 400, i * 10);
    for (const k of ['bomb', 'coin', 'frenzy', 'chest']) spawnPickup(w, k, 0, 0, 5);
    quiet(w, 60);
    assert.ok(w.player.kills >= 20 && w.player.gold >= 5 && w.player.frenzy > 0 && w.pendingChests === 1);
});

test('death stops the simulation; a revive prevents it once', () => {
    const w = createWorld({ meta: { revive: 1 } });
    w.player.hp = 1; w.enemies.clear();
    const touch = () => { w.player.inv = 0; w.player.hp = Math.min(w.player.hp, 1); spawnEnemy(w, 'brute', w.player.x, w.player.y, { instant: true }); step(w, IDLE); };
    touch(); assert.equal(w.dead, false); assert.equal(w.player.revives, 0);
    touch(); assert.equal(w.dead, true); assert.equal(w.stats.killedBy, 'brute');
    const t = w.time; step(w, IDLE); assert.equal(w.time, t);
});

test('a run survives being saved to JSON and restored', () => {
    const w = play(createWorld({ seed: 8, biome: 'volcano', hero: 'cryo' }), createBot(), 150);
    const r = restore(JSON.parse(JSON.stringify(snapshot(w))), {});
    for (const k of ['level', 'xp', 'xpNext', 'kills', 'gold', 'maxHp', 'might']) assert.equal(r.player[k], w.player[k], k);
    assert.equal(r.time, w.time);
    assert.deepEqual(r.player.weapons.map((i) => i.id), w.player.weapons.map((i) => i.id));
    sane(play(r, createBot(), 30));
});

for (const biome in BIOMES) test(`a full-length run holds up in ${biome}`, () => {
    const heroes = Object.keys(HEROES);
    const w = createWorld({ biome, hero: heroes[Object.keys(BIOMES).indexOf(biome) + 1], seed: 77 }), bot = createBot();
    let peak = 0;
    while (w.minutes < 16 && !w.won) {
        play(w, bot, 5, true); // immortal: this checks stability, not balance
        assert.ok(!w.dead); sane(w);
        peak = Math.max(peak, w.enemies.count);
    }
    assert.ok(peak > 200, `peak ${peak}`);
    assert.ok(w.found.size >= 2, `only found ${[...w.found]}`);
    assert.ok(w.stats.bosses >= 3);
});

test('events carry a type and are consumed once', () => {
    const w = createWorld(); let n = 0;
    for (let i = 0; i < 300; i++) step(w, IDLE);
    drainEvents(w, (e) => { assert.ok(e.type); n++; });
    assert.ok(n > 0);
    drainEvents(w, () => assert.fail());
});

test('the king takes the horde with him, and unspent picks survive a reload', () => {
    const w = arena({ seed: 9 });
    for (let i = 0; i < 40; i++) spawnEnemy(w, 'shambler', 200 + i * 10, 0);
    const king = spawnEnemy(w, 'king', 300, 0);
    kill(w, king, 'pistol');
    assert.ok(w.won);
    quiet(w, 120);
    assert.ok(!w.dead && w.enemies.items.slice(0, w.enemies.count).every((e) => e.dead || e.def.prop));
    w.pendingLevels = 2; w.pendingChests = 1;
    const r = restore(JSON.parse(JSON.stringify(snapshot(w))), {});
    assert.deepEqual([r.pendingLevels, r.pendingChests], [2, 1]);
});
