/** Procedural icons for weapons, passives, pickups and shop upgrades. Drawn in a 48x48 box centred on 0,0. */
import { TAU } from '../core/math.js';
import { getWeaponDef, EVOLUTIONS } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { ell, poly, line, curve, rrect, light, dark, rgba, bakeFigure, canvas } from './draw.js';

const star = (c, x, y, n, R, r, fill, rot = -Math.PI / 2) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + (i / (n * 2)) * TAU, q = i % 2 ? r : R; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    poly(c, p, fill);
};
const ringOf = (c, x, y, r, w, col) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const M = '#aab3c9', D = '#535a72';
const flame = (c, x, y, s, k) => { c.beginPath(); c.moveTo(x, y - 13 * s); c.bezierCurveTo(x + 3 * s, y - 6 * s, x + 10 * s, y - 3 * s, x + 8 * s, y + 5 * s); c.bezierCurveTo(x + 6 * s, y + 12 * s, x - 6 * s, y + 12 * s, x - 8 * s, y + 5 * s); c.bezierCurveTo(x - 9 * s, y, x - 4 * s, y - 2 * s, x, y - 13 * s); c.fillStyle = k; c.fill(); };
const boltShape = (c, x, y, s, k) => poly(c, [x + 3 * s, y - 16 * s, x - 9 * s, y + 3 * s, x - 1 * s, y + 3 * s, x - 5 * s, y + 16 * s, x + 9 * s, y - 4 * s, x + 1 * s, y - 4 * s], k);

