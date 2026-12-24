/**
 * Weapons, their level tracks and their evolutions. Pure data.
 *
 * `kind`   aimed = follows the player's aim, scaled by Haste.
 *          auto  = targets by itself, scaled by Cooldown.
 * `role`   used by the draft to nudge builds towards variety.
 * `levels` seven upgrades (levels 2-8). Each is a set of deltas applied on top
 *          of the previous level:
 *              dmgP / cdP / areaP / speedP / durP   relative to base (0.2 = +20%)
 *              anything else numeric                added to the stat
 *              booleans                             behaviour flags
 *          Levels 4 and 7 are milestones: they change how the weapon behaves.
 */
export const MAX_WEAPON_LEVEL = 8;

export const WEAPONS = {
    pistol: {
        name: 'Pistol', role: 'single', kind: 'aimed', pattern: 'bullet', color: '#ffd95a',
        desc: 'Reliable sidearm. Fires where you aim.',
        dmg: 12, cd: 0.40, count: 1, speed: 780, r: 5, life: 0.95, pierce: 0, kb: 90,
        evolvesTo: 'railgun', needs: 'piercing',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+1 bullet', count: 1 },
            { t: 'Bullets ricochet to a second enemy', ricochet: 1 },
            { t: '+35% damage', dmgP: 0.35 },
            { t: '+1 pierce, 10% faster', pierce: 1, cdP: -0.10 },
            { t: 'Every 5th shot is a triple-damage lance', lance: 5 },
            { t: '+1 bullet, +30% damage', count: 1, dmgP: 0.30 },
        ],
    },
    shotgun: {
        name: 'Shotgun', role: 'crowd', kind: 'aimed', pattern: 'spread', color: '#ff9a4a',
        desc: 'A wall of pellets. Devastating up close.',
        dmg: 8, cd: 0.85, count: 6, speed: 720, r: 4, life: 0.42, pierce: 0, spread: 0.62, kb: 230,
        evolvesTo: 'flak', needs: 'multishot',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+1 pierce', pierce: 1 },
            { t: '+3 pellets', count: 3 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+35% damage', dmgP: 0.35 },
            { t: 'Pellets set enemies on fire', status: 'burn' },
            { t: '+3 pellets, +25% damage', count: 3, dmgP: 0.25 },
        ],
    },
    smg: {
        name: 'SMG', role: 'crowd', kind: 'aimed', pattern: 'bullet', color: '#ffe27a',
        desc: 'Rapid fire with a little spread.',
        dmg: 5.5, cd: 0.13, count: 1, speed: 740, r: 4, life: 0.75, pierce: 0, jitter: 0.13, kb: 45,
        evolvesTo: 'minigun', needs: 'haste',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '12% faster', cdP: -0.12 },
            { t: 'Every 9th bullet explodes', explosive: 9 },
            { t: '+1 pierce', pierce: 1 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: 'Bullets split in two on a kill', split: 2 },
            { t: '+1 bullet', count: 1 },
        ],
    },
    rocket: {
        name: 'Rocket Launcher', role: 'single', kind: 'aimed', pattern: 'rocket', color: '#ff6a3c',
        desc: 'Slow to reload. Parts the crowd like a sea.',
        dmg: 38, cd: 1.9, count: 1, speed: 420, r: 8, life: 1.5, pierce: 0, area: 88, kb: 520,
        evolvesTo: 'mirv', needs: 'damage',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+20% blast radius', areaP: 0.20 },
            { t: 'Blasts leave burning ground', fire: 2.2 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+1 rocket', count: 1 },
            { t: 'Blasts scatter 3 bomblets', cluster: 3 },
            { t: '+45% damage, +10% radius', dmgP: 0.45, areaP: 0.10 },
        ],
    },
    lightning: {
        name: 'Lightning', role: 'single', kind: 'auto', pattern: 'chain', color: '#8fd4ff',
        desc: 'Strikes the nearest enemy and arcs onward. Shocks.',
        dmg: 16, cd: 1.05, chains: 3, area: 165, status: 'shock',
        evolvesTo: 'thunderstorm', needs: 'area',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+2 chains', chains: 2 },
            { t: 'Hits briefly slow', slow: 0.5 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: 'Strikes a second target', count: 1 },
            { t: '+3 chains, +20% damage', chains: 3, dmgP: 0.20 },
        ],
    },
    flamethrower: {
        name: 'Flamethrower', role: 'crowd', kind: 'aimed', pattern: 'flame', color: '#ff8a2a',
        desc: 'Short cone of fire that passes through everything.',
        dmg: 3.4, cd: 0.065, count: 1, speed: 460, r: 11, life: 0.40, pierce: 4, spread: 0.26, kb: 18, status: 'burn',
        evolvesTo: 'inferno', needs: 'duration',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+20% reach', speedP: 0.20 },
            { t: 'Burning enemies take +20% damage from everything', burnAmp: 0.20 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: '+3 pierce', pierce: 3 },
            { t: 'Twin flames, wider cone', count: 1, spread: 0.12 },
            { t: '+35% damage, +15% reach', dmgP: 0.35, speedP: 0.15 },
        ],
    },
    boomerang: {
        name: 'Boomerang', role: 'ambient', kind: 'auto', pattern: 'boomerang', color: '#5fe6b8',
        desc: 'Flies out, comes back, hits both ways. Weakens.',
        dmg: 17, cd: 1.7, count: 1, speed: 520, r: 13, life: 1.7, pierce: 999, kb: 150, status: 'weak',
        evolvesTo: 'chakram', needs: 'movespeed',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '15% faster', cdP: -0.15 },
            { t: 'Grows as it returns', grow: 0.8 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: '+15% speed', speedP: 0.15 },
            { t: '+1 boomerang', count: 1 },
            { t: '+1 boomerang, +20% damage', count: 1, dmgP: 0.20 },
        ],
    },
    orbitals: {
        name: 'Orbitals', role: 'ambient', kind: 'auto', pattern: 'orbit', color: '#6fb1ff',
        desc: 'Orbs circle you and batter whatever they touch.',
        dmg: 11, cd: 0, count: 2, orbit: 78, spin: 3.1, r: 12, kb: 120, status: 'weak',
        evolvesTo: 'guardian', needs: 'armor',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '20% faster orbit', spin: 0.6 },
            { t: '+1 orb. Orbs destroy enemy shots', count: 1, block: true },
            { t: '+30% damage', dmgP: 0.30 },
            { t: '+1 orb', count: 1 },
            { t: 'Orbs surge outward in waves', surge: 0.45 },
            { t: '+1 orb, +30% damage', count: 1, dmgP: 0.30 },
        ],
    },
    poison: {
        name: 'Poison Cloud', role: 'area', kind: 'auto', pattern: 'cloud', color: '#8df25a',
        desc: 'Leaves toxic clouds in your wake.',
        dmg: 5, cd: 2.4, area: 66, dur: 4, tick: 0.5, status: 'poison',
        evolvesTo: 'plague', needs: 'catalyst',
        levels: [
            { t: '+20% radius', areaP: 0.20 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: 'Clouds slow enemies', slow: 0.6 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+30% duration', durP: 0.30 },
            { t: 'Kills inside a cloud spread it', spreadOnKill: 0.25 },
            { t: '+50% damage, +15% radius', dmgP: 0.50, areaP: 0.15 },
        ],
    },
    frostnova: {
        name: 'Frost Nova', role: 'area', kind: 'auto', pattern: 'nova', color: '#a8e4ff',
        desc: 'A periodic burst of cold. Freezes.',
        dmg: 12, cd: 3.6, area: 125, kb: 160, status: 'freeze', freeze: 1.8,
        evolvesTo: 'absolute', needs: 'cooldown',
        levels: [
            { t: '+20% radius', areaP: 0.20 },
            { t: '+35% damage', dmgP: 0.35 },
            { t: 'Frozen enemies take +25% damage from everything', freezeAmp: 0.25 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+0.6s freeze', freeze: 0.6 },
            { t: 'A second, wider pulse follows', echo: true },
            { t: '+50% damage, +15% radius', dmgP: 0.50, areaP: 0.15 },
        ],
    },
    whip: {
        name: 'Whip', role: 'crowd', kind: 'auto', pattern: 'sweep', color: '#e6b4ff',
        desc: 'Lashes the thickest part of the crowd.',
        dmg: 19, cd: 1.15, count: 1, area: 135, arc: 2.1, kb: 210,
        evolvesTo: 'scythe', needs: 'vitality',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+15% range', areaP: 0.15 },
            { t: 'Wider arc', arc: 0.8 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: 'Backhand: strikes behind you too', count: 1 },
            { t: '+40% damage, +15% range', dmgP: 0.40, areaP: 0.15 },
        ],
    },
    holywater: {
        name: 'Holy Water', role: 'area', kind: 'auto', pattern: 'targetzone', color: '#7cc8ff',
        desc: 'Consecrates the ground under the densest pack.',
        dmg: 8, cd: 2.9, count: 1, area: 72, dur: 3, tick: 0.4,
        evolvesTo: 'blessed', needs: 'duration',
        levels: [
            { t: '+30% damage', dmgP: 0.30 },
            { t: '+20% radius', areaP: 0.20 },
            { t: 'Zones slow enemies', slow: 0.55 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+1 vial', count: 1 },
            { t: 'Zones swell over their lifetime', swell: 0.5 },
            { t: '+1 vial, +30% damage', count: 1, dmgP: 0.30 },
        ],
    },
    sawblade: {
        name: 'Sawblade', role: 'crowd', kind: 'auto', pattern: 'saw', color: '#dfe6ee',
        desc: 'Ricochets from enemy to enemy.',
        dmg: 13, cd: 1.9, count: 1, speed: 520, r: 11, life: 4, bounces: 8, kb: 70,
        evolvesTo: 'eternalsaw', needs: 'piercing',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+3 bounces', bounces: 3 },
            { t: 'Speeds up and hits harder each bounce', accel: 0.06 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+4 bounces', bounces: 4 },
            { t: '+1 sawblade', count: 1 },
            { t: '+1 sawblade, +25% damage', count: 1, dmgP: 0.25 },
        ],
    },
    mines: {
        name: 'Mine Layer', role: 'area', kind: 'auto', pattern: 'mine', color: '#ffb03a',
        desc: 'Drops proximity mines as you move.',
        dmg: 34, cd: 1.7, count: 1, area: 78, max: 8, dur: 16, kb: 380,
        evolvesTo: 'carpet', needs: 'damage',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '15% faster', cdP: -0.15 },
            { t: 'Wider trigger, +4 mines', trigger: 26, max: 4 },
            { t: '+20% blast radius', areaP: 0.20 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: 'Drops mines in pairs', count: 1, max: 6 },
            { t: '+45% damage, 10% faster', dmgP: 0.45, cdP: -0.10 },
        ],
    },
    blackhole: {
        name: 'Black Hole', role: 'control', kind: 'auto', pattern: 'hole', color: '#b07bff',
        desc: 'Drags the horde into a ball, then detonates it.',
        dmg: 55, cd: 8.5, count: 1, area: 165, dur: 1.9, pull: 150, blast: 120, kb: 460,
        evolvesTo: 'singularity', needs: 'magnet',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+15% radius', areaP: 0.15 },
            { t: '+50% pull, stronger blast', pull: 75, blast: 25 },
            { t: '15% faster', cdP: -0.15 },
            { t: '+35% damage', dmgP: 0.35 },
            { t: 'Crushes everything it holds', crush: 14 },
            { t: '+1 black hole', count: 1 },
        ],
    },
    laser: {
        name: 'Laser Beam', role: 'single', kind: 'aimed', pattern: 'beam', color: '#ff5f9e',
        desc: 'Continuous beam. Damage ramps while it stays on target.',
        dmg: 5, cd: 0.1, count: 1, reach: 420, width: 7, ramp: 3,
        evolvesTo: 'deathray', needs: 'precision',
        levels: [
            { t: '+25% damage', dmgP: 0.25 },
            { t: '+15% reach', reach: 65 },
            { t: 'Wider beam that slows', width: 6, slow: 0.7 },
            { t: '+30% damage', dmgP: 0.30 },
            { t: 'Ramps to 4x', ramp: 1 },
            { t: 'Fires a second beam behind you', count: 1 },
            { t: '+50% damage, wider', dmgP: 0.50, width: 5 },
        ],
    },
};

