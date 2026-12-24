/**
 * Creature art. Each entry is { size, body(c, t), glow(c, t) } drawn facing
 * right around the origin; t is the walk-cycle phase in [0, 1).
 * Silhouette first: every type must read at a glance inside a crowd.
 */
import { TAU } from '../core/math.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';
import { ell, poly, line, curve, rrect, eye, light, dark, mix, rgba } from './draw.js';

const S = (t, o = 0) => Math.sin((t + o) * TAU);
const col = (id) => (ENEMIES[id] || BOSSES[id]).color;

function legs(c, t, x, y, gap, len, w, color, stride = 5) {
    for (const s of [-1, 1]) {
        const k = S(t, s > 0 ? 0.5 : 0);
        const fx = x + s * gap + k * stride, fy = y + len - Math.max(0, S(t, s > 0 ? 0.75 : 0.25)) * 3;
        line(c, [x + s * gap * 0.8, y, fx, fy], color, w);
        ell(c, fx + 1.6, fy + 0.6, w * 0.72, w * 0.48, color);
    }
}

export const CREATURES = {
    shambler: {
        size: 56,
        body(c, t) {
            const k = col('shambler'), bob = Math.abs(S(t)) * 1.6;
            legs(c, t, -1, 7, 4.5, 9, 5, '#4a4152', 4);
            c.translate(0, -bob);
            const sw = S(t) * 2.5;
            line(c, [4, -2, 12, 3 + sw, 18, 1 + sw], dark(k, 0.25), 4.6);
            poly(c, [-9, -6, 6, -9, 9, 3, 7, 10, 3, 7, -1, 11, -5, 7, -9, 10], '#6b5a7a');
            line(c, [3, -1, 11, 7 - sw, 17, 6 - sw], k, 4.8);
            ell(c, 5, -12, 9.5, 8.8, k);
            ell(c, -1, -17, 5, 3.4, dark(k, 0.35), -0.5);
            ell(c, 9.5, -7.5, 4.4, 3.4, '#2a1030');
            rrect(c, 8, -10, 2, 2.2, 0.4, '#f2ecd0');
            rrect(c, 11.4, -9.6, 1.7, 2, 0.4, '#f2ecd0');
        },
        glow(c, t) { const b = -Math.abs(S(t)) * 1.6; eye(c, 4.2, -13.5 + b, 1.9, '#ffe95a'); eye(c, 10.4, -13.2 + b, 2.2, '#ffe95a'); },
    },
    runner: {
        size: 52,
        body(c, t) {
            const k = col('runner');
            for (const s of [0, 0.5]) {
                const a = S(t, s) * 1.05;
                const kx = Math.sin(a) * 8 - 2, ky = 6 + Math.cos(a) * 4;
                line(c, [-3, 2, kx, ky, kx + Math.sin(a - 0.7) * 8, ky + 7], s ? k : dark(k, 0.4), 3.6);
            }
            c.translate(0, -Math.abs(S(t * 2)) * 1.4);
            ell(c, 0, -3, 10, 6, k, -0.5);
            poly(c, [-6, -4, -13, -8, -5, -8], dark(k, 0.3));
            poly(c, [-2, -8, -8, -14, 1, -11], dark(k, 0.3));
            const a = S(t) * 4;
            line(c, [4, -3, 10, 2 + a, 14, -1 + a], light(k, 0.1), 3);
            ell(c, 9, -10, 7.4, 5.8, k, -0.2);
            poly(c, [4, -13, 1, -22, 9, -15], k);
            poly(c, [8, -15, 9, -23, 13, -14], dark(k, 0.2));
            poly(c, [8, -8, 17, -9, 15, -4.5, 9, -5], '#2a0818');
            for (let i = 0; i < 3; i++) poly(c, [9.5 + i * 2.4, -8.2, 11.5 + i * 2.4, -8.4, 10.6 + i * 2.4, -5.6], '#fff4dd');
        },
        glow(c, t) { eye(c, 11, -12 - Math.abs(S(t * 2)) * 1.4, 1.9, '#fff06a'); },
    },
    bat: {
        size: 60,
        body(c, t) {
            const k = col('bat'), f = S(t), y = -8 + S(t, 0.25) * 2;
            for (const s of [-1, 1]) {
                c.beginPath();
                c.moveTo(s * 4, y);
                c.quadraticCurveTo(s * 12, y - 13 * f - 6, s * 24, y - 9 * f);
                c.quadraticCurveTo(s * 19, y + 1 - 4 * f, s * 18, y + 6 - 5 * f);
                c.quadraticCurveTo(s * 14, y + 1 - 2 * f, s * 11, y + 7 - 2 * f);
                c.quadraticCurveTo(s * 8, y + 3, s * 4, y + 5);
                c.fillStyle = s < 0 ? dark(k, 0.3) : mix(k, '#4a1a78', 0.25);
                c.fill();
                line(c, [s * 4, y, s * 13, y - 8 * f - 3, s * 23, y - 9 * f], light(k, 0.1), 1.6);
            }
            ell(c, 0, y, 7, 7.6, k);
            poly(c, [-6, y - 4, -6, y - 13, -1, y - 7], k);
            poly(c, [6, y - 4, 7, y - 13, 1, y - 7], k);
            poly(c, [0, y + 3, 2, y + 3, 1, y + 6.4], '#fff');
            poly(c, [4, y + 3, 6, y + 3, 5, y + 6.4], '#fff');
        },
        glow(c, t) { const y = -9 + S(t, 0.25) * 2; eye(c, 0.6, y, 1.8, '#ff4d6d'); eye(c, 5, y, 1.9, '#ff4d6d'); },
    },
    swarmer: {
        size: 32,
        body(c, t) {
            const k = col('swarmer');
            for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
                const w = S(t, i * 0.33 + (s > 0 ? 0.5 : 0)) * 2;
                line(c, [-3 + i * 3, 0, -5 + i * 4 + w, s * 5, -6 + i * 5 + w, s * 8], '#39415f', 1.5);
            }
            ell(c, -2.5, 0, 6.6, 5, k);
            line(c, [-8, 0, 3, 0], dark(k, 0.4), 1.2);
            ell(c, -4, -2, 2.4, 1.2, light(k, 0.5), -0.3);
            ell(c, 5, 0, 3.6, 3.4, dark(k, 0.25));
            line(c, [7, -1.6, 10, -4], k, 1.2); line(c, [7, 1.6, 10, 4], k, 1.2);
        },
        glow(c) { eye(c, 6, -1.5, 1.1, '#6dfff0'); eye(c, 6, 1.5, 1.1, '#6dfff0'); },
    },
    spitter: {
        size: 56,
        body(c, t) {
            const k = col('spitter'), b = S(t) * 0.8;
            legs(c, t, -1, 9, 5, 6, 4.6, dark(k, 0.4), 3);
            ell(c, -1, 2 + b * 0.5, 13 + b, 11.5 - b, k);
            ell(c, 1.5, 5, 8.5, 7, light(k, 0.3));
            for (const [x, y, r] of [[-9, -4, 2.4], [-6, 4, 1.7], [-11, 2, 1.6]]) ell(c, x, y, r, r, mix(k, '#5b7a12', 0.55));
            ell(c, 5, -11, 9, 7.6, k);
            ell(c, 1, -7.5, 4.4, 3.8, light(k, 0.22)); ell(c, 11, -7.5, 4.4, 3.8, light(k, 0.22));
            ell(c, 12, -10, 3.4, 3.8, '#1f2a08');
        },
        glow(c, t) { ell(c, 12.4, -10, 2.1 + S(t) * 0.4, 2.4, '#d8ff5a'); eye(c, 3.6, -15.5, 1.9, '#ff7ad0'); eye(c, 9, -15.8, 2.1, '#ff7ad0'); },
    },
    brute: {
        size: 96,
        body(c, t) {
            const k = col('brute'), b = Math.abs(S(t)) * 2;
            legs(c, t, 0, 14, 8, 12, 9.5, '#4a3346', 5);
            c.translate(0, -b);
            const sw = S(t) * 4;
            line(c, [-15, -8, -23, 4 - sw, -19, 15 - sw], dark(k, 0.25), 10);
            ell(c, -19, 17 - sw, 7.4, 6.6, dark(k, 0.15));
            rrect(c, -18, -18, 36, 35, 13, k);
            rrect(c, -13, -8, 26, 22, 6, '#6f7488');
            line(c, [0, -8, 0, 14], '#4a4e60', 2); line(c, [-13, 3, 13, 3], '#4a4e60', 2);
            for (const x of [-9, 9]) for (const y of [-4, 9]) ell(c, x, y, 1.6, 1.6, '#c5cadb');
            ell(c, 6, -21, 10.5, 9, k);
            poly(c, [-2, -26, -13, -37, -8, -21], '#f3e6c8');
            poly(c, [12, -27, 21, -39, 17, -22], '#f3e6c8');
            rrect(c, 2, -16.5, 13, 4, 1.5, '#33121c');
            for (let i = 0; i < 3; i++) poly(c, [3.6 + i * 4, -13, 6.6 + i * 4, -13, 5 + i * 4, -17.4], '#fff4dd');
            ell(c, -16, -14, 9, 7, '#8a8fa6', -0.3); ell(c, 17, -13, 8, 6.6, '#8a8fa6', 0.3);
            poly(c, [-20, -18, -23, -28, -15, -20], '#c5cadb'); poly(c, [18, -18, 24, -27, 23, -16], '#c5cadb');
            line(c, [17, -8, 25, 5 + sw, 22, 15 + sw], k, 10);
            ell(c, 22, 18 + sw, 8.4, 7.4, light(k, 0.12));
        },
        glow(c, t) { const b = -Math.abs(S(t)) * 2; eye(c, 3, -22.5 + b, 2, '#ff4030'); eye(c, 10.6, -22.5 + b, 2.2, '#ff4030'); },
    },
    exploder: {
        size: 56,
        body(c, t) {
            const k = col('exploder'), p = S(t);
            legs(c, t, 0, 9, 5, 7, 4.2, '#5a1a2a', 4);
            ell(c, 0, -2, 14 + p * 0.9, 14 - p * 0.9, k);
            ell(c, 0, -15.5 + p, 4, 2.6, '#5a1a2a');
            curve(c, 0, -16, 4, -22, 8, -20, '#d8c8a0', 2);
        },
        glow(c, t) {
            const h = 0.6 + 0.4 * S(t);
            const g = c.createRadialGradient(0, 0, 1, 0, 0, 12);
            g.addColorStop(0, rgba('#fff3a0', 0.95 * h)); g.addColorStop(0.5, rgba('#ffa52a', 0.5 * h)); g.addColorStop(1, rgba('#ff4d1a', 0));
            ell(c, 0, 0, 12, 12, g);
            for (const p of [[-10, 3, -5, 0, -6, 6], [-1, 10, 1, 4, 6, 7], [10, 2, 6, 0, 7, -5], [-7, -9, -3, -5, -6, -1]]) line(c, p, '#fff0a0', 1.7);
            eye(c, 1, -5, 2.4, '#ffffff'); eye(c, 8, -5, 2.6, '#ffffff');
            eye(c, 8.6, -20.4, 2, '#ffd24a');
        },
    },
    bonecaller: {
        size: 72,
        body(c, t) {
            const k = col('bonecaller'), s = S(t) * 1.6;
            line(c, [15, -22 + s, 12, 18], '#7a5a3a', 2.6);
            poly(c, [-9, -8, 8, -8, 13, 17, 8, 14, 4, 19, -1, 14, -6, 19, -9, 14, -14, 17], '#463a5e');
            poly(c, [-3, -8, 5, -8, 5, 14, -1, 14], '#5d4d7c');
            line(c, [6, -3, 13, 0 + s], '#463a5e', 5); ell(c, 13.4, 0.4 + s, 2.6, 2.6, k);
            for (let i = 0; i < 3; i++) line(c, [-3, -5 + i * 3.4, 5, -5 + i * 3.4], k, 1.3);
            ell(c, 2, -16, 8.6, 8.4, k);
            rrect(c, 0, -11.5, 8, 5, 1.4, k);
            for (let i = 0; i < 3; i++) line(c, [2 + i * 2, -9.4, 2 + i * 2, -7], '#6d5f4c', 0.9);
            ell(c, 0.4, -16.4, 2.7, 3, '#241832'); ell(c, 6.8, -16.4, 2.6, 3, '#241832');
            poly(c, [-9, -14, -7, -28, -1, -22, 3, -31, 6, -22, 12, -27, 11, -15, 6, -21, -3, -21], '#6d5596');
        },
        glow(c, t) { eye(c, 0.6, -16.2, 1.6, '#6dffb0'); eye(c, 7, -16.2, 1.6, '#6dffb0'); eye(c, 15, -25 + S(t) * 1.6, 4, '#4dffa0'); },
    },
    magmite: {
        size: 60,
        body(c, t) {
            const b = S(t);
            for (let i = 3; i >= 0; i--) ell(c, -14 + i * 7, 6 - Math.abs(S(t, i * 0.2)) * 2, 8.4 + i * 0.7, 7.6 + i * 0.8, i % 2 ? '#5b3640' : '#6d424a');
            ell(c, 9, -3 + b, 10.5, 9.6, '#7a4a50');
            poly(c, [-10, 0, -13, -9, -5, -2], '#8c5a5c'); poly(c, [-3, -2, -3, -13, 3, -4], '#8c5a5c');
            ell(c, 15, 0 + b, 4.4, 3.2, '#2a0c10');
        },
        glow(c, t) {
            const b = S(t);
            line(c, [-16, 5, -10, 8, -5, 4, 1, 8, 5, 3], '#ffae3a', 2.2);
            line(c, [2, -6 + b, 6, -2 + b, 5, 3 + b], '#ffd25a', 1.8);
            ell(c, 15, 0.4 + b, 2.8, 1.8, '#ffcf4a');
            eye(c, 8, -6 + b, 2, '#fff2a0'); eye(c, 14, -6 + b, 2.1, '#fff2a0');
            poly(c, [4, -11 + b, 6, -20 + b * 2, 9, -14 + b, 12, -21 - b, 14, -10 + b], '#ff8a2a');
            poly(c, [6, -11 + b, 8, -16 + b, 10, -13 + b, 12, -11 + b], '#ffe27a');
        },
    },
    blinker: {
        size: 56,
        body(c, t) {
            const k = col('blinker'), y = -5 + S(t) * 2;
            for (let i = 0; i < 5; i++) curve(c, -7 + i * 3.6, y + 6, -10 + i * 4.4 + S(t, i * 0.2) * 5, y + 14, -11 + i * 4.6 + S(t, i * 0.2 + 0.2) * 6, y + 22, i % 2 ? k : dark(k, 0.3), 3.6);
            poly(c, [-10, y - 6, -13, y - 18, -3, y - 11], dark(k, 0.2)); poly(c, [10, y - 6, 14, y - 18, 4, y - 11], dark(k, 0.2));
            ell(c, 0, y, 12, 11.4, k);
            ell(c, 2.4, y, 7.6, 7.2, '#f4efff');
        },
        glow(c, t) { const y = -5 + S(t) * 2; eye(c, 4.6, y, 3.6, '#22d8ff', '#101030'); ell(c, 4.8, y, 1.4, 3, '#0a0a26'); },
    },
    urn: {
        size: 48,
        body(c) {
            const k = '#c98f5a';
            ell(c, 0, 3, 11, 11.5, k); rrect(c, -6, -13, 12, 7, 2, dark(k, 0.15)); ell(c, 0, -13, 8, 2.8, light(k, 0.2));
            rrect(c, -6, 11, 12, 4, 1.5, dark(k, 0.3));
            line(c, [-10.4, 0, 10.4, 0], '#ffe08a', 1.8); line(c, [-10.6, 5, 10.6, 5], '#ffe08a', 1.8);
        },
        glow(c) { for (const x of [-6, 0, 6]) ell(c, x, 2.5, 1.5, 1.5, '#7dffd8'); },
    },

    // ------------------------------------------------------------- bosses
    colossus: {
        size: 210,
        body(c, t) {
            const k = col('colossus'), b = Math.abs(S(t)) * 3, w = S(t) * 6;
            legs(c, t, 0, 32, 18, 22, 21, dark(k, 0.35), 8);
            c.translate(0, -b);
            for (const s of [-1, 1]) {
                curve(c, s * 38, -18, s * 66, -6 + s * w, s * 58, 32 + s * w, s < 0 ? dark(k, 0.25) : k, 23);
                ell(c, s * 58, 36 + s * w, 16, 14, light(k, 0.1));
                for (let i = -1; i <= 1; i++) line(c, [s * 58 + i * 8, 44 + s * w, s * 58 + i * 9, 52 + s * w], '#f3e2c4', 5);
            }
            ell(c, 0, 4, 49, 42, k);
            ell(c, 5, 15, 33, 26, light(k, 0.2));
            ell(c, 8, -32, 27, 22, k);
            ell(c, -30, -26, 16, 13, dark(k, 0.15)); ell(c, 34, -22, 14, 12, dark(k, 0.1));
            for (const p of [[-34, 0, -12, 12], [18, -4, 36, 14], [-12, 34, 12, 30]]) {
                line(c, p, '#6e2432', 3);
                const dx = p[2] - p[0], dy = p[3] - p[1], l = Math.hypot(dx, dy);
                for (let i = 1; i < 5; i++) { const x = p[0] + dx * i / 5, y = p[1] + dy * i / 5; line(c, [x - dy / l * 5, y + dx / l * 5, x + dy / l * 5, y - dx / l * 5], '#f3e2c4', 2); }
            }
            ell(c, 12, -20, 17, 8.5, '#2c0a18');
            for (let i = 0; i < 5; i++) poly(c, [-2 + i * 6, -26, 3 + i * 6, -26, 0.5 + i * 6, -18], '#fff1d6');
            for (let i = 0; i < 4; i++) poly(c, [1 + i * 6, -13, 6 + i * 6, -13, 3.5 + i * 6, -20], '#fff1d6');
            ell(c, 12, -39, 10.5, 9.5, '#fff1d6');
        },
        glow(c, t) { const y = -39 - Math.abs(S(t)) * 3; eye(c, 14, y, 5.6, '#ff3b2e'); ell(c, 15, y, 2, 4.6, '#2a0610'); },
    },
    queen: {
        size: 210,
        body(c, t) {
            const k = col('queen'), f = S(t * 2) * 0.35, y = S(t) * 3;
            for (const s of [-1, 1]) for (const [a, l] of [[-0.75, 74], [-0.15, 60]]) {
                c.save(); c.translate(s * 10, -18 + y); c.scale(s, 1); c.rotate(a + f);
                ell(c, l * 0.56, 0, l * 0.5, 13, '#d9b8ff'); ell(c, l * 0.6, -2, l * 0.36, 7, '#f3e6ff'); c.restore();
            }
            for (let i = 0; i < 3; i++) for (const s of [-1, 1]) line(c, [s * 12, 6 + i * 6 + y, s * (34 + i * 3), 0 + i * 12 + y + S(t, i * 0.3) * 4, s * (38 + i * 2), 22 + i * 11 + y], dark(k, 0.4), 5);
            for (let i = 4; i >= 0; i--) ell(c, -i * 3, 20 + i * 9 + y, 27 - i * 3.6, 14 - i * 1.4, i % 2 ? '#f0b43c' : dark(k, 0.35));
            poly(c, [-16, 64 + y, -6, 63 + y, -14, 78 + y], '#fff1d6');
            ell(c, 0, 4 + y, 22, 20, k); ell(c, 4, -2 + y, 13, 9, light(k, 0.25));
            ell(c, 5, -29 + y, 20, 17, k);
            for (let i = 0; i < 5; i++) poly(c, [-13 + i * 7, -40 + y, -10 + i * 8, -58 - (i === 2 ? 9 : 0) + y, -6 + i * 7, -41 + y], '#ffd25a');
            poly(c, [10, -18 + y, 15, -6 + y, 16, -19 + y], '#fff1d6'); poly(c, [20, -20 + y, 23, -8 + y, 25, -22 + y], '#fff1d6');
        },
        glow(c, t) { const y = S(t) * 3; for (const [x, yy, r] of [[2, -30, 3], [9, -33, 4], [18, -31, 4.6], [7, -24, 2.2], [14, -24, 2.4]]) eye(c, x, yy + y, r, '#7dffb0'); },
    },
    knight: {
        size: 200,
        body(c, t) {
            const b = Math.abs(S(t)) * 2.5, st = '#5a4a5e', hi = '#8d7a92';
            legs(c, t, 0, 24, 12, 24, 15, '#43344a', 10);
            c.translate(0, -b);
            poly(c, [-12, -26, -46 + S(t) * 5, 24, -36, 22, -30 + S(t, 0.3) * 4, 40, -18, 28, -6, 34], '#a32420');
            line(c, [-20, -14, -32, 4, -24, 18], '#4c3d52', 14);
            poly(c, [-22, -26, 24, -26, 20, 26, -16, 26], st);
            poly(c, [-14, -20, 18, -20, 2, 18], hi);
            line(c, [2, -20, 2, 20], '#ff7a2e', 3);
            ell(c, -22, -24, 15, 12, hi, -0.3); ell(c, 26, -24, 14, 12, hi, 0.3);
            poly(c, [-30, -32, -40, -50, -18, -34], '#c9b7c9'); poly(c, [28, -34, 44, -48, 36, -26], '#c9b7c9');
            rrect(c, -10, -56, 28, 31, 9, st); poly(c, [-10, -44, 21, -44, 23, -36, -10, -34], '#1a0c16');
            poly(c, [-8, -52, -24, -74, -2, -58], '#e8dccb'); poly(c, [14, -54, 32, -74, 18, -48], '#e8dccb');
            line(c, [24, -14, 40, -2, 46, -6], '#4c3d52', 13); ell(c, 47, -7, 8, 8, hi);
            line(c, [40, 2, 56, -18], '#d8b06a', 6);
        },
        glow(c, t) {
            const b = -Math.abs(S(t)) * 2.5, f = S(t * 2) * 3;
            poly(c, [46, -10 + b, 58, -20 + b, 84 + f, -74 + b, 70, -40 + b, 66, -62 + b - f, 52, -32 + b], '#ff5a1f');
            poly(c, [50, -14 + b, 57, -20 + b, 76, -62 + b, 62, -38 + b], '#ffd45a');
            eye(c, 4, -40 + b, 3, '#ffb03a'); eye(c, 15, -40 + b, 3.4, '#ffb03a');
            poly(c, [-4, -56 + b, 2 + f, -76 + b, 6, -62 + b, 12 - f, -72 + b, 11, -55 + b], '#ff7a2a');
        },
    },
    elder: {
        size: 210,
        body(c, t) {
            const k = col('elder'), b = S(t) * 2;
            legs(c, t, 0, 32, 24, 14, 18, dark(k, 0.4), 6);
            ell(c, -2, 10 + b, 52, 39 - b, k); ell(c, 6, 20, 36, 26, light(k, 0.32));
            ell(c, 12, -24, 35, 27, k);
            for (const [x, y, r] of [[-38, -6, 8], [-28, -20, 6], [-44, 10, 6], [-22, 2, 5], [-34, 24, 7], [-10, -40, 5], [44, 8, 6]]) { ell(c, x, y, r, r, mix(k, '#5b7a12', 0.5)); ell(c, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.4, '#e9ff9a'); }
            ell(c, 18, -12, 27, 11 + b, '#1d2408');
            for (let i = 0; i < 6; i++) poly(c, [-6 + i * 8.6, -20, 1 + i * 8.6, -20, -2 + i * 8.6, -9], '#f7ffd8');
            ell(c, -10, 14, 10, 6, '#1d2408'); ell(c, 30, 24, 11, 6, '#1d2408');
            ell(c, -4, -46, 11, 11, k); ell(c, 30, -46, 12, 12, k);
            ell(c, -3, -47, 7.4, 7.4, '#fffbe0'); ell(c, 32, -47, 8.4, 8.4, '#fffbe0');
        },
        glow(c, t) {
            const b = S(t) * 2;
            ell(c, 18, -8, 17, 4.5 + b, '#c6ff4a'); ell(c, -10, 15, 5, 2.6, '#c6ff4a'); ell(c, 30, 25, 6, 2.6, '#c6ff4a');
            eye(c, 0, -47, 3.6, '#ff5fa8'); eye(c, 35, -47, 4, '#ff5fa8');
        },
    },
    king: {
        size: 250,
        body(c, t) {
            const f = S(t), y = f * 4;
            const robe = '#3a3f6e', rl = '#5a62a4';
            c.beginPath(); c.moveTo(-24, -28 + y);
            c.quadraticCurveTo(-54, 20, -50 + f * 5, 74);
            for (let i = 0; i < 6; i++) c.lineTo(-40 + i * 16 + f * 3, i % 2 ? 80 : 62);
            c.quadraticCurveTo(56, 20, 28, -28 + y); c.fillStyle = robe; c.fill();
            poly(c, [-8, -26 + y, 14, -26 + y, 20, 64, 2, 72, -12, 62], rl);
            for (let i = 0; i < 5; i++) line(c, [-9, -12 + i * 10 + y, 16, -14 + i * 10 + y], '#dfe4ff', 3);
            ell(c, -28, -26 + y, 19, 13, rl, -0.4); ell(c, 32, -26 + y, 19, 13, rl, 0.4);
            for (const s of [-1, 1]) for (let i = 0; i < 3; i++) poly(c, [s * (22 + i * 8), -32 + y, s * (30 + i * 11), -56 + i * 6 + y, s * (30 + i * 8), -30 + y], '#cfd6ff');
            for (const s of [-1, 1]) {
                const hx = s * 62, hy = 2 + S(t, s * 0.2) * 7;
                ell(c, hx, hy, 11, 10, '#cfd6ff');
                for (let i = -1; i <= 1; i++) line(c, [hx + i * 6, hy + 6, hx + i * 7 + s * 3, hy + 20], '#cfd6ff', 4.4);
            }
            ell(c, 3, -54 + y, 24, 26, '#cfd6ff'); poly(c, [-10, -40 + y, 18, -40 + y, 14, -22 + y, -4, -22 + y], '#cfd6ff');
            ell(c, 4, -52 + y, 16, 19, '#0d0a24');
            for (let i = 0; i < 5; i++) poly(c, [-22 + i * 10, -72 + y, -21 + i * 11.5, -98 - (i === 2 ? 16 : i % 2 ? 6 : 0) + y, -12 + i * 10, -73 + y], '#ffd76a');
            rrect(c, -23, -77 + y, 51, 10, 3, '#ffd76a');
        },
        glow(c, t) {
            const y = S(t) * 4;
            eye(c, -2, -55 + y, 4, '#7df3ff'); eye(c, 11, -55 + y, 4.4, '#7df3ff');
            for (let i = 0; i < 3; i++) ell(c, -11 + i * 14, -72 + y, 2.6, 2.6, ['#ff5f8f', '#7df3ff', '#ff5f8f'][i]);
            ell(c, 4, 10 + y, 5, 5, rgba('#7df3ff', 0.7));
        },
    },
};

