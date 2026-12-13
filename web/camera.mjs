import {intervals, compose} from './frame.mjs';
import {observerAt,predict,sampler,direction,forecastEnd,tentative} from './satellite-orbits.mjs';
import {nightBounds} from './model.mjs';
import {localFormatter} from './local-time.mjs';
const $ = id => document.getElementById('cam-'+id);
const fixed={name:'Langley, BC',lat:49.1044,lon:-122.6607,zone:'America/Vancouver',date:'2026-12-16',threshold:10,horizon:[]};
let generation=0, windows=[], clock;
function verb(angle){return angle.toFixed(1)+'°'}
const fmt = ms=>clock.format(new Date(ms));
function trace(){
  const pass=windows[Number($('pass').value)];
  const board=$('svg');
  board.replaceChildren();
  $('stats').textContent=$('how').textContent='';
  if (!pass) return;
  const t=pass.start+Number($('time').value)*1000;
  $('moment').textContent=fmt(t);
  if(!['lens','seconds'].every(k=>$(k).value && $(k).validity.valid)){
    $('stats').textContent='Use 6 to 6,000 mm and an exposure of 0.1 to 120 seconds.';
    return;
  }
  const lens=+$('lens').value, exposure=+$('seconds').value;
  const sensor=$('sensor').value.split(',').map(Number);
  const frame=compose(pass.at,pass,t,sensor,lens,exposure,$('rotate').value);
  const {aim,points,shutter,fov,seconds,roll}=frame;
  const W=600,H=W*sensor[1]/sensor[0];
  board.setAttribute('viewBox','0 0 '+W+' '+H);
  function shape(tag,attributes){
    const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attributes))n.setAttribute(k,v);
    board.append(n);
  }
  for(const f of [1/3,2/3]){
    shape('path',{d:'M'+f*W+' 0v'+H+' M0 '+f*H+'h'+W,stroke:'#324363'});
  }
  shape('path',{d:'M270 '+H/2+'h60 M300 '+(H/2-30)+'v60',stroke:'#92a5c4','stroke-width':1.5});
  const xy=points.map(([x,y])=>[(1+x)*W/2,(1-y)*H/2]);
  shape('polyline',{points:xy.map(p=>p.join(',')).join(' '),stroke:'#ffdc8f','stroke-width':4,fill:'none'});
  for (const [p,color] of [[xy[0],'#81f4d7'],[xy.at(-1),'#ff927d']]){
    shape('circle',{cx:p[0],cy:p[1],r:8,fill:color});
  }
  const [a,b]=xy[0], [x,y]=xy.at(-1);
  $('how').textContent='Mint start to coral end · '+(Math.abs(x-a)<2?'':x>a?'rightward':'leftward')+
    (Math.abs(y-b)<2?'':y>b?' down':' up')+'. Point '+direction(aim.azimuth)+' at '+verb(aim.azimuth)+' true, '+verb(aim.elevation)+' above level. Camera rotation '+verb(roll)+' counterclockwise in the view.';
  $('stats').textContent='Open shutter '+fmt(shutter)+'. '+seconds.toFixed(2)+' s inside this frame and visible window out of '+exposure+' s. Frame '+fov.map(verb).join(' × ')+'.'+(seconds<exposure-.01?' Try a wider lens, shorter exposure or a different aim time.':'');
  $('data').textContent='NORAD '+pass.omm.NORAD_CAT_ID+' · orbit epoch '+pass.omm.EPOCH+' · data retrieved '+pass.retrieved+'.'+(tentative(pass.omm.EPOCH,pass.end)?' Tentative beyond seven days from orbit epoch.':'');
}
function choose(){
  const pass=windows[+$('pass').value];
  $('time').max=Math.floor((pass.end-pass.start)/1000);
  $('time').value=Math.round((pass.end-pass.start)/2000);
  trace();
}
async function find(plan) {
  const id=++generation;
  windows=[];
  $('controls').hidden=true;
  $('data').textContent='';
  const site=plan||fixed;
  $('state').textContent='Calculating passes…';
  try {
    const response=await fetch(plan?'/satpasses/elements.json':'./iss-replay.json',{cache:'no-cache',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(generation!==id)return;
    const [start,end]=nightBounds(site.date,site.zone);
    clock=localFormatter('en-CA',{timeZone:site.zone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    const observer=observerAt(site.lat,site.lon,0);
    const stop=plan?start+7*86400000:end;
    let count=0;
    for(const {name,omm} of data.objects){
      const until=forecastEnd(omm.EPOCH,start,stop);
      if(!until)continue;
      count++;
      const at=sampler(omm,observer);
      for(const segment of intervals(predict(omm,observer,start,until,site.threshold),site)){
        windows.push({...segment,name,omm,at,retrieved:data.retrieved});
      }
    }
    windows.sort((a,b)=>plan?a.start-b.start:b.peak.elevation-a.peak.elevation);
    const context=(plan?'Plan · ':'Fixed example · ')+site.name+' · '+site.date+' · '+site.zone+' · '+site.threshold+'° minimum'+(site.horizon?.length?' · horizon enabled':'');
    if(!windows.length){
      $('state').textContent=context+'. '+(count?'No qualifying pass found. Lower your minimum altitude or try another date.':'This date is outside the snapshot range. Choose a date near '+data.retrieved.slice(0,10)+' or try the Langley example.');
      return;
    }
    $('state').textContent=context+'. '+(plan?'Up to seven days from local noon. Check dates before planning.':'A modelled ISS pass on the morning of December 17, 2026. This is a reconstruction.');
    $('pass').replaceChildren(...windows.map((w,i)=>new Option(w.name+' · '+fmt(w.start)+' – '+fmt(w.end)+' · peak '+Math.round(w.peak.elevation)+'°',i)));
    $('sensor').value=plan?site.sensor.join(','):'36,24';
    $('lens').value=plan?site.focal:35;
    $('controls').hidden=false;
    choose();
  } catch {
    if(id===generation)$('state').textContent='The orbit snapshot could not be loaded. Retry or select the saved example.';
  }
}
let current;
export function showCamera(plan){
  current=plan;
  $('location').textContent=plan?'Your plan · '+plan.name+' · '+plan.date+' · '+plan.focal+' mm. Select Find passes to use it.':'Choose a site and calculate the sky before using your own plan.';
  $('live').disabled=!plan;
  if(!$('sensor').length){
    $('sensor').replaceChildren(...Array.from(document.getElementById('sensor').options,o=>new Option(o.text,o.value)));
    $('demo').onclick=()=>find();
    $('live').onclick=()=>find(current);
    $('pass').onchange=choose;
    for(const key of ['lens','seconds','sensor','rotate','time'])$(key).oninput=trace;
    for(const button of $('lenses').children)button.onclick=()=>{$('lens').value=button.textContent;trace();};
  }
  return find();
}
