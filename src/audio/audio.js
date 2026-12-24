/** Procedural sound: every effect and note is synthesised with Web Audio. */
import { Music } from './music.js';

export class Audio {
    constructor(settings) {
        this.settings = settings;
        this.ctx = null;
        this.last = {};
    }

    /** Must be called from a user gesture the first time. */
    unlock() {
        if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const c = this.ctx = new AC();
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -16; comp.ratio.value = 6; comp.release.value = 0.18;
        comp.connect(c.destination);
        this.sfx = c.createGain(); this.sfx.connect(comp);
        this.bus = c.createGain(); this.bus.connect(comp);
        const n = c.sampleRate, buf = c.createBuffer(1, n, n), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
        this.music = new Music(this);
        this.applySettings();
    }

    applySettings() {
        if (!this.ctx) return;
        this.sfx.gain.value = this.settings.sfx * 0.75;
        this.bus.gain.value = this.settings.music * 0.9;
    }

    /** Rate limit per sound so a thousand kills do not become white noise. */
    ok(id, gap) {
        const t = this.ctx.currentTime;
        if (t - (this.last[id] || -1) < gap) return false;
        this.last[id] = t;
        return true;
    }

    tone(f0, f1, dur, vol, type = 'sine', delay = 0, out = this.sfx) {
        const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(out);
        o.start(t); o.stop(t + dur + 0.02);
    }

    noise(dur, vol, freq, q = 0.8, type = 'bandpass', f1 = freq, delay = 0, out = this.sfx) {
        const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = this.noiseBuf; s.loop = true;
        f.type = type; f.Q.value = q;
        f.frequency.setValueAtTime(freq, t);
        if (f1 !== freq) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        s.connect(f).connect(g).connect(out);
        s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
    }

    on(ev) {
        if (!this.ctx || this.settings.sfx <= 0) return;
        const f = SOUNDS[ev.type];
        if (f) f(this, ev);
    }
    ui(kind) {
        if (!this.ctx || this.settings.sfx <= 0) return;
        if (kind === 'move') this.tone(620, 660, 0.05, 0.07, 'triangle');
        else if (kind === 'pick') { this.tone(520, 520, 0.09, 0.14, 'triangle'); this.tone(780, 780, 0.16, 0.14, 'triangle', 0.06); }
        else if (kind === 'evolve') { [392, 523, 659, 784, 1046].forEach((n, i) => { this.tone(n, n, 0.5, 0.13, 'triangle', i * 0.08); this.tone(n / 2, n / 2, 0.5, 0.06, 'sawtooth', i * 0.08); }); this.noise(0.9, 0.09, 3000, 0.5, 'highpass'); }
        else if (kind === 'deny') this.tone(180, 130, 0.14, 0.14, 'square');
        else if (kind === 'chest') [523, 659, 784, 1046, 1318].forEach((n, i) => this.tone(n, n, 0.3, 0.11, 'square', i * 0.07));
    }
}

