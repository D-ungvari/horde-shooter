/**
 * Keeps the pressure on: maintains the horde at the size the curve asks for,
 * schedules set pieces and bosses, and recycles stragglers.
 */
import { TAU, lerp, clamp } from '../core/math.js';
import { CURVE, BOSS_TIMES, EVENTS, hpScale } from '../data/waves.js';
import { BOSSES, AFFIXES } from '../data/enemies.js';
import { emit } from './world.js';
import { spawnEnemy } from './enemies.js';
import { kill } from './combat.js';

const MARGIN = 55;
const WARN = 1.3;
const SWEEP_TIME = 1.7, SWEEP_R = 1700; // fx.victory draws a ring with the same easing

/** Sample the curve at minute m. */
export function sampleCurve(m) {
    let i = 0;
    while (i < CURVE.length - 1 && CURVE[i + 1].m <= m) i++;
    const a = CURVE[i], b = CURVE[i + 1] || a;
    const t = b === a ? 0 : clamp((m - a.m) / (b.m - a.m), 0, 1);
    return { alive: lerp(a.alive, b.alive, t), rate: lerp(a.rate, b.rate, t), mix: a.mix };
}

export function createDirector(w) {
    const d = {
        acc: 0, bossIdx: 0, urnT: 6, recycleT: 0,
        next: EVENTS.map((e) => e.at),
        sweep: null, // the shockwave of the king's death, taking the horde with it
        pending: [], // announced set pieces about to land

        hpMul: () => hpScale(w.minutes) * w.biome.scale,
        ring: (world, id, n, r) => ring(world, id, n, r),
        bossDown(world, e) {
            if (world.boss === e) world.boss = null;
            emit(world, 'bossdown', e.x, e.y, e);
            if (e.def.id === 'king' && !world.won) {
                world.won = true;
                world.player.inv = Math.max(world.player.inv, 5);
                d.pending.length = 0;
                d.sweep = { x: e.x, y: e.y, t: 0 };
                emit(world, 'victory', e.x, e.y);
            }
        },
        save: () => ({ bossIdx: d.bossIdx, next: d.next }),
        load(s) { d.bossIdx = s.bossIdx; d.next = s.next; },
    };
    return d;
}

/** A point just outside the view. `side` 0-3 = top, right, bottom, left. */
function edgePoint(w, side, t, out) {
    const { hw, hh } = w.view, p = w.player;
    const s = lerp(-1, 1, t);
    if (side === 0) { out.x = p.x + s * hw; out.y = p.y - hh - MARGIN; }
    else if (side === 1) { out.x = p.x + hw + MARGIN; out.y = p.y + s * hh; }
    else if (side === 2) { out.x = p.x + s * hw; out.y = p.y + hh + MARGIN; }
    else { out.x = p.x - hw - MARGIN; out.y = p.y + s * hh; }
    return out;
}

const pt = { x: 0, y: 0 };

/** Random off-screen point, biased ahead of a moving player so running is not free. */
function spawnPoint(w) {
    const p = w.player, { hw, hh } = w.view;
    let side;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > 60 && w.rng.next() < 0.45) {
        side = Math.abs(p.vx) / hw > Math.abs(p.vy) / hh ? (p.vx > 0 ? 1 : 3) : (p.vy > 0 ? 2 : 0);
    } else side = w.rng.next() < hw / (hw + hh) ? (w.rng.next() < 0.5 ? 0 : 2) : (w.rng.next() < 0.5 ? 1 : 3);
    edgePoint(w, side, w.rng.next(), pt);
    pt.x += w.rng.range(-30, 30);
    pt.y += w.rng.range(-30, 30);
    return pt;
}

const resolveId = (w, id) => (id === 'special' ? w.biome.special : id);

