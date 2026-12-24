/**
 * The single damage pipeline. Every source of harm to an enemy goes through
 * hurt(), and every death through kill(), so statuses, reactions, amps, drops
 * and stats behave the same whatever caused them.
 */
import { STATUS } from '../data/reactions.js';
import { WARD } from '../data/enemies.js';
import { burstShots } from './enemies.js';
import { emit } from './world.js';
import { onStatus, onShockedHit, onDeathReactions } from './reactions.js';
import { dropLoot } from './pickups.js';
import { healPlayer, hurtPlayer } from './player.js';
import { spawnZone } from './zones.js';

/** Direct hits can crit and trigger Shocked. */
export const DIRECT = 1;
/** Damage over time: no flash, no knockback, numbers are pooled per enemy. */
export const DOT = 2;

const hitBuf = [];

/** Returns true if this killed the enemy. (kx, ky) is a unit push direction. */
export function hurt(w, e, dmg, src, flags = 0, status = null, kb = 0, kx = 0, ky = 0) {
    if (e.dead) return false;
    const p = w.player;
    let crit = false;
    if (e.ward > 0) dmg *= WARD;
    if (e.burn > 0) dmg *= 1 + p.burnAmp;
    if (e.freeze > 0) dmg *= 1 + p.freezeAmp;
    if (flags & DIRECT) {
        if (w.rng.next() < p.crit) { dmg *= 2; crit = true; }
        if (e.shock > 0) {
            dmg *= 1.3;
            // Lightning re-applies shock itself; that is Overload, handled in onStatus.
            if (status !== 'shock') { e.shock = 0; onShockedHit(w, e); }
        }
    }

    e.hp -= dmg;
    w.stats.damage[src] = (w.stats.damage[src] || 0) + Math.min(dmg, dmg + e.hp);
    if (flags & DOT) {
        e.dotSum += dmg;
    } else {
        e.flash = 0.09;
        emit(w, 'hit', e.x, e.y, dmg, crit, e, kx || ky ? Math.atan2(ky, kx) : 0);
    }
    if (kb > 0) push(e, kx, ky, kb);
    if (e.hp <= 0) {
        // The killing blow's element still counts, so freezing something to death shatters it.
        if (status && STATUS[status]) e[status] = Math.max(e[status], 0.1);
        kill(w, e, src);
        return true;
    }
    if (status) applyStatus(w, e, status);
    return false;
}

export function push(e, kx, ky, force) {
    const f = force * (1 - e.kbr);
    if (f < 4) return;
    // The strongest push wins; pushes never stack into orbit.
    if (f * f > e.kx * e.kx + e.ky * e.ky) { e.kx = kx * f; e.ky = ky * f; }
}

export function applyStatus(w, e, status, dur = 0) {
    if (e.dead || e.def.prop) return;
    onStatus(w, e, status); // checks reactions against what is already there
    if (e.dead) return;
    const time = (dur || STATUS[status].dur) * w.player.duration;
    if (status === 'burn') e.burnN = Math.min(3, e.burnN + (e.burn > 0 ? 0.34 : 1));
    if (time > e[status]) e[status] = time;
}

export function slow(e, factor, time) {
    if (factor < e.slowF || e.slowT <= 0) e.slowF = factor;
    if (time > e.slowT) e.slowT = time;
}

/** Radial damage with outward knockback; full damage at the centre, 60% at the rim. */
export function blast(w, x, y, r, dmg, src, { status = null, kb = 0, flags = 0, skip = 0, onKill = null } = {}) {
    const list = w.grid.query(x, y, r, []);
    for (const e of list) {
        if (e.dead || e.uid === skip) continue;
        const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
        const fall = 1 - 0.4 * Math.min(1, d / r);
        const died = hurt(w, e, dmg * fall, src, flags, status, kb * (0.6 + 0.4 * Math.min(1, d / r)), dx / d, dy / d);
        if (died && onKill) onKill(e);
    }
}

export function kill(w, e, src) {
    if (e.dead) return;
    e.dead = true;
    const p = w.player;
    const def = e.def;
    if (def.prop) {
        emit(w, 'smash', e.x, e.y);
        dropLoot(w, e);
        return;
    }
    p.kills++;
    w.streak.n++;
    if (w.streak.n > w.streak.best) w.streak.best = w.streak.n;
    if (p.killHeal && p.kills % p.killHeal === 0) healPlayer(w, 1, true);
    emit(w, 'kill', e.x, e.y, e, Math.atan2(e.ky, e.kx), Math.hypot(e.kx, e.ky), src);
    if (e.elite) w.stats.elites++;
    if (def.boss) {
        w.stats.bosses++;
        w.director.bossDown(w, e);
    }
    dropLoot(w, e);
    onDeathReactions(w, e);

    if (e.affix === 'volatile') burstShots(w, e, 16);
    if (def.blast) explode(w, e);
    if (def.trail) spawnZone(w, 'lava', e.x, e.y, 34, 3.2, { dmg: def.dmg * 0.7 * e.dmgMul, hostile: true });
}

/** Exploders hurt everyone. Popping one inside the horde is the point of them. */
function explode(w, e) {
    const r = e.def.blast * (e.elite ? 1.5 : 1);
    emit(w, 'boom', e.x, e.y, r, 'exploder');
    w.queue.push({ t: 0.06, kind: 'enemyblast', x: e.x, y: e.y, r, dmg: 40 * e.hpMul, uid: e.uid });
    const p = w.player;
    if (Math.hypot(p.x - e.x, p.y - e.y) < r * 0.85 + p.r) hurtPlayer(w, e.def.blastDmg * e.dmgMul, e.def.id);
}

/** All live enemies touching a circle. The array is shared: use it before the next call. */
export function enemiesIn(w, x, y, r) {
    return w.grid.query(x, y, r, hitBuf);
}
