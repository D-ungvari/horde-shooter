import { PASSIVES } from '../data/passives.js';
import { HEROES } from '../data/heroes.js';
import { UPGRADES } from '../data/meta.js';
import { getWeaponStats } from '../data/weapons.js';

const BASE_SPEED = 182;
const BASE_MAGNET = 95;
const BASE_HP = 100;

/** XP needed to go from `level` to the next. */
export function xpForLevel(level) {
    if (level < 20) return Math.floor(5 + level * 7);
    if (level < 40) return Math.floor(145 + (level - 20) * 20);
    return Math.floor(545 + (level - 40) * 45);
}

/**
 * Recompute every derived stat from hero + meta upgrades + passives. Called when
 * a run starts and whenever the build changes. Current HP rises with max HP.
 */
export function recalcStats(w) {
    const p = w.player;
    const m = {
        might: 0, haste: 0, cdr: 0, area: 0, duration: 0, pierce: 0, multi: 0, armor: 0, speed: 0, magnet: 0,
        hp: 0, regen: 0, crit: 0, react: 0, reactArea: 0, xp: 0, greed: 0, dashCdr: 0,
        fireproof: 0, killHeal: 0, rerolls: 0, banishes: 0, revives: 0,
    };
    const add = (src, n) => { for (const k in src) m[k] += src[k] * n; };

    add(HEROES[p.hero].mods, 1);
    for (const id in w.meta) if (UPGRADES[id]) add(UPGRADES[id].per, w.meta[id]);
    for (const it of p.passives) add(PASSIVES[it.id].per, it.level);

    p.might = 1 + m.might;
    p.haste = 1 + m.haste;
    p.cdr = Math.min(m.cdr, 0.6);
    p.area = 1 + m.area;
    p.duration = 1 + m.duration;
    p.pierce = Math.floor(m.pierce);
    p.multi = Math.ceil(m.multi);
    p.armor = Math.min(m.armor, 0.7);
    p.speed = BASE_SPEED * (1 + m.speed);
    p.magnet = BASE_MAGNET * (1 + m.magnet);
    p.regen = m.regen;
    p.crit = 0.03 + m.crit;
    p.react = 1 + m.react;
    p.reactArea = 1 + m.reactArea;
    p.xpGain = 1 + m.xp;
    p.greed = 1 + m.greed;
    p.dashCd = 2.4 * (1 - m.dashCdr);
    p.fireproof = m.fireproof > 0;
    p.killHeal = m.killHeal;
    p.baseRerolls = 1 + m.rerolls;
    p.baseBanishes = m.banishes;
    p.baseRevives = m.revives;

    const maxHp = Math.round(BASE_HP + m.hp);
    if (maxHp > p.maxHp) p.hp += maxHp - p.maxHp;
    p.maxHp = maxHp;
    p.hp = Math.min(p.hp, maxHp);

    // Vulnerability amps granted by weapon milestones apply to all damage sources.
    p.burnAmp = 0;
    p.freezeAmp = 0;
    for (const it of p.weapons) {
        const s = getWeaponStats(it.id, it.level);
        p.burnAmp = Math.max(p.burnAmp, s.burnAmp || 0);
        p.freezeAmp = Math.max(p.freezeAmp, s.freezeAmp || 0);
    }
}
