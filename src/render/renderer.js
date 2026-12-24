/** Draws a world. Reads simulation state and interpolates between ticks; never mutates it. */
import { TAU, lerp, clamp } from '../core/math.js';
import { Fx } from './fx.js';
import { AutoScale } from './autoscale.js';
import { Lighting } from './lighting.js';
import { sheets, enemySheet, drawCell, gunSprite, glow, shape, FRAMES, POSE_HALF, V_FLASH, V_FROZEN } from './sprites.js';
import { bakeGround, bakeProps, forProps, GROUND_UNITS } from './scenery.js';
import { AFFIXES } from '../data/enemies.js';
import { getIcon } from './icons.js';
import { getWeaponDef, WEAPONS } from '../data/weapons.js';
import { ell, poly, line, rgba, light, dark, canvas } from './draw.js';

const VIEW_AREA = 1200 * 675;

const MAX_DPR = { high: 2, medium: 1.25, low: 0.75 };
const dprFor = (quality) => Math.min(window.devicePixelRatio || 1, MAX_DPR[quality] || 1.25);
/** Canvas pixels per world unit in a window of this size. */
export const pixelsPerUnit = (w, h, quality) => Math.sqrt((w * h) / VIEW_AREA) * dprFor(quality);

export class Renderer {
    constructor(cv, settings) {
        this.cv = cv;
        this.c = cv.getContext('2d', { alpha: false });
        this.settings = settings;
        this.auto = new AutoScale();
        this.fx = new Fx(settings);
        this.light = new Lighting();
        this.view = { x: 0, y: 0, w: 1280, h: 720, x0: 0, y0: 0, scale: 1, sees: (x, y, r) => this.sees(x, y, r) };
        this.time = 0;
        this.motes = [];
        this.order = [];
        this.biomeArt = {};
        this.lean = 0;
        this.resize();
    }

    resize() {
        const dpr = dprFor(this.settings.quality) * this.auto.scale;
        const w = window.innerWidth, h = window.innerHeight;
        this.cv.width = Math.max(2, Math.round(w * dpr));
        this.cv.height = Math.max(2, Math.round(h * dpr));
        // Everyone sees the same amount of battlefield, whatever their window shape.
        const s = Math.sqrt((w * h) / VIEW_AREA);
        this.fx.detail = this.auto.scale;
        this.view.w = w / s;
        this.view.h = h / s;
        this.view.scale = s * dpr;
        this.cssScale = s;
        this.vignette = null;
    }

