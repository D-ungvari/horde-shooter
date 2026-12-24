/**
 * Biomes. Each has its own specialist enemy, hazard, boss order and look.
 * `ground` is a palette from low to high terrain noise, used to bake the floor.
 */
export const BIOMES = {
    graveyard: {
        name: 'The Graveyard', desc: 'Cold ground, shallow graves.',
        unlock: null, special: 'bonecaller', hazard: 'graves',
        hazardDesc: 'Graves burst open and drag at whatever stands on them.',
        bosses: ['colossus', 'queen', 'knight', 'elder'],
        scale: 1,
        ground: ['#22483f', '#2a5a46', '#336c4b', '#3f7e50', '#4f9158'],
        tuft: '#5da05c', pebble: '#7f8f88', crack: '#16302c',
        ambient: '#b9c6ee', fog: '#9fe0c8', accent: '#7dffb8', lamp: '#ffc46b',
        motes: { color: '#b8ffd8', rise: 6, drift: 14, size: 2.2, count: 36 },
        props: ['tombstone', 'cross', 'deadtree', 'lantern', 'bones', 'bush'],
        music: { root: 45, scale: [0, 2, 3, 5, 7, 8, 10], bpm: 104 },
    },
    volcano: {
        name: 'The Volcano', desc: 'The floor is considering it.',
        unlock: { biome: 'graveyard', minutes: 10 }, special: 'magmite', hazard: 'eruption',
        hazardDesc: 'Vents erupt under your feet. Lure the horde onto them.',
        bosses: ['knight', 'colossus', 'elder', 'queen'],
        scale: 1.12,
        ground: ['#3a1c2a', '#4d242e', '#602d31', '#743a34', '#894a39'],
        tuft: '#8a4a38', pebble: '#97695a', crack: '#ff7a2e',
        ambient: '#ecc0b6', fog: '#ff8a4a', accent: '#ff8a3c', lamp: '#ff7a2e',
        motes: { color: '#ffb46b', rise: 46, drift: 18, size: 2.4, count: 46 },
        props: ['rock', 'spire', 'vent', 'charred', 'bones', 'rock'],
        music: { root: 43, scale: [0, 1, 4, 5, 7, 8, 10], bpm: 116 },
    },
    void: {
        name: 'The Void', desc: 'Space is a suggestion here.',
        unlock: { biome: 'volcano', minutes: 10 }, special: 'blinker', hazard: 'rift',
        hazardDesc: 'Rifts pull everything in, then collapse.',
        bosses: ['queen', 'elder', 'colossus', 'knight'],
        scale: 1.25,
        ground: ['#1f1c4c', '#292360', '#352c76', '#43388e', '#5547a5'],
        tuft: '#6d5cc9', pebble: '#8f86d8', crack: '#7fe8ff',
        ambient: '#c6bdf6', fog: '#8a7bff', accent: '#8af0ff', lamp: '#8af0ff',
        motes: { color: '#c6b8ff', rise: 16, drift: 30, size: 2, count: 54 },
        props: ['crystal', 'monolith', 'shard', 'rune', 'crystal', 'shard'],
        music: { root: 41, scale: [0, 2, 3, 6, 7, 8, 11], bpm: 110 },
    },
};
