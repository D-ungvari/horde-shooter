/** Boss models. Same conventions as creatures.js, at two to four times the size. */
import { BOSSES } from '../data/enemies.js';
import { light, dark, mix, poly } from './draw.js';
import * as M from './model.js';

const { S, patch, ink, crease, oval, blob, box, shard, pivot, lamp, flame } = M;
const col = (id) => BOSSES[id].color;
const W = (a) => Math.max(0, -a), K = (a) => Math.max(0, a);
const about = (c, y, rot, sx = 1, sy = 1) => { c.translate(0, y); c.rotate(rot); c.scale(sx, sy); c.translate(0, -y); };
const BONE = '#f0e3c6', MOUTH = '#2b0b22', IRON = '#8a90ac', GOLD = '#e8b44a';

const part = (c, p, color, o) => M.part(c, p, color, { ink: 1.7, d: 6, ...o });
const tube = (c, pts, w, color, o) => M.tube(c, pts, w, color, { ink: 1.7, ...o });
const horn = (c, x, y, bx, by, tx, ty, w, color = BONE, o) => M.horn(c, x, y, bx, by, tx, ty, w, color, { ink: 1.5, ...o });
const teeth = M.teeth;

/** A closed wound: seam plus cross stitches. */
function stitches(c, x1, y1, x2, y2, n) {
    ink(c, [x1, y1, x2, y2], 3, '#6b1f33');
    const l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l * 4.6, ny = (x2 - x1) / l * 4.6;
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k; ink(c, [x - nx, y - ny, x + nx, y + ny], 2.6); ink(c, [x - nx, y - ny, x + nx, y + ny], 1.3, BONE); }
}

