import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {intervals,compose,project} from '../web/frame.mjs';
import {sampler,observerAt,predict} from '../web/satellite-orbits.mjs';
import {nightBounds} from '../web/model.mjs';
test('wraps north and rejects directions behind camera',()=>{
  assert(Math.abs(project({azimuth:1,elevation:0},{azimuth:359,elevation:0})[0]-Math.tan(2*Math.PI/180))<1e-8);
  assert.equal(project({azimuth:180,elevation:0},{azimuth:0,elevation:0}),null);
});
test('local obstructions split a single sighting',()=>{
  const samples=[20,20,10,20,20].map((elevation,time)=>({time,elevation,visible:true,azimuth:30}));
  assert.deepEqual(intervals([{samples}],{threshold:10,horizon:[[0,15]]}).map(x=>[x.start,x.end]),[[0,1],[3,4]]);
});
test('fixed ISS example projects the centre and clips a long lens trail',()=>{
  const {objects:[{omm}]}=JSON.parse(readFileSync(new URL('../web/iss-replay.json',import.meta.url)));
  const o=observerAt(49.1044,-122.6607,0), at=sampler(omm,o);
  const [,pass]=intervals(predict(omm,o,...nightBounds('2026-12-16','America/Vancouver'),10),{threshold:10});
  assert(pass.peak.elevation>80);
  const mid=(pass.start+pass.end)/2;
  const shot=f=>compose(at,pass,mid,[36,24],f,15,'track');
  assert.equal(shot(24).seconds,15);
  assert(shot(300).seconds<15);
  assert(shot(300).points.flat().every(p=>Math.abs(p)<=1));
});
