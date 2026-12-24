import test from 'node:test';
import assert from 'node:assert/strict';
import { AutoScale } from '../src/render/autoscale.js';

/** Run for `secs` on a machine whose frame costs `fixed` ms plus `fill` ms at full resolution. */
function run(a, secs, fixed, fill, vsync = 1000 / 60) {
    for (let t = 0; t < secs;) { const dt = Math.max(vsync, fixed + fill * a.scale ** 2) / 1000; a.frame(dt); t += dt; }
    return a;
}

test('leaves a fast machine alone', () => assert.equal(run(new AutoScale(), 60, 3, 8).scale, 1));
test('lowers resolution until the frame fits, then recovers', () => {
    const a = run(new AutoScale(), 6, 4, 26);
    assert.ok(a.scale < 1 && 4 + 26 * a.scale ** 2 < 20);
    assert.equal(run(a, 90, 3, 6).scale, 1);
});
test('does not flap when the higher step never holds', () => {
    const a = run(new AutoScale(), 10, 4, 26);
    let changes = 0, last = a.scale;
    for (let i = 0; i < 300; i++) { run(a, 1, 4, 26); if (a.scale !== last) { changes++; last = a.scale; } }
    assert.ok(changes <= 12, `${changes} changes in five minutes`);
});
test('restores the picture on a 30 Hz display', () => {
    const a = run(new AutoScale(), 20, 3, 5, 1000 / 30);
    assert.ok(a.stopped && a.scale === 1);
});
