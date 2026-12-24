/** Keyboard, mouse, gamepad and touch, merged into one { mx, my, aim, auto, dash } per frame. */
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const DEAD = 0.22;

export class Input {
    constructor(cv, settings) {
        this.settings = settings;
        this.keys = new Set();
        this.mouse = { x: innerWidth / 2 + 100, y: innerHeight / 2 };
        this.device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
        this.dashQueued = false;
        this.stick = null;
        this.onPress = () => {}; // (code) for menus and pause
        this.padPrev = [];
        this.padAxis = 0;

        addEventListener('keydown', (e) => {
            if (e.target.matches?.('input')) return;
            if (MOVE[e.code] || e.code === 'Space') e.preventDefault();
            if (e.repeat) return;
            if (this.device !== 'mouse') this.device = 'mouse';
            this.keys.add(e.code);
            if (e.code === 'Space' || e.code === 'ShiftLeft') this.dashQueued = true;
            this.onPress(e.code, e);
        });
        addEventListener('keyup', (e) => this.keys.delete(e.code));
        addEventListener('blur', () => this.keys.clear());
        addEventListener('mousemove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) this.device = 'mouse'; });
        cv.addEventListener('mousedown', (e) => { if (e.button === 2) this.dashQueued = true; });
        cv.addEventListener('contextmenu', (e) => e.preventDefault());

        // Touch: drag anywhere to move, second finger taps to dash, aiming is automatic.
        cv.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.device = 'touch';
            for (const t of e.changedTouches) {
                if (!this.stick) this.stick = { id: t.identifier, x: t.clientX, y: t.clientY, dx: 0, dy: 0 };
                else this.dashQueued = true;
            }
        }, { passive: false });
        cv.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (const t of e.changedTouches) if (this.stick?.id === t.identifier) {
                const s = this.stick, dx = t.clientX - s.x, dy = t.clientY - s.y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 56);
                s.dx = (dx / l) * k; s.dy = (dy / l) * k;
                if (l > 80) { s.x += (dx / l) * (l - 80); s.y += (dy / l) * (l - 80); } // stick follows the thumb
            }
        }, { passive: false });
        const end = (e) => { for (const t of e.changedTouches) if (this.stick?.id === t.identifier) this.stick = null; };
        cv.addEventListener('touchend', end);
        cv.addEventListener('touchcancel', end);
    }

    /** Edge-triggered gamepad buttons, translated to key codes so menus need no special case. */
    pollPad() {
        const pad = navigator.getGamepads?.().find((g) => g?.connected);
        if (!pad) return null;
        const map = { 0: 'Enter', 1: 'Escape', 9: 'Escape', 2: 'KeyR', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
        pad.buttons.forEach((b, i) => {
            if (b.pressed && !this.padPrev[i]) {
                this.device = 'pad';
                if (i === 0 || i === 5 || i === 7) this.dashQueued = true;
                if (map[i]) this.onPress(map[i], null);
            }
            this.padPrev[i] = b.pressed;
        });
        // Left stick also navigates menus.
        const [x, y] = pad.axes, dir = Math.abs(x) > 0.6 ? (x > 0 ? 'ArrowRight' : 'ArrowLeft') : Math.abs(y) > 0.6 ? (y > 0 ? 'ArrowDown' : 'ArrowUp') : 0;
        if (dir && dir !== this.padAxis) { this.device = 'pad'; this.onPress(dir, null); }
        this.padAxis = dir;
        return pad;
    }

    /** `toWorld` converts CSS pixels to world coordinates. */
    read(player, toWorld, pad) {
        let mx = 0, my = 0;
        for (const k of this.keys) if (MOVE[k]) { mx += MOVE[k][0]; my += MOVE[k][1]; }
        mx = Math.sign(mx); my = Math.sign(my);
        let auto = this.settings.autoAim || this.device === 'touch';
        const w = toWorld(this.mouse.x, this.mouse.y);
        let aim = Math.atan2(w.y - player.y, w.x - player.x);
        if (this.stick) { mx = this.stick.dx; my = this.stick.dy; }
        if (pad && this.device === 'pad') {
            const [lx, ly, rx, ry] = pad.axes;
            if (Math.hypot(lx, ly) > DEAD) { mx = lx; my = ly; }
            if (Math.hypot(rx, ry) > 0.35) { aim = Math.atan2(ry, rx); auto = false; } else auto = true;
        }
        const dash = this.dashQueued;
        return { mx, my, aim, auto, dash };
    }

    consumeDash() { this.dashQueued = false; }
}
