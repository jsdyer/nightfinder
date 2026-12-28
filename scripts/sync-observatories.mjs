// Manual snapshot from a reviewed Atlas checkout. No network or build-time dependency.
import {readFileSync, writeFileSync} from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('Pass the path to the Observatory Atlas web/sites.json file');
const {sites, reviewed} = JSON.parse(readFileSync(file, 'utf8'));
const seen = new Set();
const rows = [];
for (const site of sites) {
  const {id, name, city, province, lat, lon, zone, booking, types} = site;
  if (!zone || booking === 'none') continue;
  if (!['book','drop','check'].includes(booking) || types.some(t => ['members','research'].includes(t))
      || ![id, name, city, zone, province].every(s => typeof s === 'string' && s.trim())
      || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || seen.has(id)
      || !Number.isFinite(lat) || Math.abs(lat)>90 || !Number.isFinite(lon) || Math.abs(lon)>180)
    throw new Error('Invalid public program: '+id);
  new Intl.DateTimeFormat('en-CA', {timeZone:zone});
  seen.add(id);
  rows.push('  '+JSON.stringify([id,name,city,province,lat,lon,zone]));
}
if (!rows.length || !/^\d{4}-\d{2}-\d{2}$/.test(reviewed)) throw new Error('Expected dated public programs');
writeFileSync(new URL('../web/observatories.mjs', import.meta.url),
  '// Public programs from Observatory Atlas, reviewed '+reviewed+'. Run scripts/sync-observatories.mjs to refresh.\n'+
  '// Program ID, name, city, province, approximate latitude, longitude and local time zone.\n'+
  'export const observatories = [\n'+rows.join(',\n')+'\n];\n');
console.log('Bundled '+rows.length+' public program locations.');
