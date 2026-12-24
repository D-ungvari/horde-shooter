/** Enemy spawning, movement, crowd physics and statuses. Bosses live in bosses.js. */
import { TAU } from '../core/math.js';
import { getEnemyDef, AFFIXES, HASTE } from '../data/enemies.js';
import { hpScale, bossHpScale, dmgScale, speedScale } from '../data/waves.js';
import { emit } from './world.js';
import { hurt, kill, DOT } from './combat.js';
import { hurtPlayer } from './player.js';
import { spawnBolt } from './shots.js';
import { spawnZone } from './zones.js';
import { bossAI } from './bosses.js';
import { windUp, strike, tickPose } from './pose.js';

export function createEnemy() {
    return {
        uid: 0, def: null, dead: false, elite: false, affix: null, ward: 0, haste: 0,
        x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, kx: 0, ky: 0, r: 10,
        hp: 1, maxHp: 1, hpMul: 1, dmgMul: 1, speed: 0, kbr: 0,
        ang: 0, phase: 0, flash: 0, spawnT: 0, age: 0,
        // statuses: seconds remaining
        burn: 0, burnN: 0, freeze: 0, poison: 0, shock: 0, weak: 0, stun: 0, frostburn: 0, overloadCd: 0,
        slowF: 1, slowT: 0, orbT: 0, dotT: 0, dotSum: 0,
        // AI scratch
        state: '', st: 0, cd: 0, cd2: 0, bossPhase: 0, n: 0, tx: 0, ty: 0,
        wind: 0, windMax: 1, strike: 0, strikeMax: 1,
        marchT: 0, mx: 0, my: 0,
    };
}

export function spawnEnemy(w, id, x, y, { elite = false, affix = null, march = null, instant = false } = {}) {
    const e = w.enemies.acquire();
    if (!e) return null;
    const def = getEnemyDef(id);
    const m = w.minutes, k = w.biome.scale;
    e.uid = w.nextUid++;
    e.def = def; e.dead = false; e.elite = elite;
    e.affix = affix; e.ward = 0; e.haste = 0;
    e.x = e.px = x; e.y = e.py = y;
    e.vx = e.vy = e.kx = e.ky = 0;
    e.hpMul = (def.boss ? bossHpScale(m) : def.prop ? 1 : hpScale(m)) * (def.prop ? 1 : k);
    e.dmgMul = dmgScale(m) * k * (elite ? 1.3 : 1);
    e.r = def.r * (elite ? 1.55 : 1);
    e.hp = e.maxHp = def.hp * e.hpMul * (elite ? 11 + m * 0.9 : 1);
    e.speed = def.speed * (def.boss ? 1 : speedScale(m)) * (elite ? 1.08 : 1) * w.rng.range(0.92, 1.08);
    e.kbr = Math.min(1, def.kbr + (elite ? 0.45 : 0));
    e.phase = w.rng.range(0, TAU);
    e.ang = 0; e.flash = 0; e.age = 0;
    e.spawnT = instant || def.boss ? 0 : 0.3;
    e.burn = e.burnN = e.freeze = e.poison = e.shock = e.weak = e.stun = e.frostburn = e.overloadCd = 0;
    e.slowF = 1; e.slowT = 0; e.orbT = 0; e.dotT = 0; e.dotSum = 0;
    e.state = ''; e.st = 0; e.cd = (def.cd || 2) * w.rng.range(0.4, 1); e.cd2 = 0; e.bossPhase = 0; e.n = 0; e.wind = e.strike = 0;
    if (march) { e.marchT = march.t; e.mx = march.x; e.my = march.y; } else e.marchT = 0;
    return e;
}

const near = [];

