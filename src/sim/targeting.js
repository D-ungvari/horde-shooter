/** Target selection helpers shared by weapons, auto-aim and the bot. */
import { dist2 } from '../core/math.js';

const buf = [];

const valid = (e) => !e.dead && !e.def.prop && e.spawnT <= 0;

export function nearestEnemy(w, x, y, range, skip = null) {
    w.grid.query(x, y, range, buf);
    let best = null, bd = Infinity;
    for (const e of buf) {
        if (!valid(e) || (skip && skip.includes(e.uid))) continue;
        const d = dist2(x, y, e.x, e.y);
        if (d < bd) { bd = d; best = e; }
    }
    return best;
}

/** Centre of the densest pack in range, sampled for speed. Returns an enemy or null. */
const packBuf = [], candBuf = [];
export function densestPack(w, x, y, range, packRadius, samples = 9) {
    w.grid.query(x, y, range, candBuf);
    let best = null, bn = -1;
    if (!candBuf.length) return null;
    for (let i = 0; i < samples; i++) {
        const e = candBuf[Math.floor(w.rng.next() * candBuf.length)];
        if (!valid(e)) continue;
        const n = w.grid.query(e.x, e.y, packRadius, packBuf).length + (e.def.boss ? 12 : 0);
        if (n > bn) { bn = n; best = e; }
    }
    return best;
}

export const isTargetable = valid;
