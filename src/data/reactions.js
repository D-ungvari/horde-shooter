/** Status effects and the reactions they cause when they meet. */
export const STATUS = {
    burn:   { name: 'Burning', color: '#ff8a2a', dur: 3,   desc: 'Damage over time. Stacks three times.' },
    freeze: { name: 'Frozen',  color: '#a8e4ff', dur: 1.8, desc: 'Nearly immobile. Bosses are only slowed.' },
    poison: { name: 'Poisoned', color: '#8df25a', dur: 5,  desc: 'Damage over time. Deals 20% less damage.' },
    shock:  { name: 'Shocked', color: '#7fd0ff', dur: 5,   desc: 'The next hit is 30% stronger.' },
    weak:   { name: 'Weakened', color: '#c9a2ff', dur: 3,  desc: '25% slower and deals 15% less damage.' },
};

export const REACTIONS = {
    steam:     { name: 'Steam Explosion', a: 'freeze', b: 'burn',   color: '#f4fbff', dmg: 42, radius: 92,  desc: 'Fire meets ice. A scalding blast around the target.' },
    toxicfire: { name: 'Toxic Fire',      a: 'poison', b: 'burn',   color: '#c6e83a', dmg: 27, radius: 78,  desc: 'The gas ignites. A blast that sets neighbours alight.' },
    frostburn: { name: 'Frostburn',       a: 'freeze', b: 'poison', color: '#c06bff', dmg: 0,  radius: 0,   desc: 'All damage over time on the target is tripled.' },
    arc:       { name: 'Chain Lightning', a: 'shock',  b: 'hit',    color: '#8fd4ff', dmg: 16, radius: 150, desc: 'Hitting a shocked enemy arcs to three more.' },
    overload:  { name: 'Overload',        a: 'shock',  b: 'shock',  color: '#5a8cff', dmg: 14, radius: 115, desc: 'Shocking the shocked. Stuns everything nearby.' },
    shatter:   { name: 'Shatter',         a: 'freeze', b: 'kill',   color: '#d4f3ff', dmg: 24, radius: 76,  desc: 'A frozen enemy dies and bursts into shards. This can chain.' },
    outbreak:  { name: 'Plague Burst',    a: 'poison', b: 'kill',   color: '#8df25a', dmg: 0,  radius: 82,  desc: 'A poisoned enemy dies and infects everything nearby.' },
};

/** The reaction two different statuses cause when they meet, or null. */
export function reactionBetween(a, b) {
    for (const id in REACTIONS) {
        const r = REACTIONS[id];
        if ((r.a === a && r.b === b) || (r.a === b && r.b === a)) return id;
    }
    // Shock does not need a partner element, only something else that hits.
    return a !== b && (a === 'shock' || b === 'shock') ? 'arc' : null;
}
