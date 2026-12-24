import { clamp } from '../core/math.js';
import { emit } from './world.js';
import { nearestEnemy } from './targeting.js';

const DASH_TIME = 0.17;
const DASH_SPEED = 4.3;
const DASH_INV = 0.30;
const MAX_HIT = 0.45;
const HIT_INV = 0.65;

export function updatePlayer(w, input, dt) {
    const p = w.player;
    p.px = p.x;
    p.py = p.y;

    let mx = input.mx || 0, my = input.my || 0;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    p.moving = len > 0.1;

    if (p.dashCdT > 0 && (p.dashCdT -= dt) <= 0) emit(w, 'dashready', p.x, p.y);
    if (input.dash && p.dashCdT <= 0) {
        const n = Math.hypot(mx, my);
        if (n > 0.1) { p.dashX = mx / n; p.dashY = my / n; }
        else { p.dashX = Math.cos(p.aim); p.dashY = Math.sin(p.aim); }
        p.dashT = DASH_TIME;
        p.dashCdT = p.dashCd;
        p.inv = Math.max(p.inv, DASH_INV);
        p.rooted = 0;
        emit(w, 'dash', p.x, p.y, Math.atan2(p.dashY, p.dashX));
    }

    if (p.dashT > 0) {
        p.dashT -= dt;
        p.vx = p.dashX * p.speed * DASH_SPEED;
        p.vy = p.dashY * p.speed * DASH_SPEED;
    } else {
        const s = p.speed * (p.rooted > 0 ? 0.3 : 1);
        // Slight easing: responsive, but not robotic.
        const k = Math.min(1, dt * 22);
        p.vx += (mx * s - p.vx) * k;
        p.vy += (my * s - p.vy) * k;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (input.auto) {
        const t = nearestEnemy(w, p.x, p.y, 620);
        if (t) p.aim = Math.atan2(t.y - p.y, t.x - p.x);
        else if (p.moving) p.aim = Math.atan2(my, mx);
    } else {
        p.aim = input.aim ?? p.aim;
    }
    p.faceX = Math.cos(p.aim) >= 0 ? 1 : -1;

    if (p.inv > 0) p.inv -= dt;
    if (p.rooted > 0) p.rooted -= dt;
    if (p.frenzy > 0) p.frenzy -= dt;
    if (p.regen > 0 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
}

export function healPlayer(w, amount, quiet = false) {
    const p = w.player;
    const healed = clamp(amount, 0, p.maxHp - p.hp);
    if (healed <= 0) return;
    p.hp += healed;
    w.stats.healed += healed;
    if (!quiet) emit(w, 'heal', p.x, p.y, healed);
}

/** Returns true if the hit landed (not absorbed by invulnerability). */
export function hurtPlayer(w, amount, by) {
    const p = w.player;
    if (p.inv > 0 || w.dead || amount <= 0) return false;
    // No single hit may take more than this share of max HP: deaths should be a sequence of mistakes.
    const dmg = Math.min(p.maxHp * MAX_HIT, Math.max(1, amount * (1 - p.armor)));
    p.hp -= dmg;
    p.inv = HIT_INV;
    w.stats.taken += dmg;
    w.streak.n = 0;
    emit(w, 'hurt', p.x, p.y, dmg);
    if (p.hp <= 0) {
        if (p.revives > 0) {
            p.revives--;
            p.hp = p.maxHp * 0.6;
            p.inv = 3;
            emit(w, 'revive', p.x, p.y);
            for (let i = 0; i < w.enemies.count; i++) {
                const e = w.enemies.items[i];
                const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
                if (d < 420 && !e.def.boss) { e.kx = (dx / d) * 900; e.ky = (dy / d) * 900; e.stun = 1.6; }
            }
        } else {
            p.hp = 0;
            w.dead = true;
            w.stats.killedBy = by;
            emit(w, 'death', p.x, p.y);
        }
    }
    return true;
}
