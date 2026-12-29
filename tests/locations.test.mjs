import test from 'node:test';
import assert from 'node:assert/strict';
import {locations, matchingLocations, regions, programs, atlasLink} from '../web/location-search.mjs';
import {localFormatter} from '../web/local-time.mjs';
import {nightBounds, dateAt} from '../web/model.mjs';

test('searches every province and territory offline and handles accented place names', () => {
  assert.deepEqual(new Set(locations.map(place => place.province)), new Set(Object.keys(regions)));
  assert.ok(locations.length > 3000);
  assert.equal(matchingLocations('montreal', 'QC')[0].name, 'Montréal, QC');
  assert.equal(matchingLocations('St Johns', 'NL')[0].name, "St. John's, NL");
  assert.equal(matchingLocations('st. john’s', 'NL')[0].zone, 'America/St_Johns');
  assert.equal(matchingLocations('YELLOWKNIFE', 'NT')[0].name, 'Yellowknife, NT');
  assert.equal(matchingLocations('Yellowknife', 'PE').length, 0);
  assert.equal(matchingLocations('Aldergrove', 'BC')[0].lat, 49.055);
});

test('local noons respect Newfoundland half hours, DST transitions and territorial differences', () => {
  const bounds = (name, region, date) => nightBounds(date, matchingLocations(name, region)[0].zone);
  assert.equal(new Date(bounds('St Johns', 'NL', '2026-01-15')[0]).toISOString(), '2026-01-15T15:30:00.000Z');
  const [start, end] = bounds('St Johns', 'NL', '2026-10-31');
  assert.equal(end - start, 25 * 3600000);
  assert.equal(new Date(bounds('Whitehorse', 'YT', '2026-01-15')[0]).getUTCHours(), 19);
  assert.equal(new Date(bounds('Iqaluit', 'NU', '2026-01-15')[0]).getUTCHours(), 17);
  assert.equal(new Date(bounds('Cambridge Bay', 'NU', '2026-01-15')[0]).getUTCHours(), 19);
});

test('Vancouver keeps UTC−7 after the final spring change, while Alberta and the NWT keep UTC−6', () => {
  const zone = 'America/Vancouver';
  const hours = (date, tz = zone) => {
    const [start,end] = nightBounds(date,tz);
    return (end-start)/3600000;
  };
  assert.equal(hours('2025-11-01'),25);
  assert.equal(hours('2026-03-07'),23);
  assert.equal(hours('2026-10-31'),24);
  for (const tz of ['America/Edmonton','America/Inuvik','America/Yellowknife']) {
    assert.equal(hours('2026-10-31',tz),24);
    assert.equal(new Date(nightBounds('2027-01-10',tz)[0]).getUTCHours(),18);
  }
  assert.equal(hours('2026-10-31','America/Cambridge_Bay'),25);
  assert.equal(new Date(nightBounds('2027-01-10',zone)[0]).toISOString(),'2027-01-10T19:00:00.000Z');
  assert.equal(dateAt(new Date('2027-01-11T07:01Z'),zone),'2027-01-11');
  const clock = localFormatter('en-CA',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  assert.equal(clock.format(new Date('2026-03-08T09:59Z')),'01:59');
  assert.equal(clock.format(new Date('2026-03-08T10:00Z')),'03:00');
});

test('every public place link identifies one location in its regional search results', () => {
  assert.ok(locations.length > 3500);
  assert.equal(new Set(locations.map(p => p.display)).size, locations.length);
  for (const p of locations)
    assert.ok(matchingLocations(p.name.slice(0,-4),p.province).slice(0,60).includes(p),p.display);
});

import {observingIdeas,photographyPresets,photoPlaces} from '../web/photo-places.mjs';
import {tideStations} from '../web/tide-stations.mjs';
test('every public photography preset resolves and all regions are represented',()=>{
  const choices=photographyPresets(locations,tideStations);
  assert.equal(choices.length,observingIdeas.length+tideStations.length+photoPlaces.length);
  assert.equal(new Set(choices.map(p=>p.id)).size,choices.length);
  assert.deepEqual(new Set(choices.map(p=>p.province).filter(Boolean)),new Set(Object.keys(regions)));
  for(const p of choices) {
    assert.ok(p.note && Math.abs(p.lat)<=90 && Math.abs(p.lon)<=180);
    assert.ok(nightBounds('2027-06-21',p.zone).every(Number.isFinite));
  }
});
test('a new gazetteer idea resolves by public name even after records move',()=>{
  const extra=['Another group','Aldergrove, BC','Inspect a familiar horizon.'];
  const p=photographyPresets([...locations].reverse(),[],[extra]).at(-1);
  assert.equal(p.community.display,extra[1]);
  assert.equal(p.lat,49.055);
});

test('public programs resolve by name, local date and stable Atlas ID', () => {
  assert.equal(new Set(programs.map(p => p.observatory)).size, programs.length);
  assert.equal(matchingLocations('trottier', 'BC')[0].observatory, 'trottier');
  assert.equal(matchingLocations('mont megantic', 'QC')[0].observatory, 'megantic');
  for (const site of programs) {
    assert.equal(locations[site.id], site);
    assert.equal(atlasLink(site).href, 'https://coolcode.ca/nightfinder/observatoryatlas/#site-' + site.observatory);
    assert.ok(nightBounds('2027-06-21', site.zone).every(Number.isFinite));
    assert.ok(Math.abs(site.lat)<=90 && Math.abs(site.lon)<=180);
    assert.ok(!['anarchist','glenlea'].includes(site.observatory));
  }
});

test('an unambiguous community suggests its program, private or ambiguous locations stay generic', () => {
  const home = 'https://coolcode.ca/nightfinder/observatoryatlas/';
  assert.equal(atlasLink(matchingLocations('Halifax','NS')[0]).href, home+'#site-burke-gaffney');
  assert.equal(atlasLink(matchingLocations('Toronto','ON')[0]).href, home);
  assert.equal(atlasLink().href, home);
  assert.equal(atlasLink({name:'Halifax, NS', observatory:'private'}).href, home);
});