export function updateEnemies(w, dt) {
    const p = w.player;
    const kDecay = Math.exp(-7.5 * dt);
    const steer = Math.min(1, dt * 9);
    for (let i = 0; i < w.enemies.count; i++) {
        const e = w.enemies.items[i];
        if (e.dead) continue;
        e.px = e.x; e.py = e.y;
        e.age += dt;
        if (e.flash > 0) e.flash -= dt;
        if (e.orbT > 0) e.orbT -= dt;
        if (e.def.prop) continue;
        if (e.spawnT > 0) { e.spawnT -= dt; continue; }

        if (e.burn > 0 || e.poison > 0 || e.dotSum > 0) { tickDots(w, e, dt); if (e.dead) continue; }
        if (e.affix) affixAI[e.affix](w, e, dt);
        const move = tickStatuses(e, dt);

        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        e.ang = Math.atan2(dy, dx);

        // Desired velocity from AI, then steering, then knockback on top.
        want.x = 0; want.y = 0;
        if (e.stun <= 0) tickPose(e, dt);
        if (e.stun > 0) e.stun -= dt;
        else if (e.def.boss) bossAI[e.def.ai](w, e, dt, dx / d, dy / d, d, want);
        else if (e.marchT > 0) { e.marchT -= dt; want.x = e.mx * e.speed * 1.25; want.y = e.my * e.speed * 1.25; }
        else ai[e.def.ai](w, e, dt * move, dx / d, dy / d, d, want);

        e.vx += (want.x * move - e.vx) * steer;
        e.vy += (want.y * move - e.vy) * steer;
        e.x += (e.vx + e.kx) * dt;
        e.y += (e.vy + e.ky) * dt;
        e.kx *= kDecay; e.ky *= kDecay;

        if (((w.tick + i) & 1) === 0 && !e.def.boss) separate(w, e);

        if (d < e.r + p.r - 3 && move > 0.3) {
            let dmg = e.def.dmg * e.dmgMul;
            if (e.wind <= 0 && e.strike <= 0 && !e.def.boss) strike(e);
            if (e.def.boss && e.state !== 'charge') dmg *= 0.5; // bumping a boss hurts; its real attacks hurt more
            if (e.poison > 0) dmg *= 0.8;
            if (e.weak > 0) dmg *= 0.85;
            if (p.dashT > 0 && !e.def.boss) {
                // Dashing shoulders regular enemies aside.
                e.kx = -(dx / d) * 420 * (1 - e.kbr); e.ky = -(dy / d) * 420 * (1 - e.kbr);
            } else hurtPlayer(w, dmg, e.def.id);
        }
    }
}

const want = { x: 0, y: 0 };

function tickDots(w, e, dt) {
    const power = w.player.might * (1 + 0.05 * (w.player.level - 1)) * (e.frostburn > 0 ? 3 : 1);
    let dmg = 0;
    if (e.burn > 0) { dmg += 4 * e.burnN * dt; e.burn -= dt; if (e.burn <= 0) e.burnN = 0; }
    if (e.poison > 0) { dmg += (3 + (e.def.boss ? 0 : e.maxHp * 0.02)) * dt; e.poison -= dt; }
    e.dotT -= dt;
    if (dmg > 0 && hurt(w, e, dmg * power, 'status', DOT)) return;
    // Damage over time is shown as one number every so often, not sixty a second.
    if (e.dotT <= 0) {
        e.dotT = 0.5;
        if (e.dotSum >= 1) emit(w, 'dot', e.x, e.y, e.dotSum, e);
        e.dotSum = 0;
    }
}

/** Ticks timers and returns the movement multiplier. */
function tickStatuses(e, dt) {
    let move = 1;
    if (e.slowT > 0) { e.slowT -= dt; move *= e.def.boss ? 1 - (1 - e.slowF) * 0.3 : e.slowF; }
    if (e.freeze > 0) { e.freeze -= dt; move *= e.def.boss ? 0.7 : e.elite ? 0.35 : 0.08; }
    if (e.weak > 0) { e.weak -= dt; move *= e.def.boss ? 0.92 : 0.75; }
    if (e.shock > 0) e.shock -= dt;
    if (e.frostburn > 0) e.frostburn -= dt;
    if (e.overloadCd > 0) e.overloadCd -= dt;
    if (e.ward > 0) e.ward -= dt;
    if (e.haste > 0) { e.haste -= dt; move *= HASTE; }
    return move;
}

const auraBuf = [];
/** Refresh a short timer on everything in range; it lapses by itself when the elite dies. */
function aura(w, e, key) {
    if ((w.tick + e.uid) % 12) return;
    for (const o of w.grid.query(e.x, e.y, AFFIXES[e.affix].radius, auraBuf)) if (!o.affix && !o.def.boss) o[key] = 0.3;
}
export function burstShots(w, e, n) {
    for (let i = 0; i < n; i++) spawnBolt(w, e.x, e.y, (i / n) * TAU + e.phase, 150, 11 * e.dmgMul, e.def.id);
    emit(w, 'spit', e.x, e.y);
}
const affixAI = {
    warden: (w, e) => aura(w, e, 'ward'),
    herald: (w, e) => aura(w, e, 'haste'),
    volatile(w, e, dt) { e.phase += dt * 0.7; if ((e.cd2 -= dt) <= 0) { if (e.age > 1) burstShots(w, e, 10); e.cd2 = 3; } },
};

/** Soft crowd separation. Heavier bodies shove lighter ones. */
function separate(w, e) {
    w.grid.query(e.x, e.y, e.r * 0.9, near);
    let n = 0;
    for (const o of near) {
        if (o === e || o.dead || o.def.prop || o.def.flying !== e.def.flying) continue;
        const dx = e.x - o.x, dy = e.y - o.y;
        const d2 = dx * dx + dy * dy, min = (e.r + o.r) * 0.92;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.01;
        const me = e.r * e.r * (1 + e.kbr * 2), him = o.r * o.r * (1 + o.kbr * 2);
        const pushBy = (min - d) * 0.45;
        const share = him / (me + him);
        const ux = d2 ? dx / d : Math.cos(e.phase), uy = d2 ? dy / d : Math.sin(e.phase);
        e.x += ux * pushBy * share; e.y += uy * pushBy * share;
        if (!o.def.boss) { o.x -= ux * pushBy * (1 - share); o.y -= uy * pushBy * (1 - share); }
        if (++n >= 6) break;
    }
}

