/** Everything persisted in localStorage: settings, profile (gold, unlocks, codex) and the suspended run. */
import { BIOMES } from '../data/biomes.js';
import { UPGRADES, UPGRADE_COST_SCALE } from '../data/meta.js';
import { HEROES } from '../data/heroes.js';

const KEYS = { profile: 'horde2_profile', settings: 'horde2_settings', run: 'horde2_run', legacy: 'horde_shooter_meta' };

function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or quota: play on without saving */ }
}

const SETTINGS = {
    music: 0.55, sfx: 0.8, shake: 1, particles: 1, flashes: true, hitstop: true, numbers: true, fps: false,
    autoAim: false, lighting: true, quality: 'medium',
};
export const loadSettings = () => ({ ...SETTINGS, ...read(KEYS.settings) });
export const saveSettings = (s) => write(KEYS.settings, s);

const PROFILE = {
    gold: 0, upgrades: {}, biomes: ['graveyard'], heroes: ['gunner'], wins: {},
    codex: { weapons: [], reactions: [], enemies: [] },
    best: { time: 0, kills: 0, level: 0, chain: 0 }, runs: 0, hero: 'gunner', biome: 'graveyard',
};

/** Carry gold and biome unlocks over from the original version's save. */
function migrate() {
    const old = read(KEYS.legacy);
    if (!old) return {};
    return {
        gold: old.gold || 0,
        biomes: Object.keys(BIOMES).filter((b) => b === 'graveyard' || old.biomeUnlocks?.[b]),
    };
}

export function loadProfile() {
    const base = structuredClone(PROFILE);
    const saved = read(KEYS.profile);
    if (!saved) return { ...base, ...migrate() };
    return { ...base, ...saved, codex: { ...base.codex, ...saved.codex }, best: { ...base.best, ...saved.best } };
}
export const saveProfile = (p) => write(KEYS.profile, p);

export const upgradeCost = (p, id) => Math.round(UPGRADES[id].cost * Math.pow(UPGRADE_COST_SCALE, p.upgrades[id] || 0));
export function buyUpgrade(p, id) {
    const lvl = p.upgrades[id] || 0, cost = upgradeCost(p, id);
    if (lvl >= UPGRADES[id].max || p.gold < cost) return false;
    p.gold -= cost;
    p.upgrades[id] = lvl + 1;
    saveProfile(p);
    return true;
}
export function buyHero(p, id) {
    if (p.heroes.includes(id) || p.gold < HEROES[id].cost) return false;
    p.gold -= HEROES[id].cost;
    p.heroes.push(id);
    saveProfile(p);
    return true;
}

const learn = (list, items) => { for (const i of items) if (!list.includes(i)) list.push(i); };

/** Bank a finished run. Returns what the player earned. */
export function bankRun(p, w) {
    const gold = Math.round(w.player.gold + (w.player.kills * 0.005 + w.minutes * 9 + w.stats.bosses * 25) * w.player.greed + (w.won ? 250 : 0));
    p.gold += gold;
    p.runs++;
    const b = p.best;
    const record = w.time > b.time;
    b.time = Math.max(b.time, w.time);
    b.kills = Math.max(b.kills, w.player.kills);
    b.level = Math.max(b.level, w.player.level);
    b.chain = Math.max(b.chain, w.chain.best);
    if (w.won) p.wins[w.biomeId] = (p.wins[w.biomeId] || 0) + 1;
    learn(p.codex.weapons, w.player.weapons.map((i) => i.id));
    learn(p.codex.reactions, w.found);
    const unlocked = [];
    for (const id in BIOMES) {
        const u = BIOMES[id].unlock;
        if (u && !p.biomes.includes(id) && w.biomeId === u.biome && w.minutes >= u.minutes) { p.biomes.push(id); unlocked.push(id); }
    }
    saveProfile(p);
    return { gold, record, unlocked };
}

export const saveRun = (snap) => write(KEYS.run, snap);
export const loadRun = () => { const s = read(KEYS.run); return s?.v === 2 ? s : null; };
export const clearRun = () => { try { localStorage.removeItem(KEYS.run); } catch { /* nothing saved */ } };
