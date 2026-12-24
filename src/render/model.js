/**
 * Modelling toolkit for characters. Every body part is a Path2D drawn by `part`,
 * which inks its contour and shades it in four flat tones: a cool rim on the far
 * edge, shadow, base colour and a warm highlight. Because each limb is shaded on
 * its own, forms overlap and read as volumes instead of a flat cut-out.
 */
import { TAU } from '../core/math.js';
import { INK, mix, poly, rgba } from './draw.js';

let lx = 1;
/** The baker mirrors the drawing for left-facing sprites; the light must not mirror with it. */
export function setLight(sign) { lx = sign; }

/** Sine of the walk cycle: phase t plus an offset, both in turns. */
export const S = (t, o = 0) => Math.sin((t + o) * TAU);

// ---- Shapes ----------------------------------------------------------------

export function oval(x, y, rx, ry = rx, rot = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, rot, 0, TAU);
    return p;
}

export function shard(...pts) {
    const p = new Path2D();
    for (let i = 0; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
    p.closePath();
    return p;
}

/** Smooth closed outline through the given points. */
export function blob(...q) {
    const n = q.length / 2, p = new Path2D(), X = (i) => q[((i + n) % n) * 2], Y = (i) => q[((i + n) % n) * 2 + 1];
    p.moveTo(X(0), Y(0));
    for (let i = 0; i < n; i++) {
        p.bezierCurveTo(X(i) + (X(i + 1) - X(i - 1)) / 6, Y(i) + (Y(i + 1) - Y(i - 1)) / 6,
            X(i + 1) - (X(i + 2) - X(i)) / 6, Y(i + 1) - (Y(i + 2) - Y(i)) / 6, X(i + 1), Y(i + 1));
    }
    p.closePath();
    return p;
}

export function box(x, y, w, h, r) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    return p;
}

/** Tapered chain of joints. `w` holds one radius per joint. */
export function limb(pts, w) {
    const p = new Path2D(), n = pts.length / 2;
    for (let i = 0; i < n; i++) {
        const x = pts[i * 2], y = pts[i * 2 + 1], r = w[Math.min(i, w.length - 1)];
        p.moveTo(x + r, y);
        p.arc(x, y, r, 0, TAU);
        if (i === n - 1) break;
        const x2 = pts[i * 2 + 2], y2 = pts[i * 2 + 3], r2 = w[Math.min(i + 1, w.length - 1)];
        const l = Math.hypot(x2 - x, y2 - y) || 1, nx = (y2 - y) / l, ny = -(x2 - x) / l;
        p.moveTo(x + nx * r, y + ny * r);
        p.lineTo(x2 + nx * r2, y2 + ny * r2);
        p.lineTo(x2 - nx * r2, y2 - ny * r2);
        p.lineTo(x - nx * r, y - ny * r);
        p.closePath();
    }
    return p;
}

// ---- Painting --------------------------------------------------------------

/**
 * d: how deep the shadow bites, roughly a third of the part's thickness.
 * hi: highlight strength; metal and wet skin want more, cloth less.
 */
export function part(c, path, color, { d = 3, hi = 0.36, ink = 0.85, rim = 0.5 } = {}) {
    c.save();
    c.lineJoin = 'round';
    if (ink) { c.strokeStyle = INK; c.lineWidth = ink * 2; c.stroke(path); }
    c.clip(path);
    const tone = (shift, fill) => { c.save(); c.translate(-shift * 0.75 * lx, -shift); c.fillStyle = fill; c.fill(path); c.restore(); };
    const shadow = mix(color, '#2a0f5c', 0.34);
    tone(0, rim ? mix(shadow, '#9a8cff', rim) : shadow);
    if (rim) tone(Math.min(0.9, d * 0.3), shadow);
    tone(d, mix(color, '#fff0d0', 0.07));
    if (hi) tone(d * 2.3, mix(color, '#fff2c4', hi));
    c.restore();
}

export const tube = (c, pts, w, color, o) => part(c, limb(pts, w), color, { d: Math.max(...w) * 0.6, ...o });

/** Soft patch painted on whatever is already there: bellies, bruises, moss. */
export function patch(c, path, color, a = 1) {
    c.globalAlpha = a; c.fillStyle = color; c.fill(path); c.globalAlpha = 1;
}
export function ink(c, pts, w = 1, color = INK) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke();
}
/** Curved crease or seam. */
export function crease(c, x1, y1, cx, cy, x2, y2, w = 1, color = INK) {
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2);
    c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}

