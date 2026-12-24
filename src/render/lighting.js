/**
 * Light map: a low-resolution canvas filled with the biome's ambient colour,
 * brightened by additive lights, then multiplied over the finished scene.
 */
import { canvas } from './draw.js';
import { glow } from './sprites.js';

const SCALE = 0.2; // light map pixels per world unit

export class Lighting {
    constructor() {
        this.map = canvas(2, 2);
        this.c = this.map.getContext('2d');
    }

    begin(view, ambient) {
        const w = Math.ceil(view.w * SCALE) + 2, h = Math.ceil(view.h * SCALE) + 2;
        if (this.map.width !== w || this.map.height !== h) { this.map.width = w; this.map.height = h; }
        const c = this.c;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'source-over';
        c.globalAlpha = 1;
        c.fillStyle = ambient;
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = 'lighter';
        c.setTransform(SCALE, 0, 0, SCALE, -view.x0 * SCALE, -view.y0 * SCALE);
    }

    add(x, y, r, color, k) {
        this.c.globalAlpha = k > 1 ? 1 : k;
        this.c.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
    }

    /** `target` must have the world transform active. */
    apply(target, view) {
        target.globalCompositeOperation = 'multiply';
        target.imageSmoothingEnabled = true;
        target.drawImage(this.map, view.x0, view.y0, this.map.width / SCALE, this.map.height / SCALE);
        target.globalCompositeOperation = 'source-over';
    }
}
