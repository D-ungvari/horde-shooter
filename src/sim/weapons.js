/** Weapon firing. One function per pattern; all numbers live in data/weapons.js. */
import { TAU, angleDiff, segDist2, lerp } from '../core/math.js';
import { getWeaponStats } from '../data/weapons.js';
import { emit } from './world.js';
import { hurt, blast, applyStatus, slow, DIRECT, DOT } from './combat.js';
import { healPlayer } from './player.js';
import { spawnShot } from './shots.js';
import { spawnZone } from './zones.js';
import { nearestEnemy, densestPack, isTargetable } from './targeting.js';

/** A weapon in a player's slot. Mutable per-weapon state lives here, not in module globals. */
export const makeWeapon = (id, level = 1) => ({ id, level, cd: 0.2, cdMax: 1, n: 0, angle: 0, t: 0, focus: 0, focusT: 0, pending: [] });

export function updateWeapons(w, dt) {
    const p = w.player;
    w.beams.length = 0;
    const frenzy = p.frenzy > 0 ? 1.7 : 1;
    for (const it of p.weapons) {
        const s = getWeaponStats(it.id, it.level);
        for (let i = it.pending.length - 1; i >= 0; i--) {
            if ((it.pending[i].t -= dt) <= 0) it.pending.splice(i, 1)[0].fn();
        }
        const rate = (s.kind === 'aimed' ? p.haste : 1 / (1 - p.cdr)) * frenzy;
        if (s.pattern === 'orbit') { orbit(w, it, s, dt, rate); continue; }
        if (s.pattern === 'beam') { beam(w, it, s, dt, rate); continue; }
        it.cdMax = s.cd / rate;
        it.cd -= dt;
        // Allow several shots per tick so very fast weapons are not capped by the tick rate.
        let guard = 4;
        while (it.cd <= 0 && guard-- > 0) {
            if (!fire[s.pattern](w, it, s)) { it.cd = 0.08; break; } // nothing to shoot; look again soon
            it.cd += it.cdMax;
        }
    }
}

const fan = (i, n, gap) => (i - (n - 1) / 2) * gap;

