/** The survivors and the weapons they carry. `look` comes from data/heroes.js. */
import { light, dark, mix, poly } from './draw.js';
import { S, part, tube, patch, ink, crease, oval, blob, box, shard, limb, horn, leg, lamp, flame } from './model.js';

const SKIN = '#ffcfa6', LEATHER = '#5d4038', STEEL = '#8d95b4', VISOR = '#171128';

/** Each head is drawn around (2, -16). */
const HEADS = {
    helmet(c, L) {
        part(c, blob(-7, -10, 2, -7.4, 11, -10, 10, -14, -6, -14), SKIN, { d: 1.6 });
        part(c, blob(-9, -10, -10, -19, -4, -27, 6, -27.6, 13, -21, 13, -15.4, 2, -14, -5, -13, -6, -8.6), L.suit, { d: 3.2, hi: 0.5 });
        part(c, blob(-1, -27, 3, -28.6, 7, -26.6, 6.6, -16, 0, -16), light(L.suit, 0.3), { d: 1.4, hi: 0.5, ink: 0.8 });
        part(c, blob(-1.4, -18.6, 7, -20, 14, -18, 13.4, -12.4, 6, -11, -1, -12.6), VISOR, { d: 1.4, hi: 0.2 });
        part(c, box(-10.6, -18.6, 5.4, 7.6, 2.4), STEEL, { d: 1.6, hi: 0.5 }); ink(c, [-8, -18, -10, -30], 2.4); ink(c, [-8, -18, -10, -30], 1.1, STEEL);
    },
    mask(c, L) {
        part(c, blob(-10, -8, -11, -20, -4, -27, 6, -27, 12, -20, 12, -9, 2, -6), dark(L.suit, 0.32), { d: 3.4 });
        part(c, blob(-2, -10, -1, -20, 6, -22.6, 13.4, -19, 13, -9, 6, -6.4), '#6f5a58', { d: 2 });
        part(c, box(-4, -23, 18, 3, 1.4), L.trim, { d: 1, ink: 0.8 });
        for (const x of [2.6, 10.6]) part(c, oval(x, -16.8, 3.8), STEEL, { d: 1.2, hi: 0.5, ink: 0.9 });
        for (const x of [2.6, 10.6]) patch(c, oval(x, -16.8, 2.5), VISOR);
        part(c, blob(3, -11, 10, -11.6, 12.4, -7, 8, -3.6, 3, -5.6), STEEL, { d: 1.6, hi: 0.5 }); for (let i = 0; i < 3; i++) ink(c, [5 + i * 2.1, -9, 5 + i * 2.1, -6], 0.9);
        tube(c, [3, -7, -4, -4, -9, 0], [1.6, 1.6, 1.5], '#4a3a42', { ink: 0.8 });
    },
    hood(c, L, sw) {
        patch(c, blob(-4, -9, -3, -22, 6, -24, 12, -17, 10, -8), '#14243c');
        part(c, blob(0, -9, 1, -18, 8, -19.6, 12, -15, 9.6, -8.6), SKIN, { d: 1.8, ink: 0.8 });
        patch(c, blob(-1, -14, 6, -17, 13, -15.6, 12, -20, 4, -23, -2, -19), '#14243c');
        part(c, blob(0, -10.4, 6, -9.4, 12.4, -11, 11, -5, 4, -3.4, -1, -6), L.trim, { d: 1.8 });
        const hood = new Path2D(); hood.moveTo(-10, -6); hood.bezierCurveTo(-16, -18, -12 - sw, -30, 2 - sw, -31); hood.bezierCurveTo(11, -30, 15, -22, 13.6, -14); hood.bezierCurveTo(11, -22, 6, -25, 1, -23); hood.bezierCurveTo(-4, -20, -3, -12, -1, -5); hood.closePath();
        part(c, hood, L.suit, { d: 3, hi: 0.4 });
        crease(c, 13.4, -14.6, 10.6, -23, 2, -23.6, 3.8); crease(c, 13.4, -14.6, 10.6, -23, 2, -23.6, 2.2, L.trim); crease(c, 1, -23.4, -4.4, -19, -1.4, -6, 3.8); crease(c, 1, -23.4, -4.4, -19, -1.4, -6, 2.2, L.trim);
        for (const [x, y, a] of [[-7, -27, -0.8], [-1, -31, -0.3]]) { c.save(); c.translate(x, y); c.rotate(a); part(c, shard(-2, 1, 0, -6, 2, 1), '#dffaff', { d: 0.8, hi: 0.7, ink: 0.8 }); c.restore(); }
    },
    spikes(c, L, sw) {
        part(c, blob(-7, -9, -8, -19, 2, -24, 11, -20, 12, -11, 6, -6.6, -2, -6.4), SKIN, { d: 2.6 });
        crease(c, 5, -9.2, 8, -8, 10.4, -10, 1.1); part(c, oval(-5.4, -13, 1.9, 2.4), SKIN, { d: 0.8, ink: 0.8 });
        for (const [x, y, u, v, w] of [[-7, -15, -18 - sw, -18, 3.6], [-7, -20, -17 - sw, -28, 4], [-2, -23, -6 - sw, -38, 4.4], [4, -24, 6 - sw * 0.6, -40, 4.4], [9, -22, 17, -33, 3.6]]) horn(c, x, y, (x + u) / 2 + 1, (y + v) / 2 - 1, u, v, w, L.trim, { d: 1.6, hi: 0.7 });
        part(c, blob(-9, -14, -9, -22, 0, -27, 10, -24.6, 13.4, -18, 6, -20.4, 0, -19, -5, -13), L.trim, { d: 2, hi: 0.6 });
        part(c, blob(-1, -18, 6, -19, 14, -17.6, 13, -12.6, 7, -13, 5, -12, 0, -12.6), VISOR, { d: 1.2, hi: 0.2 }); ink(c, [-1, -15.4, -7, -14.4], 1.8);
    },
    cowl(c, L, sw) {
        patch(c, blob(-5, -8, -4, -22, 5, -27, 12, -18, 10, -7), '#0d0616');
        part(c, blob(0, -8, 1, -17, 7, -19, 12, -15, 11, -10, 8, -5.6, 2, -5.4), '#e9e2f4', { d: 2, ink: 0.8 });
        patch(c, oval(3.4, -13.4, 2.2, 2.6), '#170a22'); patch(c, oval(9.4, -13.4, 1.9, 2.5), '#170a22'); poly(c, [5.8, -10.4, 7.4, -10.4, 6.6, -12], '#170a22'); for (let i = 0; i < 3; i++) ink(c, [3.8 + i * 2, -8.4, 3.8 + i * 2, -6.4], 0.8, '#6b5c80');
        const hood = new Path2D(); hood.moveTo(-11, -4); hood.bezierCurveTo(-14, -18, -10, -28, -7 - sw, -36); hood.bezierCurveTo(4, -33, 14, -26, 13.6, -14); hood.bezierCurveTo(10, -22, 5, -24, 1, -21); hood.bezierCurveTo(-3, -18, -3, -10, -1, -4); hood.closePath();
        part(c, hood, L.suit, { d: 3, hi: 0.3 });
        crease(c, 13.4, -14.6, 9, -24, 1.4, -21, 3.4); crease(c, 13.4, -14.6, 9, -24, 1.4, -21, 1.8, L.trim); crease(c, 1, -21, -4, -16, -1.4, -4.4, 3.4); crease(c, 1, -21, -4, -16, -1.4, -4.4, 1.8, L.trim);
    },
    beak(c, L) {
        part(c, blob(-8, -8, -9, -19, 0, -24, 9, -21, 11, -12, 5, -6), '#2b2f38', { d: 2.6 });
        const beak = new Path2D(); beak.moveTo(0, -20); beak.bezierCurveTo(10, -22, 20, -15, 25, -5); beak.bezierCurveTo(18, -9.4, 10, -7.6, 3, -7); beak.quadraticCurveTo(-3, -13, 0, -20); beak.closePath();
        part(c, beak, '#e6d6ae', { d: 2.4, hi: 0.5 }); crease(c, 8, -11.6, 16, -11.6, 22.6, -7, 1.1, '#8f7a52'); for (const x of [11, 14.4]) patch(c, oval(x, -9.6, 0.7), '#6b5638');
        part(c, oval(4, -15.4, 4.1), '#c99a42', { d: 1.3, hi: 0.6, ink: 1 }); patch(c, oval(4, -15.4, 2.7), VISOR);
        part(c, blob(-14, -21, 0, -24.4, 17, -20.6, 14, -17.6, 0, -19, -12, -18), '#262431', { d: 1.6 });
        part(c, blob(-7.6, -21, -8.6, -34, 0, -36.4, 9, -34, 9, -21, 0, -19.6), '#34313f', { d: 2.6, hi: 0.25 }); crease(c, -7.6, -24, 1, -21.4, 9, -24, 3.4, L.trim);
        part(c, box(3, -26, 5, 5, 1), '#c99a42', { d: 1, ink: 0.8 });
    },
};

