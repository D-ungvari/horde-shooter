import test from 'node:test';
import assert from 'node:assert/strict';
import { windUp, strike, tell, tickPose, STRIKE } from '../src/sim/pose.js';

const body = () => ({ cd: 0, wind: 0, windMax: 1, strike: 0, strikeMax: 1 });

test('a wind-up becomes a strike, which then ends', () => {
    const e = body();
    windUp(e, 0.5);
    for (let i = 0; i < 29; i++) tickPose(e, 1 / 60);
    assert.ok(e.wind > 0 && e.strike === 0);
    for (let i = 0; i < 3; i++) tickPose(e, 1 / 60);
    assert.ok(e.wind <= 0 && e.strike > 0 && e.strikeMax === STRIKE);
    for (let i = 0; i < 40; i++) tickPose(e, 1 / 60);
    assert.ok(e.wind <= 0 && e.strike <= 0);
});

test('tell only starts near the end of a cooldown and does not restart', () => {
    const e = body();
    e.cd = 1; tell(e);
    assert.equal(e.wind, 0);
    e.cd = 0.3; tell(e);
    assert.equal(e.windMax, 0.3);
    e.cd = 0.2; tell(e);
    assert.equal(e.windMax, 0.3);
    strike(e);
    assert.equal(e.wind, 0);
});