/** Survivors. `look` comes from data/heroes.js. */
export function heroArt(look) {
    const { suit, dark: dk, trim, visor, head } = look;
    return {
        size: 80,
        body(c, t, moving) {
            const k = moving ? 1 : 0, b = moving ? Math.abs(S(t)) * 1.8 : S(t) * 0.5;
            for (const s of [-1, 1]) {
                const a = S(t, s > 0 ? 0.5 : 0) * k;
                line(c, [s * 3.4, 6, s * 3.8 + a * 4.6, 14 - Math.max(0, S(t, s > 0 ? 0.75 : 0.25)) * 3 * k], dk, 5.4);
                ell(c, s * 3.8 + a * 4.6 + 1.4, 15.4 - Math.max(0, S(t, s > 0 ? 0.75 : 0.25)) * 3 * k, 4, 2.6, '#2a2036');
            }
            c.translate(0, -b);
            // cape or pack
            if (head === 'hood' || head === 'cowl' || head === 'beak') poly(c, [-5, -8, 3, -8, -4, 13, -9 - S(t) * 2 * k, 11, -13 - S(t) * 2 * k, 13], dk);
            else rrect(c, -13, -8, 7, 14, 2.4, dk);
            rrect(c, -8, -8, 16, 17, 5, suit);
            rrect(c, -3, -5, 9, 9, 2, dk); rrect(c, -1.4, -3.4, 5.8, 2.4, 1, trim);
            line(c, [-8, 5, 8, 5], '#2a2036', 2.6);
            ell(c, -6, -6, 4.6, 4, trim); ell(c, 7, -6, 4.2, 4, trim);
            ell(c, 1, -16, 9.4, 9, head === 'mask' || head === 'spikes' ? '#ffd9b8' : suit);
            if (head === 'helmet') { c.beginPath(); c.arc(1, -17, 9.8, Math.PI, TAU); c.fillStyle = light(suit, 0.15); c.fill(); rrect(c, -9.6, -18.4, 20.6, 3, 1, trim); rrect(c, 0, -16, 10.4, 5.4, 2, '#1b1430'); }
            if (head === 'mask') { c.beginPath(); c.arc(1, -17, 10, Math.PI * 0.9, TAU * 1.02); c.fillStyle = dk; c.fill(); rrect(c, 0, -17.6, 11, 5.6, 2, '#1b1430'); ell(c, 7.4, -9.6, 4.4, 3.6, '#8c8598'); ell(c, 7.4, -9.6, 2, 1.6, '#3a3446'); }
            if (head === 'hood') { poly(c, [-9, -10, -13, -20, -4, -28, 6, -26, 11, -17, 9, -9], dk); ell(c, 3.4, -15.6, 7, 7, '#1b2a40'); line(c, [-8, -10, -11, -20, -3, -26, 6, -24.6, 10.6, -16], trim, 2.4); }
            if (head === 'cowl') { poly(c, [-9, -8, -11, -20, 0, -31, 9, -22, 11, -8], dk); ell(c, 3.4, -15, 6.6, 7, '#0e0716'); line(c, [-9, -9, -10, -20, 0, -29, 8, -21, 10, -9], trim, 1.8); }
            if (head === 'spikes') { for (const p of [[-8, -17, -16, -24, -4, -24], [-5, -22, -7, -34, 3, -25], [1, -24, 6, -35, 8, -22], [6, -21, 15, -28, 10, -17]]) poly(c, p, trim); ell(c, 0, -20.6, 9.6, 5.6, trim); rrect(c, -1, -17.6, 12, 4.6, 2, '#1b1430'); }
            if (head === 'beak') { ell(c, 1, -23, 13.5, 3.4, '#1c1826'); rrect(c, -6, -31, 14, 9, 2, '#1c1826'); rrect(c, -6, -25, 14, 2.4, 0, trim); ell(c, 1, -16, 8.6, 7.4, '#d8cba8'); poly(c, [5, -19, 22, -10, 5, -10.6], '#d8cba8'); ell(c, 4.6, -17, 3.2, 3.2, '#1c1826'); }
        },
        glow(c, t, moving) {
            const b = moving ? -Math.abs(S(t)) * 1.8 : -S(t) * 0.5;
            if (head === 'helmet' || head === 'mask' || head === 'spikes') { rrect(c, 2, -15.6 + b - (head === 'helmet' ? 0 : 1), 8, 3, 1.4, visor); }
            else if (head === 'beak') eye(c, 4.8, -17 + b, 1.7, visor);
            else { eye(c, 1.6, -16 + b, 1.6, visor); eye(c, 6.8, -16 + b, 1.7, visor); }
        },
    };
}