export function heroArt(L) {
    const caped = L.head === 'hood' || L.head === 'cowl' || L.head === 'beak';
    return {
        size: 104,
        body(c, t, moving) {
            const k = moving ? 1 : 0, b = moving ? Math.abs(S(t)) * 2 : S(t) * 0.5, sw = moving ? 3 + S(t, 0.3) * 1.6 : S(t) * 0.8;
            c.save(); c.translate(0, -b);
            if (caped) {
                part(c, blob(-7, -8, 5, -8, 3, 12, -4 - sw, 16, -8 - sw, 13, -13 - sw, 15, -15 - sw, 9, -12 - sw * 0.5, -1), L.dark, { d: 3.4, hi: 0.15 });
                ink(c, [-6, -3, -9 - sw * 0.6, 11], 0.9, dark(L.dark, 0.4)); 
            } else if (L.head === 'mask') {
                for (const x of [-15, -9.6]) { part(c, box(x, -9, 6, 17, 3), x < -12 ? '#b9502c' : '#d9653a', { d: 1.8, hi: 0.5 }); ink(c, [x + 0.6, -3, x + 5.4, -3], 1.1, '#5b2418'); }
            } else if (L.head === 'spikes') {
                part(c, box(-15, -7, 9, 13, 2.4), STEEL, { d: 2, hi: 0.4 }); for (const y of [-4, 0]) ink(c, [-13.4, y, -8.4, y], 1.4, L.trim);
                part(c, blob(-6, -8, 2, -7, -8 - sw * 2, -6, -18 - sw * 2.4, -1 + S(t, 0.4) * 2, -20 - sw * 2.4, -5 + S(t, 0.4) * 2, -10, -10), L.trim, { d: 1.4, ink: 0.9 });
            } else {
                part(c, box(-15.4, -8.4, 10, 15.6, 3), L.dark, { d: 2.4 }); part(c, box(-16, -12, 11, 5, 2.4), '#8a7a5a', { d: 1.6 }); ink(c, [-14, 0, -7, 0], 1.1);
            }
            c.restore();
            leg(c, -3, 6, t, 0, { ground: 18 , stride: 6.4 * k, lift: 4.6 * k, w: [3.6, 3.2, 2.7], color: dark(L.dark, 0.25), boot: '#33283f', foot: 3.8, knee: 1.4 + k });
            leg(c, 3.6, 6, t, 0.5, { ground: 18.6, stride: 6.4 * k, lift: 4.6 * k, w: [3.8, 3.4, 2.9], color: L.dark, boot: '#463755', foot: 4.2, knee: 1.4 + k });
            c.translate(0, -b);
            // coat skirt, chest, vest
            part(c, shard(-7.4, 2, 7.8, 2, 9.4, 11, 4, 9.6, 1, 12, -3, 9.6, -8.6, 11), L.suit, { d: 2, hi: 0.2 });
            part(c, blob(-8.4, -5, -4, -9.4, 5, -9.4, 9, -5, 8, 3, 5, 6, -5, 6, -8, 2), L.suit, { d: 2.6, hi: 0.35 });
            if (caped) { part(c, shard(-1, -8, 6, -8, 6, 6, 1, 8, -2, 5), L.dark, { d: 1.6, ink: 0.8 }); ink(c, [2.4, -6, 2.4, 4], 1.2, L.trim); }
            else { part(c, blob(-3.6, -7, 3, -8, 8, -6, 7, 1.6, 2, 4, -3, 2), L.dark, { d: 2, hi: 0.35, ink: 0.9 }); part(c, box(0, -5, 5, 2.6, 1), L.trim, { d: 0.8, ink: 0.6 }); ink(c, [-5.4, -8.6, -1, 3], 1.6, LEATHER); }
            tube(c, [-7, 5, 8, 5], [1.9], LEATHER, { ink: 0.9 }); part(c, box(0.4, 2.8, 4.6, 4.4, 1), '#e8b44a', { d: 1, hi: 0.6, ink: 0.8 });
            part(c, box(-7.6, 4, 5, 5, 1.4), dark(LEATHER, 0.1), { d: 1.4, ink: 0.9 });
            // near shoulder; the hands belong to the weapon sprite
            tube(c, [-6, -5.6, -7.4, 0.4], [3.2, 2.8], L.suit); part(c, blob(-11, -4.4, -9.4, -9.4, -4, -10, -1.6, -6, -4, -3, -8, -2.4), L.trim, { d: 1.8, hi: 0.5 });
            part(c, blob(4.6, -8.8, 9.4, -9, 11.4, -5, 8, -3, 5, -5), mix(L.trim, L.dark, 0.25), { d: 1.6, hi: 0.4 });
            if (!caped) part(c, blob(-6, -9, 0, -11.4, 8, -9.4, 5, -6, -2, -5.6), L.trim, { d: 1.4 });
            c.rotate((moving ? S(t, 0.25) : S(t)) * 0.02);
            HEADS[L.head](c, L, sw * 0.6);
        },
        glow(c, t, moving) {
            const y = moving ? -Math.abs(S(t)) * 2 : -S(t) * 0.5, v = L.visor, h = L.head;
            if (h === 'helmet') { patch(c, blob(1, -17 + y, 7, -18 + y, 12.4, -16.6 + y, 11.6, -14.6 + y, 6, -14 + y, 1.4, -14.8 + y), v); lamp(c, 7, -16 + y, 0.4, v, { halo: 22, a: 0.45, core: null }); patch(c, box(3, -17.2 + y, 2.4, 1.2, 0.6), '#fff'); lamp(c, -10, -30 + y, 1.2, '#ff5a5a', { a: 0.4 }); }
            else if (h === 'spikes') { patch(c, box(1.4, -16.8 + y, 10.6, 2.4, 1.2), v); patch(c, box(2.4, -16.4 + y, 4, 0.9, 0.4), '#fff'); lamp(c, 7, -15.6 + y, 0.4, v, { halo: 22, a: 0.5, core: null }); }
            else if (h === 'mask') { lamp(c, 2.6, -16.8 + y, 1.7, v, { a: 0.4 }); lamp(c, 10.6, -16.8 + y, 1.7, v, { a: 0.4 }); flame(c, -9, -8.6 + y, 1.5, 5, -1.4 - S(t * 2), ['#ff7a2a', '#ffe08a']); }
            else if (h === 'beak') { lamp(c, 4, -15.4 + y, 2, v); lamp(c, 2.4, 1 + y, 1.3, v, { a: 0.4 }); }
            else if (h === 'cowl') { lamp(c, 3.6, -13.2 + y, 1.3, v, { a: 0.8, halo: 3.4 }); lamp(c, 9.4, -13.2 + y, 1.2, v, { a: 0.8, halo: 3.4 }); }
            else { lamp(c, 4.4, -13.6 + y, 1.35, v); lamp(c, 9.6, -13.6 + y, 1.25, v); }
        },
    };
}