    setBiome(biome) {
        if (this.biome === biome) return;
        this.biome = biome;
        const id = biome.name;
        this.art = this.biomeArt[id] || (this.biomeArt[id] = { ground: bakeGround(biome), props: bakeProps(biome, 2) });
        this.motes = Array.from({ length: biome.motes.count }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), p: Math.random() * TAU }));
        this.fx.clear();
    }

    sees(x, y, r) {
        const v = this.view;
        return x + r > v.x0 && x - r < v.x0 + v.w && y + r > v.y0 && y - r < v.y0 + v.h;
    }

    /** CSS pixel position to world position. */
    toWorld(sx, sy) { return { x: this.view.x0 + sx / this.cssScale, y: this.view.y0 + sy / this.cssScale }; }

    draw(w, alpha, dt, { hud = true } = {}) {
        const { c, view, fx } = this;
        this.time += dt;
        const p = w.player;
        const px = lerp(p.px, p.x, alpha), py = lerp(p.py, p.y, alpha);
        // Camera leans a little towards the aim direction.
        const k = 1 - Math.exp(-5 * dt);
        this.leanX = lerp(this.leanX || 0, hud ? Math.cos(p.aim) * 34 : 0, k);
        this.leanY = lerp(this.leanY || 0, hud ? Math.sin(p.aim) * 22 : 0, k);
        view.x = px + this.leanX; view.y = py + this.leanY;
        view.x0 = view.x - view.w / 2 + fx.shakeX;
        view.y0 = view.y - view.h / 2 + fx.shakeY;
        const s = view.scale;
        c.setTransform(s, 0, 0, s, -view.x0 * s, -view.y0 * s);
        c.imageSmoothingEnabled = true;

        this.drawGround();
        fx.drawDecals(c, view);
        this.drawZones(w);
        this.drawTeles(w);
        this.drawLoot(w, alpha);
        this.drawActors(w, alpha, px, py);
        fx.drawCorpses(c);
        this.drawShots(w, alpha);
        this.drawMotes(dt);

        if (this.settings.lighting) this.lightPass(w, alpha, px, py);
        // Everything below is emissive and unaffected by darkness.
        this.drawBeams(w);
        this.drawGlows(w, alpha);
        fx.drawShapes(c, { x: px, y: py });
        fx.drawParticles(c, view);
        this.drawBolts(w, alpha);
        if (hud) this.drawBeacon(w, px, py);
        fx.drawNumbers(c);
        this.drawScreen(w, hud);
    }

    drawGround() {
        const { c, view, art } = this, U = GROUND_UNITS;
        for (let y = Math.floor(view.y0 / U) * U; y < view.y0 + view.h; y += U)
            for (let x = Math.floor(view.x0 / U) * U; x < view.x0 + view.w; x += U) c.drawImage(art.ground, x, y, U + 0.6, U + 0.6);
        this.litProps = [];
        this.tall = [];
        forProps(this.biome, view.x0, view.y0, view.x0 + view.w, view.y0 + view.h, (id, x, y, flip) => {
            const p = art.props[id];
            if (p.lit) this.litProps.push(x, y + p.lit[0], p.lit[1], p.lit[2]);
            if (!this.sees(x, y, p.size)) return;
            if (!p.flat) c.drawImage(SHADOW().img, x - p.size * 0.3, y + p.size * 0.22, p.size * 0.6, p.size * 0.22);
            if (flip) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(p.img, -p.size / 2, -p.size / 2, p.size, p.size); c.restore(); }
            else c.drawImage(p.img, x - p.size / 2, y - p.size / 2, p.size, p.size);
        });
    }

    drawZones(w) {
        const { c } = this, T = this.time;
        for (let i = 0; i < w.zones.count; i++) {
            const z = w.zones.items[i];
            if (!this.sees(z.x, z.y, z.r)) continue;
            const age = z.maxLife - z.life;
            const a = Math.min(1, age * 6, z.life * 2.5);
            const r = z.r * Math.min(1, 0.4 + age * 5);
            ZONES[z.kind]?.(c, z, r, a, T);
            c.globalAlpha = 1;
        }
    }

    drawTeles(w) {
        const { c } = this;
        for (let i = 0; i < w.teles.count; i++) {
            const t = w.teles.items[i], k = clamp(t.t / t.dur, 0, 1);
            const col = { graves: '#9affc0', eruption: '#ff9a2a', acid: '#c6ff4a', rift: '#a08aff', soul: '#ff5f9e' }[t.look] || '#ff4a4a';
            c.fillStyle = col; c.strokeStyle = t.look === 'rift' ? col : '#ff4a5a';
            if (t.shape === 'circle') {
                c.globalAlpha = 0.14 + 0.1 * k; c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.fill();
                c.globalAlpha = 0.34; c.beginPath(); c.arc(t.x, t.y, t.r * k, 0, TAU); c.fill();
                c.globalAlpha = 0.85; c.lineWidth = 3; c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.stroke();
            } else {
                const dx = t.x2 - t.x, dy = t.y2 - t.y, l = Math.hypot(dx, dy);
                c.save(); c.translate(t.x, t.y); c.rotate(Math.atan2(dy, dx));
                c.globalAlpha = 0.18; c.fillRect(0, -t.r, l, t.r * 2);
                c.globalAlpha = 0.36; c.fillRect(0, -t.r * k, l, t.r * 2 * k);
                c.globalAlpha = 0.85; c.lineWidth = 2.5; c.strokeRect(0, -t.r, l, t.r * 2);
                c.restore();
            }
            c.globalAlpha = 1;
        }
    }

    drawLoot(w, al) {
        const { c } = this, T = this.time;
        for (let i = 0; i < w.gems.count; i++) {
            const g = w.gems.items[i], x = lerp(g.px, g.x, al), y = lerp(g.py, g.y, al);
            if (!this.sees(x, y, 14)) continue;
            const tier = g.v >= 25 ? 3 : g.v >= 8 ? 2 : g.v >= 3 ? 1 : 0;
            const sp = GEM(tier), s = sp.size, b = Math.sin(T * 5 + g.x * 0.1) * 1.4;
            c.drawImage(sp.img, x - s / 2, y - s / 2 + b, s, s);
        }
        for (let i = 0; i < w.pickups.count; i++) {
            const k = w.pickups.items[i], x = lerp(k.px, k.x, al), y = lerp(k.py, k.y, al) + Math.sin(T * 4 + k.x) * 2.5;
            if (!this.sees(x, y, 40)) continue;
            const s = k.kind === 'chest' ? 50 : k.kind === 'coin' ? 21 : 36;
            c.globalAlpha = 0.35; ell(c, x, k.y + s * 0.42, s * 0.36, s * 0.13, '#0c0514'); c.globalAlpha = 1;
            if (k.kind === 'chest') { c.globalAlpha = 0.5; c.save(); c.translate(x, y); c.rotate(T * 0.8); for (let j = 0; j < 8; j++) { c.rotate(TAU / 8); poly(c, [-6, 0, 0, -46 - Math.sin(T * 5 + j) * 5, 6, 0], rgba('#ffd76a', 0.42)); } c.restore(); c.globalAlpha = 1; }
            c.drawImage(getIcon(k.kind), x - s / 2, y - s / 2, s, s);
        }
    }

    /** Enemies and the player, sorted by feet position. */
    drawActors(w, al, px, py) {
        const { c, order } = this, T = this.time;
        order.length = 0;
        for (let i = 0; i < w.enemies.count; i++) {
            const e = w.enemies.items[i];
            if (e.dead) continue;
            e.dx = lerp(e.px, e.x, al); e.dy = lerp(e.py, e.y, al);
            if (this.sees(e.dx, e.dy, e.r * 2.4)) { e.sort = e.dy + e.r; order.push(e); }
        }
        order.sort(bySort);
        for (const e of order) if (e.affix) {
            const A = AFFIXES[e.affix], r = A.radius || e.r * 2.2;
            c.strokeStyle = c.fillStyle = A.color; c.lineWidth = 3;
            c.beginPath(); c.arc(e.dx, e.dy, r, 0, TAU);
            c.globalAlpha = 0.1; c.fill();
            c.globalAlpha = 0.8; c.setLineDash([18, 12]); c.lineDashOffset = -T * 30; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
        }
        const sh = SHADOW().img;
        for (const e of order) { const r = e.r * 0.95; c.drawImage(sh, e.dx - r, e.dy + e.r * 1.05 - r * 0.4, r * 2, r * 0.8); }
        c.drawImage(sh, px - 13, py + 11, 26, 10);

        let drawn = false;
        for (const e of order) {
            if (!drawn && e.sort > py + 14) { this.drawPlayer(w, px, py); drawn = true; }
            this.drawEnemy(e, T);
        }
        if (!drawn) this.drawPlayer(w, px, py);
    }

    drawEnemy(e, T) {
        const { c } = this, def = e.def;
        let sh = enemySheet(e);
        let s = (e.r / def.r) * sh.size, lift = 0;
        if (e.spawnT > 0) { const k = 1 - e.spawnT / 0.3; s *= k < 0.7 ? k * 1.55 : 1.085 - (k - 0.7) * 0.28; lift = (1 - k) * 8; }
        const cycle = def.boss ? e.age * 0.9 : e.phase * 0.16 + e.age * (e.freeze > 0 ? 0 : e.speed / (def.r * 4.4));
        let f = Math.floor((cycle % 1 + 1) % 1 * FRAMES) % FRAMES, shiver = 0;
        const acting = sh.attack && (e.freeze <= 0 || def.boss) && (e.wind > 0 || e.strike > 0);
        if (acting) {
            sh = sh.attack;
            if (e.wind > 0) { // pull back quickly, then hold, trembling, until the blow
                const k = (e.windMax - e.wind) / Math.min(0.4, e.windMax * 0.7);
                f = Math.min(POSE_HALF - 1, Math.floor(k * POSE_HALF));
                if (k > 1) shiver = Math.sin(T * 75) * Math.min(2.2, e.r * 0.05);
            } else f = POSE_HALF + Math.min(POSE_HALF - 1, Math.floor((1 - e.strike / e.strikeMax) * POSE_HALF));
        }
        const variant = e.flash > 0.03 ? V_FLASH : e.freeze > 0 && sh.variants > V_FROZEN ? V_FROZEN : 0;
        const row = variant * 2 + (Math.abs(e.ang) > Math.PI / 2 ? 1 : 0);
        let x = e.dx + shiver, y = e.dy + lift, ww = s, hh = s;
        if (e.flash > 0) { const q = e.flash / 0.09; ww *= 1 + 0.13 * q; hh *= 1 - 0.1 * q; }
        if (e.state === 'fuse') { const q = 1 + 0.09 * Math.sin(T * 40); ww *= q; hh *= q; }
        if (e.elite) {
            const r = e.r * 2.5;
            c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 + 0.15 * Math.sin(T * 6);
            c.drawImage(glow(e.affix ? AFFIXES[e.affix].color : '#ffb52e'), x - r, y - r, r * 2, r * 2);
            c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
        }
        drawCell(c, sh, f, row, x - ww / 2, y - hh / 2 + (s - hh) * 0.4, ww, hh);
        if (e.ward > 0) { const r = e.r * 1.75; c.drawImage(BUBBLE().img, x - r, y - r, r * 2, r * 2); }
        if (e.stun > 0.05) for (let i = 0; i < 3; i++) { const a = T * 7 + i * TAU / 3; c.drawImage(STAR().img, x + Math.cos(a) * e.r * 0.8 - 3, y - e.r * 1.4 + Math.sin(a) * 4 - 3, 6, 6); }
        if (e.elite && e.hp < e.maxHp) { const bw = e.r * 2.2; c.fillStyle = 'rgba(12,5,20,0.8)'; c.fillRect(x - bw / 2 - 1, y - e.r * 1.9 - 1, bw + 2, 6); c.fillStyle = '#ffb52e'; c.fillRect(x - bw / 2, y - e.r * 1.9, bw * Math.max(0, e.hp / e.maxHp), 4); }
    }

    /** Drawn above the light pass and below bullets, so the survivor is findable in any crowd. */
    drawBeacon(w, x, y) {
        if (w.dead) return;
        const { c } = this;
        c.globalAlpha = 0.85; c.lineWidth = 2; c.strokeStyle = '#ffffff';
        c.beginPath(); c.ellipse(x, y + 17, 20, 8, 0, 0.35, Math.PI - 0.35); c.stroke();
        c.beginPath(); c.moveTo(x - 5, y - 41); c.lineTo(x + 5, y - 41); c.lineTo(x, y - 35); c.closePath(); c.fillStyle = '#ffffff'; c.strokeStyle = '#180a24'; c.lineWidth = 3; c.stroke(); c.fill();
        c.globalAlpha = 1;
    }

    drawPlayer(w, x, y) {
        const { c } = this, p = w.player, T = this.time;
        if (w.dead) return;
        const set = sheets.heroes[p.hero], sh = p.moving ? set.walk : set.idle;
        const f = Math.floor((T * (p.moving ? 1.55 * p.speed / 182 : 0.7) % 1) * FRAMES);
        const left = p.faceX < 0 ? 1 : 0;
        const flash = p.inv > 0 && p.dashT <= 0 && Math.floor(T * 18) % 2 === 0 ? 2 : 0;
        const s = sh.size;
        const img = (ax, ay) => drawCell(c, sh, f, flash + left, ax - s / 2, ay - s / 2, s, s);
        if (p.dashT > 0) for (let i = 3; i > 0; i--) { c.globalAlpha = 0.17 * (4 - i); img(x - p.dashX * i * 17, y - p.dashY * i * 17); c.globalAlpha = 1; }
        // Hold the first aimed weapon, otherwise a staff in the main weapon's colour.
        const held = p.weapons.find((i) => getWeaponDef(i.id).kind === 'aimed') || p.weapons[0];
        const g = gunSprite(held.id, getWeaponDef(held.id).color);
        const gun = () => { c.save(); c.translate(x + p.faceX * 2, y + 1); c.rotate(p.aim); if (left) c.scale(1, -1); c.drawImage(g.img, -g.size / 2 + 5, -g.size / 2, g.size, g.size); c.restore(); };
        const behind = Math.sin(p.aim) < -0.45;
        if (behind) gun();
        img(x, y);
        if (!behind) gun();
        // Dash recharge arc at the feet, HP bar when hurt.
        if (p.dashCdT > 0) { c.beginPath(); c.ellipse(x, y + 17, 17, 6.6, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.dashCdT / p.dashCd)); c.strokeStyle = '#bfe3ff'; c.globalAlpha = 0.75; c.lineWidth = 2.2; c.stroke(); c.globalAlpha = 1; }
        if (p.hp < p.maxHp) { const bw = 36, f2 = p.hp / p.maxHp; c.fillStyle = 'rgba(12,5,20,0.8)'; c.fillRect(x - bw / 2 - 1.5, y + 24, bw + 3, 7); c.fillStyle = f2 < 0.3 ? '#ff4a5a' : '#6dff9a'; c.fillRect(x - bw / 2, y + 25.5, bw * Math.max(0, f2), 4); }
    }

    drawShots(w, al) {
        const { c } = this;
        for (let i = 0; i < w.shots.count; i++) {
            const o = w.shots.items[i];
            const x = lerp(o.px, o.x, al), y = lerp(o.py, o.y, al);
            if (!this.sees(x, y, 40)) continue;
            if (o.kind === 'saw') { const s = SAW(o.color); blit(c, s, x, y, o.spin, o.r / 11); }
            else if (o.kind === 'boomerang') { const s = o.s.radial ? CHAKRAM(o.color) : BOOMERANG(o.color); blit(c, s, x, y, o.spin, o.r / 13); }
            else if (o.kind === 'rocket') { const s = ROCKET(o.color); blit(c, s, x, y, Math.atan2(o.vy, o.vx), o.r / 8); }
        }
        for (const it of w.player.weapons) {
            if (!it.orbs) continue;
            const col = getWeaponDef(it.id).color;
            for (const o of it.orbs) { if (!o) continue; const s = ORB(col), x = lerp(o.px, o.x, al), y = lerp(o.py, o.y, al); blit(c, s, x, y, 0, o.r / 12); }
        }
        for (let i = 0; i < w.zones.count; i++) {
            const z = w.zones.items[i];
            if (z.kind !== 'mine' || !this.sees(z.x, z.y, 20)) continue;
            const on = z.armT <= 0;
            blit(c, MINE(z.chain), z.x, z.y, z.seed * 6, 1);
            if (on) { c.globalCompositeOperation = 'lighter'; const r = 10 + 6 * Math.sin(this.time * 7 + z.seed * 9); c.drawImage(glow(z.fuse >= 0 ? '#ffffff' : '#ff8a2a'), z.x - r, z.y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
        }
    }

    /** Bright, additive projectiles, drawn after the light pass. */
    drawGlows(w, al) {
        const { c } = this;
        c.globalCompositeOperation = 'lighter';
        c.lineCap = 'round';
        for (let i = 0; i < w.shots.count; i++) {
            const o = w.shots.items[i];
            const x = lerp(o.px, o.x, al), y = lerp(o.py, o.y, al);
            if (!this.sees(x, y, 40)) continue;
            if (o.kind === 'flame') {
                const t = o.age / o.maxLife, r = o.r * 2.1;
                c.globalAlpha = 0.85 * (1 - t * t);
                c.drawImage(glow(t < 0.3 ? '#ffe27a' : t < 0.65 ? o.color : '#d8341a'), x - r, y - r, r * 2, r * 2);
                c.globalAlpha = 1;
            } else if (o.kind === 'bullet' || o.kind === 'pellet') {
                const sp = Math.hypot(o.vx, o.vy) || 1, l = Math.min(o.age * sp, o.big ? 70 : 26), ux = o.vx / sp, uy = o.vy / sp;
                c.globalAlpha = 0.5; c.strokeStyle = o.color; c.lineWidth = o.r * 1.7;
                c.beginPath(); c.moveTo(x - ux * l, y - uy * l); c.lineTo(x, y); c.stroke();
                c.globalAlpha = 1; c.strokeStyle = '#fffbe6'; c.lineWidth = o.r * 0.85;
                c.beginPath(); c.moveTo(x - ux * l * 0.45, y - uy * l * 0.45); c.lineTo(x, y); c.stroke();
                const r = o.r * 2.8; c.globalAlpha = 0.7; c.drawImage(glow(o.color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1;
            } else { const r = o.r * 2.3; c.globalAlpha = 0.4; c.drawImage(glow(o.color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
        }
        c.globalCompositeOperation = 'source-over';
    }

    /** Enemy shots are the one thing that must never be lost in the chaos: solid, ringed, on top. */
    drawBolts(w, al) {
        const { c } = this;
        for (let i = 0; i < w.bolts.count; i++) {
            const b = w.bolts.items[i], x = lerp(b.px, b.x, al), y = lerp(b.py, b.y, al);
            if (!this.sees(x, y, 20)) continue;
            const soul = b.kind === 'soul';
            const r = b.r * 1.15;
            ell(c, x, y, r + 2.4, r + 2.4, '#1a0714'); ell(c, x, y, r, r, soul ? '#7d5bff' : '#ff3f7f'); ell(c, x, y, r * 0.55, r * 0.55, '#fff0f6');
        }
    }

    drawBeams(w) {
        const { c } = this;
        if (!w.beams.length) return;
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (const b of w.beams) {
            const j = 1 + Math.sin(this.time * 60) * 0.08, ww = b.w * (0.75 + 0.6 * b.heat) * j;
            c.beginPath(); c.moveTo(b.x1, b.y1); c.lineTo(b.x2, b.y2);
            c.strokeStyle = b.color;
            c.globalAlpha = 0.22; c.lineWidth = ww * 3.2; c.stroke();
            c.globalAlpha = 0.75; c.lineWidth = ww * 1.25; c.stroke();
            c.globalAlpha = 1; c.strokeStyle = '#fff0f8'; c.lineWidth = ww * 0.5; c.stroke();
            const r = ww * 2.4; c.drawImage(glow(b.color), b.x2 - r, b.y2 - r, r * 2, r * 2);
        }
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }

    drawMotes(dt) {
        const { c, view, biome } = this, m = biome.motes, g = glow(m.color);
        c.globalCompositeOperation = 'lighter';
        for (const o of this.motes) {
            o.y -= (m.rise * o.s * dt) / view.h; o.x += (Math.sin(this.time * 0.7 + o.p) * m.drift * dt) / view.w;
            // Anchored to the world, wrapped to the screen.
            const wx = ((o.x * view.w * 1.1 - view.x * 0.9) % view.w + view.w) % view.w + view.x0;
            const wy = ((o.y * view.h * 1.1 - view.y * 0.9) % view.h + view.h) % view.h + view.y0;
            const r = m.size * o.s * 2.6;
            c.globalAlpha = 0.35 + 0.3 * Math.sin(this.time * 2 + o.p);
            c.drawImage(g, wx - r, wy - r, r * 2, r * 2);
        }
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }

    lightPass(w, al, px, py) {
        const L = this.light, b = this.biome, T = this.time;
        L.begin(this.view, b.ambient);
        L.add(px, py, 330, '#fff0d0', 0.55);
        for (let i = 0; i < this.litProps.length; i += 4) L.add(this.litProps[i], this.litProps[i + 1], this.litProps[i + 2] * (1 + 0.04 * Math.sin(T * 9 + i)), b.lamp, this.litProps[i + 3]);
        const cap = Math.min(w.shots.count, 90);
        for (let i = 0; i < cap; i++) { const o = w.shots.items[i]; L.add(o.x, o.y, o.kind === 'flame' ? 85 : 55 + o.r * 3, o.color, o.kind === 'flame' ? 0.3 : 0.4); }
        for (let i = 0; i < w.zones.count; i++) {
            const z = w.zones.items[i], col = ZONE_LIGHT[z.kind];
            if (col && this.sees(z.x, z.y, z.r * 1.6)) L.add(z.x, z.y, z.r * 1.7, z.heal ? '#ffe08a' : col, 0.42 * Math.min(1, z.life * 2));
        }
        for (const o of w.beams) for (let i = 0; i <= 4; i++) L.add(lerp(o.x1, o.x2, i / 4), lerp(o.y1, o.y2, i / 4), 120, o.color, 0.5);
        for (let i = 0; i < w.bolts.count; i++) { const o = w.bolts.items[i]; L.add(o.x, o.y, 50, '#ff5f9e', 0.5); }
        for (const l of this.fx.lights) L.add(l.x, l.y, l.r, l.color, (l.t / l.max) * l.k);
        if (w.boss) L.add(w.boss.x, w.boss.y, 230, w.boss.def.color, 0.55);
        L.apply(this.c, this.view);
    }

    /** Screen-space overlays: vignette, damage, flash. */
    drawScreen(w, hud) {
        const { c, cv, fx } = this, W = cv.width, H = cv.height;
        c.setTransform(1, 0, 0, 1, 0, 0);
        if (!this.vignette) {
            const v = this.vignette = canvas(W / 4, H / 4), x = v.getContext('2d');
            const g = x.createRadialGradient(v.width / 2, v.height / 2, v.height * 0.42, v.width / 2, v.height / 2, Math.hypot(v.width, v.height) * 0.54);
            g.addColorStop(0, 'rgba(10,3,20,0)'); g.addColorStop(1, 'rgba(10,3,20,0.42)');
            x.fillStyle = g; x.fillRect(0, 0, v.width, v.height);
        }
        c.drawImage(this.vignette, 0, 0, W, H);
        const p = w.player, low = hud && !w.dead ? clamp(1 - p.hp / (p.maxHp * 0.35), 0, 1) : 0;
        const red = Math.max(fx.hurt * 0.55, low * (0.32 + 0.12 * Math.sin(this.time * 5)));
        if (red > 0.01) {
            const g = c.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, Math.hypot(W, H) * 0.55);
            g.addColorStop(0, 'rgba(255,30,60,0)'); g.addColorStop(1, `rgba(255,30,60,${red})`);
            c.fillStyle = g; c.fillRect(0, 0, W, H);
        }
        if (hud) this.drawPointers(w, W, H);
        if (fx.flash > 0) { c.globalAlpha = Math.min(0.7, fx.flash * 0.7); c.fillStyle = fx.flashColor; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    }

    /** Edge glow for incoming set pieces, and arrows to things worth walking to. */
    drawPointers(w, W, H) {
        const { c, view, fx } = this, s = view.scale;
        if (fx.warnT > 0) {
            const a = 0.42 + 0.3 * Math.sin(this.time * 11), d = 90 * s;
            const edge = (i) => {
                const g = [[0, 0, 0, d], [W, 0, W - d, 0], [0, H, 0, H - d], [0, 0, d, 0]][i];
                const q = c.createLinearGradient(...g); q.addColorStop(0, `rgba(255,50,80,${a})`); q.addColorStop(1, 'rgba(255,50,80,0)');
                c.fillStyle = q; c.fillRect(...[[0, 0, W, d], [W - d, 0, d, H], [0, H - d, W, d], [0, 0, d, H]][i]);
            };
            if (fx.warnSide >= 0) edge(fx.warnSide); else for (let i = 0; i < 4; i++) edge(i);
        }
        const point = (x, y, col, icon) => {
            const dx = (x - view.x) * s, dy = (y - view.y) * s;
            if (Math.abs(dx) < W / 2 && Math.abs(dy) < H / 2) return;
            const m = 46 * s, k = Math.min((W / 2 - m) / Math.abs(dx || 1), (H / 2 - m * 1.3) / Math.abs(dy || 1));
            const a = Math.atan2(dy, dx);
            c.save(); c.translate(W / 2 + dx * k, H / 2 + dy * k); c.scale(s, s);
            ell(c, 0, 0, 17, 17, 'rgba(20,8,30,0.85)');
            c.save(); c.rotate(a); poly(c, [18, -9, 31, 0, 18, 9], col); c.restore();
            if (icon) c.drawImage(getIcon(icon), -14, -14, 28, 28); else ell(c, 0, 0, 9, 9, col);
            c.restore();
        };
        if (w.boss) point(w.boss.x, w.boss.y, '#ff4a5a', null);
        for (let i = 0; i < w.pickups.count; i++) { const k = w.pickups.items[i]; if (k.kind !== 'coin' && (k.kind === 'chest' || (k.x - view.x) ** 2 + (k.y - view.y) ** 2 < 1100 * 1100)) point(k.x, k.y, '#ffcf4a', k.kind); }
    }
}

const bySort = (a, b) => a.sort - b.sort;
function blit(c, s, x, y, rot, k) { const z = s.size * k; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(s.img, -z / 2, -z / 2, z, z); c.restore(); }

const GEMC = [['#4dffb0', 13], ['#4dc9ff', 16], ['#c67dff', 20], ['#ffcf4a', 25]];
const GEM = (t) => shape('gem' + t, GEMC[t][1] + 8, (c) => { const s = GEMC[t][1] / 2, k = GEMC[t][0]; poly(c, [0, -s, s * 0.7, 0, 0, s, -s * 0.7, 0], k); poly(c, [0, -s, 0, s, -s * 0.7, 0], light(k, 0.55)); }, { shade: 0.4 });
const BUBBLE = () => shape('bubble', 40, (c) => { c.globalAlpha = 0.2; ell(c, 0, 0, 18, 18, '#5fc7ff'); c.globalAlpha = 0.85; c.strokeStyle = '#a8e6ff'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.stroke(); c.globalAlpha = 0.9; ell(c, -7, -8, 4, 2.4, '#ffffff', -0.7); }, { raw: true });
const STAR = () => shape('star', 6, (c) => ell(c, 0, 0, 2, 2, '#ffe95a'), { raw: true });
const SHADOW = () => shape('shadow', 24, (c) => { c.globalAlpha = 0.34; ell(c, 0, 0, 12, 12, '#0c0514'); }, { raw: true });
const SAW = (k) => shape('saw' + k, 36, (c) => { const p = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = i % 2 ? 10 : 15; p.push(Math.cos(a) * r, Math.sin(a) * r); } poly(c, p, k); ell(c, 0, 0, 5, 5, '#535a72'); ell(c, 0, 0, 2, 2, '#fff'); });
const BOOMERANG = (k) => shape('boom' + k, 44, (c) => { line(c, [-11, 9, 0, -8, 11, 9], k, 8); line(c, [-10, 7, 0, -8, 10, 7], light(k, 0.5), 2.4); });
const CHAKRAM = (k) => shape('chak' + k, 46, (c) => { for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TAU); poly(c, [8, -4, 19, 2, 9, 5], light(k, 0.4)); c.restore(); } c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.strokeStyle = k; c.lineWidth = 5; c.stroke(); });
const ROCKET = (k) => shape('rocket' + k, 44, (c) => { poly(c, [-10, -4, -17, -9, -6, -4], k); poly(c, [-10, 4, -17, 9, -6, 4], k); c.beginPath(); c.roundRect(-12, -4.6, 21, 9.2, 3); c.fillStyle = '#eef0f8'; c.fill(); poly(c, [8, -4.6, 17, 0, 8, 4.6], k); });
const ORB = (k) => shape('orb' + k, 36, (c) => { ell(c, 0, 0, 12, 12, k); ell(c, 0, 0, 7, 7, light(k, 0.45)); ell(c, -4, -4, 3, 2.4, '#fff'); });
const MINE = (big) => shape('mine' + big, 40, (c) => { const r = big ? 11 : 8.6; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(c, [0, 0, Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35], '#535a72', 4); } ell(c, 0, 0, r, r, '#6c7288'); ell(c, 0, 0, r * 0.45, r * 0.45, '#ffb03a'); });

const ZONE_LIGHT = { fire: '#ff8a2a', lava: '#ff6a1f', poison: '#7dff4a', acid: '#a6ff3a', holy: '#7cc8ff', frost: '#9fe4ff', hole: '#8a4dff', rift: '#7d6bff' };

/** Wobbly blob outline, cheap enough to draw per zone. */
function blob(c, z, r, T, amp = 0.05) {
    c.beginPath();
    const n = r > 60 ? 40 : 24;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (1 + amp * Math.sin(a * 3 + z.seed * 20 + T * 1.6) + amp * 0.7 * Math.sin(a * 5 - T * 2 + z.seed * 9)); c.lineTo(z.x + Math.cos(a) * q, z.y + Math.sin(a) * q); }
    c.closePath();
}
const glowPool = (c, z, r, a, T, edge, core, hot) => {
    const g = c.createRadialGradient(z.x, z.y, 0, z.x, z.y, r * 1.06);
    if (hot) { g.addColorStop(0, rgba(hot, 0.75)); g.addColorStop(0.3, rgba(core, 0.7)); } else g.addColorStop(0, rgba(core, 0.5));
    g.addColorStop(0.72, rgba(edge, 0.55)); g.addColorStop(1, rgba(edge, 0.1));
    blob(c, z, r, T); c.globalAlpha = a; c.fillStyle = g; c.fill();
    blob(c, z, r * 0.62, T * 1.3 + 2, 0.12); c.globalAlpha = a * 0.22; c.fillStyle = hot || core; c.fill();
    blob(c, z, r * 0.97, T); c.globalAlpha = a * 0.4; c.strokeStyle = core; c.lineWidth = 1.6; c.stroke();
};
const ZONES = {
    fire: (c, z, r, a, T) => glowPool(c, z, r, a, T, '#c43a12', '#ff7a1f', '#ffd24a'),
    lava: (c, z, r, a, T) => { glowPool(c, z, r, a, T, '#8a1f12', '#ff4d1a', '#ffb03a'); blob(c, z, r, T); c.globalAlpha = a * 0.9; c.strokeStyle = '#ff5a2a'; c.lineWidth = 2; c.stroke(); },
    acid: (c, z, r, a, T) => { glowPool(c, z, r, a, T, '#4a6a12', '#9ad82a', null); blob(c, z, r, T); c.globalAlpha = a * 0.9; c.strokeStyle = '#ff5f8f'; c.lineWidth = 2; c.stroke(); },
    poison: (c, z, r, a, T) => { glowPool(c, z, r, a * 0.75, T, '#3f8a2a', '#7ddf45', null); for (let i = 0; i < 5; i++) { const q = z.seed * 9 + i * 1.7, d = r * (0.25 + (i % 3) * 0.22), pr = r * 0.17 * (0.6 + 0.4 * Math.sin(T * 2 + q)); c.globalAlpha = a * 0.35; ell(c, z.x + Math.cos(q + T * 0.3) * d, z.y + Math.sin(q + T * 0.3) * d, pr, pr, '#c8ff8a'); } },
    holy: (c, z, r, a, T) => {
        const k = z.heal ? '#ffe08a' : '#7cc8ff';
        const g = c.createRadialGradient(z.x, z.y, 0, z.x, z.y, r); g.addColorStop(0, rgba(k, 0.42)); g.addColorStop(0.8, rgba(k, 0.2)); g.addColorStop(1, rgba(k, 0.5));
        c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, r, 0, TAU); c.fill();
        c.strokeStyle = k; c.lineWidth = 2.4; c.stroke();
        c.save(); c.translate(z.x, z.y); c.rotate(T * 0.4 + z.seed * 6); c.globalAlpha = a * 0.7; c.lineWidth = 2;
        c.beginPath(); for (let i = 0; i <= 8; i++) { const q = i * TAU * 3 / 8; c.lineTo(Math.cos(q) * r * 0.86, Math.sin(q) * r * 0.86); } c.stroke(); c.restore();
        c.globalAlpha = a * 0.9; c.fillStyle = '#ffffff'; c.fillRect(z.x - 2.5, z.y - 13, 5, 26); c.fillRect(z.x - 9, z.y - 6.5, 18, 5);
    },
    frost: (c, z, r, a, T) => { glowPool(c, z, r, a * 0.6, T * 0.2, '#4aa8d8', '#a8e4ff', null); c.globalAlpha = a * 0.5; for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + z.seed * 6; line(c, [z.x + Math.cos(q) * r * 0.2, z.y + Math.sin(q) * r * 0.2, z.x + Math.cos(q + 0.1) * r * 0.6, z.y + Math.sin(q + 0.1) * r * 0.6, z.x + Math.cos(q - 0.05) * r * 0.95, z.y + Math.sin(q - 0.05) * r * 0.95], '#e8f8ff', 1.6); } },
    hole: (c, z, r, a, T) => swirl(c, z, r, a, T, '#9a4dff', 0.3),
    rift: (c, z, r, a, T) => swirl(c, z, r, a, T, '#6a7dff', 0.22),
};
function swirl(c, z, r, a, T, k, core) {
    const g = c.createRadialGradient(z.x, z.y, r * 0.1, z.x, z.y, r);
    g.addColorStop(0, 'rgba(8,3,20,0.95)'); g.addColorStop(0.35, rgba(dark(k, 0.4), 0.55)); g.addColorStop(1, rgba(k, 0));
    c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(z.x, z.y, r, 0, TAU); c.fill();
    c.strokeStyle = k; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
        c.beginPath();
        for (let j = 0; j < 14; j++) { const q = j / 13, d = r * (0.95 - q * 0.75), an = i * TAU / 5 + q * 2.6 + T * 4; c.lineTo(z.x + Math.cos(an) * d, z.y + Math.sin(an) * d); }
        c.globalAlpha = a * 0.6; c.lineWidth = 3; c.stroke();
    }
    c.globalAlpha = a; ell(c, z.x, z.y, r * core, r * core, '#07030f'); c.lineWidth = 3; c.beginPath(); c.arc(z.x, z.y, r * core, 0, TAU); c.strokeStyle = light(k, 0.4); c.stroke();
}

export { WEAPONS };
