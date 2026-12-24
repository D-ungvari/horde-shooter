/** Display lookups shared by the screens. */
import { getWeaponDef, WEAPONS, EVOLUTIONS, isEvolution } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { REACTIONS, STATUS } from '../data/reactions.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';

export const itemDef = (id) => getWeaponDef(id) || PASSIVES[id];
const OTHER = { status: ['Burn and poison', '#ff8a2a'], bomb: ['Bombs', '#ffcf4a'], exploder: ['Exploders', '#ff4d3a'], hazard: ['Hazards', '#ff9a4a'] };
export function sourceInfo(id) {
    const d = itemDef(id) || REACTIONS[id] || STATUS[id];
    if (d) return { name: d.name, color: d.color, icon: getWeaponDef(id) ? id : null };
    const o = OTHER[id];
    return { name: o ? o[0] : id[0].toUpperCase() + id.slice(1), color: o ? o[1] : '#c9bfd8', icon: null };
}
export const killerName = (by) => ENEMIES[by]?.name || BOSSES[by]?.name || (by && typeof by === 'object' ? by.def?.name || by.name : null) || (typeof by === 'string' ? by : 'the horde');

/** What this item evolves into, or what it helps evolve given the current weapons. */
export function evolutionHints(id, player) {
    const w = WEAPONS[id];
    if (w) return [{ need: w.needs, needName: PASSIVES[w.needs].name, into: w.evolvesTo, have: !!player?.passives.some((p) => p.id === w.needs) }];
    if (!PASSIVES[id] || !player) return [];
    return player.weapons.filter((i) => WEAPONS[i.id]?.needs === id).map((i) => ({ need: i.id, needName: WEAPONS[i.id].name, into: WEAPONS[i.id].evolvesTo, have: true }));
}
export { WEAPONS, EVOLUTIONS, PASSIVES, REACTIONS, STATUS, isEvolution };