/** Held weapons, pointing right from the player's shoulder, with the hands that hold them. */
export function gunArt(kind, color) {
    const m = '#7a82a0', d = '#454a66', wood = '#96603c', glove = '#4a3a55';
    const P = (c, p, col, o) => part(c, p, col, { d: 1.6, hi: 0.5, ink: 0.9, ...o });
    const fist = (c, x, y) => P(c, blob(x - 2.6, y - 1.8, x + 1.4, y - 2.6, x + 2.8, y + 0.6, x, y + 2.6, x - 2.6, y + 1.6), glove, { hi: 0.3 });
    const arm = (c, x, y) => tube(c, [-6, 2, x, y], [2.4, 2], glove, { ink: 0.9 });
    const art = {
        pistol(c) { arm(c, 5, 3); P(c, shard(5, 0, 10, 0, 8.6, 7, 4.4, 7), d); P(c, blob(3, -4.4, 18, -4.6, 21, -2.4, 20, 0.6, 5, 1.4), m); P(c, box(17, -4, 5.4, 4, 1), light(m, 0.3)); ink(c, [6, -1.6, 14, -1.8], 1, d); fist(c, 6.6, 3.4); },
        shotgun(c) { arm(c, 4, 4); P(c, blob(-7, 0, 2, -3, 9, -2, 8, 3, -5, 6), wood); P(c, box(6, -4.6, 22, 3.8, 1.2), m); P(c, box(6, -0.6, 21, 3.4, 1.2), d); P(c, box(26, -5.2, 3, 8.4, 1), light(m, 0.3)); P(c, blob(12, -1, 21, -1, 20, 4, 13, 4), wood); fist(c, 4.6, 3.4); fist(c, 16, 3); },
        smg(c) { arm(c, 4, 4); P(c, box(-8, -2, 9, 3.4, 1), d); P(c, shard(8, 1, 12.6, 1, 14, 12, 9.6, 12), d); P(c, blob(-1, -4.6, 17, -4.8, 18, 2, 1, 3), m); P(c, box(17, -3, 10, 3.4, 1), d); P(c, box(4, -6.8, 8, 2.8, 1), light(m, 0.2)); ink(c, [2, -1, 14, -1], 1, color); fist(c, 5, 3.4); fist(c, 18, 2); },
        rocket(c) { arm(c, 5, 6); P(c, box(-11, -6.4, 33, 11, 3.4), '#66805a', { d: 3 }); for (const x of [-4, 13]) P(c, box(x, -7, 3.4, 12, 1), '#d8b04a'); P(c, blob(21, -8, 28, -9, 28, 7, 21, 6), d); patch(c, oval(27, -1, 1.8, 5.4), '#1a1024'); P(c, box(3, -10, 7, 4, 1.2), d); fist(c, 5, 6); },
        flame(c) { arm(c, 4, 4); P(c, oval(3, 7, 7, 4.6), color, { d: 2 }); P(c, box(-4, -4, 18, 7.6, 2.4), m); P(c, box(12, -2.6, 13, 4.6, 1.4), d); for (let i = 0; i < 3; i++) ink(c, [15 + i * 3, -2, 15 + i * 3, 1.6], 1, m); P(c, blob(24, -4, 30, -5.4, 30, 4.4, 24, 3), light(m, 0.25)); fist(c, 4, 3); },
        laser(c) { arm(c, 4, 4); P(c, blob(-6, -2, 4, -5.6, 17, -4.4, 17, 3, 3, 4.6, -5, 3), '#e8eaf8', { d: 2.4 }); P(c, box(16, -3, 9, 5, 1.6), m); for (let i = 0; i < 3; i++) P(c, box(17 + i * 3, -4.4, 1.6, 7.6, 0.8), d, { ink: 0.5 }); patch(c, box(1, -2, 11, 2.6, 1.3), color); fist(c, 5, 4); },
        staff(c) { arm(c, 3, 2); tube(c, [-10, 3, 8, 1, 22, 0], [1.5, 1.7, 1.5], '#8a6440', { ink: 0.9 }); for (const s of [-1, 1]) horn(c, 21, s * 1, 26, s * 7, 32, s * 5, 1.8, '#e8b44a', { ink: 0.8 }); P(c, oval(26.6, 0, 4.4), color, { d: 1.8, hi: 0.7 }); patch(c, oval(25.4, -1.6, 1.3), '#fff'); fist(c, 4, 2); },
    };
    return { size: 72, body: art[kind] || art.staff, glow: kind === 'laser' ? (c) => lamp(c, 27, -0.5, 1.8, color) : null };
}
