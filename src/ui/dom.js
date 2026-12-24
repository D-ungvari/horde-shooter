import { iconURL } from '../render/icons.js';
import { sheets, drawCell } from '../render/sprites.js';

/** Build an element: h('div.card.big', { onclick, title }, ...children). */
export function h(sel, props = {}, ...kids) {
    if (props === null || typeof props !== 'object' || props.nodeType || Array.isArray(props)) { kids.unshift(props); props = {}; }
    const [tag, ...cls] = sel.split('.');
    const el = document.createElement(tag || 'div');
    if (cls.length) el.className = cls.join(' ');
    for (let [k, v] of Object.entries(props)) {
        if (k.startsWith('aria-') && typeof v === 'boolean') v = String(v);
        if (v == null || v === false) continue;
        if (k === 'style') for (const [p, x] of Object.entries(v)) p.startsWith('--') ? el.style.setProperty(p, x) : (el.style[p] = x);
        else if (k.startsWith('on')) el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat(3)) if (k != null && k !== false) el.append(k);
    return el;
}

export const icon = (id, cls = '') => h(`img.icon${cls ? '.' + cls : ''}`, { src: iconURL(id), alt: '', draggable: 'false' });

const crops = new Map();
/** One frame of a sprite sheet as an image URL. */
function crop(key, sheet, frame) {
    if (!crops.has(key)) {
        const c = document.createElement('canvas');
        c.width = sheet.cw; c.height = sheet.ch; // tight, so portraits fill their frames
        drawCell(c.getContext('2d'), sheet, frame, 0, -sheet.cx, -sheet.cy, sheet.px, sheet.px);
        crops.set(key, c.toDataURL());
    }
    return crops.get(key);
}
export const heroArt = (id) => h('img.sprite', { src: crop('h' + id, sheets.heroes[id].idle, 0), alt: '', draggable: 'false' });
export const enemyArt = (id) => h('img.sprite', { src: crop('e' + id, sheets.enemies[id][0], 1), alt: '', draggable: 'false' });
export const pips = (n, max) => h('span.pips', { 'aria-label': `${n} of ${max}` }, Array.from({ length: max }, (_, i) => h(i < n ? 'i.on' : 'i')));
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : num(n));
