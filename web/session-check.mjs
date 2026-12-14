import {observingSessions} from './model.mjs';
import {horizonAt, moonAllowed} from './horizon.mjs';

// Every band represents an interval between adjacent samples, with both
// endpoints checked. A lone passing sample has no usable duration.
export function stretches(times, values) {
  const runs = [];
  for (let i = 0; i < values.length; i++) {
    const run = runs.at(-1);
    if (run && run.value === values[i]) run.end = times[i+1];
    else runs.push({value:values[i], start:times[i], end:times[i+1], startIndex:i});
  }
  return runs;
}

function longest(runs) {
  return runs.reduce((best,run)=>run.value === true && (!best || run.end-run.start > best.end-best.start) ? run : best,null);
}

// With no passing stretch and no single fix, show the full dark window
// with the fewest blocked or unknown six-minute filter checks.
function closestFailure(times,bands,minutes) {
  const steps=minutes/6;
  const checks=bands.filter(b=>!['all','geometry','dark'].includes(b.key));
  const darkness=bands.find(b=>b.key==='dark');
  let nearest=null;
  for (let i=0; i+steps<times.length; i++) {
    if (times[i+steps]-times[i]!==minutes*60000 || !darkness.values.slice(i,i+steps).every(Boolean)) continue;
    const blocked=[];
    let count=0;
    for (const band of checks) {
      const failures=band.values.slice(i,i+steps).filter(v=>v!==true).length;
      if (failures) blocked.push(band.label);
      count+=failures;
    }
    if (!nearest || count<nearest.count)
      nearest={start:times[i],end:times[i+steps],startIndex:i,count,blocked};
  }
  return nearest;
}

// Reuse the actual session solver for every proposed change. Never offer to
// remove a physical obstruction or count an unknown forecast as clear.
function alternative(sky, minutes, moonDown, cloud, choices) {
  const {settings} = sky;
  const lower = (id,v) => choices[id].filter(n=>n<v).sort((a,b)=>b-a);
  const trials = [];
  for (const value of lower('duration',minutes))
    trials.push({id:'duration', value, label:'Shorten to '+value+' minutes', minutes:value});
  if (cloud) {
    for (const value of choices['session-cloud'].filter(n=>n>cloud.maximum).sort((a,b)=>a-b))
      trials.push({id:'session-cloud', value, label:'Allow up to '+value+'% cloud', cloud:{...cloud, maximum:value}});
    trials.push({id:'session-cloud', value:'any', label:'Ignore forecast for geometry only', cloud:null});
  }
  if (moonDown) trials.push({id:'moon-rule', value:'any', label:'Allow the Moon above the horizon', moonDown:false});
  const filters = [
    ['moon-separation','moonSeparation','Set Moon separation to '],
    ['alt','threshold','Set minimum altitude to '],
  ];
  if (settings.horizon?.length) filters.push(['horizon-margin','horizonMargin','Set obstruction clearance to ']);
  for (const [id,key,label] of filters) {
    for (const value of lower(id,settings[key]))
      trials.push({id,value,label:label+value+'°', settings:{...settings,[key]:value}});
  }
  for (const trial of trials) {
    const [block] = observingSessions(trial.settings ? {...sky,settings:trial.settings} : sky,
      trial.minutes ?? minutes, trial.moonDown ?? moonDown, 'cloud' in trial ? trial.cloud : cloud);
    if (block) return {id:trial.id, value:trial.value, label:trial.label, block};
  }
  return null;
}

export function sessionCheck(sky, id, minutes, moonDown, cloud, choices) {
  const target = sky.targets.find(t=>t.id===id);
  const one = {...sky, targets:[target]};
  const {settings,samples} = sky, points=sky.paths[id];
  const times=points.map(p=>p.t);
  const bands=[];
  function add(key,label,values) {
    const band={key,label,values,runs:stretches(times,values)};
    bands.push(band);
    return band;
  }
  function pair(key,label,test) {
    const values=points.map((p,i)=>test(p,samples[i]));
    add(key,label,values.slice(1).map((v,i)=>v && values[i]));
  }
  pair('dark','Dark sky',(_,s)=>s.sun < -18);
  pair('alt','Altitude ≥ '+settings.threshold+'°',p=>p.altitude>=settings.threshold);
  if (settings.horizon?.length) {
    const margin=settings.horizonMargin || 0;
    pair('horizon','Horizon + '+margin+'°',p=>p.altitude>=horizonAt(settings.horizon,p.azimuth)+margin);
  }
  if (moonDown) pair('moon','Moon down',(_,s)=>s.moon<0);
  if (settings.moonSeparation && id!=='Moon')
    pair('separation','Moon gap ≥ '+settings.moonSeparation+'°',(p,s)=>moonAllowed(p,s,settings.moonSeparation,id));

  const geometry=add('geometry','Geometry',times.slice(1).map((_,i)=>bands.every(b=>b.values[i])));
  let all=geometry;
  if (cloud) {
    const cover=add('cloud','Cloud ≤ '+cloud.maximum+'%',times.slice(1).map((end,i)=>{
      const forecast=cloud.summary({start:times[i],end});
      return forecast ? forecast.maximum<=cloud.maximum : null;
    }));
    all=add('all','With forecast',geometry.values.map((v,i)=>v && cover.values[i]));
  }
  const [block] = observingSessions(one,minutes,moonDown,cloud);
  const best = longest(all.runs);
  const polarDay = samples.every(s=>s.sun>=-18);
  const change = block || polarDay ? null : alternative(one,minutes,moonDown,cloud,choices);
  const nearest = block || best || change || polarDay ? null : closestFailure(times,bands,minutes);
  const highlight = block || (change && change.id!=='duration' ? change.block : best) || nearest;
  return {times,bands,target,block,change,highlight,best,nearest,geometry:longest(geometry.runs),polarDay};
}
