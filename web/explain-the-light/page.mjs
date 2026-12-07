const slider=document.querySelector('#moment'),dot=document.querySelector('#dot'),line=document.querySelector('#track');
function update(){
 const point=line.points.getItem(+slider.value),x=190-point.x,y=190-point.y;
 const az=(Math.atan2(x,y)*180/Math.PI+360)%360,alt=90-90*Math.hypot(x,y)/145;
 dot.setAttribute('cx',point.x);dot.setAttribute('cy',point.y);
 const label=slider.value+'% along the path · bearing '+az.toFixed(1)+'°, elevation '+alt.toFixed(1)+'°';
 document.querySelector('output').textContent=label;
 slider.setAttribute('aria-valuetext',label);
}
slider.addEventListener('input',update);update();