const fire = {
    bullet(w, it, s) {
        const p = w.player;
        const n = s.count + p.multi;
        it.n++;
        const lance = s.lance && it.n % s.lance === 0;
        for (let i = 0; i < n; i++) {
            const a = p.aim + fan(i, n, 0.085) + (s.jitter ? w.rng.range(-s.jitter, s.jitter) : 0);
            const over = lance ? { big: true, r: s.r * 1.9, pierce: 99, bounces: 0 } : null;
            const o = spawnShot(w, 'bullet', it.id, s, p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, a, over);
            if (!o) break;
            if (lance) o.dmg *= 3;
            o.area = s.explosive && it.n % s.explosive === 0 && i === 0 ? 52 * p.area : 0;
        }
        emit(w, 'shoot', p.x, p.y, it.id, p.aim);
        return true;
    },
    spread(w, it, s) {
        const p = w.player;
        const n = s.count + p.multi * 2;
        for (let i = 0; i < n; i++) {
            const a = p.aim + (n > 1 ? (i / (n - 1) - 0.5) * s.spread : 0) + w.rng.range(-0.04, 0.04);
            spawnShot(w, 'pellet', it.id, s, p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, a, { speedMul: w.rng.range(0.88, 1.08) });
        }
        emit(w, 'shoot', p.x, p.y, it.id, p.aim);
        return true;
    },
    rocket(w, it, s) {
        const p = w.player;
        const n = s.count + p.multi;
        for (let i = 0; i < n; i++) spawnShot(w, 'rocket', it.id, s, p.x, p.y, p.aim + fan(i, n, 0.22), { pierce: 0 });
        emit(w, 'shoot', p.x, p.y, it.id, p.aim);
        return true;
    },
    flame(w, it, s) {
        const p = w.player;
        const n = s.count + (p.multi > 0 && it.n % 2 === 0 ? p.multi : 0);
        it.n++;
        for (let i = 0; i < n; i++) {
            const a = p.aim + w.rng.range(-s.spread, s.spread);
            spawnShot(w, 'flame', it.id, s, p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, a, { speedMul: w.rng.range(0.8, 1.1), life: s.life * w.rng.range(0.8, 1.15) });
        }
        if (s.linger && it.n % s.linger === 0) {
            const d = s.speed * s.life * w.rng.range(0.35, 0.7);
            const a = p.aim + w.rng.range(-s.spread, s.spread) * 0.7;
            spawnZone(w, 'fire', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 40 * p.area, 2.2 * p.duration, { dmg: s.dmg * p.might * 0.8, src: it.id, status: 'burn', tick: 0.4 });
        }
        if (it.n % 3 === 0) emit(w, 'shoot', p.x, p.y, it.id, p.aim);
        return true;
    },
    rail(w, it, s) {
        const p = w.player;
        const n = s.count + p.multi;
        for (let i = 0; i < n; i++) {
            const a = p.aim + fan(i, n, 0.13);
            const x2 = p.x + Math.cos(a) * s.reach, y2 = p.y + Math.sin(a) * s.reach;
            hitLine(w, p.x, p.y, x2, y2, s.width, (e) => hurt(w, e, s.dmg * p.might, it.id, DIRECT, s.status, s.kb, Math.cos(a), Math.sin(a)));
            emit(w, 'rail', p.x, p.y, x2, y2, s.width, s.color);
        }
        emit(w, 'shoot', p.x, p.y, it.id, p.aim);
        return true;
    },
    chain(w, it, s) {
        const p = w.player;
        const n = (s.count || 1) + (p.multi > 1 ? 1 : 0);
        const used = [];
        let any = false;
        for (let b = 0; b < n; b++) {
            let cur = nearestEnemy(w, p.x, p.y, 430 * Math.sqrt(p.area), used);
            if (!cur) break;
            any = true;
            let x = p.x, y = p.y - 12, dmg = s.dmg * p.might;
            for (let c = 0; c <= s.chains && cur; c++) {
                used.push(cur.uid);
                emit(w, 'bolt', x, y, cur.x, cur.y, s.color, c === 0 ? 2 : 1);
                x = cur.x; y = cur.y;
                hurt(w, cur, dmg, it.id, DIRECT, 'shock');
                if (s.slow) slow(cur, s.slow, 1);
                dmg *= 0.92;
                cur = nearestEnemy(w, x, y, s.area * p.area, used);
            }
        }
        if (any) emit(w, 'shoot', p.x, p.y, it.id, 0);
        return any;
    },
    boomerang(w, it, s) {
        const p = w.player;
        const n = s.count + p.multi;
        const t = nearestEnemy(w, p.x, p.y, 520);
        if (!t) return false;
        const base = Math.atan2(t.y - p.y, t.x - p.x);
        for (let i = 0; i < n; i++) spawnShot(w, 'boomerang', it.id, s, p.x, p.y, base + (s.radial ? (i / n) * TAU : fan(i, n, 0.5)), { pierce: 999 });
        emit(w, 'shoot', p.x, p.y, it.id, base);
        return true;
    },
    cloud(w, it, s) {
        const p = w.player;
        spawnZone(w, 'poison', p.x, p.y, s.area * p.area, s.dur * p.duration, { tick: s.tick, dmg: s.dmg * p.might, src: it.id, status: 'poison', slow: s.slow, spreadOnKill: s.spreadOnKill });
        emit(w, 'shoot', p.x, p.y, it.id, 0);
        return true;
    },
    nova(w, it, s) {
        const pulse = (mul) => {
            const p = w.player;
            const r = s.area * p.area * mul;
            for (const e of w.grid.query(p.x, p.y, r, [])) {
                if (e.dead) continue;
                const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
                if (!hurt(w, e, s.dmg * p.might, it.id, DIRECT, 'freeze', s.kb, (e.x - p.x) / d, (e.y - p.y) / d)) {
                    e.freeze = Math.max(e.freeze, e.freeze > 0 ? s.freeze * p.duration : 0);
                }
            }
            emit(w, 'nova', p.x, p.y, r, s.color);
        };
        // Only fire when something is in reach, so the burst is never wasted.
        if (!nearestEnemy(w, w.player.x, w.player.y, s.area * w.player.area * 0.9)) return false;
        pulse(1);
        if (s.echo) it.pending.push({ t: 0.45, fn: () => pulse(1.35) });
        if (s.field) {
            const p = w.player;
            spawnZone(w, 'frost', p.x, p.y, s.area * p.area * 0.8, 2.4 * p.duration, { tick: 0.4, dmg: s.field * p.might * 0.4, src: it.id, slow: 0.4 });
        }
        return true;
    },
    sweep(w, it, s) {
        const p = w.player;
        const r = s.area * p.area;
        const near = w.grid.query(p.x, p.y, r, []).filter(isTargetable);
        if (!near.length) return false;
        // Lash towards the direction that catches the most enemies.
        let best = 0, bn = -1;
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU;
            let n = 0;
            for (const e of near) if (Math.abs(angleDiff(Math.atan2(e.y - p.y, e.x - p.x), a)) < s.arc / 2) n++;
            if (n > bn) { bn = n; best = a; }
        }
        const lash = (a) => {
            emit(w, 'slash', p.x, p.y, a, Math.min(s.arc, TAU), r, s.color);
            for (const e of w.grid.query(p.x, p.y, r, [])) {
                if (e.dead) continue;
                const ea = Math.atan2(e.y - p.y, e.x - p.x);
                if (s.arc < 6 && Math.abs(angleDiff(ea, a)) > s.arc / 2 + 0.12) continue;
                const died = hurt(w, e, s.dmg * p.might, it.id, DIRECT, s.status, s.kb, Math.cos(ea), Math.sin(ea));
                if (died && s.leech) healPlayer(w, s.leech, true);
            }
        };
        const n = s.count + p.multi;
        for (let i = 0; i < n; i++) {
            const a = best + (i % 2 ? Math.PI : 0) + Math.floor(i / 2) * 0.7;
            if (i === 0) lash(a);
            else it.pending.push({ t: 0.11 * i, fn: () => lash(a) });
        }
        return true;
    },
    targetzone(w, it, s) {
        const p = w.player;
        const n = s.count + p.multi;
        let any = false;
        for (let i = 0; i < n; i++) {
            const t = densestPack(w, p.x, p.y, 400, s.area * p.area, 7);
            if (!t) break;
            any = true;
            const x = t.x + w.rng.range(-20, 20), y = t.y + w.rng.range(-20, 20);
            spawnZone(w, 'holy', x, y, s.area * p.area, s.dur * p.duration, { tick: s.tick, dmg: s.dmg * p.might, src: it.id, slow: s.slow, swell: s.swell, heal: s.heal });
            emit(w, 'vial', p.x, p.y, x, y, s.color);
        }
        if (any) emit(w, 'shoot', p.x, p.y, it.id, 0);
        return any;
    },
    saw(w, it, s) {
        const p = w.player;
        const t = nearestEnemy(w, p.x, p.y, 480);
        if (!t) return false;
        const base = Math.atan2(t.y - p.y, t.x - p.x);
        const n = s.count + p.multi;
        for (let i = 0; i < n; i++) spawnShot(w, 'saw', it.id, s, p.x, p.y, base + fan(i, n, 0.45), { pierce: 0, bounces: s.bounces + p.pierce * 2 });
        emit(w, 'shoot', p.x, p.y, it.id, base);
        return true;
    },
    mine(w, it, s) {
        const p = w.player;
        let live = 0;
        for (let i = 0; i < w.zones.count; i++) if (w.zones.items[i].kind === 'mine') live++;
        const n = Math.min(s.count + p.multi, s.max + p.multi * 2 - live);
        if (n <= 0) return false;
        for (let i = 0; i < n; i++) {
            const a = w.rng.range(0, TAU), d = n > 1 ? w.rng.range(18, 60) : 0;
            spawnZone(w, 'mine', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, s.area * p.area, s.dur, { dmg: s.dmg * p.might, src: it.id, kb: s.kb, armT: 0.5, trigger: s.trigger || 6, chain: !!s.chain });
        }
        emit(w, 'shoot', p.x, p.y, it.id, 0);
        return true;
    },
    hole(w, it, s) {
        const p = w.player;
        const n = s.count + (p.multi > 1 ? 1 : 0);
        let any = false;
        for (let i = 0; i < n; i++) {
            const t = densestPack(w, p.x, p.y, 380, s.area * p.area * 0.8, 12);
            if (!t) break;
            any = true;
            spawnZone(w, 'hole', t.x, t.y, s.area * p.area, s.dur * Math.sqrt(p.duration), { dmg: s.dmg * p.might, src: it.id, pull: s.pull, blast: s.blast * p.area, crush: s.crush || 0, kb: s.kb, again: !!s.recollapse });
        }
        if (any) emit(w, 'shoot', p.x, p.y, it.id, 0);
        return any;
    },
};

