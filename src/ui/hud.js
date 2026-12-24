/** In-run overlay. Writes to the DOM only when a value actually changes. */
import { formatTime, clamp } from '../core/math.js';
import { AFFIXES } from '../data/enemies.js';
import { REACTIONS } from '../data/reactions.js';
import { h, icon, num, short } from './dom.js';
import { itemDef } from './names.js';

const MAP = 132, MAP_RANGE = 1500;
const CHAIN_SHOWN = 8, STREAK_SHOWN = 50;

export class Hud {
    constructor(root, app) {
        this.root = root; this.app = app;
        this.cache = {};
        this.fpsT = this.fpsN = this.fpsMax = 0;
        const e = this.el = {};
        root.append(
            h('div.xp', e.xp = h('i'), e.level = h('b')),
            h('div.vitals',
                h('div.hp', e.hpLag = h('i.lag'), e.hp = h('i.fill'), e.hpText = h('b')),
                e.weapons = h('div.items'), e.passives = h('div.items.small')),
            h('div.clock', e.time = h('time'), e.goal = h('span')),
            e.boss = h('div.boss', { hidden: true }, e.bossName = h('b'), e.bossTitle = h('span'), h('div', e.bossHp = h('i'))),
            h('div.tally', h('p', e.kills = h('b'), ' kills'), h('p.gold', icon('coin'), e.gold = h('b')), e.map = h('canvas', { width: MAP * 2, height: MAP * 2 })),
            e.chain = h('div.chain', { hidden: true }, e.chainN = h('b'), e.chainL = h('span', 'chain')),
            e.streak = h('div.streak', { hidden: true }, e.streakN = h('b'), ' kills untouched'),
            e.fps = h('div.fps', { hidden: true }),
            e.banner = h('div.banner', { hidden: true }),
            e.found = h('div.found', { hidden: true }),
            e.pause = h('button.pausebtn', { 'aria-label': 'Pause', onclick: () => app.pause() }, h('i'), h('i')),
        );
        this.mapC = e.map.getContext('2d');
        this.timers = { banner: 0, found: 0 };
        this.queue = []; this.met = new Set(); // affixes already explained this run
        this.mapT = 0; this.lag = 1;
    }

    show(on) { this.root.hidden = !on; }
    reset(w) {
        this.cache = {}; this.queue.length = 0; this.lag = 1; this.met = new Set();
        for (const k of ['banner', 'found', 'chain', 'streak', 'boss']) this.el[k].hidden = true;
        this.timers = { banner: 0, found: 0 };
        this.build = '';
        const first = this.app.profile.runs === 0 && w.time < 1;
        const how = { touch: 'Drag to move. Tap with a second finger to dash.', pad: 'Left stick moves, right stick aims, A dashes. Weapons fire on their own.', mouse: 'WASD to move, mouse to aim, Space to dash. Weapons fire on their own.' }[this.app.input.device];
        this.banner(w.biome.name, first ? how : w.biome.hazardDesc, 'intro', first ? 8 : 4.2);
    }
    set(key, v, fn) { if (this.cache[key] !== v) { this.cache[key] = v; fn(v); } }

    toast(text) {
        const t = h('div.toast', text);
        document.getElementById('toasts').append(t);
        setTimeout(() => t.remove(), 3600);
    }
    banner(title, sub, cls, dur) {
        const b = this.el.banner;
        b.replaceChildren(h('strong', title), sub ? h('span', sub) : '');
        b.className = 'banner ' + cls; b.hidden = false;
        b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
        this.timers.banner = dur;
    }

    on(ev) {
        if (ev.type === 'warn') this.banner(ev.a, null, 'warn', ev.c + 0.4);
        else if (ev.type === 'boss') this.banner(ev.a.name, ev.a.title, 'bossin', 3.6);
        else if (ev.type === 'bossdown') this.banner('Slain', ev.a.def.name, 'win', 2.6);
        else if (ev.type === 'discover') this.queue.push(ev.a);
        else if (ev.type === 'pickup' && LABEL[ev.a]) this.banner(LABEL[ev.a], null, 'pick', 1.3);
        else if (ev.type === 'affix' && !this.met.has(ev.a)) { this.met.add(ev.a); this.queue.push(ev.a); }
        else if (ev.type === 'revive') this.banner('Last stand', 'You get one', 'win', 2.4);
    }

    /** Real frames per second, the slowest frame in the last second, and the resolution in use. */
    frame(dt, scale) {
        const on = this.app.settings.fps, el = this.el.fps;
        if (el.hidden === on) el.hidden = !on;
        if (!on || dt > 0.5) return;
        this.fpsT += dt; this.fpsN++; this.fpsMax = Math.max(this.fpsMax, dt);
        if (this.fpsT < 1) return;
        el.textContent = `${Math.round(this.fpsN / this.fpsT)} fps, slowest ${Math.round(this.fpsMax * 1000)} ms, ${Math.round(scale * 100)}% resolution`;
        this.fpsT = this.fpsN = this.fpsMax = 0;
    }

