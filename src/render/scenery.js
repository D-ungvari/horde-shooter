/** Biome ground textures and props. */
import { Rng } from '../core/rng.js';
import { TAU, hash2, lerp } from '../core/math.js';
import { canvas, ell, poly, line, curve, rrect, eye, light, dark, mix, rgba, bakeFigure } from './draw.js';

export const GROUND_UNITS = 1024;
const GROUND_PX = 1024;

/** Value noise that wraps every `period` cells, so the texture tiles seamlessly. */
function noise(x, y, period, salt) {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const h = (a, b) => hash2(((a % period) + period) % period, ((b % period) + period) % period, salt);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), fx), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), fx), fy);
}

/** Terrain painted in soft-edged bands, then dressed with tufts, pebbles and cracks. */
export function bakeGround(biome) {
    const N = GROUND_PX, c = canvas(N, N), x = c.getContext('2d');
    const img = x.createImageData(N, N), data = img.data;
    const pal = biome.ground.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
            const u = i / N, v = j / N;
            const n = noise(u * 5, v * 5, 5, 1) * 0.55 + noise(u * 11, v * 11, 11, 2) * 0.28 + noise(u * 29, v * 29, 29, 3) * 0.17;
            let f = Math.min(0.999, Math.max(0, (n - 0.22) * 1.75)) * (pal.length - 1);
            const k = Math.floor(f);
            let t = f - k;
            t = Math.min(1, Math.max(0, (t - 0.44) * 8)); // narrow transition = painterly bands
            const g = (hash2(i, j, 9) - 0.5) * 7;
            const a = pal[k], b = pal[Math.min(k + 1, pal.length - 1)], o = (j * N + i) * 4;
            data[o] = lerp(a[0], b[0], t) + g; data[o + 1] = lerp(a[1], b[1], t) + g; data[o + 2] = lerp(a[2], b[2], t) + g; data[o + 3] = 255;
        }
    }
    x.putImageData(img, 0, 0);

    const rng = new Rng(77);
    // Draw with wrap-around so details crossing an edge continue on the other side.
    const stamp = (px, py, r, fn) => {
        for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
            if (px + ox < -r || px + ox > N + r || py + oy < -r || py + oy > N + r) continue;
            x.save(); x.translate(px + ox, py + oy); fn(); x.restore();
        }
    };
    const hot = biome.hazard === 'eruption', cold = biome.hazard === 'rift';
    for (let i = 0; i < 34; i++) {
        const px = rng.range(0, N), py = rng.range(0, N), pts = [0, 0];
        let a = rng.range(0, TAU), cx = 0, cy = 0;
        for (let k = 0; k < 5; k++) { a += rng.range(-0.8, 0.8); cx += Math.cos(a) * rng.range(8, 20); cy += Math.sin(a) * rng.range(8, 20); pts.push(cx, cy); }
        stamp(px, py, 100, () => {
            x.globalAlpha = hot || cold ? 0.28 : 0.4;
            if (hot || cold) line(x, pts, biome.crack, 6);
            x.globalAlpha = hot || cold ? 0.8 : 0.6;
            line(x, pts, hot || cold ? light(biome.crack, 0.25) : biome.crack, hot || cold ? 1.7 : 2);
        });
    }
    for (let i = 0; i < 260; i++) {
        const px = rng.range(0, N), py = rng.range(0, N), s = rng.range(0.7, 1.4), tilt = rng.range(-1, 1);
        stamp(px, py, 14, () => {
            x.scale(s, s);
            if (hot) { ell(x, 0, 2, 5, 2.2, rgba('#12061a', 0.3)); poly(x, [-4, 1, -1, -4, 3, -2, 4, 2], biome.tuft); }
            else for (const k of [-1, 0, 1]) curve(x, k * 1.6, 2, k * 3, -3, k * 4.4 + tilt * 2, -6 - (k === 0 ? 3 : 0), k ? dark(biome.tuft, 0.15) : biome.tuft, 1.6);
        });
    }
    for (let i = 0; i < 90; i++) {
        const px = rng.range(0, N), py = rng.range(0, N), r = rng.range(1.6, 4.2);
        stamp(px, py, 10, () => { ell(x, 0.8, 1.6, r * 1.2, r * 0.8, rgba('#12061a', 0.35)); ell(x, 0, 0, r, r * 0.75, biome.pebble); ell(x, -r * 0.3, -r * 0.25, r * 0.4, r * 0.25, light(biome.pebble, 0.35)); });
    }
    return c;
}