const ART = {
    pistol(c, k) { c.rotate(-0.3); rrect(c, -14, -9, 28, 9, 2, M); rrect(c, -13, -2, 9, 16, 2, D); rrect(c, 5, -6, 11, 3, 1, D); ell(c, 18, -5, 3, 3, k); },
    shotgun(c, k) { c.rotate(-0.5); rrect(c, -18, -3, 12, 8, 2, '#a06a42'); rrect(c, -7, -5, 26, 4, 1, M); rrect(c, -7, 0, 24, 4, 1, D); rrect(c, 0, -2, 9, 7, 2, '#a06a42'); for (const y of [-9, -3, 3]) ell(c, 21, y, 2, 2, k); },
    smg(c, k) { c.rotate(-0.3); rrect(c, -14, -7, 22, 9, 2, M); rrect(c, 7, -5, 11, 4, 1, D); rrect(c, -3, 1, 6, 14, 2, D); rrect(c, -13, 1, 6, 9, 2, D); for (let i = 0; i < 3; i++) rrect(c, 12 + i * 3, -11 - i * 3, 5, 2, 1, k); },
    rocket(c, k) { c.rotate(Math.PI / 4); rrect(c, -5.5, -12, 11, 22, 4, '#e9ecf5'); poly(c, [-5.5, -10, 0, -20, 5.5, -10], k); poly(c, [-5, 4, -12, 13, -5, 11], k); poly(c, [5, 4, 12, 13, 5, 11], k); flame(c, 0, 16, 0.55, '#ffcf4a'); ell(c, 0, -4, 2.6, 2.6, D); },
    lightning(c, k) { boltShape(c, 0, 0, 1.15, k); },
    flamethrower(c, k) { flame(c, 0, 1, 1.35, k); flame(c, 0, 6, 0.75, '#ffe27a'); },
    boomerang(c, k) { c.rotate(0.6); curve(c, -14, 9, 0, -22, 14, 9, k, 8); curve(c, -13, 7, 0, -20, 13, 7, light(k, 0.4), 2.4); },
    orbitals(c, k) { ringOf(c, 0, 0, 13, 2, rgba(k, 0.7)); ell(c, 0, 0, 4, 4, '#fff'); for (let i = 0; i < 3; i++) ell(c, Math.cos(i * TAU / 3 - 1) * 13, Math.sin(i * TAU / 3 - 1) * 13, 5.4, 5.4, k); },
    poison(c, k) { ell(c, -7, 4, 10, 9, k); ell(c, 8, 4, 10, 8.6, k); ell(c, 0, -5, 11, 10, k); for (const [x, y] of [[-4, -3], [5, -3]]) ell(c, x, y, 2.6, 3.2, '#1d3a10'); rrect(c, -3, 4, 6, 3, 1, '#1d3a10'); },
    frostnova(c, k) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = Math.cos(a), y = Math.sin(a); line(c, [0, 0, x * 17, y * 17], k, 3.4); line(c, [x * 10 - y * 5, y * 10 + x * 5, x * 13, y * 13, x * 10 + y * 5, y * 10 - x * 5], k, 2.4); } ell(c, 0, 0, 3.6, 3.6, '#fff'); },
    whip(c, k) { curve(c, -13, 14, -16, -14, 3, -10, k, 4); curve(c, 3, -10, 20, -6, 8, 6, k, 3); curve(c, 8, 6, 2, 12, 15, 14, k, 2); line(c, [-14, 16, -12, 6], '#8a5a3a', 6); },
    holywater(c, k) { rrect(c, -4, -17, 8, 8, 1.5, '#e8f4ff'); rrect(c, -5, -19, 10, 4, 1.5, '#a06a42'); ell(c, 0, 4, 12, 12.5, k); ell(c, 0, 7, 10, 8, light(k, 0.35)); line(c, [0, -3, 0, 11], '#fff', 3); line(c, [-5, 1.6, 5, 1.6], '#fff', 3); },
    sawblade(c, k) { star(c, 0, 0, 10, 18, 12.5, k); ell(c, 0, 0, 7, 7, D); ell(c, 0, 0, 2.6, 2.6, '#fff'); },
    mines(c, k) { star(c, 0, 2, 8, 17, 11, D, 0); ell(c, 0, 2, 12, 12, '#6c7288'); ell(c, 0, 2, 5, 5, k); ell(c, -1, 1, 1.8, 1.8, '#fff'); },
    blackhole(c, k) { c.rotate(-0.4); ell(c, 0, 0, 19, 8, rgba(k, 0.55)); ell(c, 0, 0, 14, 5, light(k, 0.3)); ell(c, 0, 0, 9, 9, '#0b0618'); ringOf(c, 0, 0, 9.4, 2, k); },
    laser(c, k) { c.rotate(-0.7); rrect(c, -18, -5, 14, 10, 3, '#e6e8f4'); rrect(c, -5, -4, 24, 8, 4, k); rrect(c, -4, -1.6, 22, 3.2, 1.6, '#fff'); },

    damage(c, k) { c.rotate(0.75); poly(c, [-3.4, -18, 0, -22, 3.4, -18, 3.4, 6, -3.4, 6], '#e9ecf5'); poly(c, [0, -22, 3.4, -18, 3.4, 6, 0, 6], M); rrect(c, -9, 5, 18, 4, 2, k); rrect(c, -2, 9, 4, 9, 1.4, '#a06a42'); },
    haste(c, k) { for (let i = 0; i < 3; i++) poly(c, [-15 + i * 9, -11, -8 + i * 9, -11, 1 + i * 9, 0, -8 + i * 9, 11, -15 + i * 9, 11, -6 + i * 9, 0], i === 2 ? light(k, 0.3) : k); },
    cooldown(c, k) { ell(c, 0, 0, 16, 16, k); ell(c, 0, 0, 12, 12, '#f4f8ff'); line(c, [0, 0, 0, -8], D, 3); line(c, [0, 0, 6, 3], D, 3); rrect(c, -3, -20, 6, 5, 1, k); },
    multishot(c, k) { for (const a of [-0.5, 0, 0.5]) { c.save(); c.translate(0, 13); c.rotate(a); rrect(c, -2, -24, 4, 20, 2, k); poly(c, [-5, -23, 0, -32, 5, -23], light(k, 0.35)); c.restore(); } },
    piercing(c, k) { ell(c, 2, 0, 7, 15, '#8a4a4a'); ell(c, 2, 0, 3.6, 9, '#ff9a8a'); line(c, [-18, 0, 14, 0], k, 4); poly(c, [11, -7, 21, 0, 11, 7], k); },
    area(c, k) { ringOf(c, 0, 0, 16, 2.6, rgba(k, 0.55)); ringOf(c, 0, 0, 10.5, 2.8, k); ell(c, 0, 0, 5, 5, '#fff'); },
    duration(c, k) { poly(c, [-11, -15, 11, -15, 2, 0, 11, 15, -11, 15, -2, 0], '#dff2ff'); poly(c, [-8, 14, 8, 14, 0, 5], k); poly(c, [-6, -8, 6, -8, 0, 0], k); rrect(c, -13, -18, 26, 4.6, 2, '#a06a42'); rrect(c, -13, 13.4, 26, 4.6, 2, '#a06a42'); },
    precision(c, k) { ringOf(c, 0, 0, 13, 3, k); for (let i = 0; i < 4; i++) { const x = Math.cos(i * TAU / 4), y = Math.sin(i * TAU / 4); line(c, [x * 9, y * 9, x * 19, y * 19], k, 3); } ell(c, 0, 0, 3.4, 3.4, '#fff'); },
    catalyst(c, k) { poly(c, [-5, -16, 5, -16, 5, -5, 15, 14, -15, 14, -5, -5], '#e6f2ff'); poly(c, [-9, 3, 9, 3, 14, 13, -14, 13], k); rrect(c, -7, -19, 14, 5, 2, M); ell(c, -3, 8, 2.4, 2.4, '#fff'); ell(c, 5, 6, 1.6, 1.6, '#fff'); ell(c, 2, -3, 2, 2, k); },
    armor(c, k) { poly(c, [0, -18, 15, -12, 14, 4, 0, 18, -14, 4, -15, -12], k); poly(c, [0, -13, 0, 13, -10, 2, -11, -9], light(k, 0.4)); },
    vitality(c, k) { c.beginPath(); c.moveTo(0, 16); c.bezierCurveTo(-26, -2, -14, -20, 0, -8); c.bezierCurveTo(14, -20, 26, -2, 0, 16); c.fillStyle = k; c.fill(); ell(c, -7, -6, 4, 3, light(k, 0.6), -0.6); },
    movespeed(c, k) { poly(c, [-8, -14, 2, -14, 3, 1, 16, 6, 17, 13, -9, 13], k); rrect(c, -10, 11, 28, 4.4, 2, D); poly(c, [-9, -8, -21, -12, -10, -2], '#fff'); poly(c, [-9, 0, -18, -1, -9, 5], '#fff'); },
    magnet(c, k) { c.rotate(0.5); c.beginPath(); c.arc(0, 0, 11, 0, Math.PI, false); c.strokeStyle = k; c.lineWidth = 8.6; c.stroke(); for (const s of [-1, 1]) { rrect(c, s * 11 - 4.3, -9, 8.6, 10, 0, k); rrect(c, s * 11 - 4.3, -15, 8.6, 7, 1, '#eef1f8'); } },

    heal(c) { rrect(c, -14, -14, 28, 28, 7, '#f5f7ff'); rrect(c, -3.6, -9.6, 7.2, 19.2, 1.6, '#ff4a66'); rrect(c, -9.6, -3.6, 19.2, 7.2, 1.6, '#ff4a66'); },
    coin(c) { ell(c, 0, 0, 14, 14, '#ffc933'); ell(c, 0, 0, 10.4, 10.4, '#ffe27a'); star(c, 0, 0, 5, 7.6, 3.4, '#e09a1a'); },
    bomb(c) { ell(c, -1, 3, 13, 13, '#4a4560'); ell(c, -6, -2, 4, 3, '#9a94b8', -0.6); rrect(c, 3, -13, 8, 6, 1.6, '#6c7288'); curve(c, 8, -12, 12, -20, 17, -15, '#d8c8a0', 2.4); star(c, 17, -14, 6, 6, 2.6, '#ffcf4a'); },
    frenzy(c) { flame(c, 0, 0, 1.3, '#ff3d7f'); boltShape(c, 0, 4, 0.7, '#fff0a0'); },
    chest(c) { rrect(c, -17, -4, 34, 17, 3, '#a8622f'); c.beginPath(); c.moveTo(-17, -2); c.quadraticCurveTo(-17, -15, 0, -15); c.quadraticCurveTo(17, -15, 17, -2); c.fillStyle = '#c97f3f'; c.fill(); rrect(c, -18, -4, 36, 4, 1, '#ffd24a'); rrect(c, -4, -6, 8, 11, 2, '#ffd24a'); ell(c, 0, 0, 1.8, 1.8, '#5a2f12'); },
    xp(c) { poly(c, [0, -17, 11, 0, 0, 17, -11, 0], '#4dffb0'); poly(c, [0, -17, 0, 17, -11, 0], '#b0ffe0'); },
    reroll(c) { c.lineCap = 'round'; for (const s of [0, Math.PI]) { c.save(); c.rotate(s); c.beginPath(); c.arc(0, 0, 12, -2.7, -0.3); c.strokeStyle = '#8fd4ff'; c.lineWidth = 5; c.stroke(); poly(c, [6, -6, 18, -6, 13, 5], '#8fd4ff'); c.restore(); } },
    banish(c) { ringOf(c, 0, 0, 13, 5, '#ff5b52'); line(c, [-9, -9, 9, 9], '#ff5b52', 5); },
    revive(c) { c.beginPath(); c.ellipse(0, -9, 6, 8, 0, 0, TAU); c.strokeStyle = '#ffd76a'; c.lineWidth = 4.6; c.stroke(); line(c, [0, 0, 0, 18], '#ffd76a', 5); line(c, [-10, 4, 10, 4], '#ffd76a', 5); },
    lock(c) { c.beginPath(); c.arc(0, -4, 8, Math.PI, TAU); c.strokeStyle = M; c.lineWidth = 4.4; c.stroke(); rrect(c, -12, -4, 24, 19, 4, M); ell(c, 0, 4, 3, 3, D); rrect(c, -1.4, 4, 2.8, 6, 1, D); },
};

