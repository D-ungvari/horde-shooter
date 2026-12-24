/**
 * Spatial hash over pooled objects, rebuilt every tick. Linked lists in typed
 * arrays, so rebuilding 1000+ entries allocates nothing.
 */
const BUCKETS = 4096;

export class Grid {
    constructor(cell, capacity) {
        this.cell = cell;
        this.head = new Int32Array(BUCKETS);
        this.nextIdx = new Int32Array(capacity);
        this.cellX = new Int32Array(capacity);
        this.cellY = new Int32Array(capacity);
        this.items = null;
        this.maxRadius = 0;
    }

    static key(cx, cy) {
        return (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) & (BUCKETS - 1);
    }

    rebuild(pool) {
        const { head, nextIdx, cellX, cellY, cell } = this;
        head.fill(-1);
        this.items = pool.items;
        this.maxRadius = 0;
        for (let i = 0; i < pool.count; i++) {
            const o = pool.items[i];
            const cx = Math.floor(o.x / cell), cy = Math.floor(o.y / cell);
            const k = Grid.key(cx, cy);
            cellX[i] = cx;
            cellY[i] = cy;
            nextIdx[i] = head[k];
            head[k] = i;
            if (o.r > this.maxRadius) this.maxRadius = o.r;
        }
    }

    /**
     * Fill `out` with every object whose circle overlaps the query circle.
     * Objects released since rebuild() are not filtered here; callers check `alive`.
     */
    query(x, y, radius, out) {
        out.length = 0;
        const { head, nextIdx, cellX, cellY, cell, items } = this;
        if (!items) return out;
        const reach = radius + this.maxRadius;
        const x0 = Math.floor((x - reach) / cell), x1 = Math.floor((x + reach) / cell);
        const y0 = Math.floor((y - reach) / cell), y1 = Math.floor((y + reach) / cell);
        for (let cy = y0; cy <= y1; cy++) {
            for (let cx = x0; cx <= x1; cx++) {
                for (let i = head[Grid.key(cx, cy)]; i !== -1; i = nextIdx[i]) {
                    if (cellX[i] !== cx || cellY[i] !== cy) continue; // bucket collision
                    const o = items[i];
                    const dx = o.x - x, dy = o.y - y, rr = radius + o.r;
                    if (dx * dx + dy * dy <= rr * rr) out.push(o);
                }
            }
        }
        return out;
    }
}
