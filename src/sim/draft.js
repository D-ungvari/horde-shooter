/** Level-up choices and chest rewards. */
import { WEAPONS, EVOLUTIONS, getWeaponDef, isEvolution, MAX_WEAPON_LEVEL } from '../data/weapons.js';
import { reactionBetween } from '../data/reactions.js';
import { PASSIVES, MAX_PASSIVE_LEVEL } from '../data/passives.js';
import { recalcStats } from './stats.js';
import { makeWeapon } from './weapons.js';
import { healPlayer } from './player.js';

export const MAX_WEAPONS = 6;
export const MAX_PASSIVES = 6;

const has = (list, id) => list.find((i) => i.id === id);

/** Every legal choice for the current build, with draft weights. */
function candidates(w) {
    const p = w.player;
    const out = [];
    const roles = new Set(p.weapons.map((i) => getWeaponDef(i.id).role || WEAPONS[EVOLUTIONS[i.id]?.from]?.role));
    const wantedPassives = new Set(p.weapons.map((i) => WEAPONS[i.id]?.needs).filter(Boolean));

    const statuses = p.weapons.map((i) => getWeaponDef(i.id).status).filter(Boolean);

    for (const it of p.weapons) {
        const def = WEAPONS[it.id];
        if (!def) continue; // already evolved
        if (it.level >= MAX_WEAPON_LEVEL) {
            if (has(p.passives, def.needs)) out.push({ type: 'evolve', id: def.evolvesTo, from: it.id, weight: 1000 });
        } else out.push({ type: 'weapon', id: it.id, level: it.level + 1, text: def.levels[it.level - 1].t, weight: 10 });
    }
    if (p.weapons.length < MAX_WEAPONS) {
        for (const id in WEAPONS) {
            if (has(p.weapons, id) || p.banned.includes(id) || has(p.weapons, WEAPONS[id].evolvesTo)) continue;
            // Early on, favour completing an arsenal; always nudge towards missing roles.
            const eager = p.weapons.length < 3 ? 6 : 3;
            // Reactions are the heart of the game, so weapons that react with the build turn up more.
            const st = WEAPONS[id].status;
            const spark = !st || st === 'weak' ? 1 : !statuses.length ? 1.6 : statuses.some((s) => reactionBetween(s, st)) ? 2.4 : 1;
            out.push({ type: 'weapon', id, level: 1, text: WEAPONS[id].desc, weight: eager * (roles.has(WEAPONS[id].role) ? 1 : 1.6) * spark });
        }
    }
    for (const id in PASSIVES) {
        const own = has(p.passives, id);
        if (own ? own.level >= MAX_PASSIVE_LEVEL : p.passives.length >= MAX_PASSIVES || p.banned.includes(id)) continue;
        out.push({ type: 'passive', id, level: (own?.level || 0) + 1, text: PASSIVES[id].desc, weight: own ? 7 : wantedPassives.has(id) ? 6 : 2.6 });
    }
    return out;
}

export function rollChoices(w, n = 4) {
    const pool = candidates(w);
    const picks = [];
    while (picks.length < n && pool.length) {
        let total = 0;
        for (const c of pool) total += c.weight;
        let roll = w.rng.next() * total, i = 0;
        while (i < pool.length - 1 && (roll -= pool[i].weight) >= 0) i++;
        picks.push(pool.splice(i, 1)[0]);
    }
    if (!picks.length) picks.push({ type: 'heal', id: 'heal', text: 'Restore 40% health' }, { type: 'gold', id: 'coin', text: '+40 gold' });
    // Evolutions always lead.
    return picks.sort((a, b) => (b.type === 'evolve') - (a.type === 'evolve'));
}

export function applyChoice(w, c) {
    const p = w.player;
    if (c.type === 'weapon') {
        const own = has(p.weapons, c.id);
        if (own) own.level++;
        else p.weapons.push(makeWeapon(c.id));
    } else if (c.type === 'passive') {
        const own = has(p.passives, c.id);
        if (own) own.level++;
        else p.passives.push({ id: c.id, level: 1 });
    } else if (c.type === 'evolve') {
        p.weapons[p.weapons.findIndex((i) => i.id === c.from)] = makeWeapon(c.id, MAX_WEAPON_LEVEL);
    } else if (c.type === 'heal') healPlayer(w, p.maxHp * 0.4);
    else if (c.type === 'gold') p.gold += 40 * p.greed;
    recalcStats(w);
}

/** Resolve one pending chest. Prefers an evolution, then levels up owned gear. */
export function openChest(w) {
    w.pendingChests--;
    const p = w.player;
    const n = w.rng.chance(0.08) ? 5 : w.rng.chance(0.25) ? 3 : 1;
    const rewards = [];
    for (let i = 0; i < n; i++) {
        const owned = candidates(w).filter((c) => c.type === 'evolve' || c.level > 1);
        if (!owned.length) break;
        const c = owned.find((o) => o.type === 'evolve') || w.rng.pick(owned);
        applyChoice(w, c);
        rewards.push(c);
    }
    const gold = Math.round((12 + w.minutes * 3) * n * p.greed);
    p.gold += gold;
    return { rewards, gold };
}

export function banish(w, id) {
    w.player.banned.push(id);
    w.player.banishes--;
}

export { isEvolution };
