/**
 * Visual effects. Pure presentation: reads simulation events, never writes to
 * the simulation. Uses Math.random freely because nothing here affects the run.
 */
import { TAU, clamp, lerp, angleDiff } from '../core/math.js';
import { Pool } from '../core/pool.js';
import { STATUS, REACTIONS } from '../data/reactions.js';
import { ENEMIES } from '../data/enemies.js';
import { glow, splat, scorch, drawNumber, FRAMES, POSE_HALF, drawCell, enemySheet } from './sprites.js';
import { rgba, dark } from './draw.js';

const R = Math.random;
const rr = (a, b) => a + (b - a) * R();

export class Fx {
    constructor(settings) {
        this.settings = settings;
        this.parts = new Pool(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: 2, life: 0, max: 1, color: '#fff', g: 0, drag: 0, add: true, grow: 0 }), 2200);
        this.nums = new Pool(() => ({ x: 0, y: 0, v: 0, t: 0, h: 16, color: '#fff', vx: 0 }), 170);
        this.detail = 1; // the renderer lowers this along with its resolution
        this.corpses = new Pool(() => ({ sheet: null, flip: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0, s: 1, max: 0.26, frame: 0 }), 260);
        this.shapes = []; // rings, blasts, bolts, slashes, rails
        this.decals = [];
        this.lights = []; // short-lived lights: { x, y, r, t, max, color }
        this.shake = 0; this.shakeX = 0; this.shakeY = 0;
        this.flash = 0; this.flashColor = '#fff';
        this.hurt = 0;
        this.hitstop = 0; this.slowmo = 0;
        this.warnSide = -1; this.warnT = 0;
    }

    clear() {
        this.parts.clear(); this.nums.clear(); this.corpses.clear();
        this.shapes.length = this.decals.length = this.lights.length = 0;
        this.shake = this.flash = this.hurt = this.hitstop = this.slowmo = 0;
    }

    /** Scales counts by the user setting and by how busy the screen already is. */
    n(count) {
        const busy = 1 - 0.75 * (this.parts.count / this.parts.capacity);
        const f = count * this.detail * this.settings.particles * busy;
        return Math.floor(f) + (R() < f % 1 ? 1 : 0);
    }

    part(x, y, vx, vy, r, life, color, { g = 0, drag = 2, add = true, grow = 0 } = {}) {
        const p = this.parts.acquire();
        if (!p) return;
        p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.r = r; p.life = p.max = life; p.color = color; p.g = g; p.drag = drag; p.add = add; p.grow = grow;
    }
    burst(x, y, count, speed, r, life, color, opts) {
        for (let i = this.n(count); i > 0; i--) {
            const a = R() * TAU, s = speed * rr(0.25, 1);
            this.part(x, y, Math.cos(a) * s, Math.sin(a) * s, r * rr(0.6, 1.3), life * rr(0.6, 1.2), color, opts);
        }
    }
    cone(x, y, ang, spread, count, speed, r, life, color, opts) {
        for (let i = this.n(count); i > 0; i--) {
            const a = ang + (R() - 0.5) * spread, s = speed * rr(0.3, 1);
            this.part(x, y, Math.cos(a) * s, Math.sin(a) * s, r * rr(0.6, 1.3), life * rr(0.6, 1.2), color, opts);
        }
    }
    light(x, y, r, max, color, strength = 1) { if (this.lights.length < 60) this.lights.push({ x, y, r, t: max, max, color, k: strength }); }
    addShake(v) { this.shake = Math.min(14, Math.max(this.shake, v) + v * 0.25); }
    addFlash(v, color) { if (this.settings.flashes && v > this.flash) { this.flash = v; this.flashColor = color; } }
    ring(x, y, r, color, max = 0.35, w = 5) { this.push({ k: 'ring', x, y, r, color, t: 0, max, w }); }
    push(s) { if (this.shapes.length < 240) this.shapes.push(s); }
    decal(x, y, img, size, max, alpha, rot = R() * TAU) {
        if (this.decals.length > 190) this.decals.shift();
        this.decals.push({ x, y, img, size, t: max, max, alpha, rot });
    }
    number(x, y, v, crit, colorOver) {
        if (!this.settings.numbers || v < 1) return;
        if (this.nums.count > 90 && v < 40 && !crit) return;
        const o = this.nums.acquire();
        if (!o) return;
        o.x = x + rr(-8, 8); o.y = y - 14; o.v = v; o.t = 0; o.vx = rr(-14, 14);
        o.color = colorOver || (crit ? '#ff5f9e' : v >= 150 ? '#ff6a3c' : v >= 60 ? '#ffb03a' : v >= 25 ? '#ffe66b' : '#ffffff');
        o.h = clamp(13 + Math.log2(v + 1) * 1.5, 14, 30) * (crit ? 1.25 : 1);
    }

    boom(x, y, r, hot, mid) {
        this.push({ k: 'blast', x, y, r, color: mid, hot, t: 0, max: 0.3 });
        this.ring(x, y, r * 1.25, hot, 0.38, 6);
        this.light(x, y, r * 2.6, 0.35, mid, 1.3);
        this.burst(x, y, 7 + r / 9, r * 4.2, 5, 0.45, hot, { drag: 5 });
        this.burst(x, y, 4 + r / 18, r * 2, 11, 0.8, '#3b2a44', { drag: 3.5, add: false, grow: 14, g: -30 });
        this.decal(x, y, scorch().img, r * 1.9, 9, 0.8);
    }

    /** Consume one simulation event. */
    on(ev, w) {
        const h = this.handlers[ev.type];
        if (h) h.call(this, ev, w);
    }

    handlers = {
        hit(ev) {
            const e = ev.c;
            this.number(ev.x, ev.y - e.r, ev.a, ev.b);
            if (this.n(0.9)) this.cone(ev.x, ev.y, ev.d, 1.4, 2.4, 260, 2.4, 0.24, '#fff3c0', { drag: 6 });
            if (ev.b) this.burst(ev.x, ev.y, 5, 280, 2.6, 0.3, '#ff9ac0', { drag: 5 });
        },
        dot(ev) { const e = ev.b; this.number(ev.x, ev.y - e.r, ev.a, false, e.frostburn > 0 ? '#d79aff' : e.poison > 0 ? '#b8f77a' : e.burn > 0 ? '#ffb066' : '#c8e6ff'); },
        kill(ev) {
            const e = ev.a, def = e.def, big = def.boss || e.elite;
            const o = this.corpses.acquire();
            if (o) {
                o.sheet = enemySheet(e); o.flip = Math.abs(e.ang) > Math.PI / 2 ? 1 : 0; o.x = ev.x; o.y = ev.y;
                const s = Math.min(ev.c, 620) * 0.9 + 60;
                o.vx = Math.cos(ev.b) * s; o.vy = Math.sin(ev.b) * s; o.t = 0; o.max = def.boss ? 1.1 : rr(0.2, 0.3); o.s = e.r / def.r; o.frame = Math.floor(R() * FRAMES);
                if (o.sheet.attack) { o.sheet = o.sheet.attack; o.frame = POSE_HALF - 1; } // reeling, arms thrown back
            }
            const gore = e.freeze > 0 ? '#bdeaff' : def.color;
            this.cone(ev.x, ev.y, ev.b, ev.c > 60 ? 1.7 : TAU, big ? 26 : 7, big ? 420 : 250, big ? 5 : 3.6, 0.5, gore, { drag: 4.5, add: false, g: 160 });
            this.burst(ev.x, ev.y, big ? 14 : 2.2, 220, 3, 0.3, '#fff6cf', { drag: 5 });
            if (R() < (big ? 1 : 0.4)) this.decal(ev.x, ev.y + e.r * 0.4, splat(dark(def.color, 0.45), Math.floor(R() * 4)).img, e.r * rr(2.2, 3.4), 11, 0.5, rr(-0.4, 0.4));
            if (e.elite && !def.boss) { this.addShake(5); this.hitstop = Math.max(this.hitstop, 0.05); this.ring(ev.x, ev.y, 90, '#ffd76a', 0.4, 6); this.light(ev.x, ev.y, 260, 0.5, '#ffd76a'); }
        },
        bossdown(ev) {
            const c = ev.a.def.color, { x, y } = ev; // events are recycled, so copy what the delayed blasts need
            this.addShake(14); this.addFlash(0.7, '#fff4d8'); this.slowmo = 1.1;
            for (let i = 0; i < 5; i++) this.push({ k: 'later', t: 0, max: i * 0.15 + 0.01, fn: () => { this.boom(x + rr(-50, 50), y + rr(-50, 50), rr(60, 120), '#fff0b0', c); this.addShake(7); } });
            this.burst(ev.x, ev.y, 70, 640, 6, 1.1, '#ffd76a', { drag: 2.4, g: 120 });
        },
        smash(ev) { this.burst(ev.x, ev.y, 12, 230, 4, 0.5, '#d9a066', { add: false, g: 300, drag: 3 }); this.burst(ev.x, ev.y, 6, 160, 3, 0.4, '#7dffd8'); },
        fade(ev) { this.burst(ev.x, ev.y, 5, 110, 7, 0.7, '#8a8fd0', { drag: 3, grow: 10 }); },
        shoot(ev, w) {
            const p = w.player, id = ev.a;
            const aimed = { pistol: 1, shotgun: 1.7, smg: 0.8, rocket: 1.5, railgun: 2, flak: 2.2, minigun: 1, mirv: 1.8 }[id];
            if (!aimed) return;
            const x = p.x + Math.cos(ev.b) * 27, y = p.y + Math.sin(ev.b) * 27;
            this.push({ k: 'muzzle', a: ev.b, s: aimed, t: 0, max: 0.06 });
            this.light(x, y, 90 * aimed, 0.08, '#ffd98a', 0.8);
            this.cone(x, y, ev.b, 0.7, 2 * aimed, 330, 2.4, 0.15, '#ffe7a0', { drag: 7 });
            if (aimed > 1.4) this.addShake(1.4 * aimed);
        },
        boom(ev) {
            const kind = ev.b;
            if (kind === 'small') { this.push({ k: 'blast', x: ev.x, y: ev.y, r: ev.a, color: '#ff8a3c', hot: '#fff0b0', t: 0, max: 0.2 }); this.light(ev.x, ev.y, ev.a * 2.4, 0.2, '#ff9a4a', 0.8); this.burst(ev.x, ev.y, 4, 220, 3, 0.25, '#ffc46b', { drag: 5 }); return; }
            this.boom(ev.x, ev.y, ev.a, '#fff0b0', kind === 'exploder' ? '#ff4d3a' : '#ff8a2a');
            this.addShake(kind === 'exploder' ? 2.5 : 4);
        },
        collapse(ev) { this.boom(ev.x, ev.y, ev.a, '#f0dcff', '#9a4dff'); this.burst(ev.x, ev.y, 30, ev.a * 5, 5, 0.6, '#c89bff', { drag: 4 }); this.addShake(8); },
        nuke(ev) { this.ring(ev.x, ev.y, ev.a, '#ffffff', 0.6, 22); this.ring(ev.x, ev.y, ev.a * 0.8, '#ffcf4a', 0.7, 12); this.addFlash(0.75, '#fff4d8'); this.addShake(13); this.light(ev.x, ev.y, 900, 0.6, '#ffe0a0', 1.4); this.hitstop = 0.08; },
        nova(ev) {
            const [x, y, r, c] = [ev.x, ev.y, ev.a, ev.b];
            this.push({ k: 'nova', x, y, r, color: c, t: 0, max: 0.42 }); this.light(x, y, r * 2, 0.4, c); this.addShake(1.8);
            for (let i = this.n(26); i > 0; i--) { const a = R() * TAU; this.part(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, Math.cos(a) * r * 2.6, Math.sin(a) * r * 2.6, rr(2, 5), 0.42, '#eafaff', { drag: 3 }); }
        },
        bolt(ev) {
            const pts = [ev.x, ev.y], n = 6, dx = ev.a - ev.x, dy = ev.b - ev.y, l = Math.hypot(dx, dy) || 1;
            for (let i = 1; i < n; i++) { const o = rr(-1, 1) * Math.min(20, l * 0.14); pts.push(ev.x + dx * i / n - dy / l * o, ev.y + dy * i / n + dx / l * o); }
            pts.push(ev.a, ev.b);
            this.push({ k: 'bolt', pts, color: ev.c, w: ev.d === 2 ? 3.4 : 2.2, t: 0, max: 0.17 });
            this.light(ev.a, ev.b, 110, 0.15, ev.c, 0.7);
            this.burst(ev.a, ev.b, 2, 170, 2.4, 0.2, '#dff4ff');
        },
        slash(ev) { this.push({ k: 'slash', a: ev.a, arc: ev.b, r: ev.c, color: ev.d, t: 0, max: 0.24, dir: R() < 0.5 ? 1 : -1 }); this.light(ev.x, ev.y, ev.c * 1.7, 0.2, ev.d, 0.7); },
        rail(ev) { this.push({ k: 'rail', x: ev.x, y: ev.y, x2: ev.a, y2: ev.b, w: ev.c, color: ev.d, t: 0, max: 0.26 }); for (let i = 0; i < 6; i++) this.light(lerp(ev.x, ev.a, i / 7), lerp(ev.y, ev.b, i / 7), 150, 0.2, ev.d, 0.7); this.addShake(3); },
        vial(ev) { this.push({ k: 'vial', x: ev.x, y: ev.y, x2: ev.a, y2: ev.b, color: ev.c, t: 0, max: 0.14 }); this.ring(ev.a, ev.b, 60, ev.c, 0.3, 3); this.burst(ev.a, ev.b, 9, 210, 3, 0.4, ev.c); },
        react(ev) {
            const id = ev.a, col = REACTIONS[id].color, r = ev.b;
            if (r > 0) this.ring(ev.x, ev.y, r, col, 0.3, 4);
            if (id === 'steam') { this.burst(ev.x, ev.y, 3, 150, 7, 0.5, '#a9bfd4', { drag: 3, grow: 18, g: -60, add: false }); this.light(ev.x, ev.y, 190, 0.3, '#ffffff'); }
            else if (id === 'shatter') for (let i = this.n(8); i > 0; i--) { const a = R() * TAU; this.push({ k: 'shard', x: ev.x, y: ev.y, a, s: rr(170, 340), rot: R() * TAU, r: rr(5, 10), t: 0, max: rr(0.25, 0.42) }); }
            else if (id === 'toxicfire') { this.burst(ev.x, ev.y, 9, 240, 6, 0.5, '#c6ff3a', { drag: 4 }); this.burst(ev.x, ev.y, 6, 170, 7, 0.45, '#ff8a2a', { drag: 4 }); this.light(ev.x, ev.y, 190, 0.3, '#c6e83a'); }
            else if (id === 'outbreak') this.burst(ev.x, ev.y, 8, 170, 5, 0.6, '#8df25a', { drag: 3, g: -40 });
            else if (id === 'overload') { this.push({ k: 'nova', x: ev.x, y: ev.y, r, color: '#5a8cff', t: 0, max: 0.28 }); this.burst(ev.x, ev.y, 8, 340, 3, 0.3, '#bcd4ff', { drag: 4 }); }
            else if (id === 'frostburn') this.burst(ev.x, ev.y, 6, 100, 4, 0.6, '#c06bff', { drag: 2, g: -50 });
        },
        hurt(ev) { this.hurt = 1; this.addShake(5 + Math.min(6, ev.a * 0.12)); this.addFlash(0.16, '#ff2a3c'); this.hitstop = Math.max(this.hitstop, 0.05); this.burst(ev.x, ev.y, 12, 270, 4, 0.5, '#ff4a5a', { drag: 4, add: false }); this.number(ev.x, ev.y - 20, ev.a, false, '#ff4a5a'); },
        heal(ev) { this.burst(ev.x, ev.y, 12, 90, 4, 0.9, '#7dffb0', { g: -90, drag: 2 }); this.number(ev.x, ev.y - 20, ev.a, false, '#7dffb0'); },
        dash(ev) { for (let i = 0; i < 10; i++) this.part(ev.x + rr(-8, 8), ev.y + rr(-8, 14), -Math.cos(ev.a) * rr(40, 220), -Math.sin(ev.a) * rr(40, 220), rr(3, 7), 0.4, '#cfe6ff', { drag: 4, grow: 6 }); },
        dashready(ev) { this.ring(ev.x, ev.y, 26, '#bfe3ff', 0.25, 2); },
        level(ev) { this.ring(ev.x, ev.y, 150, '#7dffb0', 0.6, 8); this.burst(ev.x, ev.y, 26, 280, 4, 0.8, '#b0ffe0', { drag: 3, g: -60 }); this.light(ev.x, ev.y, 380, 0.6, '#7dffb0', 1.2); },
        gem(ev) { this.burst(ev.x, ev.y, Math.min(ev.a, 4), 100, 2.4, 0.3, '#9affd0'); },
        pickup(ev) { this.ring(ev.x, ev.y, 60, '#ffd76a', 0.35, 4); this.burst(ev.x, ev.y, 10, 190, 3, 0.45, '#ffe08a'); if (ev.a === 'frenzy') this.addFlash(0.3, '#ff3d7f'); },
        revive(ev) { this.addFlash(0.9, '#ffe9b0'); this.addShake(12); this.slowmo = 0.8; this.ring(ev.x, ev.y, 420, '#ffd76a', 0.7, 18); this.burst(ev.x, ev.y, 60, 500, 5, 1, '#ffe08a'); },
        death(ev) { this.addShake(14); this.addFlash(0.5, '#ff2a3c'); this.burst(ev.x, ev.y, 60, 380, 5, 1.2, '#ff4a5a', { drag: 3, add: false }); this.ring(ev.x, ev.y, 220, '#ff4a5a', 0.8, 10); },
        impact(ev) {
            const look = ev.b, c = { slam: ['#ffd9a0', '#b5703f'], eruption: ['#fff0a0', '#ff6a1f'], acid: ['#e9ff9a', '#8fbf2f'], graves: ['#bfe6cf', '#4c6a5a'], rift: ['#e6dcff', '#7d6bff'], soul: ['#d8f6ff', '#5a7dff'] }[look];
            if (look === 'graves') { this.burst(ev.x, ev.y, 16, 210, 5, 0.6, '#5a4a48', { add: false, g: 380, drag: 2 }); this.ring(ev.x, ev.y, ev.a, c[0], 0.3, 4); this.addShake(2.5); return; }
            this.boom(ev.x, ev.y, ev.a, c[0], c[1]); this.addShake(5);
        },
        splat(ev) { this.burst(ev.x, ev.y, 6, 130, 3, 0.3, '#d8ff5a'); },
        spit(ev) { this.burst(ev.x, ev.y, 4, 110, 3, 0.3, '#d8ff5a'); },
        summon(ev) { this.ring(ev.x, ev.y, 80, '#6dffb0', 0.5, 5); this.burst(ev.x, ev.y, 14, 160, 4, 0.6, '#6dffb0', { g: -80 }); this.light(ev.x, ev.y, 190, 0.5, '#6dffb0'); },
        blink(ev) { for (const [x, y] of [[ev.x, ev.y], [ev.a, ev.b]]) { this.burst(x, y, 6, 150, 4, 0.4, '#a796ff'); this.ring(x, y, 34, '#a796ff', 0.25, 3); } },
        phase(ev) { this.ring(ev.x, ev.y, 260, '#ff4a5a', 0.6, 14); this.addShake(9); this.hitstop = 0.12; this.addFlash(0.3, '#ff4a5a'); this.burst(ev.x, ev.y, 40, 420, 5, 0.8, '#ff8a6a'); },
        boss() { this.addShake(9); },
        warn(ev) { this.warnSide = ev.b; this.warnT = ev.c; },
        victory(ev) { this.addFlash(0.9, '#ffffff'); this.slowmo = 2; this.addShake(16); this.ring(ev.x, ev.y, 1700, '#ffd76a', 1.7, 14); this.ring(ev.x, ev.y, 1500, '#ffffff', 1.7, 6); },
        fuse(ev) { this.burst(ev.x, ev.y, 5, 90, 3, 0.4, '#ffd24a'); },
    };

    /** Ambient particles emitted by zones, burning enemies and shots. */
    ambient(w, view, dt) {
        const k = dt * 60;
        for (let i = 0; i < w.zones.count; i++) {
            const z = w.zones.items[i];
            if (!view.sees(z.x, z.y, z.r)) continue;
            const rate = { fire: 0.22, lava: 0.13, poison: 0.09, acid: 0.08, holy: 0.12, frost: 0.2, hole: 0.7, rift: 0.6 }[z.kind];
            if (!rate || R() > rate * k * this.settings.particles) continue;
            const a = R() * TAU, d = Math.sqrt(R()) * z.r, x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d;
            if (z.kind === 'fire' || z.kind === 'lava') this.part(x, y, rr(-8, 8), rr(-70, -30), rr(3, 6), rr(0.4, 0.8), R() < 0.5 ? '#ffb03a' : '#ff6a1f', { drag: 0.5 });
            else if (z.kind === 'poison' || z.kind === 'acid') this.part(x, y, rr(-6, 6), rr(-34, -14), rr(2, 5), rr(0.6, 1.2), '#a6f25a', { drag: 0.4 });
            else if (z.kind === 'holy') this.part(x, y, 0, rr(-50, -25), rr(2, 4), rr(0.6, 1), w.zones.items[i].heal ? '#ffe9a0' : '#a8dcff', { drag: 0.3 });
            else if (z.kind === 'frost') this.part(x, y, rr(-20, 20), rr(-10, 10), rr(2, 5), rr(0.6, 1.2), '#dff6ff', { drag: 0.5 });
            else { const r = z.r * rr(0.5, 1), vx = -Math.cos(a) * r * 1.9 - Math.sin(a) * 130, vy = -Math.sin(a) * r * 1.9 + Math.cos(a) * 130; this.part(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, vx, vy, rr(2, 4.5), 0.48, '#c89bff', { drag: 0 }); }
        }
        for (let i = 0; i < w.shots.count; i++) {
            const o = w.shots.items[i];
            if (o.kind === 'rocket' && R() < 0.75 * k) { this.part(o.x, o.y, rr(-20, 20), rr(-20, 20), 5, 0.5, '#5a4a62', { add: false, grow: 12 }); this.part(o.x, o.y, -o.vx * 0.15, -o.vy * 0.15, 4, 0.2, '#ffb03a'); }
        }
        for (let i = 0; i < w.enemies.count; i++) {
            const e = w.enemies.items[i];
            if (R() > 0.045 * k || !view.sees(e.x, e.y, 30)) continue;
            if (e.burn > 0) this.part(e.x + rr(-e.r, e.r) * 0.7, e.y + rr(-e.r, 0), 0, rr(-70, -35), rr(3, 6), 0.45, '#ff9a3a');
            else if (e.poison > 0) this.part(e.x + rr(-e.r, e.r) * 0.7, e.y + rr(-e.r, 0), 0, rr(-40, -20), rr(2, 3.6), 0.6, STATUS.poison.color);
            else if (e.shock > 0) this.part(e.x + rr(-e.r, e.r), e.y + rr(-e.r, e.r), rr(-60, 60), rr(-60, 60), 2.4, 0.18, '#cfeaff');
            else if (e.freeze > 0) this.part(e.x + rr(-e.r, e.r), e.y + rr(-e.r, e.r), 0, 10, 2.2, 0.5, '#e8f8ff');
        }
        const p = w.player;
        if (p.frenzy > 0 && R() < 0.6 * k) this.part(p.x + rr(-12, 12), p.y + rr(-6, 14), 0, rr(-90, -40), rr(3, 6), 0.45, '#ff5f9e');
    }

    update(dt) {
        const pt = this.parts;
        for (let i = pt.count - 1; i >= 0; i--) {
            const p = pt.items[i];
            if ((p.life -= dt) <= 0) { pt.release(p); continue; }
            const k = Math.exp(-p.drag * dt);
            p.vx *= k; p.vy = p.vy * k + p.g * dt;
            p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt;
        }
        for (let i = this.nums.count - 1; i >= 0; i--) { const n = this.nums.items[i]; if ((n.t += dt) > 0.62) this.nums.release(n); else { n.y -= (70 - n.t * 80) * dt; n.x += n.vx * dt; } }
        for (let i = this.corpses.count - 1; i >= 0; i--) { const o = this.corpses.items[i]; if ((o.t += dt) > o.max) this.corpses.release(o); else { const k = Math.exp(-5 * dt); o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= k; o.vy *= k; } }
        for (let i = this.shapes.length - 1; i >= 0; i--) { const s = this.shapes[i]; if ((s.t += dt) >= s.max) { this.shapes[i] = this.shapes[this.shapes.length - 1]; this.shapes.pop(); s.fn?.(); } }
        for (let i = this.decals.length - 1; i >= 0; i--) if ((this.decals[i].t -= dt) <= 0) this.decals.splice(i, 1);
        for (let i = this.lights.length - 1; i >= 0; i--) if ((this.lights[i].t -= dt) <= 0) { this.lights[i] = this.lights[this.lights.length - 1]; this.lights.pop(); }
        this.shake *= Math.exp(-8 * dt);
        if (this.shake < 0.1) this.shake = 0;
        const s = this.shake * this.settings.shake;
        this.shakeX = (R() - 0.5) * 2 * s; this.shakeY = (R() - 0.5) * 2 * s;
        this.flash = Math.max(0, this.flash - dt * 3);
        this.hurt = Math.max(0, this.hurt - dt * 2);
        if (this.warnT > 0) this.warnT -= dt;
    }

    /** Turn real time into simulation time: freeze frames and slow motion. */
    warp(dt) {
        if (this.slowmo > 0) { this.slowmo -= dt; dt *= 0.35; }
        if (this.hitstop > 0) { this.hitstop -= dt; if (this.settings.hitstop) return 0; }
        return dt;
    }

    drawDecals(c, view) {
        for (const d of this.decals) {
            if (!view.sees(d.x, d.y, d.size)) continue;
            c.globalAlpha = d.alpha * Math.min(1, d.t / 3);
            c.save(); c.translate(d.x, d.y); c.rotate(d.rot); c.drawImage(d.img, -d.size / 2, -d.size / 2, d.size, d.size); c.restore();
        }
        c.globalAlpha = 1;
    }

    drawCorpses(c) {
        for (let i = 0; i < this.corpses.count; i++) {
            const o = this.corpses.items[i], t = o.t / o.max, sh = o.sheet;
            // Pop up, then collapse; white for the first instant.
            const s = o.s * (t < 0.25 ? 1 + t * 1.2 : 1.3 * (1 - (t - 0.25) / 0.75));
            if (s <= 0) continue;
            const w = sh.size * s, row = (t < 0.35 ? 2 : 0) + o.flip;
            c.globalAlpha = 1 - t * 0.4;
            drawCell(c, sh, o.frame, row, o.x - w / 2, o.y - w / 2, w, w);
        }
        c.globalAlpha = 1;
    }

    drawParticles(c, view) {
        const { items, count } = this.parts;
        for (let i = 0; i < count; i++) {
            const p = items[i];
            if (p.add || !view.sees(p.x, p.y, p.r)) continue;
            c.globalAlpha = Math.min(1, p.life / p.max * 1.4) * 0.85;
            c.fillStyle = p.color;
            c.beginPath(); c.arc(p.x, p.y, Math.max(0.4, p.r * (p.grow ? 1 : p.life / p.max)), 0, TAU); c.fill();
        }
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < count; i++) {
            const p = items[i];
            if (!p.add || !view.sees(p.x, p.y, p.r)) continue;
            const k = p.life / p.max, r = p.r * 2.4 * (0.5 + 0.5 * k);
            c.globalAlpha = Math.min(1, k * 1.7);
            c.drawImage(glow(p.color), p.x - r, p.y - r, r * 2, r * 2);
        }
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
    }

    drawShapes(c, player) {
        c.globalCompositeOperation = 'lighter';
        c.lineCap = 'round'; c.lineJoin = 'round';
        for (const s of this.shapes) {
            const t = s.t / s.max, o = 1 - (1 - t) ** 3, fade = 1 - t;
            const d = DRAW[s.k];
            if (d) d(c, s, t, o, fade, player);
            c.globalAlpha = 1;
        }
        c.globalCompositeOperation = 'source-over';
    }

    drawNumbers(c) {
        for (let i = 0; i < this.nums.count; i++) {
            const n = this.nums.items[i];
            const s = n.t < 0.09 ? 0.5 + n.t / 0.09 * 0.75 : n.t < 0.16 ? 1.25 - (n.t - 0.09) * 3.5 : 1;
            c.globalAlpha = n.t > 0.42 ? 1 - (n.t - 0.42) / 0.2 : 1;
            drawNumber(c, n.v, n.x, n.y, n.h * s, n.color);
        }
        c.globalAlpha = 1;
    }
}