const rnd = (a, b) => a + Math.random() * (b - a);
const SHOOT = {
    pistol: (a) => { a.noise(0.09, 0.26, 1800, 0.6, 'bandpass', 500); a.tone(320, 90, 0.08, 0.2, 'square'); },
    shotgun: (a) => { a.noise(0.24, 0.5, 1300, 0.4, 'lowpass', 220); a.tone(150, 45, 0.18, 0.34, 'triangle'); },
    smg: (a) => { a.noise(0.05, 0.16, 2400, 0.8, 'bandpass', 900); a.tone(260, 110, 0.04, 0.09, 'square'); },
    rocket: (a) => { a.noise(0.42, 0.3, 500, 0.7, 'bandpass', 1700); a.tone(110, 60, 0.3, 0.24, 'sawtooth'); },
    lightning: (a) => { a.noise(0.13, 0.24, 4200, 1.5, 'bandpass', 1500); a.tone(1500, 180, 0.12, 0.12, 'sawtooth'); },
    flamethrower: (a) => a.noise(0.2, 0.1, 700, 0.5, 'bandpass', 420),
    boomerang: (a) => { a.tone(300, 620, 0.16, 0.09, 'triangle'); a.noise(0.15, 0.09, 900, 1, 'bandpass', 1900); },
    poison: (a) => { a.tone(170, 90, 0.26, 0.13, 'sine'); a.noise(0.3, 0.08, 500, 1.2); },
    holywater: (a) => { a.tone(880, 1320, 0.2, 0.07); a.noise(0.12, 0.11, 3600, 1); },
    sawblade: (a) => a.tone(900, 1500, 0.18, 0.045, 'sawtooth'),
    mines: (a) => a.tone(720, 720, 0.05, 0.09, 'square'),
    blackhole: (a) => { a.tone(46, 150, 1.9, 0.38, 'sine'); a.noise(1.7, 0.09, 160, 1.2, 'bandpass', 900); },
    laser: (a) => a.tone(rnd(196, 204), 200, 0.24, 0.045, 'sawtooth'),
};
const ALIAS = { railgun: 'lightning', flak: 'shotgun', minigun: 'smg', mirv: 'rocket', thunderstorm: 'lightning', inferno: 'flamethrower', chakram: 'boomerang', plague: 'poison', blessed: 'holywater', eternalsaw: 'sawblade', carpet: 'mines', singularity: 'blackhole', deathray: 'laser' };
const GAP = { smg: 0.055, flamethrower: 0.12, laser: 0.18, poison: 0.3 };

