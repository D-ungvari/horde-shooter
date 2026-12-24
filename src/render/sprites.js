/**
 * Sprite sheets. All procedural art is rasterised once at load, so a frame with
 * a thousand enemies is a thousand small drawImage calls and no path drawing.
 */
import { TAU } from '../core/math.js';
import { CREATURES, heroArt, gunArt } from './creatures.js';
import { BOSSES } from '../data/enemies.js';
import { HEROES } from '../data/heroes.js';
import { canvas, bakeFigure, silhouette, bakeGlow, rgba, light, ell } from './draw.js';

export const SS = 2;           // sprite pixels per world unit
export const FRAMES = 8;
export const V_NORMAL = 0, V_FLASH = 1, V_FROZEN = 2;

/** Sheet layout: columns are frames, rows are variant * 2 + (facing left ? 1 : 0). */
function bakeSheet(art, { frames = FRAMES, outline = 2, variants = 3, args = [] } = {}) {
    const px = Math.ceil(art.size * SS);
    const sheet = canvas(px * frames, px * variants * 2);
    const c = sheet.getContext('2d');
    for (let f = 0; f < frames; f++) {
        const t = f / frames;
        for (let flip = 0; flip < 2; flip++) {
            const draw = (tint) => bakeFigure(art.size, SS, (x) => art.body(x, t, ...args), art.glow && ((x) => art.glow(x, t, ...args)), { outline, flip: !!flip, tint });
            const base = draw(null);
            c.drawImage(base, f * px, flip * px);
            if (variants > 1) {
                // Hit flash: mostly white, but the creature stays readable under rapid fire.
                c.drawImage(base, f * px, (2 + flip) * px);
                c.globalAlpha = 0.72; c.drawImage(silhouette(base, '#ffffff'), f * px, (2 + flip) * px); c.globalAlpha = 1;
            }
            if (variants > 2) c.drawImage(draw('rgba(130,215,255,0.62)'), f * px, (4 + flip) * px);
        }
    }
    return { img: sheet, px, size: art.size, frames };
}

export const sheets = { enemies: {}, heroes: {}, guns: {}, glows: new Map() };

/** Bake everything, yielding between items so the loading screen can paint. */
export async function bakeAll(onProgress) {
    const jobs = [];
    for (const id in CREATURES) jobs.push(() => { sheets.enemies[id] = bakeSheet(CREATURES[id], { outline: BOSSES[id] ? 2.8 : 2 }); });
    for (const id in HEROES) {
        const art = heroArt(HEROES[id].look);
        jobs.push(() => {
            sheets.heroes[id] = { walk: bakeSheet(art, { variants: 2, args: [true] }), idle: bakeSheet(art, { variants: 2, args: [false] }) };
        });
    }
    for (let i = 0; i < jobs.length; i++) {
        jobs[i]();
        onProgress?.((i + 1) / jobs.length);
        await new Promise((r) => setTimeout(r));
    }
}

const GUN_KIND = {
    pistol: 'pistol', railgun: 'laser', shotgun: 'shotgun', flak: 'shotgun', smg: 'smg', minigun: 'smg',
    rocket: 'rocket', mirv: 'rocket', flamethrower: 'flame', inferno: 'flame', laser: 'laser', deathray: 'laser',
};
export function gunSprite(weaponId, color) {
    const kind = GUN_KIND[weaponId] || 'staff';
    const key = kind + color;
    return sheets.guns[key] || (sheets.guns[key] = { img: bakeFigure(72, SS, gunArt(kind, color).body, null, { outline: 1.7 }), size: 72 });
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
