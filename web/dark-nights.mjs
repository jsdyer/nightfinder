import { nightBounds } from './model.mjs';

const dayMs = 86_400_000;

function intervalsBelow(engine, body, observer, altitude, start, end) {
  const instant = new Date(start);
  const eq = engine.Equator(body, instant, observer, true, true);
  const initiallyBelow = engine.Horizon(instant, observer, eq.ra, eq.dec).altitude < altitude;
  let opened = initiallyBelow ? start : null;
  let nextDirection = initiallyBelow ? 1 : -1;
  let cursor = start;
  const intervals = [];
  while (cursor < end) {
    const cross = engine.SearchAltitude(body, observer, nextDirection, new Date(cursor), (end - cursor) / dayMs, altitude);
    const t = cross?.date.getTime();
    if (t == null || t >= end) break;
    if (nextDirection === 1) {
      if (t > opened) intervals.push([opened, t]);
      opened = null;
    } else {
      opened = Math.max(start, t);
    }
    nextDirection *= -1;
    cursor = Math.max(cursor + 1000, t + 1000);
  }
  if (opened !== null && opened < end) intervals.push([opened, end]);
  return intervals;
}

export function darknessNight(engine, { lat, lon, zone }, date) {
  const [start, end] = nightBounds(date, zone);
  const observer = new engine.Observer(lat, lon, 0);
  const dark = intervalsBelow(engine, 'Sun', observer, -18, start, end);
  const windows = [];
  if (dark.length) {
    for (const [moonStart, moonEnd] of intervalsBelow(engine, 'Moon', observer, 0, start, end)) {
      for (const [darkStart, darkEnd] of dark) {
        const window = [Math.max(moonStart, darkStart), Math.min(moonEnd, darkEnd)];
        if (window[1] > window[0]) windows.push(window);
      }
    }
  }
  const total = ranges => ranges.reduce((sum, [a, b]) => sum + b - a, 0);
  const longest = windows.reduce((best, value) =>
    !best || value[1] - value[0] > best[1] - best[0] ? value : best, null);
  return { date, darkMs: total(dark), moonDownDarkMs: total(windows), windows, longest };
}

export function darknessFortnight(engine, settings) {
  const rows = [];
  const first = Date.parse(settings.date + 'T12:00:00Z');
  for (let i = 0; i < 14; i++) {
    const date = new Date(first + i * dayMs).toISOString().slice(0, 10);
    if (date > '2100-12-30') break;
    rows.push(darknessNight(engine, settings, date));
  }
  return rows;
}

export function durationText(ms) {
  if (ms <= 0) return '0 min';
  const mins = Math.round(ms / 60_000);
  if (mins === 0) return '<1 min';
  if (mins < 60) return mins + ' min';
  return Math.floor(mins / 60) + ' h ' + String(mins % 60).padStart(2, '0') + ' min';
}