    update(w, dt) {
        const p = w.player, e = this.el;
        this.set('xp', Math.round((p.xp / p.xpNext) * 400), (v) => { e.xp.style.transform = `scaleX(${clamp(v / 400, 0, 1)})`; });
        this.set('lv', p.level, (v) => { e.level.textContent = `Level ${v}`; });
        const f = clamp(p.hp / p.maxHp, 0, 1);
        this.lag = f > this.lag ? f : Math.max(f, this.lag - dt * 0.35);
        this.set('hp', Math.round(f * 300), () => { e.hp.style.transform = `scaleX(${f})`; e.hp.parentNode.classList.toggle('low', f < 0.35); });
        this.set('lag', Math.round(this.lag * 300), () => { e.hpLag.style.transform = `scaleX(${this.lag})`; });
        this.set('hpt', `${Math.ceil(p.hp)} / ${p.maxHp}`, (v) => { e.hpText.textContent = v; });
        this.set('time', formatTime(w.time), (v) => { e.time.textContent = v; });
        this.set('goal', w.endless ? 'Endless' : w.won ? '' : w.minutes >= 15 ? 'Kill the king' : w.time < 40 ? 'Survive to 15:00' : '', (v) => { e.goal.textContent = v; });
        this.set('kills', p.kills, (v) => { e.kills.textContent = num(v); });
        this.set('gold', Math.floor(p.gold), (v) => { e.gold.textContent = num(v); });
        const build = p.weapons.map((i) => i.id + i.level).join() + '|' + p.passives.map((i) => i.id + i.level).join();
        if (build !== this.build) {
            this.build = build;
            const cell = (it) => h('div', { title: itemDef(it.id).name, style: { '--c': itemDef(it.id).color } }, icon(it.id), h('b', it.level));
            e.weapons.replaceChildren(...p.weapons.map(cell));
            e.passives.replaceChildren(...p.passives.map(cell));
        }
        const boss = w.boss && !w.boss.dead ? w.boss : null;
        this.set('boss', boss?.def.id || '', (v) => { e.boss.hidden = !v; if (v) { e.bossName.textContent = boss.def.name; e.bossTitle.textContent = boss.def.title; } });
        if (boss) this.set('bhp', Math.round((boss.hp / boss.maxHp) * 500), (v) => { e.bossHp.style.transform = `scaleX(${v / 500})`; });

        this.set('chain', w.chain.t > 0 && w.chain.n >= CHAIN_SHOWN ? w.chain.n : 0, (n) => {
            e.chain.hidden = !n;
            if (n) { e.chainN.textContent = `×${short(n)}`; e.chain.style.setProperty('--k', Math.min(1, n / 120)); }
        });
        this.set('streak', w.streak.n >= STREAK_SHOWN ? Math.floor(w.streak.n / 10) * 10 : 0, (n) => { e.streak.hidden = !n; if (n) e.streakN.textContent = num(n); });

        if (this.timers.banner > 0 && (this.timers.banner -= dt) <= 0) e.banner.hidden = true;
        if (this.timers.found > 0) { if ((this.timers.found -= dt) <= 0) e.found.hidden = true; }
        else if (this.queue.length) this.discovery(this.queue.shift());
        if ((this.mapT -= dt) <= 0) { this.mapT = 0.1; this.minimap(w); }
    }

    discovery(id) {
        const r = REACTIONS[id] || AFFIXES[id], e = this.el.found;
        e.replaceChildren(h('small', REACTIONS[id] ? 'Reaction discovered' : 'Elite incoming'), h('strong', r.name), h('span', r.desc));
        e.style.setProperty('--c', r.color);
        e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
        this.timers.found = 4;
        this.app.audio.on({ type: 'discover' });
    }

    minimap(w) {
        const c = this.mapC, S = MAP * 2, p = w.player, k = S / 2 / MAP_RANGE;
        c.clearRect(0, 0, S, S);
        c.save();
        c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, 7); c.fillStyle = 'rgba(24,10,36,0.72)'; c.fill(); c.clip();
        c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2;
        c.strokeRect(S / 2 - w.view.hw * k, S / 2 - w.view.hh * k, w.view.hw * 2 * k, w.view.hh * 2 * k);
        const dot = (x, y, r, col) => { c.fillStyle = col; c.fillRect(S / 2 + (x - p.x) * k - r, S / 2 + (y - p.y) * k - r, r * 2, r * 2); };
        for (let i = 0; i < w.enemies.count; i++) { const e = w.enemies.items[i]; if (!e.dead) e.def.prop ? dot(e.x, e.y, 2.5, '#4dffb0') : dot(e.x, e.y, e.def.boss ? 8 : e.elite ? 5 : 1.8, e.def.boss ? '#ff3f5f' : e.elite ? '#ffb52e' : '#ff7a8a'); }
        for (let i = 0; i < w.pickups.count; i++) { const o = w.pickups.items[i]; if (o.kind !== 'coin') dot(o.x, o.y, o.kind === 'chest' ? 5 : 3.5, o.kind === 'chest' ? '#ffe27a' : '#8fe8ff'); }
        c.beginPath(); c.arc(S / 2, S / 2, 5, 0, 7); c.fillStyle = '#fff'; c.fill();
        c.restore();
    }
}
const LABEL = { magnet: 'Magnet', bomb: 'Boom', frenzy: 'Frenzy' };
