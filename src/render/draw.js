/** Small vocabulary for procedural drawing, plus the sprite baker. */
import { TAU } from '../core/math.js';
import { setLight, paintHalos } from './model.js';

export const INK = '#150b20';

export function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
}

function parse(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a, b, t) {
    const x = parse(a), y = parse(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const light = (c, t = 0.35) => mix(c, '#ffffff', t);
export const dark = (c, t = 0.4) => mix(c, '#12061f', t);
export function rgba(hex, a) {
    const [r, g, b] = parse(hex);
    return `rgba(${r},${g},${b},${a})`;
}

export function ell(c, x, y, rx, ry, fill, rot = 0) {
    c.beginPath();
    c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU);
    c.fillStyle = fill;
    c.fill();
}

export function poly(c, pts, fill) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[0], pts[1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
}

export function line(c, pts, stroke, width, cap = 'round') {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[0], pts[1]);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineCap = cap;
    c.lineJoin = 'round';
    c.stroke();
}

export function curve(c, x1, y1, cx, cy, x2, y2, stroke, width) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(cx, cy, x2, y2);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.stroke();
}

export function rrect(c, x, y, w, h, r, fill) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
}

/** Glowing eye that survives the shading pass (drawn after it). */
export function eye(c, x, y, r, color, hot = '#ffffff') {
    const g = c.createRadialGradient(x, y, 0, x, y, r * 2.6);
    g.addColorStop(0, rgba(color, 0.75));
    g.addColorStop(1, rgba(color, 0));
    ell(c, x, y, r * 2.6, r * 2.6, g);
    ell(c, x, y, r, r, color);
    ell(c, x - r * 0.15, y - r * 0.15, r * 0.5, r * 0.5, hot);
}

/**
 * Bake a creature-style sprite: draw shapes, shade the silhouette from the top
 * left, add glowing details on top, and wrap it all in a dark ink outline.
 * The canvas is `size` units square, centred on the origin.
 */
export function bakeFigure(size, ss, body, glow, { outline = 2, shade = 1, flip = false, ink = INK, model = false } = {}) {
    const px = Math.ceil(size * ss);
    const art = canvas(px, px);
    const c = art.getContext('2d');
    const setup = (ctx) => { ctx.setTransform(flip ? -ss : ss, 0, 0, ss, px / 2, px / 2); };
    setup(c);
    setLight(flip ? -1 : 1);
    c.save(); body(c); c.restore();
    if (model) shade = 0.2; // parts carry their own shading; this only seats them in the light

    // Directional light over the whole silhouette. Always from the same side, even when flipped.
    c.globalCompositeOperation = 'source-atop';
    c.setTransform(ss, 0, 0, ss, px / 2, px / 2);
    const h = size / 2;
    let g = c.createLinearGradient(-h * 0.5, -h * 0.7, h * 0.45, h * 0.75);
    g.addColorStop(0, `rgba(255,250,225,${0.30 * shade})`);
    g.addColorStop(0.42, 'rgba(255,250,225,0)');
    g.addColorStop(0.55, 'rgba(24,6,48,0)');
    g.addColorStop(1, `rgba(24,6,48,${0.55 * shade})`);
    c.fillStyle = g;
    c.fillRect(-h, -h, size, size);
    c.globalCompositeOperation = 'source-over';
    if (glow) { setup(c); glow(c); }

    const out = canvas(px, px);
    const o = out.getContext('2d');
    if (outline > 0) {
        const sil = silhouette(art, ink);
        const w = outline * ss;
        for (let i = 0; i < 12; i++) o.drawImage(sil, Math.cos((i / 12) * TAU) * w, Math.sin((i / 12) * TAU) * w);
    }
    o.drawImage(art, 0, 0);
    paintHalos(o);
    return out;
}

export function silhouette(src, color) {
    const s = canvas(src.width, src.height);
    const c = s.getContext('2d');
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, s.width, s.height);
    return s;
}

/** Soft radial glow sprite. */
export function bakeGlow(color, px = 64, core = 0) {
    const c = canvas(px, px), x = c.getContext('2d'), h = px / 2;
    const g = x.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, rgba(core ? light(color, core) : color, 1));
    g.addColorStop(0.25, rgba(color, 0.55));
    g.addColorStop(0.6, rgba(color, 0.14));
    g.addColorStop(1, rgba(color, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, px, px);
    return c;
}
