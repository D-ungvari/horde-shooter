/** Player projectiles ("shots") and enemy projectiles ("bolts"). */
import { TAU, lerp } from '../core/math.js';
import { emit } from './world.js';
import { hurt, blast, slow, DIRECT } from './combat.js';
import { hurtPlayer } from './player.js';
import { nearestEnemy } from './targeting.js';
import { spawnZone } from './zones.js';

export function createShot() {
    return {
        kind: 'bullet', x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: 4, r0: 4, dmg: 0, pierce: 0, life: 0, maxLife: 1, age: 0,
        src: '', status: null, kb: 0, area: 0, s: null, color: '#fff', hit: [], bounces: 0, back: false, spin: 0, big: false, hits: 0, depth: 0,
    };
}

export function createBolt() {
    return { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, r: 6, dmg: 0, life: 0, by: '', kind: 'acid', spin: 0 };
}

/** `s` is the resolved weapon stats the shot was fired with. */
export function spawnShot(w, kind, src, s, x, y, angle, over) {
    const o = w.shots.acquire();
    if (!o) return null;
    const p = w.player;
    const speed = s.speed * (over?.speedMul ?? 1);
    o.kind = kind; o.src = src; o.s = s; o.color = s.color;
    o.x = o.px = x; o.y = o.py = y;
    o.vx = Math.cos(angle) * speed; o.vy = Math.sin(angle) * speed;
    o.r = o.r0 = s.r;
    o.dmg = s.dmg * p.might;
    o.pierce = (s.pierce || 0) + p.pierce;
    o.maxLife = o.life = s.life;
    o.age = 0;
    o.status = s.status || null;
    o.kb = s.kb || 0;
    o.area = (s.area || 0) * p.area;
    o.bounces = s.ricochet || s.bounces || 0;
    o.back = false; o.big = false; o.spin = angle; o.hits = 0; o.depth = 0;
    o.hit.length = 0;
    if (over) for (const k in over) if (k !== 'speedMul') o[k] = over[k];
    return o;
}

export function spawnBolt(w, x, y, angle, speed, dmg, by, r = 7, life = 4, kind = 'acid') {
    const b = w.bolts.acquire();
    if (!b) return null;
    b.x = b.px = x; b.y = b.py = y;
    b.vx = Math.cos(angle) * speed; b.vy = Math.sin(angle) * speed;
    b.r = r; b.dmg = dmg; b.life = life; b.by = by; b.kind = kind; b.spin = 0;
    return b;
}

const near = [];

export function updateShots(w, dt) {
    const p = w.player;
    for (let i = w.shots.count - 1; i >= 0; i--) {
        const o = w.shots.items[i];
        o.px = o.x; o.py = o.y;
        o.age += dt;
        o.life -= dt;
        o.spin += dt * 16;

        if (o.kind === 'boomerang') moveBoomerang(w, o, dt, p);
        else if (o.kind === 'flame') { const k = Math.exp(-2.2 * dt); o.vx *= k; o.vy *= k; o.r = o.r0 * lerp(0.6, 2.1, o.age / o.maxLife); }
        else if (o.kind === 'rocket' && o.age < 0.35) { const k = 1 + dt * 2.6; o.vx *= k; o.vy *= k; }

        o.x += o.vx * dt;
        o.y += o.vy * dt;

        if (o.life <= 0) { expire(w, o); continue; }

        // Fast shots sweep: test the midpoint too so they cannot tunnel through small enemies.
        const step2 = (o.x - o.px) ** 2 + (o.y - o.py) ** 2;
        let gone = false;
        const samples = step2 > o.r * o.r * 2.5 ? 2 : 1;
        for (let sIdx = 1; sIdx <= samples && !gone; sIdx++) {
            const t = sIdx / samples;
            w.grid.query(lerp(o.px, o.x, t), lerp(o.py, o.y, t), o.r, near);
            for (let n = 0; n < near.length; n++) {
                const e = near[n];
                if (e.dead || o.hit.includes(e.uid)) continue;
                if (strike(w, o, e)) { gone = true; break; }
            }
        }
        if (gone) w.shots.release(o);
    }
}

function moveBoomerang(w, o, dt, p) {
    const out = o.maxLife * 0.42;
    if (o.age < out) {
        const k = Math.exp(-2.4 * dt);
        o.vx *= k; o.vy *= k;
        return;
    }
    if (!o.back) { o.back = true; o.hit.length = 0; if (o.s.grow) o.r = o.r0 * (1 + o.s.grow); }
    const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
    if (d < p.r + 14) { o.life = 0; return; }
    const sp = o.s.speed * Math.min(1.6, (o.age - out) * 3);
    o.vx = (dx / d) * sp; o.vy = (dy / d) * sp;
    o.life = Math.max(o.life, 0.1); // always makes it home
}

