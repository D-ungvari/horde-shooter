/** Persistent ground effects ("zones") and delayed, telegraphed attacks ("teles"). */
import { segDist2, clamp } from '../core/math.js';
import { emit } from './world.js';
import { hurt, blast, applyStatus, slow, push, DOT, DIRECT } from './combat.js';
import { hurtPlayer, healPlayer } from './player.js';

export function createZone() {
    return {
        kind: 'fire', x: 0, y: 0, r: 0, r0: 0, life: 0, maxLife: 1, tick: 0.5, tickT: 0, dmg: 0, src: '', status: null,
        hostile: false, slow: 0, swell: 0, heal: 0, seed: 0, armT: 0, trigger: 0, kb: 0, chain: false,
        pull: 0, blast: 0, crush: 0, again: false, spreadOnKill: 0, fuse: -1, follow: false,
    };
}

const DEFAULTS = {
    tick: 0.5, dmg: 0, src: 'zone', status: null, hostile: false, slow: 0, swell: 0, heal: 0, armT: 0, trigger: 0, kb: 0,
    chain: false, pull: 0, blast: 0, crush: 0, again: false, spreadOnKill: 0, fuse: -1, follow: false,
};

export function spawnZone(w, kind, x, y, r, life, opts) {
    let z = w.zones.acquire();
    if (!z) return null;
    z.kind = kind; z.x = x; z.y = y; z.r = z.r0 = r; z.life = z.maxLife = life;
    z.seed = w.rng.next();
    for (const k in DEFAULTS) z[k] = opts?.[k] ?? DEFAULTS[k];
    z.tickT = z.tick * 0.3;
    return z;
}

const near = [];

export function updateZones(w, dt) {
    const p = w.player;
    for (let i = w.zones.count - 1; i >= 0; i--) {
        const z = w.zones.items[i];
        z.life -= dt;
        if (z.follow) { z.x = p.x; z.y = p.y; }
        if (z.swell) z.r = z.r0 * (1 + z.swell * (1 - z.life / z.maxLife));

        if (z.kind === 'mine') { if (updateMine(w, z, dt)) w.zones.release(z); continue; }
        if (z.kind === 'hole') { if (updateHole(w, z, dt)) w.zones.release(z); continue; }
        if (z.life <= 0) { w.zones.release(z); continue; }

        z.tickT -= dt;
        if (z.tickT > 0) continue;
        z.tickT += z.tick;

        const dx = p.x - z.x, dy = p.y - z.y;
        const touching = dx * dx + dy * dy < (z.r + p.r * 0.4) ** 2;
        if (z.hostile) {
            if (touching && !(p.fireproof && z.kind !== 'acid')) hurtPlayer(w, z.dmg, z.kind);
            // Hostile ground is dangerous to the horde too, just less so.
            if (z.kind === 'lava') {
                for (const e of w.grid.query(z.x, z.y, z.r, near)) if (!e.dead && !e.def.trail && !e.def.boss) hurt(w, e, z.dmg * 0.5 * e.hpMul, 'hazard', DOT, 'burn');
            }
            continue;
        }
        if (z.heal && touching) healPlayer(w, z.heal * z.tick, true);
        const list = w.grid.query(z.x, z.y, z.r, []);
        for (const e of list) {
            if (e.dead) continue;
            if (z.slow) slow(e, z.slow, z.tick + 0.15);
            const died = hurt(w, e, z.dmg, z.src, DOT, z.status);
            if (died && z.spreadOnKill && w.rng.next() < z.spreadOnKill && w.zones.count < 120) {
                spawnZone(w, z.kind, e.x, e.y, Math.max(34, z.r0 * 0.6), 2.2, { tick: z.tick, dmg: z.dmg * 0.7, src: z.src, status: z.status, slow: z.slow, spreadOnKill: z.spreadOnKill * 0.5 });
            }
        }
    }
}

function updateMine(w, z, dt) {
    if (z.armT > 0) { z.armT -= dt; return false; }
    if (z.fuse >= 0) {
        z.fuse -= dt;
        if (z.fuse < 0) return boom(w, z);
        return false;
    }
    if (z.life <= 0) return boom(w, z);
    if (w.grid.query(z.x, z.y, 14 + z.trigger, near).some((e) => !e.dead && !e.def.prop)) return boom(w, z);
    return false;
}