function ring(w, id, n, r) {
    const p = w.player, off = w.rng.range(0, TAU);
    for (let i = 0; i < n; i++) {
        const a = off + (i / n) * TAU;
        spawnEnemy(w, id, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
    }
}

/** kind -> { text, build(w): spawn function run after the warning } */
const SET_PIECES = {
    swarm(w, side) {
        const id = w.rng.pick(w.minutes > 6 ? ['swarmer', 'bat', 'runner', 'swarmer'] : ['swarmer', 'bat']);
        const n = Math.round(14 + w.minutes * 5);
        warn(w, 'SWARM', side);
        return () => scatter(w, id, n, side);
    },
    rush(w, side) {
        warn(w, 'STAMPEDE', side);
        return () => { scatter(w, 'runner', Math.round(16 + w.minutes * 3), side); scatter(w, 'brute', 2 + Math.floor(w.minutes / 4), side); };
    },
    wall(w, side) {
        warn(w, 'THE WALL', side);
        return () => wall(w, side);
    },
    ring(w) {
        warn(w, 'SURROUNDED', -1);
        return () => ring(w, w.rng.pick(['shambler', 'runner', 'bat']), Math.round(26 + w.minutes * 2.5), 470);
    },
    encircle(w) {
        warn(w, 'ENCIRCLEMENT', -1);
        return () => { for (let s = 0; s < 4; s++) wall(w, s); };
    },
    elite(w, side) {
        return () => {
            const { mix } = sampleCurve(w.minutes);
            const pool = Object.keys(mix).filter((k) => k !== 'swarmer' && k !== 'exploder');
            const n = w.minutes < 5 ? 1 : w.minutes < 9 ? 2 : w.minutes < 12 ? 3 : 4;
            for (let i = 0; i < n; i++) {
                edgePoint(w, side, w.rng.range(0.2, 0.8), pt);
                const affix = w.minutes > 4 && w.rng.chance(0.5 + w.minutes * 0.03) ? w.rng.pick(Object.keys(AFFIXES)) : null;
                if (spawnEnemy(w, resolveId(w, w.rng.pick(pool)), pt.x, pt.y, { elite: true, affix }) && affix) emit(w, 'affix', pt.x, pt.y, affix);
            }
            emit(w, 'elite', pt.x, pt.y);
        };
    },
};

function warn(w, text, side) { emit(w, 'warn', w.player.x, w.player.y, text, side, WARN); }

function scatter(w, id, n, side) {
    for (let i = 0; i < n; i++) {
        edgePoint(w, side, w.rng.next(), pt);
        spawnEnemy(w, id, pt.x + w.rng.range(-70, 70), pt.y + w.rng.range(-70, 70));
    }
}

/** A solid line that marches straight across before breaking formation. */
function wall(w, side) {
    const { hw, hh } = w.view;
    const len = side % 2 === 0 ? hw * 2 : hh * 2;
    const id = w.minutes > 9 && w.rng.chance(0.4) ? 'brute' : 'shambler';
    const gap = id === 'brute' ? 50 : 33;
    const n = Math.floor(len / gap);
    const march = { t: 6, x: side === 1 ? -1 : side === 3 ? 1 : 0, y: side === 0 ? 1 : side === 2 ? -1 : 0 };
    const rows = id === 'brute' ? 1 : w.minutes > 8 ? 3 : 2;
    for (let row = 0; row < rows; row++) {
        for (let i = 0; i <= n; i++) {
            edgePoint(w, side, i / n, pt);
            spawnEnemy(w, id, pt.x - march.x * row * 30, pt.y - march.y * row * 30, { march });
        }
    }
}

export function updateDirector(w, dt) {
    const d = w.director, m = w.minutes;
    if (d.sweep) {
        const s = d.sweep;
        s.t += dt;
        const r = SWEEP_R * (1 - (1 - Math.min(1, s.t / SWEEP_TIME)) ** 3);
        for (let i = 0; i < w.enemies.count; i++) {
            const e = w.enemies.items[i];
            if (!e.dead && !e.def.boss && Math.hypot(e.x - s.x, e.y - s.y) < r) kill(w, e, 'bomb');
        }
        w.bolts.clear();
        if (s.t > SWEEP_TIME) d.sweep = null;
        return;
    }
    if (w.won && !w.endless) return; // nothing new until the player chooses to go on
    if (w.tick === 1 && m < 0.1) ring(w, 'shambler', 7, 330); // something to shoot straight away

    // Bosses. After the king falls the schedule loops for endless mode.
    if (d.bossIdx < BOSS_TIMES.length ? m >= BOSS_TIMES[d.bossIdx] : w.endless && !w.boss && m >= 17 + (d.bossIdx - BOSS_TIMES.length) * 1.5) {
        const i = d.bossIdx++;
        const id = i === BOSS_TIMES.length - 1 ? 'king' : w.biome.bosses[i % 4];
        const side = w.rng.int(0, 3);
        edgePoint(w, side, 0.5, pt);
        if (id === 'king') cull(w); // clear the stage
        w.boss = spawnEnemy(w, id, pt.x, pt.y);
        if (w.boss) emit(w, 'boss', pt.x, pt.y, BOSSES[id]);
    }

    for (let i = 0; i < EVENTS.length; i++) {
        const ev = EVENTS[i];
        if (m < d.next[i] || d.next[i] > ev.until) continue;
        d.next[i] += ev.every;
        if (w.boss && ev.kind !== 'elite' && ev.kind !== 'swarm') continue;
        d.pending.push({ t: ev.kind === 'elite' ? 0 : WARN, fn: SET_PIECES[ev.kind](w, w.rng.int(0, 3)) });
    }
    for (let i = d.pending.length - 1; i >= 0; i--) {
        if ((d.pending[i].t -= dt) <= 0) d.pending.splice(i, 1)[0].fn();
    }

    // Baseline population. The further below target, the faster it refills.
    const c = sampleCurve(m);
    const target = c.alive * (w.boss ? (w.boss.def.id === 'king' ? 0.45 : 0.6) : 1);
    const deficit = target - w.enemies.count;
    if (deficit > 0) {
        d.acc += c.rate * clamp(0.35 + (deficit / target) * 1.1, 0, 1.3) * dt;
        while (d.acc >= 1) {
            d.acc--;
            const id = resolveId(w, w.rng.weighted(c.mix));
            const s = spawnPoint(w);
            spawnEnemy(w, id, s.x, s.y);
        }
    }

    if ((d.urnT -= dt) <= 0) {
        d.urnT = 11;
        let urns = 0;
        for (let i = 0; i < w.enemies.count; i++) if (w.enemies.items[i].def.prop) urns++;
        if (urns < 6) { const s = spawnPoint(w); spawnEnemy(w, 'urn', s.x, s.y); }
    }

    if ((d.recycleT -= dt) <= 0) { d.recycleT = 0.5; recycle(w); }
}

/** Enemies left far behind are moved ahead of the player instead of being wasted. */
function recycle(w) {
    const p = w.player, lx = w.view.hw * 1.75, ly = w.view.hh * 2.1;
    for (let i = 0; i < w.enemies.count; i++) {
        const e = w.enemies.items[i];
        if (e.dead || e.def.boss) continue;
        if (Math.abs(e.x - p.x) < lx && Math.abs(e.y - p.y) < ly) continue;
        const s = spawnPoint(w);
        e.x = e.px = s.x; e.y = e.py = s.y;
        e.marchT = 0; e.kx = e.ky = 0;
    }
}

function cull(w) {
    for (let i = 0; i < w.enemies.count; i++) {
        const e = w.enemies.items[i];
        if (!e.dead && !e.elite && !e.def.prop) { e.dead = true; emit(w, 'fade', e.x, e.y, e); }
    }
}