const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); };
const DRAW = {
    ring(c, s, t, o, f) { circle(c, s.x, s.y, s.r * o); c.strokeStyle = s.color; c.globalAlpha = f * 0.9; c.lineWidth = Math.max(0.5, s.w * f); c.stroke(); },
    blast(c, s, t, o, f) {
        const r = s.r * (0.45 + 0.65 * o);
        c.globalAlpha = f; c.drawImage(glow(s.color), s.x - r * 1.5, s.y - r * 1.5, r * 3, r * 3);
        if (t < 0.55) { c.globalAlpha = 1 - t / 0.55; circle(c, s.x, s.y, r * 0.8 * (1 - t * 0.7)); c.fillStyle = s.hot; c.fill(); }
        circle(c, s.x, s.y, r); c.globalAlpha = f * 0.35; c.fillStyle = s.color; c.fill();
    },
    nova(c, s, t, o, f) {
        const r = s.r * o;
        const g = c.createRadialGradient(s.x, s.y, r * 0.55, s.x, s.y, r || 1);
        g.addColorStop(0, rgba(s.color, 0)); g.addColorStop(0.85, rgba(s.color, 0.4 * f)); g.addColorStop(1, rgba(s.color, 0.85 * f));
        circle(c, s.x, s.y, r); c.fillStyle = g; c.fill();
        c.strokeStyle = '#ffffff'; c.globalAlpha = f * 0.8; c.lineWidth = 3 * f + 0.5; c.stroke();
    },
    bolt(c, s, t, o, f) {
        c.beginPath(); c.moveTo(s.pts[0], s.pts[1]);
        for (let i = 2; i < s.pts.length; i += 2) c.lineTo(s.pts[i], s.pts[i + 1]);
        c.globalAlpha = f * 0.4; c.strokeStyle = s.color; c.lineWidth = s.w * 4.5; c.stroke();
        c.globalAlpha = f; c.lineWidth = s.w * 1.6; c.stroke();
        c.strokeStyle = '#ffffff'; c.lineWidth = s.w * 0.7; c.stroke();
    },
    slash(c, s, t, o, f, p) {
        // A crescent that sweeps through the arc.
        const a0 = s.a - s.dir * s.arc / 2, head = a0 + s.dir * s.arc * Math.min(1, o * 1.12), span = Math.min(s.arc, 1.5) * (0.4 + 0.6 * f);
        const steps = 14;
        for (let i = 0; i < steps; i++) {
            const k = i / steps, a = head - s.dir * span * k;
            if (Math.abs(angleDiff(a, a0)) > s.arc && s.arc < 6) continue;
            c.beginPath(); c.arc(p.x, p.y, s.r * (0.80 - 0.12 * k), a - 0.09, a + 0.09);
            c.globalAlpha = f * (1 - k) * 0.8; c.strokeStyle = i < 2 ? '#ffffff' : s.color; c.lineWidth = s.r * 0.30 * (1 - k * 0.75); c.lineCap = 'butt'; c.stroke();
        }
        c.lineCap = 'round';
        if (s.arc >= 6) { circle(c, p.x, p.y, s.r); c.globalAlpha = f * 0.5; c.strokeStyle = s.color; c.lineWidth = 3; c.stroke(); }
    },
    rail(c, s, t, o, f) {
        c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x2, s.y2);
        c.strokeStyle = s.color; c.globalAlpha = f * 0.35; c.lineWidth = s.w * 3 * f; c.stroke();
        c.globalAlpha = f * 0.9; c.lineWidth = s.w * f; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = s.w * 0.45 * f; c.stroke();
    },
    vial(c, s, t) { const x = lerp(s.x, s.x2, t), y = lerp(s.y, s.y2, t) - Math.sin(t * Math.PI) * 50; c.drawImage(glow(s.color), x - 14, y - 14, 28, 28); },
    muzzle(c, s, t, o, f, p) {
        c.save(); c.translate(p.x, p.y + 2); c.rotate(s.a); c.globalAlpha = f;
        const g = glow('#ffc24a'), r = 17 * s.s; c.drawImage(g, 28 - r, -r, r * 2.4, r * 2);
        c.fillStyle = '#fff6d0'; c.beginPath(); c.moveTo(22, -3.4 * s.s); c.lineTo(26 + 19 * s.s, 0); c.lineTo(22, 3.4 * s.s); c.fill(); c.restore();
    },
    shard(c, s, t, o, f) {
        const x = s.x + Math.cos(s.a) * s.s * o * s.max, y = s.y + Math.sin(s.a) * s.s * o * s.max;
        c.save(); c.translate(x, y); c.rotate(s.rot + t * 6); c.globalAlpha = f; c.fillStyle = '#c4efff';
        c.beginPath(); c.moveTo(s.r, 0); c.lineTo(-s.r * 0.6, s.r * 0.42); c.lineTo(-s.r * 0.4, -s.r * 0.5); c.fill(); c.restore();
    },
};

export { ENEMIES };
