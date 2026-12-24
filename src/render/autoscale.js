/**
 * Keeps the frame rate up by trading resolution for time. Feed it frame durations;
 * `scale` is the factor to apply on top of the chosen quality.
 *
 * Steps down quickly, climbs back slowly, and backs off if a climb did not hold.
 * If two steps down make no difference, resolution is not the bottleneck
 * (a 30 Hz display, battery saver), so it restores the picture and stops.
 */
const STEPS = [1, 0.85, 0.72, 0.6, 0.5];
const SLOW = 1 / 50;     // average frame time that counts as struggling
const WINDOW = 1;        // seconds averaged per decision
const CAPPED = 0.042;     // slower than this is real load, not a 30 Hz cap
const CLIMB_AFTER = 12;  // good seconds before trying a step up

export class AutoScale {
    constructor() { this.reset(); }
    reset() {
        this.i = 0; this.t = 0; this.n = 0;
        this.good = 0; this.wait = CLIMB_AFTER; this.sinceClimb = Infinity;
        this.before = 0; this.stopped = false;
    }
    get scale() { return STEPS[this.i]; }

    /** Returns true when `scale` changed. */
    frame(dt) { // gaps over half a second are a sleeping tab, not a slow frame
        if (this.stopped || dt <= 0 || dt > 0.5) return false;
        this.t += dt; this.n++;
        if (this.t < WINDOW) return false;
        const avg = this.t / this.n;
        this.sinceClimb += this.t;
        this.good = avg > SLOW ? 0 : this.good + this.t;
        this.t = this.n = 0;

        if (avg > SLOW) {
            if (this.i === 0) this.before = avg;
            if (this.i === 2 && avg < CAPPED && avg > this.before * 0.94) { this.i = 0; this.stopped = true; return true; }
            if (this.i === STEPS.length - 1) return false;
            if (this.sinceClimb < 5) this.wait = Math.min(120, this.wait * 2);
            this.i++;
            return true;
        }
        if (this.i > 0 && this.good > this.wait) { this.i--; this.good = 0; this.sinceClimb = 0; return true; }
        return false;
    }
}
