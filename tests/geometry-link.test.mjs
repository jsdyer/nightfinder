import test from 'node:test';
import assert from 'node:assert/strict';
import {readGeometry,geometryHome,geometryLink,nearestSample} from '../web/geometry-link.mjs';
import {nightBounds} from '../web/model.mjs';

const site={lat:49.105,lon:-122.658,zone:'America/Vancouver',horizonName:'Private site'};
const target={name:'Orion Nebula',ra:5.588138888888889,dec:-5.391111111111111};
const evening=Date.parse('2026-12-21T02:00:00Z');
const url=new URL(geometryLink(site,evening,target));
test('fixed directions round trip in fragments without a private label or query',()=>{
  assert.equal(url.search,'');
  assert.ok(!url.href.includes('Private'));
  const result=readGeometry(url.hash);
  assert.equal(result.target.id,'M42');
  assert.equal(result.target.ra,target.ra);
  assert.equal(result.target.dec,target.dec);
  assert.equal(result.date,'2026-12-20');
  assert.equal(result.time,evening);
  assert.equal(nightBounds(result.date,site.zone)[0],Date.parse('2026-12-20T19:00:00Z'));
  assert.equal(geometryLink(site,evening,{name:'Moon'}),geometryHome);
});
test('morning belongs to preceding night, even across a year boundary',()=>{
  const t=Date.parse('2027-01-01T15:59:00Z');
  const result=readGeometry(new URL(geometryLink(site,t,{name:'Sirius',ra:6.75,dec:-16.72})).hash);
  assert.equal(result.date,'2026-12-31');
  assert.equal(result.target.id,'geometry');
  assert.equal(result.target.name,'Sirius');
  assert.equal(nearestSample([{t:t-350000},{t:t+10000}],t),1);
});
test('reject bad coordinates, missing values and normalized impossible dates',()=>{
  assert.equal(readGeometry('#graph'),null);
  for(const [key,value] of [['lat',''],['lon','181'],['zone','Not/A_Zone'],['ra','24'],['dec','Infinity'],['at','2026-02-30T01:00:00Z']]){
    const p=new URLSearchParams(url.hash.slice(1));
    p.set(key,value);
    assert.throws(()=>readGeometry('#'+p));
  }
});