const cache = new Map();

/** A baked icon canvas for any weapon, evolution, passive, pickup or upgrade icon id. */
export function getIcon(id) {
    let c = cache.get(id);
    if (c) return c;
    const evo = EVOLUTIONS[id];
    const base = evo ? evo.from : id;
    const color = getWeaponDef(id)?.color || PASSIVES[id]?.color || '#ffffff';
    const fig = bakeFigure(48, 2.5, (x) => (ART[base] || ART.xp)(x, color), null, { outline: 1.8, shade: 0.7 });
    if (!evo) c = fig;
    else {
        // Evolutions: the same emblem on a radiant burst in the evolution's colour.
        c = canvas(fig.width, fig.height);
        const x = c.getContext('2d'), h = fig.width / 2;
        x.translate(h, h);
        for (let i = 0; i < 12; i++) { x.save(); x.rotate((i / 12) * TAU); poly(x, [-5, 0, 0, -h * 0.98, 5, 0], i % 2 ? rgba('#ffd76a', 0.95) : rgba(color, 0.95)); x.restore(); }
        ell(x, 0, 0, h * 0.62, h * 0.62, dark(color, 0.55));
        x.drawImage(fig, -h * 0.86, -h * 0.86, h * 1.72, h * 1.72);
    }
    cache.set(id, c);
    return c;
}

const urls = new Map();
export function iconURL(id) {
    if (!urls.has(id)) urls.set(id, getIcon(id).toDataURL());
    return urls.get(id);
}
