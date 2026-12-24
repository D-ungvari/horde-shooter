/**
 * Dense object pool. Live items always occupy items[0 .. count-1], so iteration
 * only touches live objects.
 *
 * Iterate BACKWARDS if you release inside the loop: release() swaps the last
 * live item into the freed slot.
 */
export class Pool {
    constructor(factory, capacity) {
        this.items = new Array(capacity);
        for (let i = 0; i < capacity; i++) {
            const o = factory();
            o.poolIndex = i;
            this.items[i] = o;
        }
        this.capacity = capacity;
        this.count = 0;
    }

    /** Returns a recycled object, or null when the pool is exhausted. */
    acquire() {
        return this.count < this.capacity ? this.items[this.count++] : null;
    }

    release(o) {
        const i = o.poolIndex;
        if (i >= this.count) return;
        const last = --this.count;
        const other = this.items[last];
        this.items[i] = other;
        other.poolIndex = i;
        this.items[last] = o;
        o.poolIndex = last;
    }

    clear() { this.count = 0; }
}
