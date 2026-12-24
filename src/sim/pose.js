/**
 * What an enemy's body is doing, for the renderer. Nothing here affects the fight:
 * `wind` counts down to a blow and turns into `strike`, which counts down the follow-through.
 */
export const STRIKE = 0.42;
const TELL = 0.35; // attacks without a ground marker are shown coming this long ahead

export function windUp(e, dur) { e.wind = e.windMax = dur; e.strike = 0; }
export function strike(e, dur = STRIKE) { e.wind = 0; e.strike = e.strikeMax = dur; }
/** Start pulling back just before a cooldown runs out. */
export function tell(e) { if (e.cd > 0 && e.cd <= TELL && e.wind <= 0) windUp(e, e.cd); }

export function tickPose(e, dt) {
    if (e.wind > 0) { if ((e.wind -= dt) <= 0) strike(e); }
    else if (e.strike > 0) e.strike -= dt;
}
