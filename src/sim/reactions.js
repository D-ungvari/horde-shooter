/**
 * Elemental reactions: the game's signature system.
 *
 * Reactions are queued with a short delay instead of resolving inside the hit
 * that caused them. That bounds recursion and makes a cascade visibly ripple
 * through the horde rather than resolve in a single frame.
 */
import { REACTIONS } from '../data/reactions.js';
import { emit } from './world.js';
import { hurt, blast, applyStatus } from './combat.js';
import { isTargetable } from './targeting.js';
import { dist2 } from '../core/math.js';

const MAX_QUEUE = 500;
const MAX_PER_TICK = 26;
const CHAIN_WINDOW = 0.35;

/** Damage multiplier for all reactions; grows with level so they stay relevant. */
export const reactionPower = (w) => w.player.react * w.player.might * (1 + 0.055 * (w.player.level - 1));

function trigger(w, id, e, delay) {
    if (w.queue.length >= MAX_QUEUE) return;
    w.queue.push({ t: delay, kind: id, x: e.x, y: e.y, uid: e.uid, e });
}

function count(w, id, x, y) {
    w.stats.reactions++;
    w.chain.n++;
    // Long chains must keep up a faster pace, or a strong build would never drop one.
    w.chain.t = CHAIN_WINDOW / (1 + w.chain.n / 100);
    if (!w.found.has(id)) {
        w.found.add(id);
        emit(w, 'discover', x, y, id);
    }
    emit(w, 'react', x, y, id, REACTIONS[id].radius * w.player.reactArea, w.chain.n);
}

/** Called as `status` is about to land on `e`. */
export function onStatus(w, e, status) {
    if (status === 'burn') {
        if (e.freeze > 0) { e.freeze = 0; trigger(w, 'steam', e, 0.03); }
        if (e.poison > 0) { e.poison = 0; trigger(w, 'toxicfire', e, 0.03); }
    } else if (status === 'freeze') {
        if (e.burn > 0) { e.burn = 0; e.burnN = 0; trigger(w, 'steam', e, 0.03); }
        if (e.poison > 0) frostburn(w, e);
    } else if (status === 'poison') {
        if (e.burn > 0) { e.burn = 0; e.burnN = 0; trigger(w, 'toxicfire', e, 0.03); }
        if (e.freeze > 0) frostburn(w, e);
    } else if (status === 'shock' && e.shock > 0 && e.overloadCd <= 0) {
        e.overloadCd = 1.5;
        trigger(w, 'overload', e, 0.03);
    }
}

function frostburn(w, e) {
    if (e.frostburn > 0) return;
    e.frostburn = 4;
    count(w, 'frostburn', e.x, e.y);
}

export function onDeathReactions(w, e) {
    if (e.freeze > 0) trigger(w, 'shatter', e, 0.07);
    if (e.poison > 0) trigger(w, 'outbreak', e, 0.09);
}

/** A Shocked enemy was hit by something that is not lightning. */
export function onShockedHit(w, e) {
    const R = REACTIONS.arc;
    const r = R.radius * w.player.reactArea;
    const near = w.grid.query(e.x, e.y, r, []).filter((n) => n !== e && isTargetable(n));
    if (!near.length) return;
    near.sort((a, b) => dist2(a.x, a.y, e.x, e.y) - dist2(b.x, b.y, e.x, e.y));
    count(w, 'arc', e.x, e.y);
    const dmg = R.dmg * reactionPower(w);
    for (const n of near.slice(0, 3)) {
        emit(w, 'bolt', e.x, e.y, n.x, n.y, R.color, 1);
        hurt(w, n, dmg, 'arc');
    }
}

const resolve = {
    steam(w, q, R, r, power) {
        blast(w, q.x, q.y, r, R.dmg * power, 'steam', { kb: 260 });
    },
    toxicfire(w, q, R, r, power) {
        blast(w, q.x, q.y, r, R.dmg * power, 'toxicfire', { kb: 160, status: 'burn', skip: q.uid });
        if (!q.e.dead && q.e.uid === q.uid) hurt(w, q.e, R.dmg * power, 'toxicfire');
    },
    shatter(w, q, R, r, power) {
        blast(w, q.x, q.y, r, R.dmg * power, 'shatter', { kb: 90 });
    },
    outbreak(w, q, R, r) {
        for (const e of w.grid.query(q.x, q.y, r, [])) {
            if (!e.dead && e.poison <= 0) applyStatus(w, e, 'poison');
        }
    },
    overload(w, q, R, r, power) {
        for (const e of w.grid.query(q.x, q.y, r, [])) {
            if (e.dead) continue;
            e.stun = Math.max(e.stun, e.def.boss ? 0.15 : 1);
            hurt(w, e, R.dmg * power, 'overload');
        }
    },
};

export function updateReactions(w, dt) {
    const q = w.queue;
    let done = 0;
    for (let i = 0; i < q.length; i++) q[i].t -= dt;
    for (let i = 0; i < q.length && done < MAX_PER_TICK;) {
        const item = q[i];
        if (item.t > 0) { i++; continue; }
        q[i] = q[q.length - 1];
        q.pop();
        done++;
        if (item.kind === 'enemyblast') {
            blast(w, item.x, item.y, item.r, item.dmg, 'exploder', { kb: 420, skip: item.uid });
            continue;
        }
        const R = REACTIONS[item.kind];
        count(w, item.kind, item.x, item.y);
        resolve[item.kind](w, item, R, R.radius * w.player.reactArea, reactionPower(w));
    }

    const c = w.chain;
    if (c.t > 0 && (c.t -= dt) <= 0) {
        if (c.n > c.best) c.best = c.n;
        if (c.n >= 15) emit(w, 'chainend', w.player.x, w.player.y, c.n);
        c.n = 0;
    }
}