function hitLine(w, x1, y1, x2, y2, half, fn) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, r = Math.hypot(x2 - x1, y2 - y1) / 2 + half;
    for (const e of w.grid.query(mx, my, r, [])) {
        if (!e.dead && segDist2(e.x, e.y, x1, y1, x2, y2) < (half + e.r) ** 2) fn(e);
    }
}

function beam(w, it, s, dt, rate) {
    const p = w.player;
    it.cd -= dt * rate;
    it.cdMax = s.cd;
    const fireNow = it.cd <= 0;
    if (fireNow) it.cd += s.cd;
    const reach = s.reach * p.area, half = (s.width / 2) * p.area;
    const n = s.count + p.multi;
    // Damage ramps while the primary beam keeps touching the same enemy.
    it.focusT -= dt;
    if (it.focusT <= 0) { it.t = 0; it.focus = 0; }
    it.t = Math.min(1, it.t + dt / 2.4);
    const mul = lerp(0.6, s.ramp, it.focus ? it.t : 0);
    for (let i = 0; i < n; i++) {
        const a = p.aim + (i % 2 ? Math.PI : 0) + Math.floor(i / 2) * (Math.PI / 2);
        const c = Math.cos(a), sn = Math.sin(a);
        const x1 = p.x + c * 18, y1 = p.y + sn * 18, x2 = p.x + c * reach, y2 = p.y + sn * reach;
        w.beams.push({ x1, y1, x2, y2, w: half * 2, heat: it.focus ? it.t : 0, color: s.color });
        if (!fireNow) continue;
        let first = null, fd = Infinity;
        hitLine(w, x1, y1, x2, y2, half + 3, (e) => {
            const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
            if (d < fd) { fd = d; first = e; }
            if (s.slow) slow(e, s.slow, 0.3);
            hurt(w, e, s.dmg * p.might * mul, it.id, DIRECT);
        });
        if (i === 0 && first) { it.focus = 1; it.focusT = 0.45; }
        if (s.scorch && i < 2 && ++it.n % 4 === 0) {
            const d = w.rng.range(80, reach);
            spawnZone(w, 'fire', p.x + c * d, p.y + sn * d, 34 * p.area, 1.4 * p.duration, { tick: 0.35, dmg: s.dmg * p.might, src: it.id, status: 'burn' });
        }
    }
    if (fireNow && ++it.angle % 2 === 0) emit(w, 'shoot', p.x, p.y, it.id, p.aim);
}