/** Weapon at level 8 + the matching passive (any level) = evolution. */
export const EVOLUTIONS = {
    railgun: {
        name: 'Rail Gun', from: 'pistol', kind: 'aimed', pattern: 'rail', color: '#9df3ff',
        desc: 'Instantly pierces everything to the horizon and shocks it.',
        dmg: 84, cd: 0.62, count: 1, reach: 1100, width: 16, kb: 260, status: 'shock',
    },
    flak: {
        name: 'Flak Cannon', from: 'shotgun', kind: 'aimed', pattern: 'spread', color: '#ff7a4a',
        desc: 'Twelve pellets. Every one of them explodes.',
        dmg: 21, cd: 0.72, count: 12, speed: 700, r: 6, life: 0.5, pierce: 0, spread: 0.85, kb: 260, area: 46, status: 'burn',
    },
    minigun: {
        name: 'Minigun', from: 'smg', kind: 'aimed', pattern: 'bullet', color: '#ffd23a',
        desc: 'A solid stream of lead. Splits on kills.',
        dmg: 18, cd: 0.05, count: 1, speed: 900, r: 5, life: 0.8, pierce: 2, jitter: 0.06, kb: 60, split: 2, explosive: 12,
    },
    mirv: {
        name: 'MIRV', from: 'rocket', kind: 'aimed', pattern: 'rocket', color: '#ff4a26',
        desc: 'Each warhead bursts into six more.',
        dmg: 95, cd: 1.5, count: 1, speed: 440, r: 11, life: 1.5, pierce: 0, area: 140, kb: 620, fire: 3, cluster: 6,
    },
    thunderstorm: {
        name: 'Thunderstorm', from: 'lightning', kind: 'auto', pattern: 'chain', color: '#7ff0ff',
        desc: 'Four bolts at once, arcing through the whole pack.',
        dmg: 40, cd: 0.75, count: 4, chains: 7, area: 220, status: 'shock', slow: 0.5,
    },
    inferno: {
        name: 'Inferno', from: 'flamethrower', kind: 'aimed', pattern: 'flame', color: '#ff5a1a',
        desc: 'A roaring cone that leaves the ground burning.',
        dmg: 12, cd: 0.05, count: 2, speed: 620, r: 16, life: 0.46, pierce: 12, spread: 0.42, kb: 24, status: 'burn', burnAmp: 0.35, linger: 5,
    },
    chakram: {
        name: 'Chakram', from: 'boomerang', kind: 'auto', pattern: 'boomerang', color: '#3dffd2',
        desc: 'A ring of blades thrown in every direction.',
        dmg: 60, cd: 1.35, count: 6, speed: 620, r: 17, life: 1.6, pierce: 999, kb: 170, status: 'weak', grow: 0.6, radial: true,
    },
    guardian: {
        name: 'Guardian Ring', from: 'orbitals', kind: 'auto', pattern: 'orbit', color: '#5a9bff',
        desc: 'Eight orbs, plus a crushing pulse every two seconds.',
        dmg: 50, cd: 0, count: 8, orbit: 112, spin: 3.9, r: 14, kb: 190, status: 'weak', surge: 0.4, block: true, pulse: 2, pulseArea: 185, pulseDmg: 80,
    },
    plague: {
        name: 'Plague', from: 'poison', kind: 'auto', pattern: 'cloud', color: '#a6ff3a',
        desc: 'Every death inside seeds another cloud.',
        dmg: 20, cd: 1.7, area: 118, dur: 5.5, tick: 0.4, status: 'poison', slow: 0.5, spreadOnKill: 0.45,
    },
    absolute: {
        name: 'Absolute Zero', from: 'frostnova', kind: 'auto', pattern: 'nova', color: '#7fd8ff',
        desc: 'Freezes the screen and keeps it frozen.',
        dmg: 52, cd: 2.7, area: 250, kb: 190, status: 'freeze', freeze: 3, freezeAmp: 0.4, echo: true, field: 14,
    },
    scythe: {
        name: 'Death Scythe', from: 'whip', kind: 'auto', pattern: 'sweep', color: '#c45cff',
        desc: 'Full-circle reaping. Kills restore health.',
        dmg: 85, cd: 0.85, count: 1, area: 205, arc: 6.3, kb: 200, status: 'weak', leech: 0.35,
    },
    blessed: {
        name: 'Blessed Ground', from: 'holywater', kind: 'auto', pattern: 'targetzone', color: '#ffe9a0',
        desc: 'Lasting sanctuaries that burn them and heal you.',
        dmg: 17, cd: 2.4, count: 2, area: 118, dur: 7, tick: 0.35, slow: 0.45, heal: 2.5, swell: 0.3,
    },
    eternalsaw: {
        name: 'Eternal Saw', from: 'sawblade', kind: 'auto', pattern: 'saw', color: '#ffc94a',
        desc: 'Never stops bouncing. Splits every fifth hit.',
        dmg: 17, cd: 1.7, count: 2, speed: 700, r: 15, life: 4.2, bounces: 999, kb: 80, accel: 0.02, sawSplit: 5,
    },
    carpet: {
        name: 'Carpet Bomber', from: 'mines', kind: 'auto', pattern: 'mine', color: '#ff8a1a',
        desc: 'Bigger mines that set each other off.',
        dmg: 130, cd: 0.85, count: 2, area: 125, max: 26, dur: 20, kb: 460, trigger: 34, chain: true,
    },
    singularity: {
        name: 'Singularity', from: 'blackhole', kind: 'auto', pattern: 'hole', color: '#9a4dff',
        desc: 'Swallows half the screen. Collapses twice.',
        dmg: 170, cd: 5.6, count: 1, area: 290, dur: 2.2, pull: 270, blast: 230, kb: 620, crush: 36, recollapse: true,
    },
    deathray: {
        name: 'Death Ray', from: 'laser', kind: 'aimed', pattern: 'beam', color: '#ff3d7f',
        desc: 'Cuts the horde in half. Leaves the cut burning.',
        dmg: 11, cd: 0.1, count: 2, reach: 620, width: 26, ramp: 5, slow: 0.6, scorch: true,
    },
};

export const getWeaponDef = (id) => WEAPONS[id] || EVOLUTIONS[id] || null;
export const isEvolution = (id) => id in EVOLUTIONS;

const RELATIVE = { dmgP: 'dmg', cdP: 'cd', areaP: 'area', speedP: 'speed', durP: 'dur' };
const cache = new Map();

/** Resolved stats for a weapon at a level. Cached and shared: treat as read-only. */
export function getWeaponStats(id, level) {
    const key = id + level;
    let out = cache.get(key);
    if (out) return out;
    const def = getWeaponDef(id);
    if (!def) return null;
    out = { ...def, id };
    delete out.levels;
    for (const step of (def.levels || []).slice(0, level - 1)) {
        for (const k in step) {
            if (k === 't') continue;
            if (RELATIVE[k]) out[RELATIVE[k]] += def[RELATIVE[k]] * step[k];
            else if (typeof step[k] === 'number') out[k] = (out[k] || 0) + step[k];
            else out[k] = step[k];
        }
    }
    cache.set(key, out);
    return out;
}