function boom(w, z) {
    emit(w, 'boom', z.x, z.y, z.r, 'mine');
    blast(w, z.x, z.y, z.r, z.dmg, z.src, { kb: z.kb, flags: DIRECT });
    if (z.chain) {
        for (let i = 0; i < w.zones.count; i++) {
            const o = w.zones.items[i];
            if (o !== z && o.kind === 'mine' && o.fuse < 0 && Math.hypot(o.x - z.x, o.y - z.y) < z.r + 40) { o.fuse = 0.09; o.armT = 0; }
        }
    }
    return true;
}

function updateHole(w, z, dt) {
    const list = w.grid.query(z.x, z.y, z.r, []);
    const ramp = clamp((z.maxLife - z.life) * 3, 0, 1);
    for (const e of list) {
        if (e.dead || e.def.prop) continue;
        const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1;
        const f = z.pull * ramp * (1 - e.kbr * 0.9) * dt;
        const mv = Math.min(f, d);
        e.x += (dx / d) * mv + (-dy / d) * mv * 0.5;
        e.y += (dy / d) * mv + (dx / d) * mv * 0.5;
        slow(e, 0.25, 0.1);
    }
    z.tickT -= dt;
    if (z.crush && z.tickT <= 0) {
        z.tickT += 0.4;
        for (const e of list) hurt(w, e, z.crush * w.player.might * 0.4, z.src, DOT);
    }
    if (z.life > 0) return false;
    emit(w, 'collapse', z.x, z.y, z.blast);
    blast(w, z.x, z.y, z.blast, z.dmg, z.src, { kb: z.kb, flags: DIRECT });
    if (z.again) {
        spawnZone(w, 'hole', z.x, z.y, z.r * 0.7, 0.9, { dmg: z.dmg * 0.6, src: z.src, pull: z.pull, blast: z.blast * 0.8, crush: z.crush, kb: z.kb });
    }
    return true;
}

// ---------------------------------------------------------------- telegraphs

export function createTele() {
    return { shape: 'circle', x: 0, y: 0, x2: 0, y2: 0, r: 0, t: 0, dur: 1, dmg: 0, by: '', after: null, hurtsHorde: false, look: 'slam' };
}

/**
 * Announce an attack, then land it after `dur` seconds.
 * circle: radius r. line: from (x,y) to (x2,y2), half-width r.
 */
export function telegraph(w, shape, x, y, r, dur, dmg, by, { x2 = 0, y2 = 0, after = null, hurtsHorde = false, look = 'slam' } = {}) {
    const t = w.teles.acquire();
    if (!t) return null;
    t.shape = shape; t.x = x; t.y = y; t.r = r; t.t = 0; t.dur = dur; t.dmg = dmg; t.by = by;
    t.x2 = x2; t.y2 = y2; t.after = after; t.hurtsHorde = hurtsHorde; t.look = look;
    return t;
}

export function updateTeles(w, dt) {
    const p = w.player;
    for (let i = w.teles.count - 1; i >= 0; i--) {
        const t = w.teles.items[i];
        t.t += dt;
        if (t.t < t.dur) continue;
        const inside = t.shape === 'circle'
            ? (p.x - t.x) ** 2 + (p.y - t.y) ** 2 < (t.r + p.r * 0.5) ** 2
            : segDist2(p.x, p.y, t.x, t.y, t.x2, t.y2) < (t.r + p.r * 0.5) ** 2;
        if (inside && t.dmg > 0) hurtPlayer(w, t.dmg, t.by);
        if (t.shape === 'circle') emit(w, 'impact', t.x, t.y, t.r, t.look);
        if (t.hurtsHorde) blast(w, t.x, t.y, t.r, 45 * w.director.hpMul(), 'hazard', { kb: 380, status: t.look === 'eruption' ? 'burn' : null });
        const after = t.after;
        const x = t.x, y = t.y, r = t.r, dmg = t.dmg;
        w.teles.release(t);
        if (after) after(w, x, y, r, dmg);
    }
}

/** Shared by boss attacks and hazards. */
export const aftermath = {
    lava: (w, x, y, r, dmg) => { spawnZone(w, 'lava', x, y, r * 0.8, 4, { dmg: dmg * 0.35, hostile: true }); },
    acid: (w, x, y, r, dmg) => { spawnZone(w, 'acid', x, y, r * 0.95, 4.5, { dmg: dmg * 0.5, hostile: true }); },
};

export { applyStatus, push };
