/**
 * Generative score. A 16-step sequencer picks notes from the biome's scale and
 * brings in layers as `intensity` (0-1, driven by horde size and bosses) rises.
 */
const PROG = [0, 0, 5, 3, 0, 0, 6, 4]; // scale degrees, one per bar
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class Music {
    constructor(audio) {
        this.a = audio;
        this.step = 0; this.next = 0;
        this.intensity = 0; this.boss = false; this.duck = 1;
        this.cfg = null; this.playing = false;
        const c = audio.ctx;
        this.out = c.createGain();
        this.filter = c.createBiquadFilter();
        this.filter.type = 'lowpass'; this.filter.frequency.value = 9000;
        this.out.connect(this.filter).connect(audio.bus);
        // Simple feedback delay for space.
        const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
        d.delayTime.value = 0.29; fb.gain.value = 0.38; wet.gain.value = 0.3;
        this.send = c.createGain(); this.send.connect(d); d.connect(fb).connect(d); d.connect(wet).connect(this.out);
        this.seed = 1;
    }

    start(cfg) {
        if (this.cfg !== cfg) { this.cfg = cfg; this.step = 0; }
        if (!this.playing) { this.playing = true; this.next = this.a.ctx.currentTime + 0.08; }
    }
    stop() { this.playing = false; }
    /** Muffle the score while a menu is open. */
    setMuffled(on) { this.filter.frequency.setTargetAtTime(on ? 520 : 9000, this.a.ctx.currentTime, 0.08); }

    note(degree, octave = 0) {
        const s = this.cfg.scale, n = s.length;
        return hz(this.cfg.root + 12 * (octave + Math.floor(degree / n)) + s[((degree % n) + n) % n]);
    }

    update() {
        if (!this.playing || !this.cfg || this.a.settings.music <= 0) { if (this.a.ctx) this.next = Math.max(this.next, this.a.ctx.currentTime + 0.05); return; }
        const t = this.a.ctx.currentTime;
        if (this.next < t - 0.3) this.next = t + 0.05; // tab was asleep
        const len = 60 / (this.cfg.bpm * (this.boss ? 1.12 : 1)) / 4;
        while (this.next < t + 0.12) { this.play(this.step, this.next - t, len); this.step = (this.step + 1) % 128; this.next += len; }
    }

    play(step, at, len) {
        const a = this.a, o = this.out, k = this.intensity, s = step % 16, bar = Math.floor(step / 16), deg = PROG[bar % PROG.length];
        const boss = this.boss;
        if (s === 0) for (const d of [0, 2, 4]) this.pad(this.note(deg + d, 1), at, len * 15.5);
        // Bass: sparse, then driving.
        const bass = boss ? s % 2 === 0 : k > 0.45 ? s % 4 !== 1 : s % 8 === 0 || s === 6;
        if (bass) a.tone(this.note(deg, s % 8 === 6 ? 0 : -1), this.note(deg, s % 8 === 6 ? 0 : -1), len * 1.7, 0.34, 'triangle', at, o);
        if (k > 0.12 || boss) {
            if (s % 8 === 0 || (k > 0.55 && s % 4 === 0) || (boss && s === 14)) { a.tone(130, 38, 0.17, 0.62, 'sine', at, o); }
            if (s % 8 === 4) { a.noise(0.13, 0.24, 1700, 0.7, 'bandpass', 900, at, o); a.tone(210, 120, 0.08, 0.16, 'triangle', at, o); }
        }
        if (k > 0.3 && (s % 2 === 0 || k > 0.7)) a.noise(0.035, s % 4 === 2 ? 0.085 : 0.045, 8200, 0.8, 'highpass', 8200, at, o);
        // Arpeggio with a deterministic shuffle so bars relate to each other.
        if (k > 0.2 || boss) {
            const r = (Math.imul(s * 7 + (bar % 4) * 13 + 5, 2654435761) >>> 0) / 4294967296;
            if (r < 0.32 + k * 0.45) {
                const n = this.note(deg + [0, 2, 4, 7, 4, 2, 6, 9][(s + bar) % 8], 2);
                a.tone(n, n, len * 1.3, 0.085, 'square', at, this.send); a.tone(n, n, len * 1.3, 0.07, 'square', at, o);
            }
        }
        // Lead line in the back half of the cycle once things are hectic.
        if ((k > 0.6 || boss) && bar % 8 >= 4 && s % 4 === 0) {
            const n = this.note(deg + [4, 6, 7, 5][(s / 4 + bar) % 4], 2);
            a.tone(n, n, len * 3.6, 0.075, 'sawtooth', at, this.send); a.tone(n, n * 0.998, len * 3.6, 0.06, 'sawtooth', at, o);
        }
    }

    pad(f, at, dur) {
        const c = this.a.ctx, t = c.currentTime + at, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter();
        o.type = o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006;
        l.type = 'lowpass'; l.frequency.setValueAtTime(320, t); l.frequency.linearRampToValueAtTime(620 + this.intensity * 900, t + dur * 0.5); l.frequency.linearRampToValueAtTime(320, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055, t + dur * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(l); o2.connect(l); l.connect(g).connect(this.out);
        o.start(t); o2.start(t); o.stop(t + dur); o2.stop(t + dur);
    }
}
