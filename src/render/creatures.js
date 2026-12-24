/**
 * Creature models. Each entry is { size, looks, body(c, t, look), glow(c, t, look) }
 * drawn facing right around the origin; t is the walk-cycle phase in [0, 1).
 * Attackers also have pose(c, a), a whole-body transform, and receive `a` in body and glow:
 * -1 is fully wound up, 0 at rest, 1 the instant of the blow.
 * Silhouette first: every type must read at a glance inside a crowd.
 */
import { ENEMIES } from '../data/enemies.js';
import { light, dark, mix, poly } from './draw.js';
import { S, part, tube, patch, ink, crease, oval, shard, blob, box, limb, teeth, horn, leg, hand, pivot, lamp, flame } from './model.js';
import { BOSS_ART } from './creatures.bosses.js';

const col = (id) => ENEMIES[id].color;
const BONE = '#efe2c4', MOUTH = '#2b0b22', INKISH = '#1a0a26';

const ZOMBIES = [
    { cloth: '#6f79b8', trim: '#e24a44', legs: '#4c5286', skin: 0 },
    { cloth: '#ead3e2', trim: '#8d6f8e', legs: '#5f9a4c', skin: 0.14 },
    { cloth: '#b8683c', trim: '#e0b050', legs: '#5a72b0', skin: -0.12 },
];

const W = (a) => Math.max(0, -a), K = (a) => Math.max(0, a);
/** Squash or lean around the feet. */
const about = (c, y, rot, sx = 1, sy = 1) => { c.translate(0, y); c.rotate(rot); c.scale(sx, sy); c.translate(0, -y); };