/** size in world units; lit = [height offset, radius, strength] for the light it casts. */
export const PROPS = {
    tombstone: { size: 64, body(c) { rrect(c, -14, 13, 28, 6, 2, '#4d5a5c'); c.beginPath(); c.moveTo(-11, 15); c.lineTo(-11, -8); c.arc(0, -8, 11, Math.PI, TAU); c.lineTo(11, 15); c.closePath(); c.fillStyle = '#8b9a9c'; c.fill(); line(c, [0, -11, 0, 2], '#56656a', 2.6); line(c, [-4.5, -6, 4.5, -6], '#56656a', 2.6); line(c, [6, 15, 3, 8, 7, 3], '#56656a', 1.4); ell(c, -9, 14, 6, 3, '#4c8a55'); } },
    cross: { size: 64, body(c) { c.rotate(0.09); rrect(c, -3.6, -19, 7.2, 36, 1.4, '#8a7a68'); rrect(c, -12, -11, 24, 6.6, 1.4, '#8a7a68'); ell(c, 0, 17, 11, 4, '#3a4c40'); } },
    deadtree: { size: 130, body(c) { const k = '#5a4a58'; line(c, [0, 48, -2, 20, 3, 0, -2, -18], k, 10); line(c, [2, 4, 20, -14, 24, -34], k, 5); line(c, [20, -14, 36, -20], k, 3.4); line(c, [-1, -8, -20, -24, -22, -44], k, 5); line(c, [-20, -24, -38, -28], k, 3.2); line(c, [-2, -18, 4, -36, 0, -50], k, 4); for (const s of [-1, 1]) line(c, [0, 44, s * 14, 50], k, 6); } },
    lantern: { size: 70, lit: [-15, 150, 0.95], body(c) { line(c, [0, 24, 0, -22, 9, -22], '#4a3d52', 3.6); ell(c, 0, 24, 7, 3, '#4a3d52'); rrect(c, 4.6, -19, 9, 12, 2, '#4a3d52'); }, glow(c) { rrect(c, 6, -17, 6.2, 8, 1.4, '#ffe08a'); } },
    bones: { size: 48, body(c) { ell(c, -4, 0, 8, 7, '#ded6c0'); ell(c, -7, 0, 2.2, 2.6, '#33283c'); ell(c, -1, 0, 2.2, 2.6, '#33283c'); rrect(c, -7.4, 5, 7, 4, 1, '#ded6c0'); line(c, [6, 7, 17, 1], '#ded6c0', 3); line(c, [6, 1, 17, 8], '#ded6c0', 3); } },
    bush: { size: 60, body(c) { for (const [x, y, r] of [[-9, 4, 9], [8, 4, 10], [0, -4, 11], [-3, 7, 8]]) ell(c, x, y, r, r * 0.85, '#3f8a55'); for (const [x, y] of [[-6, -4], [5, 0], [0, 6], [10, 4]]) ell(c, x, y, 1.8, 1.8, '#d9476a'); } },
    rock: { size: 70, body(c) { poly(c, [-22, 14, -17, -6, -4, -16, 11, -12, 22, 2, 20, 14], '#6d4a50'); poly(c, [-17, -6, -4, -16, 0, -3, -9, 6], '#8a6166'); line(c, [2, 13, 6, 3, 13, -1], '#ff8a3a', 2.2); } },
    spire: { size: 110, body(c) { poly(c, [-20, 40, -13, 4, -5, -40, 4, -12, 12, -24, 17, 10, 23, 40], '#4f343e'); poly(c, [-13, 4, -5, -40, 0, 0, -6, 36], '#74505a'); line(c, [4, 38, 8, 20, 3, 6, 9, -8], '#ff8a3a', 2.6); } },
    vent: { size: 70, lit: [0, 140, 0.9], body(c) { ell(c, 0, 5, 24, 12, '#4f343e'); ell(c, 0, 1, 18, 8, '#2a121a'); }, glow(c) { ell(c, 0, 2, 14, 5.6, '#ff7a2e'); ell(c, 0, 2.6, 8, 3, '#ffe08a'); } },
    charred: { size: 100, body(c) { const k = '#33222c'; line(c, [0, 36, 2, 10, -3, -12], k, 10); line(c, [0, 8, 17, -10, 15, -26], k, 5); line(c, [-2, -6, -17, -18], k, 4.4); }, glow(c) { line(c, [0, 30, 2, 16, 0, 4], '#ff7a2e', 1.8); line(c, [8, 0, 15, -9], '#ff7a2e', 1.4); } },
    crystal: { size: 90, lit: [0, 120, 0.7], body(c) { poly(c, [-17, 22, -23, -4, -14, -14, -7, 20], '#5a3fd0'); poly(c, [-9, 24, -9, -24, 1, -38, 10, -22, 9, 24], '#7f63ff'); poly(c, [-9, -24, 1, -38, 1, 24, -9, 24], '#a98fff'); poly(c, [8, 24, 14, -4, 22, -10, 24, 10, 17, 24], '#5a3fd0'); } },
    monolith: { size: 120, body(c) { poly(c, [-17, 44, -14, -40, 12, -46, 17, 44], '#2d2a58'); poly(c, [-14, -40, 12, -46, 9, -38, -11, -33], '#4b478a'); }, glow(c) { for (let i = 0; i < 4; i++) line(c, [-5, -20 + i * 14, 5, -22 + i * 14, i % 2 ? -4 : 6, -14 + i * 14], '#8af0ff', 2); } },
    shard: { size: 60, body(c) { poly(c, [-10, 14, -6, -10, 1, -18, 6, -4, 9, 14], '#4b478a'); poly(c, [-6, -10, 1, -18, 0, 13, -7, 13], '#7a74c4'); } },
    rune: { size: 100, flat: true, lit: [0, 110, 0.5], body() {}, glow(c) { c.scale(1, 0.62); c.globalAlpha = 0.75; c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.strokeStyle = '#8a7bff'; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.arc(0, 0, 28, 0, TAU); c.lineWidth = 1.2; c.stroke(); for (let i = 0; i < 3; i++) line(c, [Math.cos(i * TAU / 3) * 28, Math.sin(i * TAU / 3) * 28, Math.cos((i + 1) * TAU / 3) * 28, Math.sin((i + 1) * TAU / 3) * 28], '#8af0ff', 1.8); } },
};

export function bakeProps(biome, ss) {
    const out = {};
    for (const id of new Set(biome.props)) {
        const p = PROPS[id];
        out[id] = { img: bakeFigure(p.size, ss, p.body, p.glow, { outline: p.flat ? 0 : 2 }), size: p.size, lit: p.lit, flat: p.flat };
    }
    return out;
}

const CELL = 210;
/** Deterministic infinite prop placement: calls fn(id, x, y, flip) for each prop in view. */
export function forProps(biome, x0, y0, x1, y1, fn) {
    for (let cy = Math.floor(y0 / CELL) - 1; cy <= Math.floor(y1 / CELL) + 1; cy++) {
        for (let cx = Math.floor(x0 / CELL) - 1; cx <= Math.floor(x1 / CELL) + 1; cx++) {
            const h = hash2(cx, cy, 5);
            if (h > 0.62) continue;
            const id = biome.props[Math.floor(hash2(cx, cy, 6) * biome.props.length)];
            fn(id, (cx + 0.15 + hash2(cx, cy, 7) * 0.7) * CELL, (cy + 0.15 + hash2(cx, cy, 8) * 0.7) * CELL, h < 0.31);
        }
    }
}

export { eye, mix };
