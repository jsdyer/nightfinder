import {showCheck} from './session-view.mjs';
import {geometryHome,geometryLink,readGeometry,nearestSample} from './geometry-link.mjs';
import {parseHorizon,horizonAt,clearance,readProfiles} from './horizon.mjs';
import {localFormatter} from './local-time.mjs';
import {bearing, dateAt, plan, observingSessions} from './model.mjs';
import {locations, matchingLocations, regions, sourceDate, programs, atlasLink} from './location-search.mjs?v=programs';
import {photoPlaces,photographyPresets} from './photo-places.mjs';
import {photographyWeek, cloudForWindow, cloudSummary} from './photography.mjs';
import {darknessFortnight, durationText} from './dark-nights.mjs';
import {tideStations} from './tide-stations.mjs';
import {capitals} from './capitals.mjs?v=atlas';
const choices=photographyPresets(locations,tideStations);
const $ = id => document.getElementById(id);
let current = null;
let imported = null;
let publicSite = false;
let inspectLinkedTime = false;
let clock = null;
let sessions = [];
let first = true, chosenDate = false;
const horizonKey='coolcode:nightfinder:horizons:v1';
let profiles=[];try{profiles=readProfiles(localStorage.getItem(horizonKey));}catch{}
let photoWindows = [], cloudHourly = null, cloudRequest = 0;
const fmt = value => clock.format(new Date(value));
const degrees = n => Intl.NumberFormat('en-CA', {maximumFractionDigits: 1}).format(n) + '°';
const span = ([start, end]) => start === end ? fmt(start) + ' (one sample)' : dateAt(new Date(start),current.settings.zone)!==dateAt(new Date(end),current.settings.zone) ? dateAt(new Date(start),current.settings.zone)+' '+fmt(start)+' – '+dateAt(new Date(end),current.settings.zone)+' '+fmt(end) : fmt(start)+'–'+fmt(end);
const status = (message, error = false) => {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
};
function preset() {
  if (!$('site').value || $('site').value === 'custom') return;
  const {lat, lon, zone} = locations[Number($('site').value)];
  if(Number($('lat').value)!==lat||Number($('lon').value)!==lon)$('use-horizon').checked=false;
  $('lat').value = lat;
  $('lon').value = lon;
  $('zone').value = zone;
  if (!chosenDate || !$('date').value) $('date').value = dateAt(new Date(), zone);
  first = false;
}

