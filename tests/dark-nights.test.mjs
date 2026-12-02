import assert from 'node:assert/strict';
import test from 'node:test';
import engine from '../dist/astronomy.js';
import { capitals } from '../web/capitals.mjs';
import { darknessNight, darknessFortnight } from '../web/dark-nights.mjs';
import { nightBounds } from '../web/model.mjs';

test('Halifax boundaries match independent JPL Horizons airless topocentric ephemerides', () => {
  // Horizons observer table, 399 geodetic -63.575/44.649/0, quantity 4, one-minute UTC steps.
  // Sun at 22:22 and 22:23 is -17.863831 and -18.035134 degrees.
  // Moon at 06:37 and 06:38 is -0.024255 and +0.133528 degrees.
  const night = darknessNight(engine, capitals.NS, '2027-12-21');
  assert.equal(night.windows.length, 1);
  const [start, end] = night.longest;
  assert.ok(start > Date.parse('2027-12-21T22:22Z') && start < Date.parse('2027-12-21T22:23Z'));
  assert.ok(end > Date.parse('2027-12-22T06:37Z') && end < Date.parse('2027-12-22T06:38Z'));
  // Sun crosses back above -18 degrees between 10:02 and 10:03 UTC.
  assert.ok(start + night.darkMs > Date.parse('2027-12-22T10:02Z') && start + night.darkMs < Date.parse('2027-12-22T10:03Z'));
});

test('summer twilight and an above-horizon Moon explain different zeroes', () => {
  const north = darknessNight(engine, capitals.NU, '2027-06-21');
  const south = darknessNight(engine, capitals.NS, '2027-06-21');
  assert.equal(north.darkMs, 0);
  assert.ok(south.darkMs > 3 * 3_600_000);
  assert.equal(south.longest, null);
  assert.equal(south.moonDownDarkMs, 0);
});

test('fortnight follows local dates across the clock change and stops at the model date limit', () => {
  const rows = darknessFortnight(engine, { ...capitals.NL, date: '2027-11-05' });
  assert.equal(rows.length, 14);
  assert.equal(rows.at(-1).date, '2027-11-18');
  assert.ok(rows.some(r => { const [a,b] = nightBounds(r.date, capitals.NL.zone); return b-a === 25*3_600_000; }));
  for (const r of rows) {
    const [a,b] = nightBounds(r.date, capitals.NL.zone);
    assert.ok(r.moonDownDarkMs <= r.darkMs && r.darkMs <= b-a);
    assert.ok(r.windows.every(([s,e]) => s >= a && e <= b && e > s));
  }
  assert.equal(darknessFortnight(engine, { ...capitals.NL, date: '2100-12-30' }).length, 1);
});
