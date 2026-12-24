/**
 * Headless balance runs: `node tools/simulate.js [runs] [biome] [hero] [skill] [god] [meta]`
 * `god` 1 keeps the bot alive to see the whole curve; `meta` is the level of every shop upgrade.
 * Plays full games with the bot and prints survival, build and pacing data.
 */
import { createWorld, step, isWaiting } from '../src/sim/world.js';
import { createBot } from '../src/sim/bot.js';
import { UPGRADES } from '../src/data/meta.js';
import { formatTime } from '../src/core/math.js';

const [runs = 6, biome = 'graveyard', hero = 'gunner', skill = 1, god = 0, metaLevel = 0] = process.argv.slice(2);
const meta = Object.fromEntries(Object.entries(UPGRADES).map(([id, u]) => [id, Math.min(u.max, +metaLevel)]));
const totals = {};
for (let r = 0; r < +runs; r++) {
    const w = createWorld({ biome, hero, seed: 1000 + r, meta });
    const bot = createBot({ skill: +skill });
    const marks = [];
    let next = 2, worst = 0, sum = 0;
    const t0 = performance.now();
    while (!w.dead && !w.won && w.minutes < 22) {
        if (isWaiting(w)) bot.resolve(w);
        if (+god) w.player.hp = w.player.maxHp;
        const a = performance.now();
        step(w, bot.input(w));
        const ms = performance.now() - a;
        sum += ms; if (ms > worst) worst = ms;
        w.eventCount = 0;
        if (w.minutes >= next) { marks.push(`${next}m:L${w.player.level}/${w.enemies.count}e/${w.player.kills}k/${Math.round(w.player.hp)}hp`); next += 2; }
    }
    const p = w.player;
    for (const k in w.stats.damage) totals[k] = (totals[k] || 0) + w.stats.damage[k];
    console.log(`#${r} ${w.won ? 'WON ' : 'died'} ${formatTime(w.time)} by ${w.stats.killedBy || '-'}  L${p.level} kills ${p.kills} gold ${Math.round(p.gold)} react ${w.stats.reactions} chain ${w.chain.best}  tick avg ${(sum / w.tick).toFixed(2)}ms max ${worst.toFixed(1)}ms (${((performance.now() - t0) / 1000).toFixed(1)}s)`);
    console.log('   ', marks.join('  '));
    console.log('   ', p.weapons.map((i) => i.id + i.level).join(' '), '|', p.passives.map((i) => i.id + i.level).join(' '));
}
const all = Object.values(totals).reduce((a, b) => a + b, 0);
console.log('damage share:', Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / all * 100).toFixed(1)}%`).join('  '));