function build(keepForecast = false) {
  if (!globalThis.Astronomy) throw new Error('Astronomy Engine did not load. Reload this page.');
  const zone = $('zone').value.trim();
  try {
    clock = localFormatter('en-CA', {timeZone: zone, hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
  } catch {
    throw new Error('Enter a valid IANA time zone, such as America/Halifax.');
  }
  const name = $('site').value === 'custom' ? ($('horizon-name').value.trim() || 'Custom site') : locations[Number($('site').value)].name;
  const settings = {
    name, zone, date: $('date').value,
    ...(imported ? {importedTarget: imported.target} : {}),
    lat: $('lat').valueAsNumber, lon: $('lon').valueAsNumber,
    threshold: Number($('alt').value),
    horizon:$('use-horizon').checked?parseHorizon($('horizon-points').value):[],
    horizonMargin:Number($('horizon-margin').value),
    horizonName:$('horizon-name').value.trim(),
    moonSeparation:Number($('moon-separation').value),
    sensor: $('sensor').value.split(',').map(Number),
    focal: $('focal').valueAsNumber,
  };
  const photoPlace=photoPlaces.find(p=>p.lat===settings.lat&&p.lon===settings.lon&&p.zone===settings.zone);
  const tideLink=new URL('https://coolcode.ca/tide-and-dark/');
  const community = locations[$('site').value];
  const station = tideStations.find(p => p.lat === settings.lat && p.lon === settings.lon && p.zone === zone);
  const choice=choices.find(p=>p.kind==='community' ? p.community===community :
    p.kind==='station' ? p.station===station?.id : p.id===photoPlace?.id);
  $('photo-place').value=choice?.id||'';
  $('photo-place-note').textContent=choice?.group||'';
  $('photo-place-source').hidden=!choice?.source;
  if (choice?.source) $('photo-place-source').href=choice.source;
  $('sky-idea').hidden=!choice;
  $('sky-idea').textContent=choice?.note||'';
  const nearby = station || tideStations.find(p =>
    community?.name === (p.id === 'victoria' ? 'Victoria' : p.name) + ', ' + p.province);
  if (photoPlace) tideLink.searchParams.set('photo_place', photoPlace.id);
  else if (nearby) tideLink.searchParams.set('day_station', nearby.id);
  $('tide-link').textContent = photoPlace ? 'Match coastal photography with Tide & Dark'
    : nearby ? 'Open ' + nearby.name + ' tides for this date' : 'Choose a coastal station in Tide & Dark for this date';

  // Share only known public sites. Private coordinates, horizons and camera settings stay local.
  const atlas = atlasLink(community);
  $('atlas').href = atlas.href;
  $('atlas').textContent = atlas.text;
  $('atlas-note').hidden = !community?.observatory;
  const place = community?.observatory ? {observatory: community.observatory}
    : community ? {community: community.display} : station ? {tide_station: station.id}
    : photoPlace ? {photo_place: photoPlace.id} : null;
  publicSite = Boolean(place);
  $('include-site').checked = false;
  $('share-night').hidden = !place;
  if (place) $('share-night').href = '?' + new URLSearchParams({...place, date:settings.date}) + '#sky-summary';
  else $('share-night').removeAttribute('href');
  tideLink.searchParams.set('day_date',settings.date);tideLink.searchParams.set('mode','day');$('tide-link').href=tideLink.href;
  current = plan(globalThis.Astronomy, settings);
  current.darkNights = darknessFortnight(globalThis.Astronomy, settings);
  renderDarkNights();
  photoWindows = photographyWeek(globalThis.Astronomy, settings);
  if (!keepForecast) {
    cloudHourly = null; cloudRequest++;
    $('cloud-status').textContent = 'Solar windows are calculated locally. Cloud forecasts load only when requested.';
    $('load-clouds').disabled = false;
  }
  renderPhotography();
  const craterLink = new URL('https://coolcode.ca/otherworldnames/crater-light/');
  craterLink.searchParams.set('feature', '1296');
  const craterSite = community && {'Langley, BC': 'langley', 'Halifax, NS': 'halifax'}[name];
  if (craterSite) {
    craterLink.searchParams.set('site', craterSite);
    craterLink.searchParams.set('date', settings.date);
  }
  $('crater-light').href = craterLink.href;
  const moonPhases = ['New', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  $('dark').textContent = current.dark.length ? current.dark.map(span).join(' · ') : 'No astronomical darkness';
  $('moon').textContent = moonPhases[Math.round(current.moonPhase / 45) % 8] + ' · ' + Math.round(100 * current.moonLight) + '% lit';
  // Schematic northern view. Scale the terminator ellipse to the calculated
  // illuminated fraction. The outer semicircle is on the waxing or waning side.
  const waxing = current.moonPhase < 180;
  const lit = Math.max(0,Math.min(1,current.moonLight));
  const rx = Math.abs(1-2*lit)*53;
  const sweep = waxing ? 1 : 0;
  $('phase-lit').setAttribute('d',lit===0?'':`M70 17 A53 53 0 0 ${sweep} 70 123 A${rx} 53 0 0 ${lit>0.5?sweep:1-sweep} 70 17 Z`);
  $('phase-caption').textContent = 'Near midnight · ' + $('moon').textContent;
  $('phase-card').hidden = false;
  $('fov').textContent = degrees(current.frame.width) + ' × ' + degrees(current.frame.height);
  const previousTarget = $('target').value;
  $('target').replaceChildren(...current.targets.map(item => new Option(item.name, item.id)));
  $('session-target').replaceChildren(...current.targets.map(item => new Option(item.name, item.id)));
  if (current.targets.some(target => target.id === previousTarget)) $('target').value = previousTarget;
  $('sky-title').textContent = settings.name + ' · night of ' + settings.date;
  const night = current.darkNights[0];
  $('moon-down').textContent = night.longest
    ? 'Longest dark stretch with the Moon below the horizon · ' + span(night.longest) +
      ' (' + durationText(night.longest[1] - night.longest[0]) + ')'
    : night.darkMs ? 'The Moon stays up throughout astronomical darkness.' : '';
  $('sky-zone').textContent = 'Local times · ' + zone;
  $('photo-site').textContent = name + ' · ' + settings.date + ' · ' + zone;
  $('sky-summary').hidden = false;
  $('results').hidden = false;
  const firstDark = current.samples.findIndex(item => item.sun < -18);
  $('time').max = current.samples.length - 1;
  $('time').value = firstDark < 0 ? Math.floor(current.samples.length / 2) : firstDark;
  if (inspectLinkedTime) {
    $('target').value = imported.target.id;
    $('time').value = nearestSample(current.samples,imported.time);
    inspectLinkedTime = false;
  }
  $('chart-context').textContent = settings.name+' · '+settings.date+' · '+zone;
  status(name + ' · ' + zone + ' · six-minute samples');
  renderTargets();
  renderSessions();
  graph();
}

function renderDarkNights() {
  const stamp = localFormatter('en-CA', { timeZone: current.settings.zone, month: 'short',
    day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset' });
  const length = row => row.longest ? row.longest[1] - row.longest[0] : 0;
  const best = current.darkNights.reduce((a, b) => length(b) > length(a) ? b : a);
  $('night-ranking').textContent = best.longest
    ? 'Longest continuous window for ' + current.settings.name + ': ' + durationText(length(best)) + ' on the night starting ' + best.date + '.'
    : 'No Moon-down astronomical darkness in the dates shown for ' + current.settings.name + '.';
  $('night-rows').replaceChildren(...current.darkNights.map(night => {
    const row = document.createElement('tr');
    const view = document.createElement('button');
    view.type = 'button';
    view.textContent = night.date;
    view.addEventListener('click', () => {
      // Keep every site, lens and horizon setting for the calculated location.
      chosenDate = true;
      $('date').value = night.date;
      $('planner').requestSubmit();
    });
    row.insertCell().append(view);
    row.insertCell().textContent = durationText(night.darkMs);
    row.insertCell().textContent = durationText(night.moonDownDarkMs);
    row.insertCell().textContent = night.longest
      ? stamp.format(night.longest[0]) + ' – ' + stamp.format(night.longest[1]) + ' (' + durationText(length(night)) + ')'
      : night.darkMs ? 'Moon up throughout darkness' : 'No astronomical darkness';
    return row;
  }));
}

function cloudFilter() {
  const maximum=$('session-cloud').value;
  return maximum==='any'?null:{maximum:Number(maximum),summary:window=>cloudSummary(cloudHourly,window)};
}

function renderCheck() {
  if (!current) return;
  showCheck(current, Number($('duration').value), $('moon-rule').value === 'down', cloudFilter(), change=>{
    const control=$(change.id);
    control.value=String(change.value);
    // Only a single local geometry threshold changes. Never send a weather request.
    if (control.form === $('planner')) build(true);
    else renderSessions();
    $('check-title').focus({preventScroll:true});
    $('sessions').scrollIntoView({block:'start'});
  }, index=>{
    $('time').value=index;
    graph();
    $('time').focus({preventScroll:true});
    $('altitude').scrollIntoView({block:'start'});
  });
}

function renderSessions() {
  if (!current) return;
  const duration = Number($('duration').value), moonBelow = $('moon-rule').value === 'down';
  const maximum=$('session-cloud').value;
  sessions = observingSessions(current, duration, moonBelow,cloudFilter());
  renderCheck();
  const stamp = localFormatter('en-CA', {timeZone: current.settings.zone, month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset'});
  $('session-status').textContent = sessions.length
    ? sessions.length + ' targets have a continuous ' + duration + '-minute window. Select a target to inspect its start on the chart.'
    : (maximum!=='any'&&!cloudHourly?'Load a cloud forecast, or choose Ignore cloud forecast. ':'')+'No target has a continuous ' + duration + '-minute window with these settings. Try a shorter session, a different Moon constraint or another night.';
  const rows = sessions.map(session => {
    const row = document.createElement('tr'), button = document.createElement('button');
    button.type = 'button'; button.textContent = session.name;
    button.addEventListener('click', () => {
      $('target').value = session.id;
      $('time').value = session.startIndex;
      renderTargets(); renderCheck(); graph();
      $('time').focus();
    });
    row.insertCell().append(button);
    row.insertCell().textContent = stamp.format(session.start) + ' – ' + stamp.format(session.end);
    row.insertCell().textContent = bearing(session.azimuth) + ' ' + degrees(session.azimuth) + ' · ' + degrees(session.altitude) + ' high';
    row.insertCell().textContent = degrees(session.floor);
    row.insertCell().textContent = degrees(session.moonHigh);
    row.insertCell().textContent = session.moonSeparationFloor===null?'Unavailable':degrees(session.moonSeparationFloor);
    row.insertCell().textContent = degrees(session.clearanceFloor);
    const clouds=session.clouds||cloudSummary(cloudHourly,session);row.insertCell().textContent=clouds?clouds.mean+'% average · '+clouds.maximum+'% maximum':'No complete forecast';
    return row;
  });
  $('session-rows').replaceChildren(...rows);
}

function renderPhotography() {
  const format = localFormatter('en-CA',{timeZone:current.settings.zone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'shortOffset'});
  $('photo-rows').replaceChildren(...photoWindows.map(window=>{
    const row=document.createElement('tr');
    row.insertCell().textContent=window.kind+' · '+window.phase;
    row.insertCell().textContent=format.format(window.start)+' – '+format.format(window.end);
    row.insertCell().textContent=Math.round((window.end-window.start)/60000)+' min';
    const cloud=cloudForWindow(cloudHourly,window);
    row.insertCell().textContent=cloud===null?'No forecast loaded for this window':cloud+'%';
    return row;
  }));
  $('photo-empty').hidden=photoWindows.length>0;
}

$('load-clouds').addEventListener('click',async()=>{
  if(!current)return;
  const token=++cloudRequest;
  $('load-clouds').disabled=true;
  $('cloud-status').textContent='Loading the next seven days of cloud forecasts…';
  try {
    const url=new URL('https://api.open-meteo.com/v1/forecast');
    url.search=new URLSearchParams({latitude:current.settings.lat,longitude:current.settings.lon,hourly:'cloud_cover',forecast_days:7,timezone:'GMT',timeformat:'unixtime'});
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('Forecast service returned HTTP '+response.status);
    const data=await response.json();
    if(!Array.isArray(data.hourly?.time)||!Array.isArray(data.hourly?.cloud_cover))throw Error('Cloud forecast is unavailable.');
    if(token!==cloudRequest)return;
    cloudHourly=data.hourly;renderPhotography();renderSessions();
    $('cloud-status').textContent='Open-Meteo cloud forecast retrieved '+new Date().toISOString()+'. Windows outside the forecast period have no cloud value. Lower cloud cover may help, but does not guarantee clear skies.';
  } catch(error) { if(token===cloudRequest)$('cloud-status').textContent=error.message+' Solar windows remain available.'; }
  finally {if(token===cloudRequest)$('load-clouds').disabled=false;}
});

function framing(item) {
  if (item.id==='geometry') return 'Angular size unknown';
  if (!item.width) return 'Point / small disk';
  const widest = Math.max(item.width, item.height);
  const narrowest = Math.min(item.width, item.height);
  if (widest > current.frame.width || narrowest > current.frame.height) return 'Larger than frame';
  return 'Fits · ' + Math.max(1, Math.round(100 * widest / current.frame.width)) + '% of width';
}

function renderTargets() {
  if (!current) return;
  const selected = $('target').value;
  const category = $('category').value;
  $('targets').replaceChildren(...current.targets.filter(item => category === 'all' || item.category === category).map(item => {
    const row = document.createElement('tr');
    if (item.id === selected) row.classList.add('picked');
    const name = row.insertCell();
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = item.name;
    control.setAttribute('aria-pressed', String(item.id === selected));
    control.addEventListener('click', () => {
      $('target').value = item.id;
      renderTargets();
      renderCheck();
      graph();
      $('target').focus();
    });
    const type = document.createElement('small');
    type.textContent = item.ra != null ? item.id + ' · ' + item.category : item.category;
    name.append(control, type);
    row.insertCell().textContent = fmt(item.best.t) + ' · ' + bearing(item.best.azimuth) + ' ' + degrees(item.best.azimuth);
    row.insertCell().textContent = degrees(item.best.altitude);
    row.insertCell().textContent = item.windows.map(span).join(', ') || 'Below cutoff or no darkness';
    row.insertCell().textContent = item.id==='Moon'?'Target is the Moon':degrees(item.best.moonSeparation);
    row.insertCell().textContent = framing(item);
    return row;
  }));
}

function geometryPanel(target, time) {
  const fixed = Number.isFinite(target.ra);
  const allowed = fixed && (publicSite || $('include-site').checked);
  $('geometry-permission').hidden = !fixed || publicSite;
  $('geometry-link').href = allowed ? geometryLink(current.settings,time,target) : geometryHome;
  $('geometry-link').textContent = allowed ? 'Inspect '+target.name+' in Sky Geometry →' : 'Open Sky Geometry separately';
  $('geometry-note').textContent = fixed
    ? 'Sky Geometry converts catalogue coordinates into altitude and compass direction. It can also measure angles between targets. '+
      (allowed ? 'This link carries the site, selected time and fixed J2000 direction. Compare geometric altitudes with refraction off.' : 'Your custom site stays here unless you include it below.')
    : 'Keep using Nightfinder to follow the Moon and planets as they move. Sky Geometry works with fixed directions. Choose a galaxy, cluster or nebula above to carry it across.';
  const note=$('geometry-origin');
  note.hidden=!imported;
  if (imported) {
    note.textContent='Opened from a fixed J2000 direction ('+imported.target.ra.toFixed(6)+' h, '+degreesPrecise(imported.target.dec)+'). '+
      'Requested '+new Date(imported.time).toISOString().slice(0,19).replace('T',' ')+' UTC. Nightfinder starts on the nearest six-minute sample. The chart and outgoing link follow your current selection.';
  }
}
const degreesPrecise = n=>n.toFixed(6)+'°';
$('include-site').addEventListener('change',graph);

function graph() {
  if (!current) return;
  const canvas = $('graph');
  const rect = canvas.getBoundingClientRect(), w = rect.width, h = rect.height;
  if (!w || !h) return;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const g = canvas.getContext('2d');
  g.scale(ratio, ratio);
  const left = 41, right = w - 12, top = 14, bottom = h - 27;
  const points = current.samples;
  const start = points[0].t, end = points.at(-1).t;
  const x = t => left + (t - start) / (end - start) * (right - left);
  const y = angle => top + (90 - Math.max(-90, Math.min(90, angle))) / 180 * (bottom - top);
  g.fillStyle = '#070e21';
  for (const [a,b] of current.dark) g.fillRect(x(a), top, x(b) - x(a), bottom - top);
  g.font = '11px monospace';
  for (const line of [-90, -45, 0, 45, 90]) {
    g.strokeStyle = line ? '#435175' : '#8594b6';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(left, y(line)); g.lineTo(right, y(line)); g.stroke();
    g.fillStyle = '#c2cee9'; g.fillText(line + '°', 4, y(line) + 4);
  }
  g.textAlign = 'center';
  const tickCount = w < 480 ? 4 : 6;
  for (let tick = 0; tick <= tickCount; tick++) {
    const t = start + (end - start) * tick / tickCount;
    g.fillText(fmt(t), Math.max(left, Math.min(right - 15, x(t))), h - 6);
  }
  const target = current.paths[$('target').value];
  for (const [key, color] of [['sun','#ff967d'], ['moon','#ffdc8f'], ['target','#5defd0'],['horizon','#b89cf5']]) {
    g.strokeStyle = color;
    g.lineWidth = key==='target'?2.75:1.8;
    g.setLineDash(key==='horizon'?[5,4]:key==='moon'?[10,3]:[]);
    g.beginPath();
    points.forEach((row, i) => {
      const py = y(key==='horizon'?horizonAt(current.settings.horizon,target[i].azimuth)+(current.settings.horizon?.length?current.settings.horizonMargin:0):key === 'target' ? target[i].altitude : row[key]);
      if (i) g.lineTo(x(row.t), py);
      else g.moveTo(x(row.t), py);
    });
    g.stroke();
  }
  const index = Number($('time').value);
  const p = points[index], selected = target[index];
  g.strokeStyle = '#eef4ff';
  g.lineWidth = 1;
  g.setLineDash([4,3]);
  g.beginPath(); g.moveTo(x(p.t), top); g.lineTo(x(p.t), bottom); g.stroke();
  const when=localFormatter('en-CA',{timeZone:current.settings.zone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'}).format(p.t);
  $('time').setAttribute('aria-valuetext', when);
  const peak = target.reduce((best,row,i)=>row.altitude>target[best].altitude?i:best,0);
  const rise = target.findIndex((row,i)=>i>0 && row.altitude>=0 && target[i-1].altitude<0);
  for (const [id,label,i] of [['peak','Highest sample',peak],['rise','First sample after rising',rise]]) {
    const button=$(id);
    button.hidden=i<0;
    if (i<0) continue;
    button.textContent=label+' · '+fmt(points[i].t);
    button.onclick=()=>{$('time').value=i;graph();$('time').focus();};
  }
  $('values').textContent = when + ' · Sun ' + degrees(p.sun) +
    ' · Moon ' + degrees(p.moon) + ' · ' + $('target').selectedOptions[0].text +
    ' ' + degrees(Math.abs(selected.altitude)) + (selected.altitude<0?' below':' above') + ' the level horizon · Azimuth ' + degrees(selected.azimuth) + ' ' + bearing(selected.azimuth) + ' · Obstruction ' + degrees(horizonAt(current.settings.horizon,selected.azimuth)) + ' · Clearance above observing cutoff '+degrees(clearance(selected,current.settings))+' · Moon separation '+degrees(selected.moonSeparation);
  const summary=current.targets.find(t=>t.id===$('target').value);
  geometryPanel(summary,p.t);
  $('visibility').textContent=(summary.visibleWindows.length
    ? 'Clears your local horizon and margin during '+summary.visibleWindows.map(span).join(' · ')+'.'
    : 'No sample clears your local horizon and margin during this noon-to-noon period.')+
    ' The observing session table also checks darkness and your minimum altitude.';
}

function showLocations() {
  const previous = $('site').value;
  const matches = matchingLocations($('place-search').value, $('region').value);
  const shown = matches.slice(0, 60);
  const prompt = new Option(matches.length ? 'Choose a matching place' : 'No matching places', '');
  prompt.disabled = true;
  $('site').replaceChildren(prompt, ...shown.map(p => new Option(p.display, p.id)), new Option('Custom coordinates', 'custom'));
  const remembered = shown.some(p => String(p.id) === previous);
  const initial = first && !$('region').value && !$('place-search').value;
  if (remembered) $('site').value = previous;
  else if (matches.length === 1 || initial) $('site').value = String(matches[0].id);
  else $('site').value = '';
  $('match-count').textContent = matches.length > shown.length
    ? 'Showing ' + shown.length + ' of ' + matches.length.toLocaleString('en-CA') + ' places. Narrow the list by name or region.'
    : matches.length ? matches.length + (matches.length === 1 ? ' matching place.' : ' matching places.')
    : 'No matches. Change the search or select custom coordinates.';
  preset();
}

for (const [code, label] of Object.entries(regions)) $('region').add(new Option(label, code));
$('place-search').addEventListener('input', showLocations);
$('region').addEventListener('change', showLocations);
$('edition').textContent = sourceDate;
showLocations();
$('site').addEventListener('change', preset);
for (const field of ['lat','lon','zone']) $(field).addEventListener('input', () => { $('site').value = 'custom';$('use-horizon').checked=false;$('horizon-status').textContent='Location changed. Re-enable or load the appropriate horizon profile for this site.'; });
function invalidatePlan() {
  current = null;
  cloudRequest++;
  $('sky-summary').hidden = true;
  $('phase-card').hidden = true;
  $('include-site').checked = false;
  $('geometry-link').href = geometryHome;
  $('share-night').removeAttribute('href');
  $('atlas').removeAttribute('href');
  $('results').hidden = true;
  status('Settings changed. Choose Calculate sky to update the plan.');
}
$('planner').addEventListener('input', event => {
  const id = event.target.id;
  if (id === 'saved-horizons') return;
  if (id === 'date') chosenDate = Boolean($('date').value);
  if (['lat','lon','zone','site','place-search','region'].includes(id)) {
    clearPreset();
    if (id === 'zone' && !chosenDate) {
      try { $('date').value = dateAt(new Date(), $('zone').value.trim()); } catch { /* still typing */ }
    }
  }
  invalidatePlan();
});
$('planner').addEventListener('submit', event => {
  event.preventDefault();
  try {
    build();
    $('sky-summary').focus();
  } catch (error) {
    status(error.message, true);
    $('sky-summary').hidden = true;
    $('results').hidden = true;
  }
});
$('target').addEventListener('change', () => {renderTargets(); renderCheck(); graph();});
$('session-target').addEventListener('change', () => {
  $('target').value = $('session-target').value;
  renderTargets(); renderCheck(); graph();
});
$('category').addEventListener('change', renderTargets);
for (const id of ['duration','moon-rule','session-cloud']) $(id).addEventListener('change', renderSessions);
$('time').addEventListener('input', graph);
new ResizeObserver(graph).observe($('graph'));
$('export').addEventListener('click', () => {
  const {settings, dark, frame, moonPhase, moonLight, targets} = current;
  const record = {settings, darkNights:current.darkNights, photography:photoWindows.map(w=>({...w,cloudCoverPercent:cloudForWindow(cloudHourly,w)})), maximumForecastCloudPercent:$('session-cloud').value==='any'?null:Number($('session-cloud').value), sessionMinutes: Number($('duration').value), requireMoonBelow: $('moon-rule').value === 'down', sessions, dark, frame, moonPhase, moonLight, targets, timing:'Unix milliseconds, UTC', source:'Astronomy Engine 2.1.19; fixed J2000 object catalogue; optional Open-Meteo forecast'};
  const href = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], {type:'application/json'}));
  const a = Object.assign(document.createElement('a'), {href, download:'nightfinder-' + settings.date + '.json'});
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
});
function showProfiles(){const before=$('saved-horizons').value;$('saved-horizons').replaceChildren(new Option('Choose a saved site…',''),...profiles.map((p,i)=>new Option(p.name,String(i))));if(profiles[Number(before)]&&before!=='')$('saved-horizons').value=before;}
function persistProfiles(){try{localStorage.setItem(horizonKey,JSON.stringify(profiles));return true;}catch{$('horizon-status').textContent='Browser storage is unavailable. The active horizon still works for this visit; export the plan to keep it.';return false;}}
$('save-horizon').onclick=()=>{try{parseHorizon($('horizon-points').value);const name=$('horizon-name').value.trim();if(!name)throw Error('Name this horizon profile first.');const lat=$('lat').valueAsNumber,lon=$('lon').valueAsNumber,zone=$('zone').value.trim();const p={name,lat,lon,zone,text:$('horizon-points').value,enabled:$('use-horizon').checked,margin:Number($('horizon-margin').value),moonSeparation:Number($('moon-separation').value)};readProfiles(JSON.stringify([p]));const index=profiles.findIndex(p=>p.name===name);if(index>=0)profiles[index]=p;else{if(profiles.length>=20)throw Error('Remove a saved profile before adding more than 20.');profiles.push(p);}showProfiles();if(persistProfiles())$('horizon-status').textContent='Saved this horizon and observing coordinates only in this browser. A profile with the same name is replaced.';}catch(e){$('horizon-status').textContent=e.message;}};
$('load-horizon').onclick=()=>{if($('saved-horizons').value==='')return;const p=profiles[Number($('saved-horizons').value)];if(!p)return;invalidatePlan();clearPreset();if(!chosenDate)$('date').value=dateAt(new Date(),p.zone);$('horizon-name').value=p.name;$('horizon-points').value=p.text;$('horizon-margin').value=String(p.margin??2);$('moon-separation').value=String(p.moonSeparation??0);$('lat').value=p.lat;$('lon').value=p.lon;$('zone').value=p.zone;$('site').value='custom';$('use-horizon').checked=p.enabled!==false;$('horizon-status').textContent='Loaded '+p.name+'. Calculate sky to apply this saved site and horizon.';};
$('delete-horizon').onclick=()=>{if($('saved-horizons').value==='')return;profiles.splice(Number($('saved-horizons').value),1);showProfiles();if(persistProfiles())$('horizon-status').textContent='Removed the saved profile. The current form is unchanged.';};
showProfiles();

const groups=new Map();
for(const p of choices) {
  if (!groups.has(p.group)) {
    const group=document.createElement('optgroup');
    group.label=p.group;
    groups.set(p.group,group);
    $('photo-place').append(group);
  }
  groups.get(p.group).append(new Option(p.name,p.id));
}
const stationName = p => p.name + ' tide station ' + p.code + ', ' + p.province;
function clearPreset() {
  const label = $('horizon-name').value;
  if (photoPlaces.some(p => p.name === label) || tideStations.some(p => stationName(p) === label))
    $('horizon-name').value = '';
  $('photo-place').value = '';
  $('photo-place-note').textContent = '';
  $('photo-place-source').hidden = true;
}

function useCoastalPlace(place, name) {
  $('region').value = '';
  $('place-search').value = '';
  showLocations();
  $('site').value = 'custom';
  $('lat').value = place.lat;
  $('lon').value = place.lon;
  $('zone').value = place.zone;
  if (!chosenDate) $('date').value = dateAt(new Date(), place.zone);
  $('horizon-name').value = name;
  $('use-horizon').checked = false;
  $('horizon-status').textContent = name + ' loaded. Save site and horizon to keep this location in this browser.';
}
$('photo-place').onchange = () => {
  const place = choices.find(p => p.id === $('photo-place').value);
  if (!place) { clearPreset(); return; }
  clearPreset();
  if (place.kind==='community') {
    $('use-horizon').checked=false;
    useCommunity(place.community);
    $('horizon-status').textContent='Public site loaded. Check the horizon before applying a saved profile.';
  } else useCoastalPlace(place,place.kind==='station'?stationName(place):place.name);
  $('planner').requestSubmit();
};

function useCommunity(community) {
  $('region').value = community.province;
  $('place-search').value = community.name.slice(0, -4);
  showLocations();
  $('site').value = String(community.id);
  preset();
}

function openLinkedNight() {
  imported = readGeometry(location.hash);
  if (imported) {
    const community = locations.find(p=>!p.observatory && p.lat===imported.lat && p.lon===imported.lon && p.zone===imported.zone);
    if (community) useCommunity(community);
    else useCoastalPlace(imported,'Linked observing site');
    $('use-horizon').checked=false;
    $('date').value=imported.date;
    chosenDate=true;
    inspectLinkedTime=true;
    return;
  }
  const query = new URLSearchParams(location.search);
  const photo = photoPlaces.find(p => p.id === query.get('photo_place'));
  const station = tideStations.find(p => p.id === query.get('tide_station'));
  const capital = Object.hasOwn(capitals, query.get('capital')) && capitals[query.get('capital')];
  const community = capital || locations.find(p => p.display === query.get('community'));
  if (query.has('observatory')) {
    const program = programs.find(p => p.observatory === query.get('observatory'));
    if (!program) throw new Error('Unknown public program. Choose a location and calculate the sky.');
    useCommunity(program);
  } else if (photo) useCoastalPlace(photo, photo.name);
  else if (station) useCoastalPlace(station, stationName(station));
  else if (community) useCommunity(community);
  else if (['photo_place','tide_station','capital','community'].some(key => query.has(key))) {
    throw new Error('Unknown observing site in this link. Choose a location and calculate the sky.');
  }
  if (query.has('date')) {
    $('date').value = query.get('date');
    if (!$('date').checkValidity()) throw new Error('Invalid linked date. Choose a night and calculate the sky.');
    chosenDate = true;
  }
}
function loadPlan() {
  try {
    openLinkedNight();
    build();
    const query = new URLSearchParams(location.search);
    if (!imported && query.has('observatory') && location.hash === '#sky-summary')
      $('sky-summary').focus({preventScroll:true});
    const target = query.get('target');
    if (!imported && current.targets.some(item=>item.id===target)) {
      $('target').value=target;
      renderTargets(); renderCheck(); graph();
    }
    if (imported || location.hash==='#graph') $('altitude').scrollIntoView();
    else if (['#sky-summary','#photography','#altitude','#sessions'].includes(location.hash))
      $(location.hash.slice(1)).scrollIntoView();
  } catch (error) {
    invalidatePlan();
    status(error.message, true);
  }
}
window.addEventListener('load',loadPlan,{once:true});
window.addEventListener('hashchange',()=>{
  if (new URLSearchParams(location.hash.slice(1)).has('lat')) loadPlan();
});

// A separate panel keeps the existing observing plan and its private inputs in place.
async function switchCamera(){
  const active=location.hash==='#satellite-camera';
  $('regular-plan').hidden=active;
  $('satellite-camera').hidden=!active;
  if(active){
    const {showCamera}=await import('./camera.mjs');
    if(location.hash==='#satellite-camera'){
      $('camera-title').focus({preventScroll:true});
      $('satellite-camera').scrollIntoView();
      await showCamera(current?.settings);
    }
  }else if(['#sky-summary','#place-search'].includes(location.hash)){
    $(location.hash.slice(1)).scrollIntoView();
  }
}
window.addEventListener('load',switchCamera,{once:true});
window.addEventListener('hashchange',switchCamera);
