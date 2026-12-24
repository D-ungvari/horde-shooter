/**
 * Sprite sheets. All procedural art is rasterised once at load, so a frame with
 * a thousand enemies is a thousand small drawImage calls and no path drawing.
 */
import { TAU } from '../core/math.js';
import { CREATURES } from './creatures.js';
import { heroArt, gunArt } from './creatures.heroes.js';
import { BOSSES } from '../data/enemies.js';
import { HEROES } from '../data/heroes.js';
import { canvas, bakeFigure, silhouette, bakeGlow, rgba, light, ell } from './draw.js';

export const SS = 2;           // pixels per world unit for small shapes
const SS_FINE = 2.5;           // for survivors, whose portraits are shown large
export const FRAMES = 10;
export const V_NORMAL = 0, V_FLASH = 1, V_FROZEN = 2;

const PROBE = 4;
/** The box, in cell pixels, that any of the drawings touches. */
function boundsOf(cells, px) {
    // Measured on a small copy: reading a sprite itself would move it out of GPU memory.
    const n = Math.ceil(px / PROBE), x = canvas(n, n).getContext('2d', { willReadFrequently: true });
    for (const img of cells) x.drawImage(img, 0, 0, px / PROBE, px / PROBE);
    const d = x.getImageData(0, 0, n, n).data;
    let x0 = n, y0 = n, x1 = 0, y1 = 0;
    for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 0) {
        const cx = i % n, cy = (i / n) | 0;
        if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
    }
    x0 = Math.max(0, x0 - 1) * PROBE; y0 = Math.max(0, y0 - 1) * PROBE;
    return { cx: x0, cy: y0, cw: Math.min(px, (x1 + 2) * PROBE) - x0, ch: Math.min(px, (y1 + 2) * PROBE) - y0 };
}

/**
 * Sheet layout: columns are frames, rows are variant * 2 + (facing left ? 1 : 0).
 * Cells hold only the part of the art that is ever painted, which halves both memory
 * and the pixels a crowd costs. Use `drawCell`, which knows the offsets.
 */