/** Row of teeth from (x1,y1) to (x2,y2). Positive `len` points down. */
export function teeth(c, x1, y1, x2, y2, n, len, color = '#fff4dc') {
    for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 0.92) / n, m = (a + b) / 2, k = 1 - Math.abs(m - 0.5) * 0.5;
        const X = (q) => x1 + (x2 - x1) * q, Y = (q) => y1 + (y2 - y1) * q;
        poly(c, [X(a), Y(a), X(b), Y(b), X(m), Y(m) + len * k], color);
    }
}

/** Horn, claw or spike: curved, tapering to a point. */
export function horn(c, x, y, bx, by, tx, ty, w, color = '#efe0c0', o) {
    const l = Math.hypot(tx - x, ty - y) || 1, nx = -(ty - y) / l * w, ny = (tx - x) / l * w;
    const p = new Path2D();
    p.moveTo(x + nx, y + ny);
    p.quadraticCurveTo(bx + nx * 0.7, by + ny * 0.7, tx, ty);
    p.quadraticCurveTo(bx - nx * 0.7, by - ny * 0.7, x - nx, y - ny);
    p.closePath();
    part(c, p, color, { d: w * 0.6, ...o });
}

/** A leg with a knee. Returns the foot position. `ph` is this leg's phase. */
export function leg(c, x, y, t, ph, { ground, stride = 5, lift = 4, w = [3, 2.6, 2.2], color, boot, knee = 2.5, foot = 4 }) {
    const fx = x + S(t, ph) * stride, fy = ground - Math.max(0, S(t, ph + 0.25)) * lift;
    tube(c, [x, y, (x + fx) / 2 + knee, (y + fy) / 2, fx, fy - 1], w, color);
    part(c, blob(fx - foot * 0.6, fy - foot * 0.55, fx + foot * 0.5, fy - foot * 0.6, fx + foot * 1.25, fy + foot * 0.05, fx + foot * 0.9, fy + foot * 0.45, fx - foot * 0.7, fy + foot * 0.45), boot || color, { d: foot * 0.35 });
    return [fx, fy];
}

/** Swing a group of parts around a joint. */
export function pivot(c, x, y, ang, fn) { c.save(); c.translate(x, y); c.rotate(ang); c.translate(-x, -y); fn(); c.restore(); }

/** Hand or claw: a palm with splayed fingers. */
export function hand(c, x, y, r, ang, color, n = 3, claw = null) {
    for (let i = 0; i < n; i++) {
        const a = ang + (i - (n - 1) / 2) * 0.62, ex = x + Math.cos(a) * r * 2.1, ey = y + Math.sin(a) * r * 2.1;
        if (claw) horn(c, ex, ey, ex + Math.cos(a) * r * 0.6, ey + Math.sin(a) * r * 0.6, ex + Math.cos(a + 0.3) * r * 1.5, ey + Math.sin(a + 0.3) * r * 1.5, r * 0.34, claw, { ink: 0.7 });
        tube(c, [x, y, ex, ey], [r * 0.5, r * 0.4], color, { ink: 0.8 });
    }
    part(c, oval(x, y, r, r * 0.92), color, { d: r * 0.5, ink: 0.8 });
}

// ---- Light -----------------------------------------------------------------

const halos = [];
/** Emissive point. The core is drawn now; its halo is added after the outline so it never gets inked. */
export function lamp(c, x, y, r, color, { core = '#ffffff', ry = r, halo = 2.8, a = 0.7 } = {}) {
    c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fillStyle = color; c.fill();
    if (core) { c.beginPath(); c.ellipse(x - r * 0.12, y - ry * 0.12, r * 0.52, ry * 0.52, 0, 0, TAU); c.fillStyle = core; c.fill(); }
    if (halo) halos.push([c.getTransform(), x, y, Math.max(r, ry) * halo, color, a]);
}
export function paintHalos(c) {
    c.globalCompositeOperation = 'lighter';
    for (const [m, x, y, r, color, a] of halos) {
        c.setTransform(m);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(color, a)); g.addColorStop(0.4, rgba(color, a * 0.3)); g.addColorStop(1, rgba(color, 0));
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    halos.length = 0;
    c.globalCompositeOperation = 'source-over';
}

/** Tongue of flame rooted at (x, y). */
export function flame(c, x, y, w, h, sway, colors = ['#ff5a1f', '#ffa02e', '#fff0a0']) {
    colors.forEach((col, i) => {
        const k = 1 - i * 0.3, W = w * k, H = h * k;
        const p = new Path2D();
        p.moveTo(x - W, y); p.bezierCurveTo(x - W * 1.3, y - H * 0.5, x + sway * 0.2, y - H * 0.5, x + sway, y - H);
        p.bezierCurveTo(x + W * 0.5 + sway * 0.4, y - H * 0.55, x + W * 1.4, y - H * 0.4, x + W, y);
        p.quadraticCurveTo(x, y + W * 0.7, x - W, y);
        c.fillStyle = col; c.fill(p);
    });
}
