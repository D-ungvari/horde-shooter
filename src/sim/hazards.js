/** Biome hazards. All telegraphed, and all of them hurt the horde more than the player. */
import { TAU } from '../core/math.js';
import { emit } from './world.js';
import { telegraph, aftermath, spawnZone } from './zones.js';
import { spawnEnemy } from './enemies.js';

const EVERY = { graves: [16, 24], eruption: [10, 15], rift: [15, 21] };

function somewhere(w, min, max) {
    const a = w.rng.range(0, TAU), d = w.rng.range(min, max);
    return { x: w.player.x + w.player.vx * 0.6 + Math.cos(a) * d, y: w.player.y + w.player.vy * 0.6 + Math.sin(a) * d };
}

const hazards = {
    graves(w) {
        for (let i = 0; i < 3; i++) {
            const s = somewhere(w, i ? 90 : 0, 300);
            telegraph(w, 'circle', s.x, s.y, 72, 1.5 + i * 0.2, 7 * w.biome.scale, 'graves', {
                look: 'graves',
                after(world, x, y, r) {
                    const p = world.player;
                    if ((p.x - x) ** 2 + (p.y - y) ** 2 < r * r) p.rooted = 1.1;
                    for (const e of world.grid.query(x, y, r, [])) e.stun = Math.max(e.stun, e.def.boss ? 0.2 : 1.5);
                    const n = 2 + Math.floor(world.minutes / 4);
                    for (let k = 0; k < n; k++) spawnEnemy(world, 'shambler', x + world.rng.range(-30, 30), y + world.rng.range(-30, 30));
                },
            });
        }
    },
    eruption(w) {
        for (let i = 0; i < 4; i++) {
            const s = somewhere(w, i ? 60 : 0, 320);
            telegraph(w, 'circle', s.x, s.y, 82, 1.3 + i * 0.25, 20 * w.biome.scale, 'eruption', { look: 'eruption', hurtsHorde: true, after: aftermath.lava });
        }
    },
    rift(w) {
        const s = somewhere(w, 150, 280);
        spawnZone(w, 'rift', s.x, s.y, 210, 4.2);
        telegraph(w, 'circle', s.x, s.y, 120, 4.2, 30 * w.biome.scale, 'rift', { look: 'rift', hurtsHorde: true });
        emit(w, 'rift', s.x, s.y);
    },
};

export function updateHazards(w, dt) {
    const kind = w.biome.hazard;
    w.hazardT = (w.hazardT ?? 35) - dt;
    if (w.hazardT <= 0) {
        const [a, b] = EVERY[kind];
        w.hazardT = w.rng.range(a, b);
        if (!w.boss) hazards[kind](w);
    }
    if (kind !== 'rift') return;
    // Rifts drag everything towards their centre until they collapse.
    const p = w.player;
    for (let i = 0; i < w.zones.count; i++) {
        const z = w.zones.items[i];
        if (z.kind !== 'rift') continue;
        for (const e of w.grid.query(z.x, z.y, z.r, [])) {
            if (e.def.boss || e.def.prop) continue;
            const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1;
            e.x += (dx / d) * 120 * dt * (1 - e.kbr * 0.7); e.y += (dy / d) * 120 * dt * (1 - e.kbr * 0.7);
        }
        const dx = z.x - p.x, dy = z.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d < z.r && p.dashT <= 0) { p.x += (dx / d) * 78 * dt; p.y += (dy / d) * 78 * dt; }
    }
}