/** Orbs live on the weapon as { x, y } so the renderer can read them. */
function orbit(w, it, s, dt, rate) {
    const p = w.player;
    const n = s.count + p.multi;
    it.angle += s.spin * dt * Math.min(rate, 1.8);
    it.t += dt;
    const surge = s.surge ? 1 + s.surge * (0.5 + 0.5 * Math.sin(it.t * 2.2)) : 1;
    const rad = s.orbit * p.area * surge;
    const orbs = it.orbs || (it.orbs = []);
    orbs.length = n;
    for (let i = 0; i < n; i++) {
        const o = orbs[i] || (orbs[i] = { x: 0, y: 0, px: 0, py: 0, r: 0 });
        const a = it.angle + (i / n) * TAU;
        o.px = o.x; o.py = o.y;
        o.x = p.x + Math.cos(a) * rad;
        o.y = p.y + Math.sin(a) * rad;
        o.r = s.r * Math.sqrt(p.area);
        for (const e of w.grid.query(o.x, o.y, o.r, [])) {
            if (e.dead || e.orbT > 0) continue;
            e.orbT = 0.32;
            const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
            hurt(w, e, s.dmg * p.might, it.id, DIRECT, s.status, s.kb, (e.x - p.x) / d, (e.y - p.y) / d);
        }
        if (s.block) {
            for (let b = w.bolts.count - 1; b >= 0; b--) {
                const bl = w.bolts.items[b];
                if ((bl.x - o.x) ** 2 + (bl.y - o.y) ** 2 < (bl.r + o.r + 4) ** 2) { emit(w, 'splat', bl.x, bl.y); w.bolts.release(bl); }
            }
        }
    }
    if (s.pulse) {
        it.cd -= dt * rate;
        it.cdMax = s.pulse;
        if (it.cd <= 0) {
            it.cd += s.pulse;
            const r = s.pulseArea * p.area;
            blast(w, p.x, p.y, r, s.pulseDmg * p.might, it.id, { kb: 340, status: 'weak', flags: DIRECT });
            emit(w, 'nova', p.x, p.y, r, s.color);
        }
    } else { it.cd = 0; }
}

export { applyStatus, DOT };
