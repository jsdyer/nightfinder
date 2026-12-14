import {localFormatter} from './local-time.mjs';
import {sessionCheck} from './session-check.mjs';

const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{
  const node=document.createElement(tag);
  node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
};
const minutes=run=>Math.round((run.end-run.start)/60000);

export function showCheck(sky, duration, moonDown, cloud, apply, inspect) {
  const id=$('target').value;
  const filters=['duration','session-cloud','alt','moon-separation','horizon-margin'];
  const choices=Object.fromEntries(filters.map(key=>[key,
    [...$(key).options].map(option=>Number(option.value)).filter(Number.isFinite)]));
  const {target,bands,times,block,best,nearest,change,highlight,geometry,polarDay} =
    sessionCheck(sky,id,duration,moonDown,cloud,choices);
  const zone=sky.settings.zone;
  const stamp=localFormatter('en-CA',{timeZone:zone, month:'short',day:'numeric',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'});
  const clock=localFormatter('en-CA',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const describe=run=>minutes(run)+' min · '+stamp.format(run.start)+' – '+stamp.format(run.end);
  const start=times[0],end=times.at(-1),length=end-start;
  const locate=(node,range)=>{
    node.style.left=(100*(range.start-start)/length)+'%';
    node.style.width=(100*(range.end-range.start)/length)+'%';
    return node;
  };
  $('session-target').value=id;
  $('check-title').textContent=target.name+' · '+duration+' minutes';
  $('check-message').textContent=block ? 'Best session · '+describe(block)
    : polarDay ? 'No astronomical darkness at this site tonight. Try a different date or observing site.'
    : best ? 'Longest available stretch · '+describe(best)+' ('+(duration-minutes(best))+' minutes short).'
    : 'No continuous interval meets all selected filters.';
  $('check-geometry').textContent=geometry ? 'Longest stretch ignoring clouds · '+describe(geometry)
    : 'No continuous interval meets the sky and horizon settings alone.';
  $('check-geometry').hidden=!cloud;
  $('check-action').hidden=!change;
  $('check-action').textContent=change?.label || '';
  $('check-action').onclick=change ? ()=>apply(change) : null;
  $('check-note').textContent=change
    ? change.label+' to recover '+describe(change.block)+'.'
    : block ? 'The highlighted session has the most clearance at its lowest point.'
    : nearest ? 'Closest dark interval · '+describe(nearest)+'. Blocked or unknown · '+nearest.blocked.join(', ')+'. No single filter change restores a session.'
    : polarDay ? '' : 'No single change among the available filters yields a full session. Try another target or night.';
  $('check-inspect').hidden=!highlight;
  $('check-inspect').onclick=highlight ? ()=>inspect(highlight.startIndex) : null;

  const axis=el('div','check-axis');
  for(const fraction of [0,.5,1])axis.append(el('span','',clock.format(start+length*fraction)));
  const key=el('div','check-label','Local time');
  const timeline=$('check-bands'),text=$('check-list');
  timeline.replaceChildren(key,axis);
  text.replaceChildren();
  for(const band of bands){
    const track=el('div','check-track');
    const summary=[];
    for(const run of band.runs){
      const state=run.value===null?'Unknown':run.value?'Pass':'Blocked';
      const range=state+' · '+describe(run);
      const bar=locate(el('i','segment '+state.toLowerCase()),run);
      bar.title=range;
      track.append(bar);
      if(run.value!==false)summary.push(range);
    }
    if(highlight)track.append(locate(el('i','check-highlight'),highlight));
    timeline.append(el('div','check-label',band.label),track);
    const row=el('li','');
    row.append(el('strong','',band.label+' · '),summary.join(' / ') || 'No passing intervals');
    text.append(row);
  }
  $('check-caption').textContent=sky.settings.name+' · '+sky.settings.date+' at noon to the following noon · '+zone+
    '. Turquoise passes. Dark gaps fail.'+(cloud?' Stripes mean the forecast is unknown.':'')+
    (highlight?' Gold outlines the '+(block?'best session.':nearest?'closest failed interval.':change && change.id!=='duration'?'proposed session after one change.':'longest available stretch.'):'');
}
