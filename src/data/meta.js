/** Permanent upgrades bought with gold between runs. */
export const UPGRADES = {
    vitality:  { name: 'Vitality',   desc: '+10 max HP',            icon: 'vitality',  max: 5, cost: 60,  per: { hp: 10 } },
    power:     { name: 'Power',      desc: '+5% damage',            icon: 'damage',    max: 5, cost: 90,  per: { might: 0.05 } },
    agility:   { name: 'Agility',    desc: '+4% move speed',        icon: 'movespeed', max: 5, cost: 70,  per: { speed: 0.04 } },
    toughness: { name: 'Toughness',  desc: '-4% damage taken',      icon: 'armor',     max: 5, cost: 90,  per: { armor: 0.04 } },
    recovery:  { name: 'Recovery',   desc: '+0.15 HP per second',   icon: 'heal',      max: 4, cost: 110, per: { regen: 0.15 } },
    magnetism: { name: 'Magnetism',  desc: '+15% pickup range',     icon: 'magnet',    max: 4, cost: 50,  per: { magnet: 0.15 } },
    wisdom:    { name: 'Wisdom',     desc: '+5% XP',                icon: 'xp',        max: 5, cost: 80,  per: { xp: 0.05 } },
    greed:     { name: 'Greed',      desc: '+12% gold',             icon: 'coin',      max: 5, cost: 80,  per: { greed: 0.12 } },
    reroll:    { name: 'Second Look', desc: '+1 reroll per run',    icon: 'reroll',    max: 4, cost: 100, per: { rerolls: 1 } },
    banish:    { name: 'Refusal',    desc: '+1 banish per run',     icon: 'banish',    max: 3, cost: 120, per: { banishes: 1 } },
    revive:    { name: 'Last Stand', desc: 'Survive one lethal hit', icon: 'revive',   max: 1, cost: 700, per: { revives: 1 } },
};

export const UPGRADE_COST_SCALE = 1.6;
