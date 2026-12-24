/**
 * The run's difficulty curve. Entries interpolate: `alive` is the population the
 * director tries to maintain, `rate` the most it may spawn per second.
 * `special` in a mix resolves to the biome's specialist enemy.
 */
export const RUN_MINUTES = 15;

export const CURVE = [
    { m: 0,    alive: 9, rate: 2, mix: { shambler: 1 } },
    { m: 0.5,  alive: 34, rate: 6, mix: { shambler: 3, runner: 1 } },
    { m: 1,    alive: 75, rate: 11, mix: { shambler: 3, runner: 1.5, bat: 1 } },
    { m: 2,    alive: 130, rate: 18, mix: { shambler: 3, runner: 2, bat: 1.5, swarmer: 2 } },
    { m: 3,    alive: 165, rate: 21, mix: { shambler: 4, runner: 2, bat: 1, spitter: 0.4, brute: 0.25 } },
    { m: 4,    alive: 200, rate: 24, mix: { shambler: 4, runner: 2.5, swarmer: 3, spitter: 0.5, brute: 0.4 } },
    { m: 5,    alive: 235, rate: 28, mix: { shambler: 4, runner: 2, bat: 2, spitter: 0.5, brute: 0.5, special: 0.4 } },
    { m: 6,    alive: 270, rate: 33, mix: { runner: 4, swarmer: 4, brute: 0.6, exploder: 0.3, special: 0.4 } },
    { m: 7,    alive: 340, rate: 42, mix: { shambler: 5, bat: 3, brute: 0.8, spitter: 0.6, exploder: 0.4, special: 0.5 } },
    { m: 8,    alive: 420, rate: 48, mix: { shambler: 5, runner: 3, swarmer: 4, brute: 0.9, exploder: 0.7, special: 0.5 } },
    { m: 9,    alive: 500, rate: 64, mix: { runner: 4, bat: 4, brute: 1, spitter: 0.7, exploder: 0.6, special: 0.7 } },
    { m: 10,   alive: 590, rate: 84, mix: { shambler: 6, runner: 3, swarmer: 4, brute: 1.2, exploder: 0.8, special: 0.7, spitter: 0.8 } },
    { m: 11,   alive: 690, rate: 108, mix: { shambler: 5, runner: 4, bat: 3, brute: 1.4, spitter: 1.4, exploder: 0.9, special: 0.8 } },
    { m: 12,   alive: 790, rate: 136, mix: { shambler: 5, runner: 5, swarmer: 5, brute: 1.6, exploder: 1, special: 1, spitter: 1.2 } },
    { m: 13,   alive: 900, rate: 168, mix: { shambler: 6, runner: 4, bat: 4, brute: 2.6, spitter: 1.8, exploder: 1, special: 1 } },
    { m: 14,   alive: 1000, rate: 210, mix: { shambler: 6, runner: 5, swarmer: 5, bat: 3, brute: 3, exploder: 1.2, special: 1.2, spitter: 1.8 } },
    { m: 15,   alive: 320, rate: 55, mix: { shambler: 4, runner: 4, swarmer: 3, brute: 0.8, spitter: 0.6 } },
    { m: 17,   alive: 800, rate: 140, mix: { shambler: 4, runner: 5, bat: 3, brute: 2.5, exploder: 1.2, special: 1.5 } },
    { m: 20,   alive: 1050, rate: 200, mix: { shambler: 3, runner: 6, swarmer: 4, brute: 4, exploder: 1.5, special: 2.5 } },
];

/** Bosses arrive at these minutes; the last slot is always the Hollow King. */
export const BOSS_TIMES = [3.5, 7, 10.5, 13, 15];

/** One-off set pieces. `every` repeats until `until`. */
export const EVENTS = [
    { at: 0.75, every: 1.0,  until: 5,    kind: 'swarm' },
    { at: 5.4,  every: 0.8,  until: 14.8, kind: 'swarm' },
    { at: 1.6,  every: 1.15, until: 99,   kind: 'elite' },
    { at: 4.6,  every: 1.5,  until: 14.5, kind: 'wall' },
    { at: 6.3,  every: 2.1,  until: 14.5, kind: 'rush' },
    { at: 8.9,  every: 2.7,  until: 14.9, kind: 'ring' },
    { at: 12.1, every: 99,   until: 13,   kind: 'encircle' },
    { at: 15.8, every: 1.0,  until: 99,   kind: 'swarm' },
    { at: 16.2, every: 1.1,  until: 99,   kind: 'encircle' },
];

/** Health multiplier for regular enemies at a given minute. */
export const hpScale = (m) => 1 + 0.2 * m + 0.02 * m * m + 0.003 * m * m * m + 0.0011 * m * m * m * m + (m > 15 ? Math.pow(m - 15, 2) * 0.9 : 0);
/** Boss health also grows with time, on top of its much larger base. */
export const bossHpScale = (m) => 1 + 0.1 * m * m;
export const dmgScale = (m) => 1 + 0.05 * m + 0.004 * m * m + (m > 15 ? (m - 15) * 0.12 : 0);
export const speedScale = (m) => 1 + Math.min(m * 0.021, 0.42);