function bakeSheet(art, { ss = SS_FINE, outline = 1.25, variants = 3, args = [] } = {}) {
    const px = Math.ceil(art.size * ss), cells = [];
    for (let flip = 0; flip < 2; flip++) for (let f = 0; f < FRAMES; f++) {
        const t = f / FRAMES;
        cells.push(bakeFigure(art.size, ss, (x) => art.body(x, t, ...args), art.glow && ((x) => art.glow(x, t, ...args)), { outline, flip: !!flip, model: true }));
    }
    const b = boundsOf(cells, px), sheet = canvas(b.cw * FRAMES, b.ch * variants * 2), c = sheet.getContext('2d');
    const put = (img, f, row) => c.drawImage(img, b.cx, b.cy, b.cw, b.ch, f * b.cw, row * b.ch, b.cw, b.ch);
    const tint = (img, f, row, mode, a) => { c.globalCompositeOperation = mode; c.globalAlpha = a; put(img, f, row); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
    cells.forEach((img, i) => {
        const f = i % FRAMES, flip = (i / FRAMES) | 0;
        put(img, f, flip);
        // Hit flash: mostly white, but the creature stays readable under rapid fire.
        if (variants > 1) { put(img, f, 2 + flip); const w = silhouette(img, '#ffffff'); tint(w, f, 2 + flip, 'overlay', 1); tint(w, f, 2 + flip, 'source-over', 0.38); }
        // Frozen: recoloured to ice, then lit. Blending by hue keeps the ink lines dark.
        if (variants > 2) { put(img, f, 4 + flip); tint(silhouette(img, '#5fc4ff'), f, 4 + flip, 'color', 0.85); tint(silhouette(img, '#d6f3ff'), f, 4 + flip, 'overlay', 0.7); }
    });
    return { img: sheet, px, size: art.size, variants, ...b };
}

/** `enemies[id]` is a list of looks; pick one with `enemySheet`. */
export const sheets = { enemies: {}, heroes: {}, guns: {}, glows: new Map() };
export const enemySheet = (e) => { const s = sheets.enemies[e.def.id]; return s[e.uid % s.length]; };

/**
 * Bake everything, yielding between items so the loading screen can paint.
 * Creatures are baked at the density the screen will show them (`ppu`): shrinking
 * oversized art for every sprite costs more than twice as much as drawing it 1:1.
 */
export async function bakeAll(ppu, onProgress) {
    const jobs = [], ss = Math.min(2.5, Math.max(1.25, ppu));
    for (const id in CREATURES) {
        const art = CREATURES[id], opts = BOSSES[id] ? { ss: Math.min(SS, ss), outline: 2.2, variants: 2 } : { ss };
        for (let look = 0; look < (art.looks || 1); look++) jobs.push(() => { (sheets.enemies[id] ||= [])[look] = bakeSheet(art, { ...opts, args: [look] }); });
    }
    for (const id in HEROES) {
        const art = heroArt(HEROES[id].look);
        jobs.push(() => { sheets.heroes[id] = { walk: bakeSheet(art, { variants: 2, args: [true] }), idle: bakeSheet(art, { variants: 2, args: [false] }) }; });
    }
    for (let i = 0; i < jobs.length; i++) {
        jobs[i]();
        onProgress?.((i + 1) / jobs.length);
        await new Promise((r) => setTimeout(r));
    }
}

/** Draw one cell of a sheet into the box a full, uncropped cell would fill. */
export function drawCell(c, sh, col, row, x, y, w, h) {
    const kx = w / sh.px, ky = h / sh.px;
    c.drawImage(sh.img, col * sh.cw, row * sh.ch, sh.cw, sh.ch, x + sh.cx * kx, y + sh.cy * ky, sh.cw * kx, sh.ch * ky);
}

const GUN_KIND = {
    pistol: 'pistol', railgun: 'laser', shotgun: 'shotgun', flak: 'shotgun', smg: 'smg', minigun: 'smg',
    rocket: 'rocket', mirv: 'rocket', flamethrower: 'flame', inferno: 'flame', laser: 'laser', deathray: 'laser',
};
export function gunSprite(weaponId, color) {
    const kind = GUN_KIND[weaponId] || 'staff';
    const key = kind + color;
    return sheets.guns[key] || (sheets.guns[key] = { img: bakeFigure(72, SS_FINE, gunArt(kind, color).body, gunArt(kind, color).glow, { outline: 1.3, model: true }), size: 72 });
}

/** Cached soft glow for a colour. */
export function glow(color) {
    let g = sheets.glows.get(color);
    if (!g) sheets.glows.set(color, g = bakeGlow(color, 64, 0.35));
    return g;
}

/** Cached small shapes used by projectiles, pickups and particles. */
const shapeCache = new Map();
export function shape(key, size, body, opts = {}) {
    let s = shapeCache.get(key);
    if (!s) shapeCache.set(key, s = { img: opts.raw ? raw(size, body) : bakeFigure(size, SS, body, opts.glow, { outline: 1.6, ...opts }), size });
    return s;
}
function raw(size, body) {
    const c = canvas(size * SS, size * SS), x = c.getContext('2d');
    x.setTransform(SS, 0, 0, SS, (size * SS) / 2, (size * SS) / 2);
    body(x);
    return c;
}

/** Ragged splat used for ground stains. */
export function splat(color, seed) {
    return shape('splat' + color + seed, 64, (x) => {
        x.fillStyle = color;
        for (let i = 0; i < 14; i++) {
            const a = i * 2.4 + seed * 1.7, d = ((i * 7 + seed * 5) % 11) * 1.9, r = 8 - d * 0.28;
            x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.7, r, r * 0.72, a, 0, TAU); x.fill();
        }
    }, { raw: true });
}
export function scorch() {
    return shape('scorch', 128, (x) => {
        const g = x.createRadialGradient(0, 0, 0, 0, 0, 62);
        g.addColorStop(0, 'rgba(12,5,18,0.75)'); g.addColorStop(0.55, 'rgba(12,5,18,0.42)'); g.addColorStop(1, 'rgba(12,5,18,0)');
        x.fillStyle = g; x.beginPath();
        for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = 46 + ((i * 13) % 7) * 2.4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        x.fill();
    }, { raw: true });
}

/** Damage digits, prebaked per colour tier: drawing text a hundred times a frame is slow. */
const DIGIT_PX = 44;
const digitSheets = new Map();
export function digits(color) {
    let s = digitSheets.get(color);
    if (s) return s;
    s = canvas(DIGIT_PX * 12, DIGIT_PX * 1.2);
    const x = s.getContext('2d');
    x.font = `800 ${DIGIT_PX * 0.92}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round';
    [...'0123456789k!'].forEach((ch, i) => {
        const cx = DIGIT_PX * (i + 0.5), cy = DIGIT_PX * 0.62;
        x.lineWidth = 8; x.strokeStyle = 'rgba(20,8,30,0.92)'; x.strokeText(ch, cx, cy);
        x.fillStyle = color; x.fillText(ch, cx, cy);
    });
    digitSheets.set(color, s);
    return s;
}
export function drawNumber(c, value, x, y, h, color) {
    const sheet = digits(color);
    const str = value >= 10000 ? Math.round(value / 1000) + 'k' : String(Math.max(1, Math.round(value)));
    const adv = h * 0.47, w = h;
    let px = x - (adv * (str.length - 1)) / 2;
    for (let i = 0; i < str.length; i++, px += adv) {
        const k = str.charCodeAt(i) - 48;
        const idx = k >= 0 && k <= 9 ? k : 10;
        c.drawImage(sheet, idx * DIGIT_PX, 0, DIGIT_PX, DIGIT_PX * 1.2, px - w / 2, y - h * 0.6, w, h * 1.2);
    }
}

export { rgba, light, ell };