/** Apply a shot to an enemy. Returns true when the shot is spent. */
function strike(w, o, e) {
    o.hit.push(e.uid);
    if (o.hit.length > 60) o.hit.shift();
    const sp = Math.hypot(o.vx, o.vy) || 1;
    const dirX = o.vx / sp, dirY = o.vy / sp;
    if (o.area > 0) { detonate(w, o); return true; }

    const killed = hurt(w, e, o.dmg, o.src, DIRECT, o.status, o.kb, dirX, dirY);
    const s = o.s;
    if (s.slow) slow(e, s.slow, 1);
    if (killed && s.split && o.depth === 0) {
        for (let k = 0; k < s.split; k++) {
            const a = Math.atan2(o.vy, o.vx) + w.rng.range(-0.9, 0.9);
            const c = spawnShot(w, 'bullet', o.src, s, e.x, e.y, a, { depth: 1, dmg: o.dmg * 0.5, life: 0.35, pierce: 0, r: o.r * 0.8 });
            if (c) c.hit.push(e.uid);
        }
    }
    if (o.kind === 'boomerang') return false;

    if (o.kind === 'saw') {
        o.hits++;
        if (o.bounces-- <= 0) return true;
        if (s.accel) { const k = 1 + s.accel; o.dmg *= 1 + Math.min(s.accel, 0.06); if (sp < 1100) { o.vx *= k; o.vy *= k; } }
        if (s.sawSplit && o.depth < 2 && o.hits % s.sawSplit === 0 && w.shots.count < 500) {
            const c = spawnShot(w, 'saw', o.src, s, o.x, o.y, w.rng.range(0, TAU), { depth: o.depth + 1, dmg: o.dmg * 0.7, life: Math.min(o.life, 2) });
            if (c) c.hit.push(e.uid);
        }
        if (o.hit.length > 5) o.hit.splice(0, o.hit.length - 5); // may revisit older targets
        retarget(w, o, 330, sp);
        return false;
    }
    if (o.pierce > 0) { o.pierce--; return false; }
    if (o.bounces > 0 && o.kind === 'bullet' && s.ricochet) {
        o.bounces--;
        o.life = Math.max(o.life, 0.4);
        return !retarget(w, o, 260, sp);
    }
    return true;
}

function retarget(w, o, range, sp) {
    const t = nearestEnemy(w, o.x, o.y, range, o.hit);
    if (!t) return false;
    const a = Math.atan2(t.y - o.y, t.x - o.x);
    o.vx = Math.cos(a) * sp; o.vy = Math.sin(a) * sp;
    return true;
}

function expire(w, o) {
    if (o.area > 0 && o.kind !== 'bullet') detonate(w, o);
    w.shots.release(o);
}

function detonate(w, o) {
    const s = o.s;
    const big = o.kind === 'rocket';
    emit(w, 'boom', o.x, o.y, o.area, big ? 'rocket' : 'small');
    blast(w, o.x, o.y, o.area, o.dmg, o.src, { kb: o.kb, status: o.status, flags: DIRECT });
    if (big && o.depth === 0) {
        if (s.fire) spawnZone(w, 'fire', o.x, o.y, o.area * 0.65, s.fire * w.player.duration, { dmg: o.dmg * 0.14, src: o.src, status: 'burn', tick: 0.4 });
        if (s.cluster) {
            const base = w.rng.range(0, TAU);
            for (let k = 0; k < s.cluster; k++) {
                const c = spawnShot(w, 'rocket', o.src, s, o.x, o.y, base + (k / s.cluster) * TAU, { depth: 1, dmg: o.dmg * 0.45, area: o.area * 0.6, life: 0.34, r: 5, speedMul: 0.7 });
                if (c) c.age = 0.4;
            }
        }
    }
}

export function updateBolts(w, dt) {
    const p = w.player;
    for (let i = w.bolts.count - 1; i >= 0; i--) {
        const b = w.bolts.items[i];
        b.px = b.x; b.py = b.y;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.spin += dt * 8;
        b.life -= dt;
        if (b.life <= 0) { w.bolts.release(b); continue; }
        const rr = b.r + p.r * 0.8;
        if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < rr * rr) {
            if (p.dashT > 0) continue; // dashing passes through
            hurtPlayer(w, b.dmg, b.by);
            emit(w, 'splat', b.x, b.y);
            w.bolts.release(b);
        }
    }
}
