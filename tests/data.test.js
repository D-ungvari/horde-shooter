import test from 'node:test';
import assert from 'node:assert/strict';
import { WEAPONS, EVOLUTIONS, MAX_WEAPON_LEVEL, getWeaponStats } from '../src/data/weapons.js';
import { PASSIVES } from '../src/data/passives.js';
import { HEROES } from '../src/data/heroes.js';
import { BIOMES } from '../src/data/biomes.js';
import { ENEMIES, BOSSES } from '../src/data/enemies.js';
import { UPGRADES } from '../src/data/meta.js';
import { CURVE } from '../src/data/waves.js';
import { createWorld } from '../src/sim/world.js';

test('every weapon has a full level track and a reachable evolution', () => {
    for (const [id, w] of Object.entries(WEAPONS)) {
        assert.equal(w.levels.length, MAX_WEAPON_LEVEL - 1, id);
        assert.ok(PASSIVES[w.needs], `${id} needs unknown passive ${w.needs}`);
        assert.equal(EVOLUTIONS[w.evolvesTo]?.from, id);
    }
    assert.equal(Object.keys(EVOLUTIONS).length, Object.keys(WEAPONS).length);
});

test('weapon stats are finite at every level', () => {
    for (const id in WEAPONS) for (let l = 1; l <= MAX_WEAPON_LEVEL; l++) {
        const s = getWeaponStats(id, l);
        for (const k in s) if (typeof s[k] === 'number') assert.ok(Number.isFinite(s[k]) && s[k] >= 0, `${id} L${l} ${k}`);
    }
});

test('heroes, biomes and waves reference things that exist', () => {
    for (const h of Object.values(HEROES)) assert.ok(WEAPONS[h.weapon]);
    for (const b of Object.values(BIOMES)) { assert.ok(ENEMIES[b.special]); for (const x of b.bosses) assert.ok(BOSSES[x]); if (b.unlock) assert.ok(BIOMES[b.unlock.biome]); }
    for (const c of CURVE) for (const id in c.mix) assert.ok(id === 'special' || ENEMIES[id], id);
});

test('every permanent upgrade and passive changes the player', () => {
    const base = createWorld().player;
    const view = (p) => JSON.stringify({ ...p, weapons: 0, passives: 0 });
    for (const id in UPGRADES) assert.notEqual(view(createWorld({ meta: { [id]: 1 } }).player), view(base), id);
});
