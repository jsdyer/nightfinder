import {dateAt, nightBounds, targets} from './model.mjs';

export const geometryHome = 'https://coolcode.ca/skygeometry/';

// Fragments stay out of HTTP requests. Never copy a profile, label for a private
// site, forecast, lens, or horizon. The caller must opt in for a custom site.
export function geometryLink({lat,lon,zone}, time, target) {
  if (!Number.isFinite(target.ra) || !Number.isFinite(target.dec)) return geometryHome;
  return geometryHome + '#' + new URLSearchParams({
    lat, lon, zone, at:new Date(time).toISOString(), ra:target.ra, dec:target.dec, name:target.name
  });
}

function angle(params, key, min, max) {
  const value=params.get(key)?.trim();
  const n=Number(value);
  if (!value || !Number.isFinite(n) || n<min || n>max || (key==='ra' && n===24))
    throw new Error('Invalid Sky Geometry coordinate ('+key+').');
  return n;
}

export function readGeometry(hash) {
  const q=new URLSearchParams(hash.replace(/^#/,''));
  if (!q.has('lat')) return null;
  const lat=angle(q,'lat',-90,90), lon=angle(q,'lon',-180,180);
  const ra=angle(q,'ra',0,24), dec=angle(q,'dec',-90,90);
  const zone=q.get('zone'), stamp=q.get('at')||'';
  const time=Date.parse(stamp);
  if (!zone || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(stamp)
      || !Number.isFinite(time) || new Date(time).toISOString().slice(0,19)!==stamp.slice(0,19))
    throw new Error('The Sky Geometry link needs a time zone and valid UTC time.');
  let date=dateAt(new Date(time),zone);
  if (time<nightBounds(date,zone)[0])
    date=new Date(Date.parse(date+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  // Carry the exact incoming direction. Reuse framing dimensions only for a
  // catalogue match within one arcminute, including RA wrap at midnight.
  const known=targets.find(t=>{
    if (!Number.isFinite(t.ra)) return false;
    const r=Math.PI/180;
    return Math.sin(dec*r)*Math.sin(t.dec*r)+Math.cos(dec*r)*Math.cos(t.dec*r)*
      Math.cos((ra-t.ra)*15*r) >= Math.cos(r/60);
  });
  const name=q.get('name')?.trim().slice(0,80)||'Imported J2000 direction';
  const target={...(known||{id:'geometry',category:'Imported',name}),ra,dec};
  return {lat,lon,zone,time,date,target};
}

export function nearestSample(samples,time) {
  return samples.reduce((best,row,i)=>Math.abs(time-row.t)<Math.abs(time-samples[best].t)?i:best,0);
}
