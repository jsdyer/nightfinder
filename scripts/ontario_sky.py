"""Rebuild the London sight lines from NASA GEO vectors and Kareta et al. table 4."""
from math import sin,cos,atan2,hypot,radians,degrees,sqrt
from datetime import datetime, timezone
from xml.etree import ElementTree as ET
from pathlib import Path
import json,sys,urllib.request

BASE='https://sscweb.gsfc.nasa.gov/WS/sscr/2/locations/{}/20221119T060000Z,20221119T110000Z/geo'
NAMES='iss aqua aura landsat8 noaa15 noaa18 noaa19 swarmb timed'.split()
LAT,LON=map(radians,(42.9849,-81.2453))

def xyz(a,b,h):
    e2=0.00669437999014
    n=6378.137/sqrt(1-e2*sin(a)**2)
    return ((n+h)*cos(a)*cos(b),(n+h)*cos(a)*sin(b),(n*(1-e2)+h)*sin(a))

def view(point):
    x,y,z=[a-b for a,b in zip(point,xyz(LAT,LON,0))]
    east=-sin(LON)*x+cos(LON)*y
    radial=cos(LON)*x+sin(LON)*y
    north=-sin(LAT)*radial+cos(LAT)*z
    up=cos(LAT)*radial+sin(LAT)*z
    return [round(degrees(atan2(east,north))%360,1),round(degrees(atan2(up,hypot(east,north))),1)]

def fire(t):
    a=xyz(radians(43.005573),radians(-81.660808),95.455)
    b=xyz(radians(43.191669),radians(-79.440835),21.214)
    return view([x+(y-x)*t for x,y in zip(a,b)])

def track(raw):
    doc=ET.fromstring(raw)
    for el in doc.iter():el.tag=el.tag.split('}')[-1]
    assert doc.findtext('.//CoordinateSystem')=='Geo'
    times=[datetime.fromisoformat(el.text.replace('Z','+00:00')).timestamp() for el in doc.findall('.//Time')]
    points=list(zip(*[[float(t.text) for t in doc.findall('.//Coordinates/'+axis)] for axis in 'XYZ'],strict=True))
    assert len(times)==len(points)
    event=datetime.fromisoformat('2022-11-19T08:26:40.273+00:00').timestamp()
    at=None
    windows=[]
    prev=None
    for j,(time,pt) in enumerate(zip(times,points)):
        if j and 0<time-prev<=120 and prev<=event<=time:
            at=view([a+(b-a)*(event-prev)/(time-prev) for a,b in zip(points[j-1],pt)])
        az,alt=view(pt)
        if alt>0:
            hm=datetime.fromtimestamp(time,timezone.utc).strftime('%H:%M')
            if not j or time-prev>120 or view(points[j-1])[1]<=0:windows.append([hm,hm,alt,hm])
            w=windows[-1]
            w[1]=hm
            if alt>w[2]:w[2:]=alt,hm
        prev=time
    assert at is not None
    return dict(at=at,windows=windows)

if __name__=='__main__':
    def read(n):
        if len(sys.argv)>1:return (Path(sys.argv[1])/('orbit'+n)).read_bytes()
        with urllib.request.urlopen(BASE.format(n),timeout=60) as response:return response.read()
    data=dict(path=[fire(t/100) for t in range(101)],satellites={n:track(read(n)) for n in NAMES})
    out=Path(__file__).resolve().parents[1]/'web/explain-the-light/sky.json'
    out.parent.mkdir(exist_ok=True,parents=True)
    out.write_text(json.dumps(data,indent=1)+'\n')
