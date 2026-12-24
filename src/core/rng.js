/** Seeded PRNG (mulberry32). The simulation must only ever use this, never Math.random. */
export class Rng {
    constructor(seed = 1) { this.s = seed >>> 0; }

    next() {
        this.s = (this.s + 0x6D2B79F5) >>> 0;
        let t = this.s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); }
    chance(p) { return this.next() < p; }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }

    /** Pick a key from a { key: weight } object. */
    weighted(table) {
        let total = 0;
        for (const k in table) total += table[k];
        let roll = this.next() * total;
        let last = null;
        for (const k in table) {
            last = k;
            roll -= table[k];
            if (roll < 0) return k;
        }
        return last;
    }
}