/** Held weapons, drawn pointing right from the player's hand. */
export function gunArt(kind, color) {
    const m = '#6c7288', d = '#33374a', hi = '#b9c1d6';
    const art = {
        pistol(c) { rrect(c, 4, -3, 14, 5.4, 1.6, m); rrect(c, 5, 1, 4.6, 6, 1.2, d); rrect(c, 14, -2, 5, 3, 0.8, hi); },
        shotgun(c) { rrect(c, -2, -2, 10, 6, 2, '#8a5a3a'); rrect(c, 6, -3.4, 20, 3.4, 1, m); rrect(c, 6, 0.2, 18, 3, 1, d); rrect(c, 12, -0.6, 7, 4.6, 1.4, '#8a5a3a'); },
        smg(c) { rrect(c, 0, -3.4, 16, 6.4, 1.6, m); rrect(c, 15, -2, 9, 3.2, 1, d); rrect(c, 7, 2, 4, 9, 1, d); rrect(c, -6, -2, 7, 3, 1, d); },
        rocket(c) { rrect(c, -8, -5.4, 32, 9.4, 3, '#5a7050'); rrect(c, 22, -6.6, 6, 11.8, 2, d); rrect(c, 4, 3, 4, 6, 1, d); rrect(c, -10, -4, 4, 6.6, 1, d); },
        flame(c) { rrect(c, -4, -3.4, 16, 7, 2, m); rrect(c, 10, -2, 14, 4, 1, d); ell(c, 25, 0, 3, 3.6, hi); ell(c, 1, 6, 5, 4, color); },
        laser(c) { rrect(c, -3, -3.6, 18, 7.4, 3, '#e6e8f4'); rrect(c, 14, -2, 10, 4, 1.4, m); ell(c, 5, 0, 2.6, 2.6, color); ell(c, 25, 0, 3, 3, color); },
        staff(c) { line(c, [-7, 3, 20, 0], '#7a5a3a', 3); ell(c, 22, -0.4, 5, 5, color); ell(c, 21, -1.8, 1.8, 1.6, '#ffffff'); },
    };
    return { size: 72, body: art[kind] || art.staff, glow: null };
}