export const CREATURES = {
    shambler: {
        size: 84, looks: 3,
        pose(c, a) { c.translate(3 * a, 0); about(c, 19, 0.2 * a); },
        body(c, t, look = 0, a = 0) {
            const Z = ZOMBIES[look], base = light(col('shambler'), 0.12), k = Z.skin > 0 ? light(base, Z.skin) : dark(base, -Z.skin);
            const bob = Math.abs(S(t)) * 1.5, sw = S(t) * 2.2, drop = S(t, 0.2) * 0.8 + K(a) * 2.4, ax = K(a) * 6;
            leg(c, -3, 6, t, 0, { ground: 19, stride: 4.5, lift: 2.5, w: [3.2, 2.8, 2.4], color: dark(Z.legs, 0.25), boot: dark(k, 0.2), foot: 3.6 });
            leg(c, 2.5, 6, t, 0.5, { ground: 19.5, stride: 4.5, lift: 2.5, w: [3.4, 3, 2.5], color: Z.legs, boot: k, foot: 3.8 });
            c.translate(0, -bob); c.rotate(0.05 + S(t) * 0.035);
            tube(c, [3, -4, 11 + ax * 0.5, -3 - sw, 17 + ax, -6 - sw], [2.7, 2.2, 1.9], dark(k, 0.2)); hand(c, 18.5 + ax, -6.6 - sw, 1.9, -0.2, dark(k, 0.2));
            // torn clothes over a hunched back
            part(c, shard(-9, 4, 8, 4, 9, 11, 6, 9, 4, 13, 1, 9.5, -2, 13.5, -5, 10, -9, 12.5), dark(Z.cloth, 0.15), { d: 2 });
            part(c, blob(-10, -4, -5, -11, 4, -10, 9, -4, 8.5, 5, 3, 8, -6, 8, -10.5, 3), Z.cloth, { d: 3.4, hi: 0.2 });
            part(c, blob(1, -5, 6, -6, 8, -1, 6, 4.5, 2, 3), k, { d: 1.6, ink: 0.8 });
            for (let i = 0; i < 3; i++) crease(c, 2, -3.2 + i * 2.6, 4.6, -4 + i * 2.6, 7, -2.6 + i * 2.6, 0.9, BONE);
            if (look === 0) { part(c, shard(4, -8, 7, -8, 6.6, -5, 9 + drop, 3, 6 + drop, 5, 4.4, -4), Z.trim, { d: 1, ink: 0.7 }); }
            if (look === 2) { tube(c, [-5, -9, -3, 1], [1.3], Z.trim, { ink: 0.7 }); part(c, box(-5, 0, 10, 6, 1.4), Z.trim, { d: 1.6, ink: 0.8 }); }
            // jaw hangs, then the skull over it
            part(c, blob(2, -9, 12, -10.5, 14, -6.5 + drop, 9, -3.4 + drop, 3, -5), dark(k, 0.12), { d: 1.8 });
            part(c, blob(4, -10.5, 13.4, -12, 13, -7.8 + drop, 5, -6.6 + drop), MOUTH, { ink: 0, hi: 0, rim: 0 });
            teeth(c, 5.6, -6.8 + drop, 12.4, -8.2 + drop, 3, -2.3, BONE);
            if (look === 1) part(c, blob(-6, -20, -12, -12, -11, -1 + sw * 0.4, -5, 2, -3, -8), '#5a3a86', { d: 2.6 });
            part(c, blob(-4.5, -12, -4, -20, 3, -24.5, 11, -23, 15, -17, 14.4, -11.4, 8, -10, 1, -9), k, { d: 3.6 });
            teeth(c, 6.4, -10.6, 14, -11.6, 4, 2.2, BONE);
            part(c, oval(-1.6, -14, 1.8, 2.6, -0.3), dark(k, 0.15), { d: 1, ink: 0.8 });
            patch(c, oval(5.6, -16.6, 3.1, 3.3), '#2c1440'); patch(c, oval(12, -16.6, 2.5, 3), '#22102e');
            crease(c, 9.4, -14, 10.6, -12.8, 11, -14, 0.9);
            if (look === 0) {
                part(c, blob(-3.4, -19, 0, -25.6, 6, -26, 7, -22, 2, -20), '#ee7f9c', { d: 1.8 });
                crease(c, -1, -21.4, 1, -24.6, 3, -22, 0.9, '#a83a62'); crease(c, 3, -22.6, 4.4, -25, 6, -23.4, 0.9, '#a83a62');
            } else if (look === 1) {
                part(c, blob(-7, -14, -7, -23, 1, -27.6, 11, -26, 15, -20, 8, -21.6, 2, -20, -2, -14), '#6d489c', { d: 2.8 });
                crease(c, -4, -17, -3, -23, 4, -25, 0.8, '#9470c4');
            } else {
                part(c, oval(4.6, -21.4, 13, 3.4, 0.1), '#d8a94e', { d: 1.8 });
                part(c, blob(-2.4, -21.8, -1, -28.6, 6, -30, 11, -27, 11.6, -21.2, 4, -19.8), '#e2b75c', { d: 2.6 });
                crease(c, -2, -22.6, 5, -20.8, 11.4, -22, 1.8, '#a2422e');
            }
            tube(c, [-3, -5, 6 + ax * 0.5, 3 + sw, 15 + ax, 1.5 + sw - ax * 0.5], [3.2, 2.6, 2.2], k);
            part(c, limb([-4, -6, 1, -1], [4, 3.6]), Z.cloth, { d: 2, hi: 0.2 });
            hand(c, 17 + ax, 1 + sw - ax * 0.5, 2.3, 0.1, k);
        },
        glow(c, t) { lamp(c, 6, -16.6, 1.7, '#ffe04a'); lamp(c, 12.2, -16.6, 1.35, '#ffe04a'); },
    },

    runner: {
        size: 84, looks: 2,
        pose(c, a) { c.translate(6 * a, -2 * K(a)); about(c, 19, 0.16 * a); },
        body(c, t, look = 0, a = 0) {
            const k = look ? mix(col('runner'), '#ff9a3a', 0.35) : col('runner'), dk = dark(k, 0.28), b = Math.abs(S(t)) * 1.8;
            const run = (x, ph, color) => {
                const a = S(t, ph), up = Math.max(0, S(t, ph + 0.25));
                const kx = x + 4 + a * 5, ky = 9 - up * 3, hx = x - 2 + a * 9, hy = 14 - up * 5, fx = hx + 4.4, fy = 19 - up * 6;
                tube(c, [x, 2 - b, kx, ky, hx, hy, fx, fy], [4, 2.5, 1.7, 1.6], color);
                for (const o of [-0.35, 0.25]) horn(c, fx + 0.6, fy, fx + 3, fy + o * 2, fx + 5, fy + 1.4 + o * 3, 1, BONE, { ink: 0.7 });
            };
            run(-4, 0.5, dk);
            c.save(); c.translate(0, -b);
            const w = S(t, 0.1) * 3;
            tube(c, [-6, -1, -14, -3 + w * 0.5, -20, -8 + w, -25, -7 + w * 1.5], [3.4, 2.4, 1.5, 0.7], k);
            tube(c, [4, -2, 10, 4 - S(t) * 3, 15, 1 - S(t) * 3], [2, 1.7, 1.3], dk); hand(c, 16, 0.6 - S(t) * 3, 1.3, 0, dk, 3, BONE);
            for (let i = 0; i < 4; i++) horn(c, -8 + i * 4, -5.4 - i * 1.3, -10 + i * 4, -9 - i * 1.6, -14.5 + i * 4, -11 - i * 1.8, 1.7, look ? '#5a2436' : '#8f2036', { ink: 0.8 });
            part(c, blob(-10, 0, -6, -6.6, 3, -10, 9, -7, 8, 0, 1, 3.4, -6, 4.6), k, { d: 3 });
            patch(c, blob(-3, 2.6, 3, -1, 7.6, -3.4, 6, 0.4, 0, 3), light(k, 0.45), 0.55);
            for (let i = 0; i < 2; i++) crease(c, -3.6 + i * 3.4, -6 - i, -2 + i * 3.4, -3, -3 + i * 3.4, 0, 0.9, dk);
            c.restore();
            run(-3, 0, k);
            c.translate(0, -b);
            horn(c, 5, -15, -1, -19, -6, -25, 2.3, BONE); 
            part(c, blob(8, -10, 20, -10, 19.6, -5.8 + K(a) * 3, 10, -5), MOUTH, { ink: 0, hi: 0, rim: 0 });
            pivot(c, 7, -6, K(a) * 0.4, () => {
                part(c, blob(7, -7, 14, -6.6, 21, -5.8, 20.4, -4, 12, -2.8, 6.6, -4.4), dk, { d: 1.6 });
                teeth(c, 11, -5.6, 20, -5.6, 5, -2.8, BONE);
            });
            part(c, blob(2, -8, 2.6, -14.6, 8, -18, 14, -16.4, 22, -12, 22.4, -9.4, 14, -9, 7, -6), k, { d: 2.8 });
            teeth(c, 11.6, -9.4, 21.8, -9.8, 6, 3, BONE);
            crease(c, 8.6, -15.4, 12, -15.6, 14.6, -13, 1.6, dk); patch(c, oval(20.4, -11.6, 0.8, 0.6), INKISH);
            horn(c, 8, -16, 5, -22, 1, -27.4, 2.3, BONE);
            if (look) horn(c, 12, -16, 12.4, -20, 10, -24, 1.7, BONE);
            const q = S(t) * 3.4 * (1 - Math.abs(a)), x = a * 5;
            tube(c, [3, -3, 8, 4 + q, 14 + x, 3.4 + q - K(a) * 4], [2.4, 2, 1.5], k); hand(c, 15 + x, 3.2 + q - K(a) * 4, 1.6, 0.15, k, 3, BONE);
        },
        glow(c) { lamp(c, 12, -13.2, 1.9, '#fff06a', { ry: 1.3 }); },
    },

    bat: {
        size: 84,
        pose(c, a) { c.translate(5 * a, 5 * K(a) - 4 * W(a)); about(c, -8, 0.3 * K(a) - 0.35 * W(a)); },
        body(c, t, look, a = 0) {
            const k = col('bat'), f = a ? W(a) * 1.3 - K(a) * 0.9 : S(t), y = -8 - S(t, 0.2) * 2.4;
            for (const s of [-1, 1]) {
                const tipX = s * 27, tipY = y - 11 * f - 1, elX = s * 13, elY = y - 8 - 6 * f, w = new Path2D();
                w.moveTo(s * 4, y - 3); w.quadraticCurveTo(s * 8, elY, elX, elY); w.quadraticCurveTo(s * 21, elY + 1, tipX, tipY);
                w.quadraticCurveTo(s * 21.4, tipY + 4, s * 21, y + 7 - 5 * f); w.quadraticCurveTo(s * 16.6, y + 1 - 3 * f, s * 13.6, y + 9 - 3 * f);
                w.quadraticCurveTo(s * 9.6, y + 3 - f, s * 5, y + 6); w.closePath();
                part(c, w, mix(k, '#3a1168', s < 0 ? 0.5 : 0.32), { d: 3.4, hi: 0.16 });
                for (const [ex, ey] of [[tipX, tipY], [s * 21, y + 6 - 5 * f], [s * 13.6, y + 8 - 3 * f]]) tube(c, [elX, elY, (elX + ex) / 2 + s * 0.8, (elY + ey) / 2, ex, ey], [1.1, 0.8, 0.4], k, { ink: 0.5 });
                tube(c, [s * 4, y - 2, elX, elY], [2, 1.3], k);
                horn(c, elX, elY, elX + s, elY - 3, elX + s * 2.4, elY - 4.4, 0.9, BONE, { ink: 0.6 });
            }
            for (const s of [-2.6, 3]) { tube(c, [s, y + 6, s + 0.4, y + 9.6], [1.2, 0.9], dark(k, 0.3), { ink: 0.7 }); }
            for (const s of [-1, 1]) { horn(c, 1 + s * 4.4, y - 5, 1 + s * 6, y - 11, 1 + s * 7.4, y - 16.4, 3, k); horn(c, 1 + s * 4.6, y - 6, 1 + s * 5.8, y - 10.4, 1 + s * 6.8, y - 13.6, 1.4, '#ff8ab8', { ink: 0, rim: 0 }); }
            part(c, blob(-7, y - 3, -4, y - 8.4, 3, y - 9, 8.4, y - 4.6, 8.4, y + 2, 4.6, y + 7.4, -1, y + 8, -6.4, y + 4), k, { d: 3.4 });
            part(c, shard(-5.6, y + 2, -3, y + 5.4, -1.4, y + 3.6, 0.8, y + 7.4, 2.8, y + 4, 5, y + 6.4, 6.6, y + 2.4, 3, y + 0.6, -2, y + 0.6), light(k, 0.42), { d: 1.6, ink: 0, rim: 0 });
            part(c, blob(-1, y + 0.2, 4, y - 0.8, 7.6, y + 0.4, 5.6, y + 3.8, 1, y + 3.8), MOUTH, { ink: 0.6, hi: 0, rim: 0 });
            poly(c, [0.6, y + 0.2, 2.6, y, 1.8, y + 3.8], '#fff'); poly(c, [4.8, y - 0.2, 6.6, y + 0.2, 5.8, y + 3.6], '#fff');
            ink(c, [-2.8, y - 5.4, 1, y - 3.6], 1.3); ink(c, [8.2, y - 5.2, 4.6, y - 3.6], 1.3);
        },
        glow(c, t) { const y = -10.6 - S(t, 0.2) * 2.4; lamp(c, 0.4, y, 1.7, '#ff3f66', { core: '#ffd0d8' }); lamp(c, 6, y, 1.6, '#ff3f66', { core: '#ffd0d8' }); },
    },

    swarmer: {
        size: 56,
        pose(c, a) { c.translate(5 * a, 0); c.scale(1 - 0.2 * W(a) + 0.22 * K(a), 1 + 0.16 * W(a) - 0.14 * K(a)); },
        body(c, t) {
            const k = '#5f7cc0', leg3 = (i, s, shade) => {
                const w = S(t, i * 0.33 + (s > 0 ? 0.5 : 0)) * 2.4, x = -4 + i * 4;
                tube(c, [x, s * 2, x - 1 + w * 0.5, s * 6.6, x - 3 + w + i, s * 10], [1, 0.8, 0.4], shade, { ink: 0.6 });
            };
            for (let i = 0; i < 3; i++) { leg3(i, -1, '#39466e'); leg3(i, 1, '#39466e'); }
            for (const s of [-1, 1]) horn(c, 9, s * 1.6, 14, s * 4.4, 14.4, s * 0.8, 1.2, '#d8e4ff', { ink: 0.7 });
            part(c, oval(6, 0, 4.4, 4), dark(k, 0.2), { d: 1.6 });
            part(c, blob(-11.6, 0, -8, -5.6, -1, -6.4, 4, -3.6, 4.6, 0, 4, 3.6, -1, 6.4, -8, 5.6), k, { d: 2.6, hi: 0.4 });
            ink(c, [-11, 0, 4.4, 0], 1.1);
            crease(c, 1.6, -5.4, 3, 0, 1.6, 5.4, 1);
            patch(c, oval(-4.4, -3, 3, 1, -0.2), '#e6f2ff', 0.75);
        },
        glow(c, t) { for (const s of [-1, 1]) lamp(c, 7.8, s * 1.9, 1.2, '#6dfff0'); for (let i = 0; i < 2; i++) lamp(c, -7 + i * 4.4, 3.2, 0.9, '#6dfff0', { a: 0.4 }); },
    },

    spitter: {
        size: 76,
        pose(c, a) { c.translate(5 * a, 0); about(c, 17, 0.12 * a, 1 + 0.06 * K(a), 1 + 0.08 * W(a) - 0.1 * K(a)); },
        body(c, t, look, a = 0) {
            const k = col('spitter'), b = S(t) * 1 + W(a) * 4, hop = Math.max(0, S(t, 0.1)) * 1.6;
            const foot = (x, y, color) => { for (const o of [-3, 0.6, 4]) tube(c, [x, y, x + o + 1.6, y + 2.2], [1.6, 1.1], color, { ink: 0.8 }); };
            tube(c, [6, 6, 11, 11, 9, 16], [3, 2.4, 2], dark(k, 0.3)); foot(9.4 + S(t) * 2, 16, dark(k, 0.3));
            c.translate(0, -hop);
            part(c, blob(-16, 2, -12, -8, -2, -12, 8, -9, 13, 0, 11, 10, 2, 14.4, -10, 13.6), k, { d: 4.6 });
            for (const [x, y, r] of [[-11, -5, 2.6], [-5, -9.4, 2.1], [-13, 2.6, 2], [-6.6, -2, 1.6]]) part(c, oval(x, y, r), mix(k, '#5b7a12', 0.6), { d: r * 0.5, ink: 0.7, hi: 0.5 });
            // throat sac swells before it spits
            part(c, oval(5.6, 5.6, 9.6 + b, 8 + b * 0.7), mix(k, '#fff3a8', 0.5), { d: 3, hi: 0.5 });
            crease(c, 0, 9, 5, 12.4 + b, 11, 9.4, 0.9, dark(k, 0.2)); crease(c, 1, 6, 6, 9 + b, 12, 6, 0.8, dark(k, 0.1));
            part(c, blob(-5, -8, -2, -14.6, 6, -17, 14, -14, 17.6, -7.6, 15, -2, 6, -0.4, -2, -2.4), k, { d: 3.4 });
            part(c, blob(0, -5.4, 8, -8.4, 17, -8, 15.6, -3.2, 8, -1.8, 2, -3), '#27310a', { ink: 0.9, hi: 0, rim: 0 });
            part(c, blob(6, -4, 12, -5.4, 16, -3.6, 12, -1.8), '#ff6f9e', { ink: 0, d: 1 });
            teeth(c, 3, -6.6, 16.6, -8, 5, 2, '#f7ffd8');
            for (const x of [2, 11.4]) { part(c, oval(x, -16.4, 4.7, 4.4), k, { d: 2 }); patch(c, oval(x + 0.7, -16.8, 3.1, 3), '#fff6d8'); }
            patch(c, oval(14.6, -11, 0.9, 0.7), '#4a6410'); 
            tube(c, [-9, 6, -15, 9, -8, 13, -10, 16.6], [4.4, 3.4, 2.6, 2], dark(k, 0.12)); foot(-9.4 - S(t) * 1.6, 16.8, dark(k, 0.12));
            tube(c, [3, 6, 7, 12, 3, 16.6], [2.8, 2.3, 2], k); foot(3 + S(t) * 2, 16.8, k);
        },
        glow(c, t) {
            const y = -Math.max(0, S(t, 0.1)) * 1.6;
            for (const x of [3.2, 12.8]) { lamp(c, x, -16.8 + y, 1.9, '#ff4fa8', { core: null, a: 0.5 }); patch(c, box(x - 0.5, -18.4 + y, 1, 3.2, 0.5), '#2a0820'); }
            lamp(c, 11 + S(t) * 0.6, -3 + y, 1.3, '#d8ff5a', { halo: 4 });
            const d = (t * 1) % 1; lamp(c, 15.6, -2 + y + d * 7, 1.1 * (1 - d * 0.5), '#c6ff4a', { ry: 1.7, a: 0.4 });
        },
    },

    brute: {
        size: 140, looks: 2,
        pose(c, a) { c.translate(5 * a, 0); about(c, 31, 0.12 * a); },
        body(c, t, look = 0, a = 0) {
            const k = look ? mix(col('brute'), '#b0467a', 0.42) : col('brute'), dk = dark(k, 0.2), M = '#8f97b3', b = Math.abs(S(t)) * 2, sw = S(t) * 4;
            leg(c, -8, 12, t, 0, { ground: 31, stride: 5, lift: 4, w: [7.6, 6.4, 5.4], color: '#4c3350', boot: '#6a4a44', foot: 7, knee: 1.5 });
            leg(c, 8, 12, t, 0.5, { ground: 32, stride: 5, lift: 4, w: [8, 6.8, 5.6], color: '#5b3d60', boot: '#7d5a50', foot: 7.4, knee: 2 });
            c.translate(0, -b); c.rotate(S(t) * 0.03);
            // far arm
            pivot(c, 18, -14, W(a) * 0.3 - K(a) * 0.9, () => {
            tube(c, [18, -14, 29, -2 + sw, 27, 12 + sw], [7, 6.4, 5.8], dk);
            part(c, box(21.5, 3 + sw, 12, 7, 2.5), dark(M, 0.15), { d: 2 });
            part(c, blob(20, 11 + sw, 27, 9 + sw, 34, 13 + sw, 33, 21 + sw, 26, 23 + sw, 20, 19 + sw), dk, { d: 3.4 });
            });
            // body: a wall of muscle narrowing to the belt
            part(c, blob(-24, -14, -14, -25, 4, -27, 20, -22, 24, -10, 19, 6, 13, 17, -12, 17, -20, 5), k, { d: 6 });
            part(c, shard(-12, 13, 13, 13, 11, 24, 6, 21, 3, 29, -2, 22, -8, 26, -11, 20), '#8c3b3a', { d: 2.4, hi: 0.15 });
            part(c, blob(-14, -10, -6, -16, 12, -16, 18, -9, 15, 8, 2, 13, -11, 9), M, { d: 4, hi: 0.5 });
            crease(c, 3, -15.4, 5, 0, 3, 12, 1.4); crease(c, -13, -1, 3, 4, 16.6, -2, 1.2);
            for (const [x, y] of [[-9, -8], [12.6, -9], [-7.6, 6], [11, 5]]) { part(c, oval(x, y, 1.7), '#d9deee', { d: 0.8, ink: 0.7 }); }
            crease(c, 7, -10, 9, -6, 13, -5, 1, '#565c78'); crease(c, -4, 2, -7, 5, -6, 8, 1, '#565c78');
            tube(c, [-15, 13, 14, 13], [2.7], '#5a3a34'); part(c, box(-3, 9.4, 9, 7.6, 2), '#e0b04c', { d: 2, hi: 0.5 });
            patch(c, oval(0, 12.6, 1.2, 1.4), '#4a2a10'); patch(c, oval(3.4, 12.6, 1.2, 1.4), '#4a2a10');
            // head sits low between the shoulders
            horn(c, 0, -27, -13, -30, -13, -44, 4.2); horn(c, 17, -28, 28, -32, 25, -46, 4);
            part(c, blob(-3, -22, 0, -33, 9, -36, 18, -32, 21, -22, 16, -14, 5, -13), k, { d: 4 });
            part(c, blob(1, -19, 11, -20.4, 21.6, -18.6, 20, -11, 11, -8.6, 3, -11.6), dark(k, 0.1), { d: 2.6 });
            part(c, blob(4, -18.4, 12, -19.4, 19.6, -18, 18, -15, 6, -15), MOUTH, { ink: 0, hi: 0, rim: 0 });
            horn(c, 5.6, -14.6, 4, -18, 5.4, -22, 1.9, BONE, { ink: 0.8 }); horn(c, 17.8, -14.6, 20, -18, 18.6, -22, 1.9, BONE, { ink: 0.8 });
            teeth(c, 8, -15, 16, -15, 3, -2.6, BONE);
            crease(c, 1.6, -26, 6, -27.6, 9.6, -24.2, 2.4, dk); crease(c, 20.2, -26, 17, -27.6, 13, -24.2, 2.4, dk);
            part(c, blob(9.6, -24, 12, -24.4, 14, -20.6, 11.4, -19.6, 8.8, -20.6), light(k, 0.12), { d: 1, ink: 0.7 });
            // near arm and pauldron
            pivot(c, -19, -13, W(a) * 0.6 - K(a) * 1.35, () => {
            tube(c, [-19, -13, -30, 0 - sw, -26, 14 - sw], [8.6, 7.6, 6.6], k);
            part(c, box(-33, 4 - sw, 14, 8, 3), M, { d: 2.4, hi: 0.5 }); for (const x of [-30, -26, -22]) patch(c, oval(x, 8 - sw, 1), '#e8ecff');
            part(c, blob(-34, 14 - sw, -26, 11 - sw, -17, 15 - sw, -17, 24 - sw, -25, 28 - sw, -34, 24 - sw), k, { d: 4 });
            for (let i = 0; i < 3; i++) crease(c, -31 + i * 4.4, 20 - sw, -30 + i * 4.4, 23 - sw, -30.6 + i * 4.4, 26.4 - sw, 1);
            });
            for (const [x, y, u, v] of [[-27, -23, -35, -31], [-19, -27, -22, -39], [-32, -15, -43, -18]]) horn(c, x, y, (x + u) / 2 - 1, (y + v) / 2, u, v, 3, '#e6eaff');
            part(c, blob(-34, -12, -31, -22, -21, -28, -11, -23, -10, -13, -20, -7, -30, -6), M, { d: 4, hi: 0.55 });
            crease(c, -32, -12, -22, -18, -11.6, -15, 1.2);
            if (look) { part(c, blob(14, -21, 20, -26, 29, -22, 30, -13, 22, -9, 15, -12), M, { d: 3, hi: 0.5 }); } 
            else { tube(c, [16, -20, 4, -8, -10, 8], [1.6], '#6a4438', { ink: 0.8 }); }
        },
        glow(c, t) { const b = -Math.abs(S(t)) * 2; lamp(c, 6.2, -23.6 + b, 2, '#ff3a2a', { ry: 1.6, core: '#ffe08a' }); lamp(c, 16.4, -23.6 + b, 1.9, '#ff3a2a', { ry: 1.6, core: '#ffe08a' }); },
    },

    exploder: {
        size: 84,
        pose(c, a) { about(c, 18, 0, 1 + 0.26 * W(a), 1 + 0.24 * W(a)); },
        body(c, t, look, a = 0) {
            const k = mix(col('exploder'), '#ffb04a', W(a) * 0.5), p = S(t), w = S(t) * 3 + W(a) * 3;
            leg(c, -4, 9, t, 0, { ground: 18.6, stride: 5, lift: 4, w: [2.8, 2.4, 2], color: dark(k, 0.45), boot: '#5a3040', foot: 3.8 });
            leg(c, 5, 9, t, 0.5, { ground: 19, stride: 5, lift: 4, w: [3, 2.6, 2.2], color: dark(k, 0.35), boot: '#6d3a4a', foot: 4 });
            tube(c, [12, -2, 18, -6 - w, 21, -12 - w], [2.4, 2, 1.7], dark(k, 0.15)); hand(c, 21.4, -13.4 - w, 1.8, -1.4, dark(k, 0.15));
            crease(c, 1, -16, 3, -25, 10, -23, 3.6); crease(c, 1, -16, 3, -25, 10, -23, 1.9, '#d8c49a');
            part(c, blob(-14.6 - p, -1, -11, -12, 0, -16.6 + p * 0.6, 11, -12, 15 + p, -1, 11, 9.6, 0, 13.6 - p * 0.6, -11, 9.6), k, { d: 5, hi: 0.4 });
            part(c, blob(-6, -13.6, 1, -18, 8, -14, 1, -11.6), '#5c6384', { d: 1.8, hi: 0.5 });
            // manic grin
            part(c, blob(-4, 1, 4, 3.6, 13.4, 0, 11, 7, 4, 9.4, -2, 6.6), MOUTH, { ink: 0.8, hi: 0, rim: 0 });
            teeth(c, -3, 1.6, 12.8, 1.2, 6, 3.4, '#fff4dc'); teeth(c, 0, 8, 10, 7.6, 4, -2.6, '#fff4dc');
            ink(c, [-3.4, -8.4, 2.2, -5.8], 2); ink(c, [13, -8.4, 7.6, -5.8], 2);
            tube(c, [-12, -1, -19, -5 + w, -18, -12 + w], [2.6, 2.2, 1.8], k); hand(c, -18, -13.4 + w, 2, -1.7, k);
        },
        glow(c, t) {
            const h = 0.55 + 0.45 * S(t * 2);
            for (const q of [[-13, 2, -9, 0, -8, 5, -5, 7], [-11, -8, -7, -5, -8, -1], [12, -8, 9.6, -10, 10, -13], [-4, 12, -2, 9.4]]) { ink(c, q, 2.4, '#ff9a2a'); ink(c, q, 1.1, '#fff3a8'); }
            lamp(c, 0, 0, 0.1, '#ff8a2a', { halo: 170, a: 0.35 * h, core: null });
            lamp(c, 0, -3.8, 2.5, '#fff6d0', { ry: 2.8 }); lamp(c, 9.4, -3.8, 2.3, '#fff6d0', { ry: 2.7 });
            patch(c, oval(1, -3.4, 0.9, 1.2), '#5a0a1a'); patch(c, oval(10, -3.4, 0.9, 1.2), '#5a0a1a');
            lamp(c, 10.6, -23, 2 + h * 0.6, '#ffb52e', { halo: 4 });
        },
    },

    bonecaller: {
        size: 124,
        pose(c, a) { c.translate(0, -3 * W(a)); about(c, 20, 0.1 * a); },
        body(c, t, look, a = 0) {
            const s0 = S(t) * 1.5, s = s0 - W(a) * 11 + K(a) * 3, R = '#6d57ac', w = S(t, 0.2) * 2;
            tube(c, [16, -16 + s, 14.6, 4 + s, 14, 24 + s], [1.5, 1.7, 1.3], '#8a6440');
            for (const q of [-1, 1]) horn(c, 16, -17 + s, 16 + q * 8, -20 + s, 16 + q * 5.6, -30 + s, 1.9, BONE);
            // robe, back layer then front panels
            part(c, blob(-9, -8, -14, 6, -17 + w, 21, -9 + w * 0.6, 19, -5, 23, 1, 19.6, 6, 23, 10 - w * 0.4, 19.6, 13, 20, 11, 4, 8, -8), dark(R, 0.35), { d: 4, hi: 0.1 });
            part(c, blob(-9, -9, -11, 5, -13 + w, 19, -6, 17, -1.6, 20, 0, 4, 0, -9), R, { d: 3, hi: 0.22 });
            part(c, blob(4, -9, 5, 5, 4, 20, 8, 17.6, 12, 18, 10, 2, 8, -8), R, { d: 2.4, hi: 0.22 });
            for (const q of [[-9.6, 8, -11, 16], [-5, 2, -6, 16], [8, 4, 8.6, 15]]) ink(c, q, 0.9, dark(R, 0.45));
            for (let i = 0; i < 4; i++) crease(c, -1.6, -5 + i * 3.4, 2, -6.4 + i * 3.4, 5.6, -5 + i * 3.4, 1.6, BONE);
            ink(c, [2, -7, 2, 7], 1.4, BONE);
            part(c, oval(2, 9, 2.6, 2.4), '#e0b04c', { d: 1, ink: 0.8 });
            tube(c, [6, -6, 11, 1 + s, 14.4, 0 + s], [3.4, 3.6, 2.8], R); hand(c, 15.4, 0 + s, 1.7, 0.4, BONE);
            part(c, blob(-13, -6, -8, -12, 2, -11, 11, -11.4, 13, -5, 6, -3, -4, -2.6), dark(R, 0.1), { d: 2.4, hi: 0.3 });
            // skull in a hood
            part(c, blob(-9, -10, -11, -20, -5, -30, 5, -31, 12, -24, 12, -13, 4, -8), dark(R, 0.12), { d: 3.4 });
            part(c, blob(-1, -9, 9, -10, 9, -6.4, 4, -5, 0, -6.4), dark(BONE, 0.12), { d: 1.2 });
            part(c, blob(-5, -17, -2.6, -25, 5, -27, 11.6, -22.6, 12, -15.4, 8.4, -11, 1, -10.6, -3.6, -13), BONE, { d: 3 });
            patch(c, oval(1.4, -18, 2.9, 3.3, 0.15), '#1f1430'); patch(c, oval(8.6, -18, 2.4, 3.1, -0.15), '#1f1430');
            poly(c, [4.8, -14.6, 6.4, -14.6, 5.6, -17], '#1f1430');
            for (let i = 0; i < 4; i++) ink(c, [2 + i * 2, -12, 2 + i * 2, -8.4], 0.8, '#7a6a58');
            ink(c, [0, -10.4, 9.6, -10.8], 1); crease(c, -1, -24, 0.6, -22, 0, -20.6, 0.8, '#a08c70');
            horn(c, -6, -26, -15, -28, -14, -37, 2.4, BONE); horn(c, -12.6, -30, -17, -30, -19, -34, 1.4, BONE, { ink: 0.8 }); horn(c, 8, -28, 15, -32, 11, -38, 2.2, BONE);
            tube(c, [-7, -6, -13 - W(a) * 3, 3 - s0 - W(a) * 8, -6 - W(a) * 10, 6 - s0 - W(a) * 26], [3.6, 3.8, 3], R); hand(c, -4.6 - W(a) * 12, 6 - s0 - W(a) * 28, 1.7, 0.1 - W(a) * 1.8, BONE);
        },
        glow(c, t, look, a = 0) {
            const s = S(t) * 1.5 - W(a) * 11 + K(a) * 3, g = 1 + W(a) * 0.7 + K(a);
            lamp(c, 1.6, -17.8, 1.5, '#5dffb0'); lamp(c, 8.6, -17.8, 1.35, '#5dffb0');
            flame(c, 16, -20 + s, 3.6 * g, 13 * g, S(t * 2) * 2, ['#1fc47c', '#5dffb0', '#eafff4']); lamp(c, 16, -22 + s, 2 * g, '#5dffb0', { halo: 6 });
            lamp(c, 2, 9, 1, '#5dffb0', { a: 0.4 });
        },
    },

    magmite: {
        size: 88,
        pose(c, a) { c.translate(6 * a, 0); about(c, 14, 0.1 * a - 0.16 * W(a)); },
        body(c, t, look, a = 0) {
            const rock = '#87545e', hot = '#ff7a2a';
            const seg = [[-19, 7, 5.4], [-12, 5, 7.4], [-4, 3, 9]];
            seg.forEach(([x, y, r], i) => {
                const yy = y - Math.max(0, S(t, i * 0.2)) * 2.4;
                part(c, oval(x, yy + r * 0.25, r, r * 0.86), hot, { d: r * 0.35, hi: 0.6 });
                part(c, blob(x - r, yy - r * 0.1, x - r * 0.6, yy - r, x + r * 0.5, yy - r, x + r * 0.9, yy - r * 0.05, x, yy + r * 0.18), rock, { d: r * 0.36 });
                horn(c, x, yy - r * 0.8, x - 1, yy - r * 1.2, x - 4 - i, yy - r * 1.7 - i, r * 0.3, dark(rock, 0.1));
                tube(c, [x + 1, yy + r * 0.6, x + 2 + S(t, i * 0.3) * 2, 14], [2.2, 1.6], dark(rock, 0.25));
            });
            const b = S(t) * 1.2;
            c.translate(0, b);
            part(c, blob(0, 0, 3, -11, 12, -14, 21, -9, 23, 0, 18, 8, 7, 9), hot, { d: 4, hi: 0.6 });
            const jaw = 0.42 * K(a) + 0.12 * W(a);
            pivot(c, 4, 3, jaw, () => part(c, blob(5, 3, 14, 5, 23, 2, 20, 10, 11, 12, 4, 9), dark(rock, 0.12), { d: 2.4 }));
            pivot(c, 4, 3, jaw * 0.5, () => part(c, blob(8, 1, 16, 2.6, 22.6, 0.4, 20, 5.6 + jaw * 9, 12, 7 + jaw * 5, 8, 5), '#ffcf4a', { ink: 0.8, d: 1.4 }));
            teeth(c, 9, 1.4, 22, 0.8, 4, 3, '#3a1c26'); 
            part(c, blob(-1, -1, 1, -11, 9, -16, 18, -14, 24, -6, 23, -0.4, 15, 1.4, 10, -1.6, 4, 2), rock, { d: 3.4 });
            crease(c, 7, -12, 10, -8, 8, -4, 1, dark(rock, 0.4)); 
            ink(c, [8, -8.4, 13, -6], 1.8, dark(rock, 0.45)); ink(c, [22, -8, 18, -6], 1.8, dark(rock, 0.45));
        },
        glow(c, t) {
            const b = S(t) * 1.2, f = S(t * 2) * 2;
            flame(c, 4, -12 + b, 3, 9, -3 - f); flame(c, 9, -13.6 + b, 3.6, 13, -2 + f); flame(c, 14.6, -13 + b, 2.6, 8, -1 - f);
            lamp(c, 11.6, -4.8 + b, 1.8, '#fff2a0'); lamp(c, 19, -4.8 + b, 1.7, '#fff2a0');
            for (const q of [[-17, 4, -14, 7, -15, 10], [-8, 0, -5, 4, -7, 8]]) ink(c, q, 1.2, '#ffe07a');
            lamp(c, -4, 4, 0.1, '#ff7a2a', { halo: 170, a: 0.25, core: null });
        },
    },

    blinker: {
        size: 96,
        pose(c, a) { about(c, -6, 0, 1 - 0.3 * W(a) + 0.15 * K(a), 1 + 0.2 * W(a) - 0.12 * K(a)); },
        body(c, t) {
            const k = col('blinker'), y = -6 + S(t) * 2;
            for (const [i, ph] of [[0, 0], [4, 0.6], [1, 0.25], [3, 0.8], [2, 0.45]]) {
                const x = -8 + i * 4, a = S(t, ph) * 4.4, a2 = S(t, ph + 0.22) * 6;
                tube(c, [x, y + 7, x * 1.1 + a * 0.5, y + 13, x * 1.25 + a, y + 19, x * 1.3 + a2, y + 25], [2.9, 2.4, 1.6, 0.6], i % 2 ? k : dark(k, 0.22));
            }
            for (const s of [-1, 1]) horn(c, s * 7, y - 9, s * 14, y - 14, s * 13, y - 25, 3.4, dark(k, 0.3)); 
            horn(c, 0, y - 12, -1, y - 17, -3, y - 21, 2.4, dark(k, 0.3));
            part(c, blob(-14, y, -11, y - 10, 0, y - 14, 11, y - 10, 14.4, y, 10.6, y + 9.6, 0, y + 13, -10.6, y + 9.6), k, { d: 4.6 });
            for (const [x, yy, r] of [[-9.6, 3, 1.5], [-7, 7, 1.1], [-10.6, -2, 1]]) patch(c, oval(x, y + yy, r), light(k, 0.35), 0.7);
            part(c, oval(3.4, y - 0.4, 9.2, 8.6), '#f6f0ff', { d: 2.6, hi: 0, ink: 1.3 });
            for (const q of [[-4.6, -3, -1.4, -2], [-4.4, 3, -1.6, 2], [10.6, 5, 8.4, 3]]) ink(c, [q[0], y + q[1], q[2], y + q[3]], 0.7, '#ff7a9a');
            const lid = new Path2D(); lid.moveTo(-6.4, y - 3); lid.quadraticCurveTo(-3, y - 11, 4, y - 11); lid.quadraticCurveTo(12, y - 10, 13.2, y - 1.6); lid.quadraticCurveTo(7, y - 6.6, -6.4, y - 3); lid.closePath();
            part(c, lid, dark(k, 0.12), { d: 1.6 });
        },
        glow(c, t) {
            const y = -6 + S(t) * 2;
            lamp(c, 6, y + 0.4, 4.6, '#1fc8ff', { core: '#8ff0ff', halo: 2.4 });
            patch(c, oval(6.4, y + 0.4, 1.5, 3.7), '#0a0a26'); patch(c, oval(4.4, y - 1.8, 1.1), '#ffffff');
        },
    },

    urn: {
        size: 48,
        body(c) {
            const k = '#d08a55';
            part(c, box(-6.4, 11, 12.8, 4.4, 1.6), dark(k, 0.2), { d: 1.6 });
            for (const s of [-1, 1]) { crease(c, s * 6, -8, s * 16, -7, s * 11, 1, 4.4); crease(c, s * 6, -8, s * 16, -7, s * 11, 1, 2.2, dark(k, 0.1)); }
            part(c, blob(-6, -9, 6, -9, 12, 0, 9, 9.6, 4, 13, -4, 13, -9, 9.6, -12, 0), k, { d: 4, hi: 0.45 });
            crease(c, -11, -2.4, 0, 0.6, 11, -2.4, 2, '#ffe08a'); crease(c, -10.8, 5, 0, 8, 10.8, 5, 2, '#ffe08a');
            part(c, box(-5.4, -13.4, 10.8, 6, 2), dark(k, 0.08), { d: 1.8 }); part(c, oval(0, -13.6, 8, 2.8), light(k, 0.15), { d: 1.2 }); patch(c, oval(0, -13.8, 5.6, 1.6), '#3a1a2a');
        },
        glow(c) { for (const x of [-6, 0, 6]) lamp(c, x, 3.4 - Math.abs(x) * 0.12, 1.5, '#7dffd8'); lamp(c, 0, -14, 1.6, '#7dffd8', { ry: 0.8, halo: 5 }); },
    },

    ...BOSS_ART,
};
