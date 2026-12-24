/** Application shell: owns the loop, the current run and which screen is showing. */
import { createWorld, step, drainEvents, isWaiting, snapshot, restore, TICK } from './sim/world.js';
import { createBot } from './sim/bot.js';
import { BIOMES } from './data/biomes.js';
import { bakeAll } from './render/sprites.js';
import { Renderer } from './render/renderer.js';
import { Input } from './platform/input.js';
import * as store from './platform/storage.js';
import { Audio } from './audio/audio.js';
import { Hud } from './ui/hud.js';
import { Screens } from './ui/screens.js';

const MAX_CATCHUP = 5; // ticks per frame before we let the game slow down instead
const AUTOSAVE = 10;
const EASE_IN = 0.45; // seconds to ramp back to full speed after a menu

class App {
    constructor() {
        this.cv = document.getElementById('game');
        this.settings = store.loadSettings();
        this.profile = store.loadProfile();
        this.store = store;
        this.input = new Input(this.cv, this.settings);
        this.audio = new Audio(this.settings);
        this.mode = 'boot'; // boot | title | play | menu | dying
        this.acc = 0; this.last = 0; this.saveT = 0; this.endT = 0; this.ease = 0;
        this.quality = { slow: 0, lowered: false };
    }

    async boot() {
        const bar = document.querySelector('#boot i');
        const fonts = Promise.all([document.fonts.load('800 20px "Barlow Condensed"'), document.fonts.load('800 20px "Grenze Gotisch"')]).catch(() => {});
        await bakeAll((k) => { bar.style.width = `${Math.round(k * 100)}%`; });
        await Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]);
        this.renderer = new Renderer(this.cv, this.settings);
        this.hud = new Hud(document.getElementById('hud'), this);
        this.screens = new Screens(document.getElementById('screen'), this);

        addEventListener('resize', () => this.resize());
        const wake = () => { this.audio.unlock(); this.updateMusic(); };
        addEventListener('pointerdown', wake); addEventListener('keydown', wake);
        document.addEventListener('visibilitychange', () => { if (document.hidden) { this.suspend(); if (this.mode === 'play') this.pause(); } });
        addEventListener('blur', () => { if (this.mode === 'play') this.pause(); });
        addEventListener('pagehide', () => this.suspend());
        this.input.onPress = (code, e) => this.press(code, e);

        this.title();
        document.getElementById('boot').classList.add('done');
        setTimeout(() => document.getElementById('boot').remove(), 500);
        this.last = performance.now();
        requestAnimationFrame((t) => this.frame(t));
    }

    resize() {
        this.renderer.resize();
        if (this.world) this.fitView();
    }
    fitView() { this.world.view.hw = this.renderer.view.w / 2; this.world.view.hh = this.renderer.view.h / 2; }

    // ---- Runs -------------------------------------------------------------

    setWorld(w) {
        this.world = w;
        this.acc = 0;
        this.renderer.setBiome(w.biome);
        this.renderer.fx.clear();
        this.fitView();
    }

    /** The title screen is a real run played by the bot. */
    title() {
        const p = this.profile;
        this.bot = createBot({ skill: 1 });
        const w = restore({
            biome: p.biome, seed: (Math.random() * 1e9) | 0, time: 330, endless: false, won: false, found: [], best: { chain: 0, streak: 0 },
            stats: { damage: {}, taken: 0, healed: 0, reactions: 0, bosses: 0, elites: 0, killedBy: null },
            director: { bossIdx: 1, next: createWorld({}).director.save().next.map((t) => Math.max(t, 5.9)) },
            player: { hero: p.hero, hp: 100, level: 20, xp: 0, kills: 0, gold: 0, rerolls: 0, banishes: 0, revives: 0, banned: [],
                weapons: [{ id: 'shotgun', level: 6 }, { id: 'lightning', level: 6 }, { id: 'flamethrower', level: 5 }, { id: 'frostnova', level: 5 }], passives: [{ id: 'armor', level: 5 }, { id: 'vitality', level: 5 }] },
        }, {});
        this.setWorld(w);
        this.mode = 'title';
        this.hud.show(false);
        this.screens.title();
        this.updateMusic();
    }

    start(hero, biome) {
        Object.assign(this.profile, { hero, biome });
        this.bankSaved();
        store.saveProfile(this.profile);
        this.begin(createWorld({ hero, biome, seed: (Math.random() * 2 ** 31) | 0, meta: this.profile.upgrades }));
    }
    /** Starting over ends the run that was waiting, but its gold is still earned. */
    bankSaved() {
        const snap = store.loadRun();
        if (!snap) return;
        const { gold } = store.bankRun(this.profile, restore(snap, this.profile.upgrades));
        store.clearRun();
        this.hud.toast(`${gold.toLocaleString('en')} gold banked from your last run`);
    }
    resumeSaved() {
        const snap = store.loadRun();
        if (snap) this.begin(restore(snap, this.profile.upgrades));
    }
    begin(w) {
        this.setWorld(w);
        this.seen = new Set();
        this.saveT = 0; this.endT = 0; this.victoryT = w.won && !w.endless ? 0.8 : 0;
        this.input.consumeDash();
        this.hud.reset(w);
        this.play();
    }

    play() {
        this.mode = 'play';
        this.last = performance.now();
        this.ease = EASE_IN;
        this.input.consumeDash();
        this.screens.close();
        this.hud.show(true);
        this.updateMusic();
    }
    pause() { this.openMenu(() => this.screens.pause(this.world)); }
    openMenu(show) { this.mode = 'menu'; show(); this.updateMusic(); }

    suspend() {
        if (this.mode === 'dying') this.finish(); // leaving mid-death must not cost the gold
        if (this.world && (this.mode === 'play' || this.mode === 'menu') && !this.world.dead) store.saveRun(snapshot(this.world));
    }
    quitToTitle() { this.suspend(); this.title(); }

    /** End the run for good: bank it and show the summary. */
    finish() {
        const w = this.world, p = this.profile;
        for (const id of this.seen) if (!p.codex.enemies.includes(id)) p.codex.enemies.push(id);
        const result = store.bankRun(p, w);
        store.clearRun();
        this.openMenu(() => { this.hud.show(false); this.screens.summary(w, result); });
        this.mode = 'over';
    }
    continueEndless() { this.world.endless = true; this.play(); }

    // ---- Input ------------------------------------------------------------

    press(code, e) {
        if (this.mode === 'play') {
            if (code === 'Escape' || code === 'KeyP') this.pause();
            return;
        }
        this.screens.press(code, e);
    }

    // ---- Audio ------------------------------------------------------------

    updateMusic() {
        const m = this.audio.music;
        if (!m || !this.world) return;
        m.start(BIOMES[this.world.biomeId].music);
        m.setMuffled(this.mode === 'menu');
    }

    // ---- Loop -------------------------------------------------------------

    frame(now) {
        requestAnimationFrame((t) => this.frame(t));
        const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
        this.last = now;
        const pad = this.input.pollPad();
        const live = this.mode === 'play' || this.mode === 'title' || this.mode === 'dying';
        if (live) this.advance(dt, pad);
        else this.renderer.fx.shakeX = this.renderer.fx.shakeY = 0;
        const alpha = live ? Math.min(1, this.acc / TICK) : 1;
        this.renderer.draw(this.world, alpha, live ? dt : 0, { hud: this.mode !== 'title' && this.mode !== 'over' });
        if (this.mode === 'play' || this.mode === 'dying') this.hud.update(this.world, dt);
        const m = this.audio.music;
        if (m) {
            const w = this.world, t = this.mode === 'title' ? 0.16 : Math.min(1, w.enemies.count / 420 + w.minutes / 40);
            m.intensity += (t - m.intensity) * Math.min(1, dt * 0.6);
            m.boss = !!w.boss && this.mode !== 'title' && this.mode !== 'over';
            m.update();
        }
        if (this.mode === 'play') this.watchQuality(dt);
    }

    advance(dt, pad) {
        const w = this.world, fx = this.renderer.fx, bot = this.mode === 'title';
        let simDt = fx.warp(dt);
        if (!bot && this.ease > 0) { simDt *= 1 - 0.75 * (this.ease / EASE_IN); this.ease -= dt; }
        this.acc += simDt;
        let n = 0;
        while (this.acc >= TICK) {
            if (++n > MAX_CATCHUP) { this.acc = 0; break; }
            const input = bot ? this.bot.input(w) : this.input.read(w.player, (x, y) => this.renderer.toWorld(x, y), pad);
            step(w, input);
            if (!bot) this.input.consumeDash();
            this.acc -= TICK;
            drainEvents(w, (ev) => this.event(ev, bot));
            if (bot) { w.player.hp = w.player.maxHp; if (isWaiting(w)) this.bot.resolve(w); if (w.minutes > 9) { this.title(); return; } }
            else if (w.dead || (isWaiting(w) && !(this.victoryT > 0))) { this.acc = 0; break; }
        }
        fx.update(simDt || dt * 0.15);
        fx.ambient(w, this.renderer.view, simDt);
        if (bot) return;

        if (w.dead) {
            if (this.mode !== 'dying') { this.mode = 'dying'; this.endT = 1.9; fx.slowmo = 1.9; store.clearRun(); }
            else if ((this.endT -= dt) <= 0) this.finish();
            return;
        }
        if (this.victoryT > 0) {
            if ((this.victoryT -= dt) <= 0) { this.openMenu(() => this.screens.victory(w)); return; }
        } else if (w.pendingChests > 0) this.openMenu(() => this.screens.chest(w));
        else if (w.pendingLevels > 0) this.openMenu(() => this.screens.draft(w));
        if ((this.saveT += dt) > AUTOSAVE) { this.saveT = 0; store.saveRun(snapshot(w)); }
    }

    event(ev, bot) {
        this.renderer.fx.on(ev, this.world);
        if (bot) return;
        this.audio.on(ev);
        this.hud.on(ev, this.world);
        if (ev.type === 'kill') this.seen.add(ev.a.def.id);
        else if (ev.type === 'victory') this.victoryT = 3.2;
    }

    /** Drop render resolution once if the machine cannot keep up. */
    watchQuality(dt) {
        const q = this.quality;
        if (q.lowered || this.settings.quality === 'low') return;
        q.slow = Math.max(0, q.slow + (dt > 1 / 38 ? dt : -dt * 2));
        if (q.slow > 4) {
            q.lowered = true;
            this.settings.quality = this.settings.quality === 'high' ? 'medium' : 'low';
            this.renderer.resize();
            this.hud.toast('Resolution lowered to keep the game smooth');
        }
    }

    applySettings() {
        store.saveSettings(this.settings);
        this.audio.applySettings();
        this.resize();
    }
}

const app = new App();
if (new URLSearchParams(location.search).has('debug')) window.app = app; // used by the browser playtests
app.boot().catch((err) => {
    console.error(err);
    document.querySelector('#boot p').textContent = `Could not start: ${err.message}`;
});
