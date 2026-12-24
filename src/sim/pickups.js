/** XP gems, coins and power-ups. */
import { TAU, dist2 } from '../core/math.js';
import { emit } from './world.js';
import { healPlayer } from './player.js';
import { kill, hurt } from './combat.js';
import { xpForLevel } from './stats.js';

export const createGem = () => ({ x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, v: 1, r: 5, pull: false, age: 0 });
export const createPickup = () => ({ kind: 'heal', x: 0, y: 0, px: 0, py: 0, r: 12, v: 0, age: 0, pull: false });

const URN_LOOT = { coin: 5, heal: 2.6, magnet: 1.1, bomb: 1, frenzy: 0.9 };

export function dropLoot(w, e) {
    const { rng } = w;
    const def = e.def;
    if (def.prop) { spawnPickup(w, rng.weighted(URN_LOOT), e.x, e.y, 5); return; }
    if (def.boss) {
        for (let i = 0; i < 14; i++) spawnGem(w, e.x, e.y, Math.ceil(def.xp / 14 * (1 + w.minutes * 0.25)), 260);
        for (let i = 0; i < 10; i++) spawnPickup(w, 'coin', e.x + rng.range(-70, 70), e.y + rng.range(-70, 70), 5);
        spawnPickup(w, 'chest', e.x, e.y, 3);
        spawnPickup(w, 'heal', e.x + 40, e.y);
        return;
    }
    if (def.xp) spawnGem(w, e.x, e.y, def.xp * (e.elite ? 12 : 1), e.elite ? 120 : 60);
    if (e.elite) {
        spawnPickup(w, 'chest', e.x, e.y, 1);
        for (let i = 0; i < 2; i++) spawnPickup(w, 'coin', e.x + rng.range(-30, 30), e.y + rng.range(-30, 30), 3);
    } else if (rng.next() < 0.004) spawnPickup(w, 'coin', e.x, e.y, 2);
    else if (rng.next() < 0.0011) spawnPickup(w, rng.weighted(URN_LOOT), e.x, e.y, 3);
}

export function spawnGem(w, x, y, v, burst = 60) {
    const g = w.gems.acquire();
    if (!g) {
        // Pool full: bank the XP in an existing gem rather than losing it.
        w.gems.items[Math.floor(w.rng.next() * w.gems.count)].v += v;
        return;
    }
    const a = w.rng.range(0, TAU), s = w.rng.range(burst * 0.3, burst * 1.6);
    g.x = g.px = x; g.y = g.py = y;
    g.vx = Math.cos(a) * s; g.vy = Math.sin(a) * s;
    g.v = v; g.pull = false; g.age = 0;
}

export function spawnPickup(w, kind, x, y, v = 0) {
    const k = w.pickups.acquire();
    if (!k) return;
    k.kind = kind; k.x = k.px = x; k.y = k.py = y; k.v = v; k.age = 0; k.pull = false;
    k.r = kind === 'chest' ? 18 : 12;
}

function homeIn(o, p, dt) {
    const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
    o.pullV = (o.pullV || 160) + 1500 * dt;
    const s = Math.min(o.pullV, 1500) * dt;
    if (s >= d) { o.x = p.x; o.y = p.y; } else { o.x += (dx / d) * s; o.y += (dy / d) * s; }
    return d;
}

export function updateGems(w, dt) {
    const p = w.player;
    const m2 = p.magnet * p.magnet;
    const drag = Math.exp(-6 * dt);
    let gained = 0, n = 0;
    for (let i = w.gems.count - 1; i >= 0; i--) {
        const g = w.gems.items[i];
        g.px = g.x; g.py = g.y;
        g.age += dt;
        if (!g.pull) {
            g.x += g.vx * dt; g.y += g.vy * dt;
            g.vx *= drag; g.vy *= drag;
            if (g.age > 0.25 && dist2(g.x, g.y, p.x, p.y) < m2) { g.pull = true; g.pullV = 0; }
            continue;
        }
        if (homeIn(g, p, dt) < p.r + 10) { gained += g.v; n++; w.gems.release(g); }
    }
    if (n) {
        emit(w, 'gem', p.x, p.y, n);
        gainXp(w, gained);
    }
}

export function gainXp(w, amount) {
    const p = w.player;
    p.xp += amount * p.xpGain;
    while (p.xp >= p.xpNext) {
        p.xp -= p.xpNext;
        p.level++;
        p.xpNext = xpForLevel(p.level);
        w.pendingLevels++;
        emit(w, 'level', p.x, p.y, p.level);
    }
}

export function updatePickups(w, dt) {
    const p = w.player;
    for (let i = w.pickups.count - 1; i >= 0; i--) {
        const k = w.pickups.items[i];
        k.px = k.x; k.py = k.y;
        k.age += dt;
        const reach = k.kind === 'chest' ? p.r + 26 : k.kind === 'coin' ? p.magnet : p.r + 34;
        // Do not waste healing at full health.
        if (k.kind === 'heal' && p.hp >= p.maxHp * 0.985) { k.pull = false; continue; }
        if (!k.pull && k.age > 0.35 && dist2(k.x, k.y, p.x, p.y) < reach * reach) { k.pull = true; k.pullV = 0; }
        if (k.pull && homeIn(k, p, dt) < p.r + 12) {
            const { kind, v } = k;
            w.pickups.release(k);
            collect[kind](w, v);
            emit(w, 'pickup', p.x, p.y, kind);
        }
    }
}

const collect = {
    coin(w, v) { w.player.gold += v * w.player.greed; },
    heal(w) { healPlayer(w, 20 + w.player.maxHp * 0.12); },
    magnet(w) { for (let i = 0; i < w.gems.count; i++) { const g = w.gems.items[i]; g.pull = true; g.pullV = 200; } },
    frenzy(w) { w.player.frenzy = 8; },
    chest(w) { w.pendingChests++; },
    bomb(w) {
        const p = w.player;
        const R = 760;
        emit(w, 'nuke', p.x, p.y, R);
        for (let i = 0; i < w.enemies.count; i++) {
            const e = w.enemies.items[i];
            if (e.dead || e.def.prop || dist2(e.x, e.y, p.x, p.y) > R * R) continue;
            if (e.def.boss || e.elite) hurt(w, e, e.maxHp * (e.elite ? 0.4 : 0.08), 'bomb');
            else kill(w, e, 'bomb');
        }
    },
};