export const BOSS_ART = {
    colossus: {
        size: 320,
        pose(c, a) { c.translate(0, 0); about(c, 72, 0, 1 - 0.02 * W(a) + 0.07 * K(a), 1 + 0.05 * W(a) - 0.12 * K(a)); },
        body(c, t, look, a = 0) {
            const k = col('colossus'), dk = dark(k, 0.2), b = Math.abs(S(t)) * 3, w = S(t) * 7;
            for (const [s, ph] of [[-1, 0], [1, 0.5]]) M.leg(c, s * 20, 34, t, ph, { ground: 72, stride: 9, lift: 7, w: [17, 15, 13], color: s < 0 ? '#3d3450' : '#4b4062', boot: s < 0 ? dk : k, foot: 15, knee: 3 });
            c.translate(0, -b);
            // far arm: ordinary flesh in an iron shackle
            pivot(c, 38, -20, -2.5 * W(a) + 0.25 * K(a), () => {
            tube(c, [38, -20, 64, 4 + w, 60, 34 + w], [18, 15, 13], dk);
            part(c, box(46, 18 + w, 30, 13, 4), dark(IRON, 0.15), { d: 4 });
            M.hand(c, 60, 42 + w, 10, 1.45, dk, 3, BONE);
            });
            part(c, shard(-40, 34, 42, 34, 38, 54, 28, 48, 20, 62, 8, 50, -4, 64, -16, 50, -26, 60, -38, 48), '#4b4062', { d: 5, hi: 0.15 });
            part(c, blob(-54, 2, -46, -28, -18, -44, 22, -42, 48, -26, 52, 6, 40, 36, 4, 46, -36, 38), k, { d: 12 });
            part(c, blob(-20, 8, 6, -4, 34, 6, 32, 30, 6, 40, -18, 30), light(k, 0.2), { d: 6, ink: 0, rim: 0, hi: 0.2 });
            // open ribs on the chest
            part(c, blob(-34, -20, -14, -26, -10, -8, -20, 4, -36, -2), '#5c1a30', { d: 3, hi: 0 });
            for (let i = 0; i < 3; i++) crease(c, -34, -16 + i * 7, -22, -22 + i * 7, -11, -14 + i * 6, 4.4, BONE);
            stitches(c, -10, 34, 14, 28, 4); stitches(c, 24, -12, 42, 8, 4); stitches(c, 10, -2, 6, 20, 3);
            tube(c, [-42, 36, 44, 36], [5], '#5b3b34'); for (const x of [-30, -8, 14, 34]) part(c, box(x - 5, 30, 10, 12, 2), IRON, { d: 3, hi: 0.5 });
            // bolted plate and second head's scar
            part(c, blob(20, -40, 40, -38, 52, -22, 40, -14, 22, -22), IRON, { d: 5, hi: 0.5 }); for (const q of [[28, -34], [42, -24], [30, -24]]) part(c, oval(...q, 2.6), '#dfe4f4', { d: 1, ink: 1 });
            // head
            part(c, blob(-18, -34, -16, -58, 4, -70, 28, -64, 38, -44, 32, -24, 8, -18, -10, -22), k, { d: 8 });
            part(c, blob(-10, -26, 10, -30, 36, -28, 34, -12, 14, -6, -6, -12), dk, { d: 5 });
            part(c, blob(-6, -26, 14, -30, 34, -26, 30, -17, 12, -14, -2, -18), MOUTH, { ink: 0, hi: 0, rim: 0 });
            teeth(c, -4, -27, 33, -27, 6, 7.5); teeth(c, 0, -15, 29, -16.6, 5, -7);
            part(c, oval(13, -46, 14, 13), '#fff0dc', { d: 4, hi: 0 });
            for (const q of [[1, -50, 6, -48], [2, -40, 7, -43], [25, -52, 20, -50]]) ink(c, q, 1, '#e0566a');
            part(c, blob(-5, -50, 4, -62, 20, -62, 29, -50, 12, -54), dk, { d: 3 });
            stitches(c, -12, -44, -4, -60, 3); horn(c, 20, -65, 30, -74, 28, -88, 6);
            // near arm: grafted, bigger, chain wrapped
            pivot(c, -42, -18, 2.5 * W(a) - 0.25 * K(a), () => {
            tube(c, [-42, -18, -74, -2 - w, -70, 34 - w], [22, 20, 17], mix(k, '#a0506e', 0.4));
            stitches(c, -60, -28, -40, 2, 5);
            for (let i = 0; i < 4; i++) part(c, oval(-86 + i * 9.4, 22 - w + (i % 2) * 2, 6, 4.2, 0.3), IRON, { d: 2, ink: 1.4, hi: 0.5 });
            M.hand(c, -70, 46 - w, 13, 1.6, mix(k, '#a0506e', 0.4), 4, BONE);
            });
        },
        glow(c, t) { const y = -45 - Math.abs(S(t)) * 3; lamp(c, 16, y, 6.4, '#ff3020', { core: '#ffb03a', halo: 3 }); patch(c, oval(16.6, y, 2, 5.4), '#2a0610'); patch(c, oval(13, y - 3.4, 1.7), '#fff'); },
    },

    queen: {
        size: 260,
        pose(c, a) { c.translate(4 * a, -10 * W(a) + 8 * K(a)); c.rotate(0.13 * a); },
        body(c, t, look, a = 0) {
            const k = col('queen'), dk = dark(k, 0.3), y = S(t) * 3, f = S(t * 3) * 0.24, chit = '#4a2470';
            c.translate(0, y);
            for (const s of [-1, 1]) for (const [a, l, wd] of [[-0.68, 92, 17], [-0.08, 72, 13]]) {
                c.save(); c.translate(s * 8, -20); c.scale(s, 1); c.rotate(a + f * (a < -0.3 ? 1 : -0.7));
                const w = blob(0, 0, l * 0.35, -wd * 0.8, l * 0.8, -wd, l, -wd * 0.1, l * 0.8, wd * 0.8, l * 0.35, wd * 0.55);
                part(c, w, '#d3b4ff', { d: 4, hi: 0.5, ink: 1.6 });
                for (const [vx, vy] of [[0.94, -0.35], [0.9, 0.3], [0.62, 0.62]]) crease(c, 4, 0, l * vx * 0.5, wd * vy * 0.3, l * vx, wd * vy, 1.3, '#8c5fd0');
                crease(c, l * 0.45, -wd * 0.74, l * 0.5, 0, l * 0.46, wd * 0.55, 1.1, '#8c5fd0'); crease(c, l * 0.7, -wd * 0.94, l * 0.74, 0, l * 0.7, wd * 0.72, 1.1, '#8c5fd0');
                c.restore();
            }
            for (let i = 0; i < 2; i++) for (const s of [1, -1]) { const q = S(t, i * 0.3 + (s > 0 ? 0.5 : 0)) * 4; tube(c, [s * 12, 6 + i * 7, s * (32 + i * 4), 2 + i * 10 + q, s * (30 + i * 6), 30 + i * 9 + q, s * (36 + i * 4), 40 + i * 9 + q], [4.4, 3.8, 2.4, 1], chit); }
            // abdomen: overlapping rings curling to the sting
            const sway = S(t, 0.2) * 3 - W(a) * 5 + K(a) * 9;
            horn(c, -14 + sway * 2, 76, -12 + sway * 2, 88, 2 + sway * 2, 100, 5, '#ffe9b8');
            for (let i = 5; i >= 0; i--) { const r = 27 - i * 3.5; part(c, oval(-i * i * 0.55 + sway * i * 0.35, 20 + i * 11.4, r, 13 - i * 0.7), i % 2 ? '#f3b63e' : chit, { d: 5, hi: 0.45 }); }
            // thorax and fur ruff
            part(c, blob(-22, 4, -18, -14, 0, -20, 20, -14, 23, 4, 14, 20, -12, 20), k, { d: 6, hi: 0.4 });
            crease(c, -12, 14, 2, 18, 15, 13, 2, dk); crease(c, -15, 6, 2, 11, 18, 5, 2, dk);
            const ruff = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = i % 2 ? 1 : 0.74; ruff.push(2 + Math.cos(a) * 28 * r, -13 + Math.sin(a) * 13 * r); }
            part(c, shard(...ruff), '#f7d9a0', { d: 4, hi: 0.4 });
            // scythe arms
            for (const s of [1, -1]) { const q = S(t, s * 0.12) * 4; pivot(c, s * 17, -6, s * (-1.15 * W(a) + 0.5 * K(a)), () => { tube(c, [s * 17, -6, s * 40, -14 + q, s * 50, 4 + q], [5.4, 4.4, 3.4], s > 0 ? dk : k); horn(c, s * 50, 2 + q, s * 66, 8 + q, s * 54, 44 + q, 5.4, '#ffe9b8'); }); }
            // head
            for (const s of [-1, 1]) { crease(c, 6 + s * 8, -46, 6 + s * 18, -72, 6 + s * 34, -70 + S(t, 0.3) * 3, 4.6); crease(c, 6 + s * 8, -46, 6 + s * 18, -72, 6 + s * 34, -70 + S(t, 0.3) * 3, 2.2, k); part(c, oval(6 + s * 34, -70 + S(t, 0.3) * 3, 3.6), '#f3b63e', { d: 1.4 }); }
            part(c, blob(-17, -32, -12, -48, 6, -54, 24, -48, 29, -32, 18, -18, 6, -12, -8, -18), k, { d: 6, hi: 0.4 });
            for (const s of [-1, 1]) horn(c, 8 + s * 6, -16, 8 + s * 15, -10, 8 + s * 2.4, 0, 4, '#ffe9b8');
            part(c, blob(-13, -30, -6, -42, 3, -38, 0, -27, -7, -23), '#1b2f3c', { d: 3, hi: 0.4 }); part(c, blob(28, -30, 22, -42, 13, -38, 14, -27, 22, -23), '#1b2f3c', { d: 3, hi: 0.4 });
            part(c, shard(-13, -46, -17, -66, -7, -55, -3, -72, 4, -58, 8, -80, 13, -58, 20, -72, 23, -55, 32, -65, 27, -46, 7, -51), GOLD, { d: 4, hi: 0.6 });
            for (const [x, yy] of [[-6, -51], [7, -55], [20, -51]]) part(c, oval(x, yy, 2.6), '#ff4f8b', { d: 1, ink: 1 });
        },
        glow(c, t) { const y = S(t) * 3; lamp(c, -6, -32 + y, 4.6, '#6dffb0', { ry: 5.6 }); lamp(c, 21, -32 + y, 4.4, '#6dffb0', { ry: 5.6 }); for (const [x, yy] of [[4, -40], [11, -40], [7.6, -45]]) lamp(c, x, yy + y, 1.8, '#6dffb0', { a: 0.4 }); for (const i of [0, 2]) lamp(c, 6 - i * 2, 22 + i * 11.4 + y, 2.6, '#6dffb0', { a: 0.4 }); },
    },

    knight: {
        size: 350,
        pose(c, a) { c.translate(12 * a, 0); about(c, 70, 0.26 * K(a) - 0.12 * W(a)); },
        body(c, t, look, a = 0) {
            const b = Math.abs(S(t)) * 2.5, st = '#5c5470', hi = '#857a9c', w = S(t) * 5, ember = '#ff7a2e';
            // cape first, in two layers with scorched edges
            c.save(); c.translate(0, -b);
            part(c, blob(-18, -34, -46 + w, 4, -58 + w, 44, -48 + w, 52, -40 + w * 0.6, 44, -30, 60, -20, 48, -8, 58, 6, 10, 10, -30), '#8e2230', { d: 8, hi: 0.15 });
            for (const q of [[-24, -14, -44 + w, 38], [-14, -10, -26, 48], [-6, -6, -12, 46]]) ink(c, q, 1.8, '#5a1226');
            c.restore();
            for (const [s, ph] of [[-1, 0], [1, 0.5]]) {
                const [fx, fy] = M.leg(c, s * 12, 24, t, ph, { ground: 70, stride: 11, lift: 8, w: [11, 9.4, 8.4], color: s < 0 ? '#3c3550' : '#4b4362', boot: s < 0 ? st : hi, foot: 11, knee: 5 });
                part(c, blob(fx - 9, fy - 26, fx + 1, fy - 31, fx + 11, fy - 25, fx + 8, fy - 5, fx - 7, fy - 5), s < 0 ? st : hi, { d: 5, hi: 0.5 });
                horn(c, fx + 5, fy - 27, fx + 13, fy - 30, fx + 17, fy - 38, 3.6, light(hi, 0.3));
            }
            c.translate(0, -b);
            tube(c, [24, -24, 44, -8, 52, -16], [11, 9, 8], '#443c58'); // sword arm
            // tassets, tabard, cuirass
            part(c, shard(-20, 16, -4, 18, -8, 42, -26, 36), st, { d: 4 }); part(c, shard(6, 18, 24, 16, 30, 36, 11, 42), st, { d: 4 });
            part(c, shard(-7, 14, 11, 14, 14 + w * 0.4, 46, 8 + w * 0.4, 42, 2 + w * 0.4, 54, -4 + w * 0.4, 43, -10 + w * 0.4, 47), '#b02c36', { d: 4, hi: 0.2 });
            part(c, blob(-24, -26, -12, -36, 18, -36, 28, -24, 22, 4, 15, 20, -12, 20, -20, 4), st, { d: 8, hi: 0.4 });
            part(c, blob(-14, -26, 2, -31, 19, -26, 17, -6, 3, 8, -11, -6), hi, { d: 6, hi: 0.5 });
            for (const q of [[-17, 6, 3, 12, 19, 6], [-16, 13, 3, 19, 17, 13]]) crease(c, ...q, 2);
            tube(c, [-15, 20, 18, 20], [4.4], '#5b3b34', { ink: 1.5 }); part(c, box(-4, 14, 13, 12, 3), GOLD, { d: 3, hi: 0.6 });
            // helmet: great helm with a split visor
            horn(c, -8, -62, -30, -66, -34, -94, 7); horn(c, 20, -62, 42, -64, 44, -92, 6.6);
            part(c, blob(-13, -42, -14, -64, -2, -78, 14, -77, 24, -64, 25, -42, 16, -30, -2, -29), st, { d: 7, hi: 0.5 });
            part(c, blob(4, -74, 10, -78, 14, -66, 12, -34, 5, -34, 2, -62), hi, { d: 3, hi: 0.5 });
            part(c, shard(-9, -58, 6, -52, 6, -46, -7, -50), '#1a0a16', { ink: 0.8, hi: 0, rim: 0 }); part(c, shard(12, -52, 25, -58, 24, -50, 12, -46), '#1a0a16', { ink: 0.8, hi: 0, rim: 0 });
            for (let i = 0; i < 3; i++) { ink(c, [-4 + i * 3.2, -42 + i, -4 + i * 3.2, -35 + i], 1.8); ink(c, [15 + i * 3, -41 - i, 15 + i * 3, -34 - i], 1.8); }
            // pauldrons: three stacked plates each
            for (const [x, s] of [[30, 1], [-28, -1]]) { for (let i = 2; i >= 0; i--) part(c, blob(x - 17 + i, -24 + i * 7, x - 10, -40 + i * 7, x + 10, -40 + i * 7, x + 17 - i, -24 + i * 7, x, -17 + i * 7), i ? st : hi, { d: 5, hi: 0.5 }); horn(c, x + s * 3, -38, x + s * 12, -46, x + s * 13, -62, 5, light(hi, 0.35)); }
            tube(c, [-32, -10, -44, 6 - w, -36, 22 - w], [9.6, 9, 8], '#443c58'); part(c, blob(-52, 2 - w, -42, -4 - w, -33, 6 - w, -30, 19 - w, -44, 21 - w), hi, { d: 4, hi: 0.5 }); M.hand(c, -35, 26 - w, 7, 1, st, 3);
            part(c, blob(42, -14, 50, -25, 60, -20, 60, -10, 50, -5), hi, { d: 3, hi: 0.5 });
            // greatsword
            c.save(); c.translate(54, -15); c.rotate(0.42 + S(t, 0.1) * 0.05 - 0.85 * W(a) + 0.95 * K(a));
            tube(c, [0, 14, 0, -6], [2.8], '#6d4638', { ink: 1.5 }); part(c, oval(0, 17, 4.4), GOLD, { d: 1.8 }); part(c, blob(-17, -9, 0, -6, 17, -9, 15, -3, 0, -0.5, -15, -3), GOLD, { d: 2.4, hi: 0.6 });
            part(c, shard(-7, -8, -9, -56, -5, -60, -8, -66, 0, -82, 9, -62, 6, -56, 8, -8), '#4a4058', { d: 4, hi: 0.4 });
            part(c, shard(-2.6, -9, -2, -66, 0, -72, 2.4, -66, 2.6, -9), ember, { d: 1, ink: 0.8, hi: 0.7, rim: 0 });
            c.restore();
        },
        glow(c, t, look, a = 0) {
            const b = -Math.abs(S(t)) * 2.5, f = S(t * 2) * 3;
            lamp(c, 0, -51 + b, 2.7, '#ffb03a'); lamp(c, 18, -51 + b, 2.7, '#ffb03a');
            for (const q of [[3, -28, 0, -18, 5, -10, 2, 2], [-9, -20, -4, -16], [15, -22, 9, -15]]) { const p = q.map((v, i) => (i % 2 ? v + b : v)); ink(c, p, 3.4, '#ff5a1f'); ink(c, p, 1.5, '#ffe08a'); }
            lamp(c, 3, -14 + b, 0.1, '#ff6a1f', { halo: 260, a: 0.4, core: null });
            flame(c, 5, -75 + b, 8, 24, -9 + f);
            c.save(); c.translate(54, -15 + b); c.rotate(0.42 + S(t, 0.1) * 0.05 - 1.35 * W(a) + 0.95 * K(a));
            flame(c, -7, -26, 3.4, 20, -6 - f); flame(c, 7, -34, 3.4, 22, 6 + f); flame(c, 0, -70, 5, 25, f); lamp(c, 0, -46, 0.1, '#ff6a1f', { halo: 420, a: 0.45, core: null });
            c.restore();
        },
    },

    elder: {
        size: 270,
        pose(c, a) { c.translate(7 * a, 0); about(c, 58, 0.05 * a, 1 + 0.05 * W(a) + 0.08 * K(a), 1 + 0.09 * W(a) - 0.12 * K(a)); },
        body(c, t, look, a = 0) {
            const k = col('elder'), dk = dark(k, 0.24), b = S(t) * 2 + W(a) * 9, hop = Math.max(0, S(t)) * 3, wart = mix(k, '#5b7a12', 0.6);
            const foot = (x, y, color, s) => { for (const o of [-9, 1, 11]) { tube(c, [x, y, x + o + s * 5, y + 7], [5, 3.4], color, { ink: 1.4 }); part(c, oval(x + o + s * 5, y + 7, 4), color, { d: 1.6, ink: 1.4 }); } };
            tube(c, [40, 20, 56, 34, 46, 54], [11, 9, 7], dk); foot(46, 54, dk, 1);
            c.translate(0, -hop);
            // mushrooms on the back
            for (const [x, y, r, a] of [[-46, -26, 12, -0.6], [-30, -42, 15, -0.3], [-58, -4, 9, -0.9]]) { c.save(); c.translate(x, y); c.rotate(a); tube(c, [0, 10, 0, -4], [4.6, 3.6], '#e6d8c0', { ink: 1.4 }); part(c, blob(-r, -2, -r * 0.7, -r * 0.9, r * 0.7, -r * 0.9, r, -2, 0, 1), '#c0407c', { d: 3.4, hi: 0.4 }); for (const q of [[-0.4, -0.5], [0.3, -0.62], [0.5, -0.25]]) patch(c, oval(q[0] * r, q[1] * r, r * 0.15), '#ffe3f0'); c.restore(); }
            part(c, blob(-62, 14, -52, -18, -22, -34, 18, -30, 48, -8, 56, 22, 42, 50, 0, 58, -44, 50), k, { d: 13 });
            part(c, blob(-20, 30, 6, 8 - b, 42, 14, 46, 38, 18, 54, -10, 50), light(k, 0.34), { d: 7, ink: 0, rim: 0, hi: 0.3 });
            for (let i = 0; i < 3; i++) crease(c, -6 + i * 3, 30 + i * 8, 20, 38 + i * 8, 44 - i * 3, 28 + i * 8, 1.6, dark(k, 0.1));
            for (const [x, y, r] of [[-42, 2, 8], [-26, -14, 6], [-48, 24, 6], [-24, 12, 5], [-34, 38, 7], [48, 6, 5]]) { part(c, oval(x, y, r), wart, { d: r * 0.4, ink: 1.2, hi: 0.6 }); }
            // belly mouths
            for (const [x, y, r] of [[-12, 24, 11], [34, 30, 9]]) { part(c, oval(x, y, r, r * 0.6), '#232c0a', { ink: 1.5, hi: 0, rim: 0 }); teeth(c, x - r * 0.8, y - r * 0.4, x + r * 0.8, y - r * 0.4, 4, r * 0.5, '#f7ffd8'); }
            // head: one enormous jaw
            pivot(c, -24, -14, 0.24 * K(a) - 0.12 * W(a), () => {
            part(c, blob(-26, -14, -8, -22, 30, -20, 54, -12, 50, 6, 24, 14, -8, 10), dk, { d: 6 });
            part(c, blob(-22, -18, 14, -26, 52, -14, 44, 0, 18, 6, -10, 0), '#232c0a', { ink: 0, hi: 0, rim: 0 });
            part(c, blob(0, -4, 16, -11, 36, -8, 30, 0, 14, 3), '#ff6f9e', { d: 3, ink: 1.2, hi: 0.5 });
            teeth(c, -14, 3, 42, 1, 7, -8, '#f7ffd8');
            });
            part(c, blob(-28, -16, -26, -40, 0, -54, 32, -50, 54, -32, 56, -14, 30, -19, 0, -17), k, { d: 8 });
            teeth(c, -18, -17.4, 52, -15.6, 9, 9, '#f7ffd8');
            patch(c, oval(46, -28, 2.4, 1.8), wart); patch(c, oval(38, -30, 2.2, 1.7), wart);
            for (const [x, r] of [[-6, 13], [28, 14]]) { part(c, oval(x, -52, r, r), k, { d: 5 }); part(c, oval(x + 2, -53, r * 0.7), '#fffbe0', { d: 2, hi: 0, ink: 1.3 }); const l = blob(x - r, -54, x - r * 0.4, -52 - r, x + r * 0.7, -51 - r, x + r, -57, x, -59); part(c, l, dk, { d: 2.4, ink: 1.4 }); }
            for (const [x, y, r] of [[-20, -30, 4.4], [12, -42, 3.4]]) part(c, oval(x, y, r), wart, { d: 1.6, ink: 1.2, hi: 0.6 });
            tube(c, [-38, 26, -62, 40, -46, 60], [15, 12, 8], k, { d: 6 }); foot(-46, 57 + hop, k, 0);
            tube(c, [12, 34, 26, 48, 14, 60], [9, 8, 6.6], k); foot(14, 57 + hop, k, 1);
        },
        glow(c, t) {
            const y = -Math.max(0, S(t)) * 3;
            for (const [x, r] of [[-2, 4.6], [32, 5]]) { lamp(c, x, -53 + y, r, '#ff4fa8', { core: null }); patch(c, box(x - 1.3, -57.6 + y, 2.6, 9, 1.3), '#2a0820'); }
            for (const [x, ph] of [[24, 0], [38, 0.4], [6, 0.7]]) { const d = (t + ph) % 1; lamp(c, x, -4 + y + d * 22, 3.4 * (1 - d * 0.6), '#c6ff4a', { ry: 5 * (1 - d * 0.5), a: 0.5 }); }
            lamp(c, -12, 26 + y, 3.6, '#c6ff4a', { ry: 2 }); lamp(c, 34, 32 + y, 3, '#c6ff4a', { ry: 1.7 });
        },
    },

    king: {
        size: 340,
        pose(c, a) { c.translate(0, -8 * W(a) + 5 * K(a)); about(c, 70, 0, 1 + 0.05 * K(a), 1 + 0.05 * W(a) - 0.07 * K(a)); },
        body(c, t, look, a = 0) {
            const f = S(t), y = f * 4, robe = '#3d3a7a', rl = '#6a63c0', bone = '#dbe0ff', w = S(t, 0.2) * 5;
            // tattered train
            part(c, blob(-22, -30, -46, 8, -62 + w, 62, -50 + w, 86, -40 + w * 0.7, 68, -28 + w * 0.5, 98, -14, 72, 0, 104, 14, 74, 30 - w * 0.5, 98, 42 - w * 0.7, 70, 54 - w, 86, 62 - w, 60, 48, 8, 26, -30), dark(robe, 0.3), { d: 12, hi: 0.12, ink: 2 });
            c.translate(0, y);
            part(c, blob(-24, -30, -40, 14, -46 + w * 0.6, 58, -32 + w * 0.5, 72, -20, 58, -8, 76, -4, 10, -2, -28), robe, { d: 8, hi: 0.25, ink: 2 });
            part(c, blob(28, -30, 44, 14, 48 - w * 0.6, 58, 36 - w * 0.5, 72, 24, 58, 12, 76, 8, 10, 6, -28), robe, { d: 8, hi: 0.25, ink: 2 });
            for (const q of [[-26, 0, -34, 50], [-16, 6, -20, 54], [32, 0, 38, 50], [20, 6, 24, 54]]) ink(c, q, 2, dark(robe, 0.45));
            crease(c, -24, -26, -38, 14, -43 + w * 0.6, 56, 2.6, GOLD); crease(c, 28, -26, 42, 14, 45 - w * 0.6, 56, 2.6, GOLD);
            // ribcage around a caged soul
            part(c, blob(-14, -30, 18, -30, 20, 6, 10, 26, -6, 26, -16, 6), '#15102e', { hi: 0, rim: 0, ink: 1.5 });
            for (let i = 0; i < 5; i++) { const r = 16 - i * 1.6, yy = -22 + i * 8.4; crease(c, 2, yy - 3, 2 - r * 1.2, yy - 3, 2 - r, yy + 6, 5.4); crease(c, 2, yy - 3, 2 + r * 1.2, yy - 3, 2 + r, yy + 6, 5.4); crease(c, 2, yy - 3, 2 - r * 1.2, yy - 3, 2 - r, yy + 6, 3, bone); crease(c, 2, yy - 3, 2 + r * 1.2, yy - 3, 2 + r, yy + 6, 3, bone); }
            tube(c, [2, -28, 2, 22], [2.6], bone, { ink: 1.3 });
            // mantle, spikes, chain of office
            for (const s of [-1, 1]) for (let i = 0; i < 3; i++) horn(c, 2 + s * (24 + i * 9), -32 + i * 3, 2 + s * (36 + i * 10), -44 + i * 5, 2 + s * (33 + i * 14), -66 + i * 11, 5, bone);
            part(c, blob(-54, -18, -40, -38, -12, -42, 2, -34, 18, -42, 46, -38, 60, -18, 40, -14, 20, -22, 2, -16, -16, -22, -36, -14), rl, { d: 6, hi: 0.35, ink: 2 });
            crease(c, -46, -17, -20, -28, 2, -17, 2.8, GOLD); crease(c, 52, -17, 26, -28, 2, -17, 2.8, GOLD); part(c, oval(2, -17, 6), GOLD, { d: 2.4, hi: 0.6 });
            // skull
            part(c, blob(-10, -44, 4, -40, 18, -44, 15, -26, 4, -21, -7, -26), dark(bone, 0.14), { d: 4 });
            part(c, blob(-20, -58, -17, -78, 4, -88, 26, -78, 28, -58, 20, -44, 4, -40, -12, -44), bone, { d: 7, hi: 0.5 });
            patch(c, blob(-14, -60, -8, -67, 1, -62, 0, -52, -9, -50), '#0d0a24'); patch(c, blob(24, -60, 18, -67, 9, -62, 10, -52, 19, -50), '#0d0a24');
            poly(c, [2, -48, 8, -48, 5, -55], '#0d0a24');
            crease(c, -9, -42, 4, -37, 18, -42, 1.8); for (let i = 0; i < 6; i++) ink(c, [-5 + i * 4, -43 + Math.abs(i - 2.5) * -0.6, -4.4 + i * 3.8, -31], 1.6, '#6b6a94');
            crease(c, -15, -74, -10, -70, -12, -66, 1.4, '#8c8fc0'); crease(c, -10, -70, -6, -72, -5, -76, 1.2, '#8c8fc0');
            // crown
            const p = [-24, -74]; for (let i = 0; i < 5; i++) p.push(-25 + i * 13.5, -100 - [0, 8, 20, 8, 0][i], -17 + i * 12.6 - (i === 4 ? 0 : 0), -84); p.splice(-2); p.push(32, -74);
            part(c, shard(...p, 4, -80), GOLD, { d: 5, hi: 0.7, ink: 2 }); crease(c, -23, -76, 4, -83, 31, -76, 2.2, '#fff0b0');
            // hands float free
            for (const s of [-1, 1]) {
                const hx = 2 + s * (70 + 14 * a), hy = -4 + S(t, s * 0.2) * 8 - 66 * W(a) + 26 * K(a);
                pivot(c, hx, hy, s * -2.5 * W(a), () => {
                part(c, blob(hx - 10, hy - 4, hx - 8, hy - 16, hx + 8, hy - 16, hx + 10, hy - 4, hx, hy + 1), rl, { d: 4, hi: 0.4 }); crease(c, hx - 9, hy - 4, hx, hy + 1, hx + 9, hy - 4, 2.4, GOLD);
                for (let i = 0; i < 4; i++) { const a = 1.57 + (i - 1.5) * 0.36, x2 = hx + Math.cos(a) * 17, y2 = hy + 5 + Math.sin(a) * 14; tube(c, [hx + (i - 1.5) * 4, hy + 6, x2, y2, x2 - s * 3, y2 + 11], [2.6, 2.3, 1.2], bone, { ink: 1.3 }); }
                part(c, oval(hx, hy + 6, 9, 7.4), bone, { d: 3, hi: 0.5 });
                });
            }
        },
        glow(c, t, look, a = 0) {
            const y = S(t) * 4, q = 0.7 + 0.3 * S(t * 2) + W(a) * 1.2 + K(a) * 1.8;
            lamp(c, -6, -57 + y, 4, '#59eaff', { halo: 3.4 }); lamp(c, 16, -57 + y, 4.2, '#59eaff', { halo: 3.4 });
            for (const [i, x, yy] of [[0, -12, -78], [1, 4, -81.6], [0, 20, -78]]) lamp(c, x, yy + y, 3, i ? '#59eaff' : '#ff4f8b', { halo: 2 });
            lamp(c, 2, 0 + y, 4.4 + q, '#59eaff', { halo: 7, a: Math.min(1, 0.75 * q) }); flame(c, 2, 2 + y, 4, 17, S(t * 2) * 2, ['#1e8fd0', '#59eaff', '#f0fdff']);
            lamp(c, 2, -17 + y, 2.6, '#ff4f8b');
            for (const s of [-1, 1]) lamp(c, 2 + s * (70 + 14 * a), 3 + S(t, s * 0.2) * 8 + y - 72 * W(a) + 26 * K(a), 1.6 + 2.4 * W(a), '#59eaff', { halo: 8, a: 0.5 });
        },
    },
};
