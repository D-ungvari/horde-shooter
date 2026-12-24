/**
 * Boss behaviour. Every dangerous move is telegraphed first. Bosses gain a phase
 * at 60% and 28% health, which adds moves and shortens the gaps between them.
 */
import { TAU } from '../core/math.js';
import { emit } from './world.js';
import { spawnEnemy } from './enemies.js';
import { windUp, strike, tell } from './pose.js';
import { spawnBolt } from './shots.js';
import { spawnZone, telegraph, aftermath } from './zones.js';

const PHASES = [1, 0.6, 0.28];

function phase(w, e) {
    const f = e.hp / e.maxHp;
    const now = f < PHASES[2] ? 2 : f < PHASES[1] ? 1 : 0;
    if (now > e.bossPhase) {
        e.bossPhase = now;
        e.cd = 0.8;
        emit(w, 'phase', e.x, e.y, now, e);
    }
    return e.bossPhase;
}

const toward = (e, ux, uy, k, out) => { out.x = ux * e.speed * k; out.y = uy * e.speed * k; };
const dmg = (e, k = 1) => e.def.dmg * e.dmgMul * k;

function summon(w, e, id, n, dist) {
    for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + e.phase;
        spawnEnemy(w, id, e.x + Math.cos(a) * dist, e.y + Math.sin(a) * dist);
    }
    emit(w, 'summon', e.x, e.y);
}

function ringShot(w, e, n, speed, off = 0, r = 7) {
    for (let i = 0; i < n; i++) spawnBolt(w, e.x, e.y, (i / n) * TAU + off, speed, dmg(e, 0.6), e.def.id, r, 5);
    emit(w, 'spit', e.x, e.y);
}

/** Try to stay roughly on screen: far-away bosses hurry. */
const hurry = (d) => (d > 520 ? 2.6 : d > 380 ? 1.5 : 1);

