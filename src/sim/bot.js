/**
 * A simple survivor AI. It drives the headless balance simulations and tests,
 * and plays the game behind the title screen.
 */
import { TAU, segDist2 } from '../core/math.js';
import { nearestEnemy } from './targeting.js';
import { rollChoices, applyChoice, openChest } from './draft.js';

const DIRS = 16;
const near = [];

/** `skill` 1 dodges almost perfectly. Towards 0 it reacts later, misjudges and stops dashing. */
export function createBot({ skill = 1 } = {}) {
    const period = Math.round(4 + (1 - skill) * 26), noise = (1 - skill) * 1.1;
    let tx = 0, ty = 0, last = 0, t = 0;
    const input = { mx: 0, my: 0, aim: 0, auto: true, dash: false };
    return {
        input(w) {
            const p = w.player;
            input.dash = false;
            if (t++ % period !== 0) return input;
            const look = 230;
            w.grid.query(p.x, p.y, look, near);
            // Goal: nearest worthwhile gem or pickup.
            let gx = 0, gy = 0, gd = Infinity;
            for (let i = 0; i < w.gems.count; i++) {
                const g = w.gems.items[i];
                const d = Math.hypot(g.x - p.x, g.y - p.y) / Math.sqrt(g.v);
                if (d < gd && !g.pull) { gd = d; gx = g.x - p.x; gy = g.y - p.y; }
            }
            for (let i = 0; i < w.pickups.count; i++) {
                const k = w.pickups.items[i];
                if (k.kind === 'heal' && p.hp > p.maxHp * 0.7) continue;
                const d = Math.hypot(k.x - p.x, k.y - p.y) * (k.kind === 'heal' && p.hp < p.maxHp * 0.5 ? 0.15 : 0.4);
                if (d < gd) { gd = d; gx = k.x - p.x; gy = k.y - p.y; }
            }
            const gl = Math.hypot(gx, gy) || 1;
            let best = -Infinity, bx = 0, by = 0;
            for (let i = 0; i <= DIRS; i++) {
                const a = (i / DIRS) * TAU;
                const ux = i === DIRS ? 0 : Math.cos(a), uy = i === DIRS ? 0 : Math.sin(a);
                let s = gd < 700 ? ((ux * gx + uy * gy) / gl) * 0.9 : 0;
                s += (ux * tx + uy * ty) * 0.35; // commit to a direction
                if (noise) s += w.rng.next() * noise;
                const fx = p.x + ux * 55, fy = p.y + uy * 55, fx2 = p.x + ux * 130, fy2 = p.y + uy * 130;
                for (const e of near) {
                    if (e.dead || e.def.prop) continue;
                    const d1 = Math.hypot(e.x - fx, e.y - fy) - e.r - p.r;
                    const d2 = Math.hypot(e.x - fx2, e.y - fy2) - e.r - p.r;
                    if (d1 < 75) s -= ((75 - d1) / 75) ** 2 * (e.def.boss ? 6 : e.elite ? 3 : 1.4);
                    if (e.state === 'fuse' && d1 < e.def.blast) s -= 2.5 * (1 - d1 / e.def.blast) + 0.5;
                    if (d2 < 75) s -= ((75 - d2) / 75) ** 2 * 0.6;
                }
                for (let j = 0; j < w.teles.count; j++) {
                    const c = w.teles.items[j];
                    if (c.look === 'rift' && c.dur - c.t > 1.2) continue;
                    const d = c.shape === 'circle' ? Math.hypot(fx - c.x, fy - c.y) : Math.sqrt(segDist2(fx, fy, c.x, c.y, c.x2, c.y2));
                    if (d < c.r + 24) s -= 3.5 - d / (c.r + 24);
                }
                for (let j = 0; j < w.zones.count; j++) {
                    const z = w.zones.items[j];
                    if (z.hostile && Math.hypot(fx - z.x, fy - z.y) < z.r + 14) s -= 2;
                }
                for (let j = 0; j < w.bolts.count; j++) {
                    const b = w.bolts.items[j];
                    if (segDist2(fx, fy, b.x, b.y, b.x + b.vx * 0.5, b.y + b.vy * 0.5) < 30 * 30) s -= 1.6;
                }
                if (s > best) { best = s; bx = ux; by = uy; }
            }
            tx = bx; ty = by;
            input.mx = bx; input.my = by;
            let touching = 0;
            for (const e of near) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r + 22) touching++;
            if (skill >= 0.5 && p.dashCdT <= 0 && (touching >= 3 || (best < -4 && touching)) && w.time - last > 0.3) { input.dash = true; last = w.time; }
            return input;
        },
        /** Resolve level-ups and chests the way a reasonable player would. */
        resolve(w) {
            while (w.pendingLevels > 0) {
                w.pendingLevels--;
                const c = rollChoices(w);
                applyChoice(w, pickBest(w, c));
            }
            while (w.pendingChests > 0) openChest(w);
        },
    };
}

function pickBest(w, choices) {
    const p = w.player;
    let best = choices[0], bs = -1;
    for (const c of choices) {
        let s = w.rng.next() * 2;
        if (c.type === 'evolve') s += 100;
        if (c.type === 'weapon') s += c.level > 1 ? 3 + c.level * 0.4 : p.weapons.length < 4 ? 5 : 1.5;
        if (c.type === 'passive') s += c.weight >= 6 ? 3.6 : 1.8;
        if (s > bs) { bs = s; best = c; }
    }
    return best;
}

export { nearestEnemy };