const SOUNDS = {
    shoot(a, e) { const id = ALIAS[e.a] || e.a; if (SHOOT[id] && a.ok('s' + id, GAP[id] || 0.05)) SHOOT[id](a); },
    hit(a, e) { if (a.ok('hit', 0.045)) a.noise(0.035, e.b ? 0.18 : 0.09, e.b ? 3400 : rnd(1500, 2300), 1.3); },
    kill(a, e) {
        if (e.a.def.boss) return;
        if (!a.ok('kill', 0.04)) return;
        const p = rnd(0.85, 1.2);
        a.tone(230 * p, 60, 0.11, 0.15, 'triangle'); a.noise(0.08, 0.11, 700 * p, 0.8, 'lowpass', 200);
        if (e.a.elite) { a.tone(130, 40, 0.5, 0.36); a.noise(0.4, 0.26, 600, 0.6, 'lowpass', 90); }
    },
    bossdown(a) { a.tone(90, 26, 1.6, 0.6); a.noise(1.4, 0.42, 900, 0.4, 'lowpass', 60); [392, 494, 587, 784].forEach((n, i) => a.tone(n, n, 0.9, 0.11, 'triangle', 0.5 + i * 0.13)); },
    boom(a, e) { if (!a.ok('boom', 0.06)) return; const s = e.b === 'small' ? 0.4 : 1; a.tone(140, 34, 0.32 * s + 0.08, 0.42 * s); a.noise(0.35 * s + 0.05, 0.38 * s, 900, 0.5, 'lowpass', 90); },
    impact(a) { if (a.ok('imp', 0.07)) { a.tone(110, 30, 0.38, 0.42); a.noise(0.28, 0.3, 600, 0.5, 'lowpass', 80); } },
    collapse(a) { a.tone(220, 24, 0.7, 0.52); a.noise(0.6, 0.38, 1500, 0.4, 'lowpass', 60); },
    nuke(a) { a.tone(170, 22, 1.2, 0.62); a.noise(1, 0.46, 2400, 0.4, 'lowpass', 60); },
    nova(a) { if (a.ok('nova', 0.1)) { a.noise(0.42, 0.17, 5200, 0.8, 'bandpass', 1200); a.tone(1250, 480, 0.36, 0.09, 'triangle'); } },
    slash(a) { if (a.ok('slash', 0.05)) a.noise(0.14, 0.24, 700, 1.4, 'bandpass', 2700); },
    react(a, e) {
        if (!a.ok('re' + e.a, 0.07)) return;
        const up = 1 + Math.min(e.c, 24) * 0.028; // cascades climb in pitch
        if (e.a === 'shatter') { [2100, 2750, 3300].forEach((n, i) => a.tone(n * up * 0.8, n * 0.6, 0.12, 0.045, 'triangle', i * 0.015)); a.noise(0.1, 0.09, 5200, 2); }
        else if (e.a === 'steam') { a.noise(0.4, 0.18, 4200, 0.5, 'highpass', 1500); a.tone(300, 90, 0.2, 0.18); }
        else if (e.a === 'arc') a.tone(1100 * up, 280, 0.08, 0.07, 'sawtooth');
        else if (e.a === 'overload') { a.tone(80, 340 * up, 0.14, 0.14, 'square'); }
        else { a.tone(260 * up, 520 * up, 0.12, 0.09, 'triangle'); a.noise(0.14, 0.09, 900, 1); }
    },
    discover(a) { [660, 880, 1174, 1568].forEach((n, i) => a.tone(n, n, 0.34, 0.1, 'triangle', i * 0.07)); },
    hurt(a) { a.tone(210, 70, 0.22, 0.38, 'sawtooth'); a.noise(0.13, 0.26, 900, 0.6); },
    heal(a) { [523, 784].forEach((n, i) => a.tone(n, n, 0.2, 0.1, 'sine', i * 0.07)); },
    dash(a) { a.noise(0.2, 0.2, 900, 0.8, 'bandpass', 3200); },
    dashready(a) { a.tone(980, 1180, 0.06, 0.05, 'triangle'); },
    gem(a) { if (a.ok('gem', 0.035)) { a.gemN = a.ctx.currentTime - (a.gemT || 0) < 0.4 ? Math.min((a.gemN || 0) + 1, 14) : 0; a.gemT = a.ctx.currentTime; const f = 880 * Math.pow(2, a.gemN / 12); a.tone(f, f * 1.01, 0.07, 0.05, 'triangle'); } },
    level(a) { [523, 659, 784, 1046].forEach((n, i) => a.tone(n, n, 0.26, 0.13, 'triangle', i * 0.06)); },
    pickup(a, e) { if (e.a === 'coin') { if (a.ok('coin', 0.04)) { a.tone(1318, 1318, 0.05, 0.07, 'square'); a.tone(1760, 1760, 0.12, 0.07, 'square', 0.05); } } else a.ui('pick'); },
    warn(a) { a.tone(110, 520, 0.75, 0.17, 'sawtooth'); a.tone(112, 528, 0.75, 0.14, 'sawtooth', 0.02); },
    boss(a) { for (let i = 0; i < 3; i++) { a.tone(98, 92, 0.42, 0.3, 'sawtooth', i * 0.55); a.tone(147, 138, 0.42, 0.18, 'sawtooth', i * 0.55); } },
    phase(a) { [200, 150, 100].forEach((n) => a.tone(n, n * 0.7, 0.8, 0.22, 'sawtooth')); },
    spit(a) { if (a.ok('spit', 0.1)) a.tone(420, 170, 0.12, 0.09, 'square'); },
    fuse(a) { if (a.ok('fuse', 0.12)) a.tone(900, 1700, 0.3, 0.045, 'square'); },
    summon(a) { a.tone(130, 390, 0.4, 0.14, 'triangle'); },
    blink(a) { if (a.ok('blink', 0.1)) a.tone(1400, 380, 0.12, 0.05); },
    smash(a) { a.noise(0.14, 0.24, 2600, 1.2, 'bandpass', 1200); },
    death(a) { a.tone(330, 40, 1.4, 0.42, 'sawtooth'); a.noise(1, 0.24, 700, 0.5, 'lowpass', 60); },
    revive(a) { a.ui('evolve'); },
    victory(a) { [392, 523, 659, 784, 1046, 1318].forEach((n, i) => a.tone(n, n, 1.1, 0.12, 'triangle', i * 0.12)); },
    chainend(a) { [784, 988, 1318].forEach((n, i) => a.tone(n, n, 0.2, 0.08, 'square', i * 0.05)); },
};
