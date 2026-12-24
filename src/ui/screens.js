/** Every menu. Each method rebuilds the #screen element; the app decides when to call them. */
import { formatTime } from '../core/math.js';
import { HEROES } from '../data/heroes.js';
import { BIOMES } from '../data/biomes.js';
import { UPGRADES } from '../data/meta.js';
import { ENEMIES, BOSSES, AFFIXES } from '../data/enemies.js';
import { MAX_WEAPON_LEVEL } from '../data/weapons.js';
import { MAX_PASSIVE_LEVEL } from '../data/passives.js';
import { rollChoices, applyChoice, openChest, banish, MAX_WEAPONS, MAX_PASSIVES } from '../sim/draft.js';
import { h, icon, heroArt, enemyArt, pips, num, short } from './dom.js';
import { itemDef, sourceInfo, killerName, evolutionHints, reactionHint, WEAPONS, EVOLUTIONS, PASSIVES, REACTIONS, STATUS } from './names.js';

const DRAFT_LOCK = 420; // ms before a level-up accepts input, so mashing dash cannot pick for you
const SKIP_GOLD = 15;

export class Screens {
    constructor(root, app) { this.root = root; this.app = app; this.back = null; this.keys = {}; }

    show(name, kids, { back = null, keys = {}, focus = true } = {}) {
        this.root.className = 'on ' + name;
        this.root.replaceChildren(...kids);
        this.root.scrollTop = 0;
        this.back = back; this.keys = keys;
        if (focus && this.app.input.device !== 'touch') (this.root.querySelector('[data-first]') || this.root.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
    }
    close() { this.root.className = ''; this.root.replaceChildren(); this.back = null; this.keys = {}; document.activeElement?.blur?.(); }

    btn(label, fn, props = {}, sel = 'button.btn') { return h(sel, { type: 'button', ...props, onclick: () => { this.app.audio.ui('move'); fn(); } }, label); }

    /** Keyboard and gamepad. `e` is null for gamepad presses, which have no native click. */
    press(code, e) {
        if (this.keys[code]) { e?.preventDefault(); this.keys[code](); return; }
        if (code === 'Escape') { if (this.back) this.back(); return; }
        if (code === 'Enter' && !e) { document.activeElement?.click?.(); return; }
        const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[code];
        if (d) this.move(...d);
    }
    move(dx, dy) {
        const all = [...this.root.querySelectorAll('button:not(:disabled)')], cur = document.activeElement;
        if (!all.includes(cur)) { all[0]?.focus(); return; }
        const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
        let best = null, bs = Infinity;
        for (const b of all) {
            if (b === cur) continue;
            const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay;
            const along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx);
            if (along < 6) continue;
            const s = along + off * 2.4;
            if (s < bs) { bs = s; best = b; }
        }
        if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); this.app.audio.ui('move'); }
    }

    header(title, back) {
        return h('header', this.btn('Back', back, {}, 'button.btn.quiet'), h('h2', title), h('p.purse', icon('coin'), h('b', num(this.app.profile.gold))));
    }

    // ---- Title ------------------------------------------------------------

    title() {
        const { app } = this, saved = app.store.loadRun(), b = app.profile.best;
        this.show('title', [h('div.titlebox',
            h('h1', 'Horde', h('br'), 'Shooter'),
            h('nav',
                saved && this.btn([`Continue`, h('small', `${HEROES[saved.player.hero].name}, ${formatTime(saved.time)}`)], () => app.resumeSaved(), { 'data-first': true }, 'button.btn.big'),
                this.btn(saved ? 'New run' : 'Play', () => this.select(), { 'data-first': !saved }, 'button.btn.big'),
                this.btn('Upgrades', () => this.shop()),
                this.btn('Codex', () => this.codex()),
                this.btn('Settings', () => this.settings(() => this.title()))),
            h('p.record', icon('coin'), h('b', num(app.profile.gold)), b.time > 0 && [' Best run ', h('b', formatTime(b.time)), ', ', h('b', num(b.kills)), ' kills'])),
        ]);
    }

    // ---- Run setup --------------------------------------------------------

    select(hero = this.app.profile.hero, biome = this.app.profile.biome, focus = null) {
        const { app } = this, p = app.profile;
        const go = (...a) => this.select(...a);
        const H = HEROES[hero], owned = p.heroes.includes(hero), open = p.biomes.includes(biome);
        const buy = () => { if (app.store.buyHero(p, hero)) { app.audio.ui('evolve'); go(hero, biome, 'start'); } else app.audio.ui('deny'); };
        this.show('select', [
            this.header('Choose a survivor', () => this.title()),
            h('div.heroes', { role: 'group' }, Object.keys(HEROES).map((id) => this.btn([heroArt(id), h('b', HEROES[id].name), !p.heroes.includes(id) && h('small', icon('coin'), num(HEROES[id].cost))],
                () => go(id, biome, 'h' + id), { 'aria-pressed': id === hero, 'data-id': 'h' + id, style: { '--c': HEROES[id].look.suit } }, p.heroes.includes(id) ? 'button.hero' : 'button.hero.locked'))),
            h('div.herodesc', icon(H.weapon), h('div', h('strong', H.desc), h('p', `Starts with ${WEAPONS[H.weapon].name}. ${H.trait}.`))),
            h('div.biomes', Object.entries(BIOMES).map(([id, B]) => {
                const ok = p.biomes.includes(id);
                return this.btn([h('i', { style: { background: `linear-gradient(160deg, ${B.ground[4]}, ${B.ground[1]})` } }, enemyArt(B.special), enemyArt(B.bosses[0])),
                    h('b', B.name), h('small', ok ? (p.wins[id] ? `${B.desc} Won ${p.wins[id]}×` : B.desc) : `Survive ${B.unlock.minutes} minutes in ${BIOMES[B.unlock.biome].name}`)],
                () => go(hero, id, 'b' + id), { 'aria-pressed': id === biome, disabled: !ok, 'data-id': 'b' + id, style: { '--c': B.accent } }, 'button.biome');
            })),
            owned ? this.btn('Begin', () => app.start(hero, biome), { 'data-id': 'start', disabled: !open }, 'button.btn.big.go')
                : this.btn([`Recruit ${H.name}`, h('small', icon('coin'), num(H.cost))], buy, { 'data-id': 'start', disabled: p.gold < H.cost }, 'button.btn.big.go'),
        ], { back: () => this.title() });
        this.root.querySelector(`[data-id="${focus || 'start'}"]`)?.focus({ preventScroll: true });
    }

    // ---- Shop -------------------------------------------------------------

    shop(focus) {
        const { app } = this, p = app.profile;
        this.show('shop', [
            this.header('Upgrades', () => this.title()),
            h('div.grid', Object.entries(UPGRADES).map(([id, U]) => {
                const lvl = p.upgrades[id] || 0, cost = app.store.upgradeCost(p, id), full = lvl >= U.max;
                return this.btn([icon(U.icon), h('div', h('b', U.name), h('span', U.desc), pips(lvl, U.max)), h('em', full ? 'Max' : [icon('coin'), num(cost)])],
                    () => { app.audio.ui(app.store.buyUpgrade(p, id) ? 'pick' : 'deny'); this.shop(id); },
                    { 'data-id': id, 'aria-disabled': full || p.gold < cost }, 'button.row');
            })),
            h('p.note', 'Upgrades are permanent. Gold is earned every run, win or lose.'),
        ], { back: () => this.title() });
        if (focus) this.root.querySelector(`[data-id="${focus}"]`)?.focus({ preventScroll: true });
    }

    // ---- Codex ------------------------------------------------------------

    codex(tab = 'reactions', focus = false) {
        const c = this.app.profile.codex;
        const tabs = { reactions: 'Reactions', weapons: 'Weapons', bestiary: 'Bestiary' };
        const unknown = (hint) => h('div.entry.unknown', icon('lock'), h('div', h('b', 'Undiscovered'), h('p', hint)));
        const names = { ...Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, v.name])), hit: 'any hit', kill: 'death' };
        const body = {
            reactions: () => [
                h('div.statuses', Object.values(STATUS).map((s) => h('p', { style: { '--c': s.color } }, h('b', s.name), ' ', s.desc))),
                h('div.grid', Object.entries(REACTIONS).map(([id, r]) => {
                    const mix = `${names[r.a]} + ${names[r.b]}`;
                    return c.reactions.includes(id) ? h('div.entry', { style: { '--c': r.color } }, h('i.orb'), h('div', h('b', r.name), h('em', mix), h('p', r.desc))) : unknown(mix);
                }))],
            weapons: () => h('div.grid', Object.entries(WEAPONS).map(([id, w]) => {
                const known = c.weapons.includes(id) || c.weapons.includes(w.evolvesTo), evo = EVOLUTIONS[w.evolvesTo], evoKnown = c.weapons.includes(w.evolvesTo);
                return h('div.entry.wide', { style: { '--c': w.color } }, icon(id, known ? '' : 'dim'), h('div', h('b', w.name), h('p', w.desc), h('p.evo', icon(w.needs), `With ${PASSIVES[w.needs].name}: `, h('b', evoKnown ? evo.name : 'unknown'), evoKnown && icon(w.evolvesTo))));
            })),
            bestiary: () => [h('div.statuses', Object.values(AFFIXES).map((a) => h('p', { style: { '--c': a.color } }, h('b', `${a.name} elite`), ' ', a.desc))), h('div.grid', [...Object.values(ENEMIES).filter((e) => !e.prop), ...Object.values(BOSSES)].map((e) => c.enemies.includes(e.id)
                ? h('div.entry.beast', { style: { '--c': e.color } }, enemyArt(e.id), h('div', h('b', e.name), h('p', e.desc || e.title))) : unknown(e.boss ? 'A boss you have not killed yet' : 'Kill one to learn about it')))],
        }[tab]();
        this.show('codex', [
            this.header('Codex', () => this.title()),
            h('div.tabs', Object.entries(tabs).map(([id, t]) => this.btn(t, () => this.codex(id, true), { 'aria-pressed': id === tab, 'data-first': focus && id === tab }, 'button.tab'))),
            body,
        ].flat(), { back: () => this.title() });
    }

    // ---- Settings ---------------------------------------------------------

    settings(back, focus) {
        const { app } = this, s = app.settings;
        const set = (k, v, id) => { s[k] = v; app.applySettings(); app.audio.ui('move'); this.settings(back, id); };
        const range = (k, label, max = 1) => h('div.setting', h('span', label),
            h('button.step', { type: 'button', 'aria-label': `${label} down`, 'data-id': k + '-', onclick: () => set(k, Math.max(0, +(s[k] - 0.1).toFixed(2)), k + '-') }, '−'),
            h('div.meter', h('i', { style: { width: `${(s[k] / max) * 100}%` } }), h('b', `${Math.round(s[k] * 100)}%`)),
            h('button.step', { type: 'button', 'aria-label': `${label} up`, 'data-id': k + '+', onclick: () => set(k, Math.min(max, +(s[k] + 0.1).toFixed(2)), k + '+') }, '+'));
        const toggle = (k, label, hint) => h('button.setting.toggle', { type: 'button', role: 'switch', 'aria-checked': String(!!s[k]), 'data-id': k, onclick: () => set(k, !s[k], k) }, h('span', label, hint && h('small', hint)), h('i'));
        const Q = ['low', 'medium', 'high'];
        this.show('settings', [
            h('header', this.btn('Back', back, {}, 'button.btn.quiet'), h('h2', 'Settings')),
            h('div.columns',
                h('section', h('h3', 'Sound'), range('music', 'Music'), range('sfx', 'Effects'),
                    h('h3', 'Controls'), toggle('autoAim', 'Aim automatically', 'Always on for touch'),
                    h('dl', [['Move', 'WASD or arrows, left stick, drag'], ['Aim', 'Mouse, right stick'], ['Dash', 'Space, Shift, right click, second finger'], ['Pause', 'Escape or P']].map(([a, b]) => [h('dt', a), h('dd', b)]))),
                h('section', h('h3', 'Comfort'), range('shake', 'Screen shake'), range('particles', 'Particles'), toggle('flashes', 'Screen flashes'), toggle('hitstop', 'Freeze frames'), toggle('numbers', 'Damage numbers'),
                    h('h3', 'Performance'), toggle('lighting', 'Dynamic lighting'), toggle('fps', 'Show frame rate'),
                    h('div.setting', h('span', 'Resolution'), h('div.seg', Q.map((q) => h('button.tab', { type: 'button', 'aria-pressed': s.quality === q, 'data-id': q, onclick: () => set('quality', q, q) }, q[0].toUpperCase() + q.slice(1))))))),
        ], { back });
        if (focus) this.root.querySelector(`[data-id="${focus}"]`)?.focus({ preventScroll: true });
    }

    // ---- Level-up ---------------------------------------------------------

    draft(w, choices = rollChoices(w), banishing = false, fresh = true) {
        const { app } = this, p = w.player;
        if (fresh) this.lockUntil = performance.now() + DRAFT_LOCK;
        const locked = () => performance.now() < this.lockUntil;
        const done = () => { w.pendingLevels--; if (w.pendingLevels > 0) this.draft(w); else app.play(); };
        const canBanish = (c) => (c.type === 'weapon' || c.type === 'passive') && c.level === 1;
        const pick = (i) => {
            const c = choices[i];
            if (!c || locked()) return;
            if (banishing) {
                if (!canBanish(c)) { app.audio.ui('deny'); return; }
                banish(w, c.id); app.audio.ui('pick');
                this.draft(w, rollChoices(w)); return;
            }
            applyChoice(w, c);
            app.audio.ui(c.type === 'evolve' ? 'evolve' : 'pick');
            done();
        };
        const reroll = () => { if (p.rerolls > 0 && !locked()) { p.rerolls--; app.audio.ui('pick'); this.draft(w); } };
        const toggleBanish = () => { if (p.banishes > 0) this.draft(w, choices, !banishing, false); };
        const skip = () => { if (!locked()) { p.gold += SKIP_GOLD * p.greed; done(); } };
        this.show(banishing ? 'draft banishing' : 'draft', [
            h('h2', banishing ? 'Banish one for the rest of the run' : `Level ${p.level - w.pendingLevels + 1}`),
            h('div.cards', choices.map((c, i) => this.card(c, i, p, () => pick(i), banishing && !canBanish(c)))),
            h('footer',
                this.btn([icon('reroll'), `Reroll (${p.rerolls})`], reroll, { disabled: !p.rerolls }, 'button.btn.quiet'),
                (p.banishes > 0 || banishing) && this.btn([icon('banish'), banishing ? 'Cancel' : `Banish (${p.banishes})`], toggleBanish, {}, 'button.btn.quiet'),
                this.btn([icon('coin'), `Skip for ${Math.round(SKIP_GOLD * p.greed)}`], skip, {}, 'button.btn.quiet')),
            this.loadout(p),
        ], { keys: { Digit1: () => pick(0), Digit2: () => pick(1), Digit3: () => pick(2), Digit4: () => pick(3), KeyR: reroll, KeyB: toggleBanish } });
    }

    card(c, i, player, onclick, disabled = false) {
        const d = itemDef(c.id), evo = c.type === 'evolve';
        const kind = evo ? 'Evolution' : c.type === 'weapon' ? (d.kind === 'aimed' ? 'Aimed weapon' : 'Automatic weapon') : c.type === 'passive' ? 'Passive' : 'Supplies';
        const max = c.type === 'weapon' ? MAX_WEAPON_LEVEL : MAX_PASSIVE_LEVEL;
        const mile = c.type === 'weapon' && (c.level === 4 || c.level === 7);
        const hints = evo ? [] : evolutionHints(c.id, player);
        return h(`button.card${evo ? '.evolve' : mile ? '.mile' : ''}`, { type: 'button', onclick, disabled, style: { '--c': d?.color || '#ffd76a', '--i': i } },
            h('small', kind), icon(c.id),
            h('b', d?.name || (c.id === 'heal' ? 'Field rations' : 'Loose change')),
            c.level === 1 ? h('em', 'New') : c.level ? pips(c.level, max) : evo ? h('em', `Replaces ${WEAPONS[c.from].name}`) : null,
            h('p', evo ? d.desc : c.text),
            c.type === 'weapon' && c.level === 1 && this.reactLine(c.id, player),
            hints.map((x) => h(x.have ? 'span.hint.have' : 'span.hint', icon(x.need), x.have ? `Evolves with your ${x.needName}` : `Evolves with ${x.needName}`)),
            h('kbd', i + 1));
    }

    reactLine(id, player) {
        const r = reactionHint(id, player);
        if (!r) return null;
        const w = this.app.world, known = w.found.has(r.reaction) || this.app.profile.codex.reactions.includes(r.reaction);
        return h('span.hint.react', { style: { '--c': REACTIONS[r.reaction].color } }, icon(r.id), `Reacts with your ${r.name}${known ? `: ${REACTIONS[r.reaction].name}` : ''}`);
    }

    loadout(p) {
        const cells = (list, n) => Array.from({ length: n }, (_, i) => { const it = list[i]; return it ? h('div', { title: itemDef(it.id).name, style: { '--c': itemDef(it.id).color } }, icon(it.id), h('b', it.level)) : h('div.empty'); });
        return h('div.loadout', h('div.items', cells(p.weapons, MAX_WEAPONS)), h('div.items', cells(p.passives, MAX_PASSIVES)));
    }

    // ---- Chest ------------------------------------------------------------

    chest(w) {
        const { app } = this, { rewards, gold } = openChest(w);
        app.audio.ui('chest');
        if (rewards.some((r) => r.type === 'evolve')) setTimeout(() => app.audio.ui('evolve'), 450);
        this.lockUntil = performance.now() + 600;
        const done = () => { if (performance.now() < this.lockUntil) return; if (w.pendingChests > 0) this.chest(w); else app.play(); };
        this.show('chest', [
            h('div.rays'), icon('chest', 'lid'),
            h('div.cards', rewards.map((c, i) => { const el = this.card(c, i, null, () => {}); el.tabIndex = -1; el.disabled = true; return el; })),
            h('p.purse', icon('coin'), h('b', `+${num(gold)}`)),
            this.btn('Take it', done, { 'data-first': true }, 'button.btn.big'),
        ], { back: done });
    }

    // ---- Pause ------------------------------------------------------------

    pause(w) {
        const { app } = this, p = w.player, resume = () => app.play();
        const row = (it) => {
            const d = itemDef(it.id), W = WEAPONS[it.id];
            return h('div.owned', { style: { '--c': d.color } }, icon(it.id), h('div', h('b', d.name), EVOLUTIONS[it.id] ? h('em', 'Evolved') : pips(it.level, W ? MAX_WEAPON_LEVEL : MAX_PASSIVE_LEVEL),
                W && h('small', it.level < MAX_WEAPON_LEVEL ? `Next: ${W.levels[it.level - 1].t}` : 'Ready to evolve', `. Pairs with ${PASSIVES[W.needs].name}`)));
        };
        const pc = (v) => `${Math.round(v * 100)}%`;
        const stats = [['Damage', pc(p.might)], ['Fire rate', pc(p.haste)], ['Cooldowns', `-${pc(p.cdr)}`], ['Area', pc(p.area)], ['Crit', pc(p.crit)], ['Armour', pc(p.armor)], ['Reactions', pc(p.react)], ['Speed', pc(p.speed / 182)], ['Regen', `${p.regen.toFixed(1)}/s`]];
        this.show('pause', [
            h('div.side', h('h2', 'Paused'),
                h('nav', this.btn('Resume', resume, { 'data-first': true }, 'button.btn.big'), this.btn('Settings', () => this.settings(() => this.pause(w))),
                    this.btn('Save and quit', () => app.quitToTitle()), this.btn('End run', () => this.confirmEnd(w), {}, 'button.btn.quiet')),
                h('dl.stats', stats.map(([a, b]) => [h('dt', a), h('dd', b)]))),
            h('div.build', h('section', h('h3', 'Weapons'), p.weapons.map(row)), h('section', h('h3', 'Passives'), p.passives.length ? p.passives.map(row) : h('p.note', 'None yet'),
                h('h3', 'Reactions this run'), h('p.found-list', Object.entries(REACTIONS).map(([id, r]) => h(w.found.has(id) ? 'span.on' : 'span', { style: { '--c': r.color } }, w.found.has(id) ? r.name : '?'))))),
        ], { back: resume, keys: { KeyP: resume } });
    }
    confirmEnd(w) {
        this.show('confirm', [h('h2', 'End this run?'), h('p', 'You keep the gold and the discoveries.'), h('nav', this.btn('Keep fighting', () => this.app.play(), { 'data-first': true }, 'button.btn.big'), this.btn('End run', () => this.app.finish()))], { back: () => this.pause(w) });
    }

    // ---- Endings ----------------------------------------------------------

    victory(w) {
        this.show('confirm victory', [enemyArt('king'), h('h2', 'The king is dead'), h('p', `${formatTime(w.time)}, ${num(w.player.kills)} kills. Something is still moving out there.`),
            h('nav', this.btn('Claim victory', () => this.app.finish(), { 'data-first': true }, 'button.btn.big'), this.btn('Keep going', () => this.app.continueEndless()))]);
    }

    summary(w, r) {
        const { app } = this, p = w.player, dmg = Object.entries(w.stats.damage).sort((a, b) => b[1] - a[1]);
        const total = dmg.reduce((s, d) => s + d[1], 0) || 1, top = dmg.slice(0, 8), max = top[0]?.[1] || 1;
        const facts = [['Time', formatTime(w.time)], ['Kills', num(p.kills)], ['Level', p.level], ['Bosses', w.stats.bosses], ['Longest chain', num(w.chain.best)], ['Kills untouched', num(w.streak.best)]];
        this.show(w.won ? 'summary won' : 'summary', [
            h('h2', w.won ? 'Victory' : w.dead ? 'You died' : 'Run ended'),
            h('p.cause', w.won ? `${HEROES[p.hero].name} outlasted ${w.biome.name}` : w.dead ? `Killed by ${killerName(w.stats.killedBy)}` : 'You walked away', r.record && h('b', ' New best time')),
            h('div.facts', facts.map(([a, b]) => h('div', h('b', b), h('span', a)))),
            h('div.breakdown', h('h3', 'Damage'), top.map(([id, v]) => { const s = sourceInfo(id); return h('div', { style: { '--c': s.color } }, s.icon ? icon(s.icon) : h('i.orb'), h('span', s.name), h('div', h('i', { style: { width: `${(v / max) * 100}%` } })), h('b', short(v)), h('em', `${Math.round((v / total) * 100)}%`)); })),
            r.unlocked.map((id) => h('p.unlock', `${BIOMES[id].name} unlocked`)),
            h('p.purse.gain', icon('coin'), h('b', `+${num(r.gold)}`), h('span', `${num(app.profile.gold)} total`)),
            h('nav', this.btn('Again', () => app.start(p.hero, w.biomeId), { 'data-first': true }, 'button.btn.big'), this.btn('Upgrades', () => { app.title(); this.shop(); }), this.btn('Title', () => app.title())),
        ], { back: () => app.title() });
    }
}
