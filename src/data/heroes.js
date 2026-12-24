/** Playable survivors. Each starts with a different status, which seeds a different reaction build. */
export const HEROES = {
    gunner: {
        name: 'Gunner', weapon: 'pistol', cost: 0,
        desc: 'The all-rounder.', trait: '+10% fire rate, dash recharges 20% faster',
        mods: { haste: 0.10, dashCdr: 0.20 },
        look: { suit: '#3f8cff', dark: '#1d4aa8', trim: '#bfe3ff', visor: '#ffe27a', head: 'helmet' },
    },
    pyro: {
        name: 'Pyro', weapon: 'flamethrower', cost: 250,
        desc: 'Everything burns eventually.', trait: '+20% effect duration, immune to burning ground',
        mods: { duration: 0.20, fireproof: 1 },
        look: { suit: '#e0532a', dark: '#7d2413', trim: '#ffc46b', visor: '#ffef9a', head: 'mask' },
    },
    cryo: {
        name: 'Cryo', weapon: 'frostnova', cost: 400,
        desc: 'Freeze them, then break them.', trait: '+20% area, +10 max HP',
        mods: { area: 0.20, hp: 10 },
        look: { suit: '#5fc7ea', dark: '#23688f', trim: '#f0fcff', visor: '#d6f6ff', head: 'hood' },
    },
    volt: {
        name: 'Volt', weapon: 'lightning', cost: 600,
        desc: 'Fast, fragile, overcharged.', trait: '+12% speed, +10% crit chance, -20 max HP',
        mods: { speed: 0.12, crit: 0.10, hp: -20 },
        look: { suit: '#6a55e0', dark: '#30237e', trim: '#8ff3ff', visor: '#8ff3ff', head: 'spikes' },
    },
    doctor: {
        name: 'Plague Doctor', weapon: 'poison', cost: 900,
        desc: 'The cure is worse.', trait: '+40% reaction damage',
        mods: { react: 0.40 },
        look: { suit: '#3d4a45', dark: '#1c2422', trim: '#a6ff5a', visor: '#c8ff8a', head: 'beak' },
    },
    reaper: {
        name: 'Reaper', weapon: 'whip', cost: 1400,
        desc: 'Wades in and does not leave.', trait: '+15% damage, heals 1 HP every 40 kills',
        mods: { might: 0.15, killHeal: 40 },
        look: { suit: '#4a2a63', dark: '#22112f', trim: '#d59bff', visor: '#ff5f7f', head: 'cowl' },
    },
};