// ------------------------------------------------------------------------ AI
// ai(world, enemy, dt, unit vector to player, distance, out)

const chase = (w, e, dt, ux, uy, d, out) => { out.x = ux * e.speed; out.y = uy * e.speed; };

function keepRange(e, dt, ux, uy, d, out) {
    const range = e.def.range;
    if (d > range) { out.x = ux * e.speed; out.y = uy * e.speed; }
    else if (d < range * 0.6) { out.x = -ux * e.speed * 0.8; out.y = -uy * e.speed * 0.8; }
    else { e.phase += dt; const s = Math.sin(e.phase) * e.speed * 0.6; out.x = -uy * s; out.y = ux * s; }
}

const ai = {
    none() {},
    chase(w, e, dt, ux, uy, d, out) {
        chase(w, e, dt, ux, uy, d, out);
        if (e.def.trail && (e.cd -= dt) <= 0) {
            e.cd = 0.9;
            if (w.zones.count < 160) spawnZone(w, 'lava', e.x, e.y, 17, 2.6, { dmg: e.def.dmg * 0.5 * e.dmgMul, hostile: true });
        }
    },
    weave(w, e, dt, ux, uy, d, out) {
        e.phase += dt * 5;
        const s = Math.cos(e.phase) * 95;
        out.x = ux * e.speed - uy * s; out.y = uy * e.speed + ux * s;
    },
    swarm(w, e, dt, ux, uy, d, out) {
        e.phase += dt * 9;
        const a = Math.sin(e.phase) * 0.55;
        const c = Math.cos(a), s = Math.sin(a);
        out.x = (ux * c - uy * s) * e.speed; out.y = (ux * s + uy * c) * e.speed;
    },
    ranged(w, e, dt, ux, uy, d, out) {
        keepRange(e, dt, ux, uy, d, out);
        e.cd -= dt;
        if (e.state === 'windup') {
            out.x = out.y = 0;
            if (e.cd <= 0) {
                e.state = ''; e.cd = e.def.cd * w.rng.range(0.85, 1.2);
                const n = e.elite ? 5 : 1;
                for (let i = 0; i < n; i++) spawnBolt(w, e.x, e.y, e.ang + (i - (n - 1) / 2) * 0.2, e.def.shot, e.def.dmg * e.dmgMul, e.def.id);
                emit(w, 'spit', e.x, e.y);
            }
        } else if (e.cd <= 0 && d < e.def.range * 1.2) { e.state = 'windup'; e.cd = 0.45; windUp(e, 0.45); }
    },
    bomber(w, e, dt, ux, uy, d, out) {
        if (e.state === 'fuse') {
            e.st -= dt;
            const k = 1.45;
            out.x = ux * e.speed * k; out.y = uy * e.speed * k;
            if (e.st <= 0 || d < e.r + 16) kill(w, e, 'self');
            return;
        }
        chase(w, e, dt, ux, uy, d, out);
        if (d < 125) { e.state = 'fuse'; e.st = 0.85; windUp(e, 0.85); emit(w, 'fuse', e.x, e.y); }
    },
    summoner(w, e, dt, ux, uy, d, out) {
        keepRange(e, dt, ux, uy, d, out);
        e.cd -= dt;
        if (e.state === 'windup') {
            out.x = out.y = 0;
            if (e.cd <= 0) {
                e.state = ''; e.cd = e.def.cd;
                const n = e.elite ? 7 : 3;
                for (let i = 0; i < n; i++) {
                    const a = (i / n) * TAU + e.phase;
                    spawnEnemy(w, 'shambler', e.x + Math.cos(a) * 42, e.y + Math.sin(a) * 42);
                }
                emit(w, 'summon', e.x, e.y);
            }
        } else if (e.cd <= 0 && w.enemies.count < 900) { e.state = 'windup'; e.cd = 0.8; windUp(e, 0.8); }
    },
    blink(w, e, dt, ux, uy, d, out) {
        chase(w, e, dt, ux, uy, d, out);
        e.cd -= dt;
        if (e.state === 'windup') {
            out.x = out.y = 0;
            if (e.cd <= 0) {
                e.state = ''; e.cd = e.def.cd * w.rng.range(0.8, 1.3);
                const hop = Math.min(170, Math.max(0, d - 70));
                const a = e.ang + w.rng.range(-0.7, 0.7);
                emit(w, 'blink', e.x, e.y, e.x + Math.cos(a) * hop, e.y + Math.sin(a) * hop);
                e.x += Math.cos(a) * hop; e.y += Math.sin(a) * hop;
                e.px = e.x; e.py = e.y;
            }
        } else if (e.cd <= 0) { e.state = 'windup'; e.cd = 0.35; windUp(e, 0.35); }
    },
};
