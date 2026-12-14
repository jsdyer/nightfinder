import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sessionCheck} from '../web/session-check.mjs';
import {cloudSummary} from '../web/photography.mjs';

const choices={duration:[30,60,90,120],'session-cloud':[20,40,60],alt:[10,20,30,45],
  'moon-separation':[0,20,30,45,60],'horizon-margin':[0,2,5,10]};
function night(count, settings={}) {
  const points=Array.from({length:count},(_,i)=>({t:i*360000,altitude:39,azimuth:150,moonSeparation:23}));
  return {
    paths:{M13:points}, targets:[{id:'M13',name:'Hercules Cluster'}],
    samples:points.map(({t})=>({t,sun:-20,moon:-5})),
    settings:{horizon:[],moonSeparation:0,threshold:30,...settings},
  };
}
function check(sky,minutes=60,moon=false,cloud=null){
  return sessionCheck(sky,'M13',minutes,moon,cloud,choices);
}

test('a window of about three quarters of an hour fits 30 but not 60 minutes',()=>{
  const sky=night(12);
  sky.samples.forEach((s,i)=>{ if(i<2||i>9)s.sun=-18; });
  const result=check(sky);
  assert.equal(result.block,undefined);
  assert.equal(result.best.startIndex,2);
  assert.equal(result.best.end-result.best.start,42*60000);
  assert.equal(result.change.id,'duration');
  assert.equal(result.change.value,30);
  assert.deepEqual(check(sky,30).block,result.change.block);
  assert.equal(check(sky,30).change,null);
});
test('a single failing sample splits both adjacent bands',()=>{
  const sky=night(11);
  sky.paths.M13[5].altitude=25;
  const result=check(sky);
  assert.deepEqual(result.bands.find(row=>row.key==='alt').values,
    [true,true,true,true,false,false,true,true,true,true]);
  assert.equal(result.best.end,4*360000);
  assert.equal(result.change.id,'alt');
  assert.equal(result.change.value,20);
  assert.equal(sky.settings.threshold,30);
});
test('Moon rule, separation, and obstruction margin are tested individually',()=>{
  const sky=night(11);
  sky.samples[5].moon=10;
  assert.equal(check(sky,60,true).change.id,'moon-rule');
  sky.settings.moonSeparation=30;
  assert.equal(check(sky).change.id,'moon-separation');
  assert.equal(check(sky).change.value,20);
  assert.equal(check(sky,60,true).change,null);
  const h=night(11,{horizon:[[0,36]],horizonMargin:5});
  assert.equal(check(h).change.id,'horizon-margin');
  assert.equal(check(h).change.value,2);
  h.settings.horizon=[[0,90]];
  assert.equal(check(h).change,null);
  assert.equal(check(h).best,null);
  assert.deepEqual(check(h).nearest.blocked,['Horizon + 5°']);
  assert.equal(check(h).highlight.startIndex,0);
  sky.samples.forEach(s=>s.sun=-17.9);
  assert.equal(check(sky).polarDay,true);
  assert.equal(check(sky).highlight,null);
  assert.equal(check(sky).change,null);
});
test('geometry survives unknown clouds without letting partial evidence pass',()=>{
  const sky=night(11);
  const hourly={time:[0,3600],cloud_cover:[10,null]};
  const cloud={maximum:20,summary:w=>cloudSummary(hourly,w)};
  const result=check(sky,60,false,cloud);
  assert.equal(result.geometry.end,3600000);
  assert.equal(result.best.end,1800000);
  assert.equal(result.change.id,'duration');
  assert.equal(result.bands.find(row=>row.key==='cloud').values.at(-1),null);
  hourly.cloud_cover=[null,null];
  const unknown=check(sky,60,false,cloud);
  assert.equal(unknown.block,undefined);
  assert.equal(unknown.best,null);
  assert.equal(unknown.change.value,'any');
  hourly.cloud_cover=[30,40];
  assert.equal(check(sky,60,false,cloud).change.value,40);
});