export const bossAI = {
    // Slow. Slams the ground, then the slams start walking towards you.
    colossus(w, e, dt, ux, uy, d, out) {
        const ph = phase(w, e);
        e.cd -= dt;
        if (e.state === 'slam') { if ((e.st -= dt) <= 0) e.state = ''; return; }
        toward(e, ux, uy, hurry(d), out);
        if ((e.n + 1) % 3 === 0) tell(e);
        if (e.cd > 0) return;
        e.n++;
        if (e.n % 3 === 0) {
            summon(w, e, 'shambler', 6 + ph * 4, e.r + 34);
            e.cd = 1.6;
        } else if (ph > 0 && e.n % 2 === 0) {
            // Marching slams along the line to the player.
            for (let i = 1; i <= 4 + ph; i++) telegraph(w, 'circle', e.x + ux * i * 92, e.y + uy * i * 92, 62, 0.55 + i * 0.16, dmg(e, 0.9), e.def.id);
            e.state = 'slam'; e.st = 0.7; windUp(e, 0.7); e.cd = 3.4 - ph * 0.5;
        } else {
            telegraph(w, 'circle', e.x, e.y, 158 + ph * 22, 0.95, dmg(e), e.def.id);
            e.state = 'slam'; e.st = 1; windUp(e, 0.95); e.cd = 3.6 - ph * 0.6;
        }
    },

    // Mobile summoner. Spits stinger rings, dives at the player when threatened.
    queen(w, e, dt, ux, uy, d, out) {
        const ph = phase(w, e);
        e.cd -= dt; e.phase += dt;
        if (e.state === 'dive') {
            e.st -= dt;
            if (e.st > 0) return;
            emit(w, 'blink', e.x, e.y, e.tx, e.ty);
            e.x = e.px = e.tx; e.y = e.py = e.ty;
            e.state = '';
            ringShot(w, e, 10 + ph * 4, 165, e.phase);
            return;
        }
        // Circle the player at mid range.
        const want = d > 260 ? 1 : d < 170 ? -0.8 : 0;
        out.x = (ux * want - uy * 0.8) * e.speed * hurry(d);
        out.y = (uy * want + ux * 0.8) * e.speed * hurry(d);
        const dives = (n) => n % 4 === 0 || (ph === 2 && n % 2 === 0);
        if (!dives(e.n + 1)) tell(e);
        if (e.cd > 0) return;
        e.n++;
        if (dives(e.n)) {
            e.tx = w.player.x + w.player.vx * 0.4; e.ty = w.player.y + w.player.vy * 0.4;
            telegraph(w, 'circle', e.tx, e.ty, 88, 0.85, dmg(e), e.def.id);
            e.state = 'dive'; e.st = 0.85; windUp(e, 0.85); e.cd = 2.2;
        } else if (e.n % 2 === 0) { ringShot(w, e, 12 + ph * 5, 150, e.phase); e.cd = 2.2 - ph * 0.3; }
        else { summon(w, e, 'swarmer', 9 + ph * 5, e.r + 16); e.cd = 2.4 - ph * 0.3; }
    },

    // Line-telegraphed charges that leave fire. More charges per phase.
    knight(w, e, dt, ux, uy, d, out) {
        const ph = phase(w, e);
        e.cd -= dt;
        if (e.state === 'aim') {
            if ((e.st -= dt) <= 0) { e.state = 'charge'; e.st = 0.52; strike(e, 0.8); emit(w, 'dash', e.x, e.y, Math.atan2(e.ty, e.tx)); }
            return;
        }
        if (e.state === 'charge') {
            e.st -= dt;
            e.x += e.tx * 760 * dt; e.y += e.ty * 760 * dt;
            if ((e.cd2 -= dt) <= 0) { e.cd2 = 0.07; spawnZone(w, 'lava', e.x, e.y, 27, 2.4 + ph, { dmg: dmg(e, 0.25), hostile: true }); }
            if (e.st <= 0) { e.state = ''; e.cd = e.n > 0 ? 0.12 : 2.2 - ph * 0.3; }
            return;
        }
        toward(e, ux, uy, hurry(d), out);
        if (e.cd > 0) return;
        if (e.n <= 0) {
            e.n = 1 + ph;
            if (ph > 0) ringShot(w, e, 8 + ph * 4, 175, w.rng.range(0, 1));
        }
        e.n--;
        const a = Math.atan2(w.player.y + w.player.vy * 0.25 - e.y, w.player.x + w.player.vx * 0.25 - e.x);
        e.tx = Math.cos(a); e.ty = Math.sin(a);
        const windup = 0.75 - ph * 0.08;
        telegraph(w, 'line', e.x, e.y, e.r + 10, windup, 0, e.def.id, { x2: e.x + e.tx * 400, y2: e.y + e.ty * 400 });
        e.state = 'aim'; e.st = windup; windUp(e, windup + 0.05);
    },

    // Artillery. Fans of spit and mortars that leave acid.
    elder(w, e, dt, ux, uy, d, out) {
        const ph = phase(w, e);
        e.cd -= dt; e.phase += dt;
        const k = d > 330 ? 1 : d < 200 ? -0.7 : 0;
        out.x = (ux * k - uy * Math.sin(e.phase * 0.6)) * e.speed * hurry(d);
        out.y = (uy * k + ux * Math.sin(e.phase * 0.6)) * e.speed * hurry(d);
        tell(e);
        if (e.cd > 0) return;
        e.n++;
        if (e.n % 5 === 0) { summon(w, e, 'bat', 6 + ph * 4, e.r + 24); e.cd = 1.4; }
        else if (e.n % 2 === 0) {
            for (let i = 0; i < 3 + ph * 2; i++) {
                const a = w.rng.range(0, TAU), r = i ? w.rng.range(60, 230) : 0;
                telegraph(w, 'circle', w.player.x + w.player.vx * 0.5 + Math.cos(a) * r, w.player.y + w.player.vy * 0.5 + Math.sin(a) * r, 58, 1.0 + i * 0.12, dmg(e, 0.8), e.def.id, { after: aftermath.acid, look: 'acid' });
            }
            emit(w, 'spit', e.x, e.y);
            e.cd = 2.3 - ph * 0.35;
        } else {
            const n = 5 + ph * 2;
            for (let i = 0; i < n; i++) spawnBolt(w, e.x, e.y, e.ang + (i - (n - 1) / 2) * 0.17, 235, dmg(e, 0.6), e.def.id, 8);
            emit(w, 'spit', e.x, e.y);
            e.cd = 1.7 - ph * 0.25;
        }
    },

    // The finale: borrows from all of them.
    king(w, e, dt, ux, uy, d, out) {
        const ph = phase(w, e);
        e.cd -= dt; e.phase += dt;
        if (e.state === 'spiral') {
            e.st -= dt; e.cd2 -= dt;
            if (e.cd2 <= 0) {
                e.cd2 = 0.09;
                const arms = 2 + ph;
                for (let i = 0; i < arms; i++) spawnBolt(w, e.x, e.y, e.phase * 2.3 + (i / arms) * TAU, 185, dmg(e, 0.5), e.def.id, 7, 5, 'soul');
            }
            if (e.st <= 0) { e.state = ''; e.cd = 1.3; }
            return;
        }
        if (e.state === 'cast') { if ((e.st -= dt) <= 0) e.state = ''; return; }
        toward(e, ux, uy, hurry(d), out);
        if (e.n % 5 === 1 || e.n % 5 === 3) tell(e);
        if (e.cd > 0) return;
        const move = e.n++ % 5;
        if (move === 0) { e.state = 'spiral'; e.st = 2.4 + ph * 0.6; windUp(e, e.st); e.cd2 = 0.4; emit(w, 'summon', e.x, e.y); }
        else if (move === 1) {
            for (let i = 0; i < 6 + ph * 3; i++) {
                const a = w.rng.range(0, TAU), r = i ? w.rng.range(40, 290) : 0;
                telegraph(w, 'circle', w.player.x + Math.cos(a) * r, w.player.y + Math.sin(a) * r, 66, 0.9 + i * 0.11, dmg(e, 0.8), e.def.id, { look: 'soul' });
            }
            e.cd = 2.6 - ph * 0.4;
        } else if (move === 2) {
            // Crossing lines through the player's position.
            const n = 2 + ph;
            const base = w.rng.range(0, Math.PI);
            for (let i = 0; i < n; i++) {
                const a = base + (i / n) * Math.PI, c = Math.cos(a) * 560, s = Math.sin(a) * 560;
                telegraph(w, 'line', w.player.x - c, w.player.y - s, 30, 0.95, dmg(e), e.def.id, { x2: w.player.x + c, y2: w.player.y + s, look: 'soul' });
            }
            e.state = 'cast'; e.st = 0.9; windUp(e, 0.95); e.cd = 2.4 - ph * 0.4;
        } else if (move === 3) { w.director.ring(w, ph === 2 ? 'brute' : 'runner', 22 + ph * 6, 430); e.cd = 2; }
        else {
            telegraph(w, 'circle', e.x, e.y, 210 + ph * 25, 1.05, dmg(e, 1.1), e.def.id, { look: 'soul' });
            e.state = 'cast'; e.st = 1.1; windUp(e, 1.05); e.cd = 2.2 - ph * 0.3;
        }
    },
};
