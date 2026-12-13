import {clearance} from './horizon.mjs';
const rad = Math.PI / 180;
export function intervals(passes,settings) {
  const result=[];
  for(const pass of passes) {
    let segment=[];
    function finish(){
      if(segment.length>1){
        const peak=segment.reduce((a,b)=>a.elevation>b.elevation?a:b);
        result.push({start:segment[0].time,end:segment.at(-1).time,peak});
      }
      segment=[];
    }
    for(const p of pass.samples) {
      if(p.visible && clearance({azimuth:p.azimuth,altitude:p.elevation},settings)>=0) segment.push(p);
      else finish();
    }
    finish();
  }
  return result;
}
// Gnomonic projection in the local right/up/optical-axis basis.
export function project(point,aim,roll=0) {
  const alt=point.elevation*rad, centre=aim.elevation*rad, da=(point.azimuth-aim.azimuth)*rad;
  const depth=Math.sin(alt)*Math.sin(centre)+Math.cos(alt)*Math.cos(centre)*Math.cos(da);
  if(depth<=0.00001)return null;
  const x=Math.cos(alt)*Math.sin(da)/depth;
  const y=(Math.sin(alt)*Math.cos(centre)-Math.cos(alt)*Math.sin(centre)*Math.cos(da))/depth;
  return [x*Math.cos(roll)+y*Math.sin(roll), y*Math.cos(roll)-x*Math.sin(roll)];
}
export function compose(at,pass,centre,sensor,lens,exposure,orientation) {
  const aim=at(centre,true);
  const [u,v]=project(at(centre+100),aim);
  const roll=orientation==='track'?Math.atan2(v,u):Number(orientation)*rad;
  const [w,h]=sensor;
  const fov=sensor.map(mm=>2*Math.atan(mm/(2*lens))/rad);
  const span=1000*exposure;
  const shutter=centre-span/2;
  const inside=p=>p && Math.abs(p[0])<=1 && Math.abs(p[1])<=1;
  function coords(t) {
    const p=project(at(t),aim,roll);
    return p?[2*lens*p[0]/w,2*lens*p[1]/h]:null;
  }
  // Sample either side of the centre up to the shutter bounds or window edge.
  const halves=[-1,1].map(sign=>{
    const limit=Math.min(span/2,sign<0?centre-pass.start:pass.end-centre);
    const points=[[0,0]];
    let cursor=0;
    while(cursor<limit){
      const next=Math.min(cursor+250,limit);
      const p=coords(centre+sign*next);
      if(!inside(p)){
        let upper=next;
        for(let n=0;n<15;n++) {
          const middle=(cursor+upper)/2;
          if(inside(coords(centre+sign*middle)))cursor=middle;
          else upper=middle;
        }
        points.push(coords(centre+sign*cursor));
        break;
      }
      points.push(p);
      cursor=next;
    }
    return {points,ms:cursor};
  });
  return {aim,shutter,roll:roll/rad,points:halves[0].points.reverse().concat(halves[1].points.slice(1)),fov,
    seconds:(halves[0].ms+halves[1].ms)/1000};
}
