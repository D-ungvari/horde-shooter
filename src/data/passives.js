/** Passive items. `per` is added to the matching player stat for each level owned. */
export const MAX_PASSIVE_LEVEL = 5;

export const PASSIVES = {
    damage:    { name: 'Power Core',     desc: '+10% damage',                          color: '#ff6b5a', per: { might: 0.10 } },
    haste:     { name: 'Haste',          desc: '+10% fire rate for aimed weapons',     color: '#ffd23a', per: { haste: 0.10 } },
    cooldown:  { name: 'Clockwork',      desc: '-7% cooldown for automatic weapons',   color: '#9fd0ff', per: { cdr: 0.07 } },
    multishot: { name: 'Multishot',      desc: '+1 projectile at levels 1, 3 and 5, +3% damage', color: '#ff9a4a', per: { multi: 0.5, might: 0.03 } },
    piercing:  { name: 'Piercing Rounds', desc: '+1 pierce, +3% damage',               color: '#cfe3f2', per: { pierce: 1, might: 0.03 } },
    area:      { name: 'Amplifier',      desc: '+10% area of effect',                  color: '#7ff0ff', per: { area: 0.10 } },
    duration:  { name: 'Hourglass',      desc: '+12% effect and zone duration',        color: '#e8c98a', per: { duration: 0.12 } },
    precision: { name: 'Precision',      desc: '+7% chance to crit for double damage', color: '#ff5f9e', per: { crit: 0.07 } },
    catalyst:  { name: 'Catalyst',       desc: '+25% reaction damage, +8% reaction radius', color: '#ff7bf0', per: { react: 0.25, reactArea: 0.08 } },
    armor:     { name: 'Plating',        desc: '-7% damage taken',                     color: '#a9b7c9', per: { armor: 0.07 } },
    vitality:  { name: 'Vitality',       desc: '+15 max HP, +0.3 HP per second',       color: '#ff7d92', per: { hp: 15, regen: 0.3 } },
    movespeed: { name: 'Swift Boots',    desc: '+7% movement speed',                   color: '#8df2c0', per: { speed: 0.07 } },
    magnet:    { name: 'Magnetism',      desc: '+25% pickup range, +4% XP',            color: '#c9a2ff', per: { magnet: 0.25, xp: 0.04 } },
};
