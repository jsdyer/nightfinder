"""Verify horizon persistence and observing constraints at the Pages subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
import json, shutil, tempfile, threading
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
def main():
 with tempfile.TemporaryDirectory() as temp:
  shutil.copytree(ROOT/'dist',Path(temp)/'nightfinder')
  (Path(temp)/'assets').mkdir();(Path(temp)/'assets/tool-metrics.js').write_text('')
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=temp));threading.Thread(target=server.serve_forever,daemon=True).start()
  try:
   with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH'));page=browser.new_page(viewport={'width':1280,'height':900});errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    base=f'http://127.0.0.1:{server.server_port}/nightfinder/'
    page.set_viewport_size({'width':320,'height':700})
    page.goto(base+'?community=Vancouver%2C+BC&date=2027-01-10#sky-summary')
    expect(page.locator('#sky-title')).to_have_text('Vancouver, BC · night of 2027-01-10')
    expect(page.locator('#night-rows tr').first).to_contain_text('GMT-7')
    expect(page.locator('#photo-rows tr').first).to_contain_text('GMT-7')
    expect(page.locator('#moon-down')).to_contain_text('10 h 29 min')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#date').fill('2027-01-11')
    expect(page.locator('#export')).to_be_hidden()
    expect(page.locator('#sky-summary')).to_be_hidden()
    page.get_by_role('button',name='Calculate sky').click()
    page.locator('#share-night').click()
    expect(page.locator('#sky-title')).to_have_text('Vancouver, BC · night of 2027-01-11')
    page.locator('#lat').fill('49.23456')
    page.get_by_role('button',name='Calculate sky').click()
    assert page.locator('#share-night').get_attribute('href') is None
    assert '49.23456' not in page.locator('#tide-link').get_attribute('href')
    for key,code in [('vancouver','07735'),('point-atkinson','07795'),('victoria','07120'),('tofino','08615'),('halifax','00490'),('yarmouth','00365'),('saint-john','00065')]:
     page.goto(base+'?tide_station='+key+'&date=2027-01-10#photography')
     expect(page.locator('#photo-site')).to_contain_text(code)
     if key=='vancouver':
      expect(page.locator('#lat')).to_have_value('49.2863')
      expect(page.locator('#lon')).to_have_value('-123.0997')
     params=parse_qs(urlsplit(page.locator('#tide-link').get_attribute('href')).query)
     assert params=={'mode':['day'],'day_station':[key],'day_date':['2027-01-10']}
    for capital in ['AB','NT']:
     page.goto(base+'?capital='+capital+'&date=2027-01-10')
     expect(page.locator('#photo-rows tr').first).to_contain_text('GMT-6')
    page.locator('#photo-place').select_option('station-tofino')
    expect(page.locator('#photo-site')).to_contain_text('08615')
    assert 'day_station=tofino' in page.locator('#tide-link').get_attribute('href')
    assert 'tide_station=tofino' in page.locator('#share-night').get_attribute('href')
    page.locator('#photo-place').select_option('community-Cambridge Bay, NU')
    expect(page.locator('#sky-title')).to_contain_text('Cambridge Bay, NU · night of 2027-01-10')
    expect(page.locator('#sky-idea')).to_contain_text('June 21')
    assert 'day_station=' not in page.locator('#tide-link').get_attribute('href')
    assert 'photo_place=' not in page.locator('#tide-link').get_attribute('href')
    page.locator('#share-night').click()
    expect(page.locator('#photo-place')).to_have_value('community-Cambridge Bay, NU')
    page.get_by_text('Try a different sky',exact=True).click()
    page.get_by_role('link',name='June 21, 2027',exact=True).click()
    expect(page.locator('#dark')).to_have_text('No astronomical darkness')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for bad in ['tide_station=unknown','community=unknown','date=2027-02-30']:
     page.goto(base+'?'+bad)
     expect(page.locator('#status.error')).to_be_visible()
     expect(page.locator('#results')).to_be_hidden()
    page.set_viewport_size({'width':1280,'height':900})
    page.goto(base)
    expect(page.get_by_role('heading', level=1)).to_have_text('Canadian Night Sky Planner')
    expect(page.locator('#sky-summary')).to_be_visible()
    page.get_by_role('link', name='Compare summer and winter dark hours').click()
    expect(page.locator('tbody tr')).to_have_count(13)
    page.get_by_role('link', name='Iqaluit on 2027-06-21', exact=False).click()
    expect(page.locator('#night-rows tr')).to_have_count(14)
    expect(page.locator('#sky-title')).to_have_text('Iqaluit, NU · night of 2027-06-21')
    expect(page.locator('#night-rows tr').first).to_contain_text('No astronomical darkness')
    page.locator('#night-rows').get_by_role('button', name='2027-06-23').click()
    expect(page.locator('#sky-title')).to_have_text('Iqaluit, NU · night of 2027-06-23')
    with page.expect_download() as darkdl: page.locator('#export').click()
    nights=json.loads(Path(darkdl.value.path()).read_text())['darkNights']
    assert len(nights)==14 and nights[0]['date']=='2027-06-23' and nights[0]['darkMs']==0
    page.get_by_role('link', name='See Peggy’s Cove tonight').click()
    expect(page.locator('#sky-title')).to_contain_text('Peggy’s Cove')
    expect(page.locator('#photo-place')).to_have_value('peggys-cove')
    assert page.locator('#dark').inner_text()
    page.get_by_role('link', name='Choose your community').click()
    expect(page.locator('#place-search')).to_be_focused()
    expect(page.locator('#results')).to_be_visible()
    page.get_by_text('Saved locations, balcony and local horizon',exact=True).click()
    page.locator('#horizon-name').fill('Test balcony')
    page.locator('#horizon-points').fill('0, 90')
    page.locator('#use-horizon').check()
    page.locator('#save-horizon').click();expect(page.locator('#horizon-status')).to_contain_text('Saved')
    page.get_by_role('button',name='Calculate sky').click()
    expect(page.locator('#session-status')).to_contain_text('No target')
    expect(page.locator('#visibility')).to_contain_text('No sample clears your local horizon')
    with page.expect_download() as dl:page.locator('#export').click()
    data=json.loads(Path(dl.value.path()).read_text());assert data['settings']['horizon']==[[0,90]];assert not data['sessions']
    page.reload();expect(page.locator('#results')).to_be_visible()
    page.get_by_text('Saved locations, balcony and local horizon',exact=True).click()
    page.locator('#saved-horizons').select_option(label='Test balcony');page.locator('#load-horizon').click()
    expect(page.locator('#horizon-points')).to_have_value('0, 90');expect(page.locator('#use-horizon')).to_be_checked()
    page.locator('#lat').fill('44.65');expect(page.locator('#use-horizon')).not_to_be_checked()
    page.locator('#photo-place').select_option('peggys-cove')
    expect(page.locator('#lat')).to_have_value('44.491778')
    expect(page.locator('#use-horizon')).not_to_be_checked()
    page.locator('#save-horizon').click()
    page.reload();expect(page.locator('#results')).to_be_visible()
    page.get_by_text('Saved locations, balcony and local horizon',exact=True).click()
    page.locator('#saved-horizons').select_option(label='Peggy’s Cove · Peggys Point, NS');page.locator('#load-horizon').click()
    expect(page.locator('#use-horizon')).not_to_be_checked()
    page.get_by_role('button',name='Calculate sky').click()
    page.locator('#session-cloud').select_option('20')
    expect(page.locator('#session-status')).to_contain_text('Load a cloud forecast')
    page.locator('#photo-place').select_option('stanley-park')
    expect(page.locator('#zone')).to_have_value('America/Vancouver')
    expect(page.locator('#tide-link')).to_have_attribute('href',__import__('re').compile('photo_place=stanley-park'))
    for width,height in [(390,844),(320,700)]:
     page.set_viewport_size({'width':width,'height':height});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'overflow {width}'
    page.evaluate('window.scrollTo(0,0)')
    assert page.get_by_role('link', name='Choose your community').bounding_box()['y'] < 700
    # The same UTC instant crosses two time zones and two very different horizons.
    example='&at=2026-12-21T02%3A00%3A00Z&ra=5.588138888888889&dec=-5.391111111111111&name=Orion+Nebula'
    page.goto(base+'#lat=49.105&lon=-122.658&zone=America%2FVancouver'+example)
    expect(page.locator('#target')).to_have_value('M42')
    expect(page.locator('#values')).to_contain_text('19:00 GMT-7')
    expect(page.locator('#values')).to_contain_text('2.2° below')
    for panel in ['#sky-summary','#geometry']:
     expect(page.locator(panel+' a[href="https://coolcode.ca/connections/orion/"]')).to_be_visible()
    link=page.locator('#geometry-link').get_attribute('href')
    assert link.startswith('https://coolcode.ca/skygeometry/#')
    fields=parse_qs(urlsplit(link).fragment)
    assert fields['at']==['2026-12-21T02:00:00.000Z']
    assert fields['ra']==['5.588138888888889']
    page.locator('#rise').click()
    expect(page.locator('#values')).to_contain_text('above the level horizon')
    assert page.locator('#geometry-link').get_attribute('href')!=link
    page.locator('#peak').click()
    expect(page.locator('#values')).to_contain_text('above the level horizon')
    page.locator('#target').select_option('Jupiter')
    expect(page.locator('#geometry-link')).to_have_attribute('href','https://coolcode.ca/skygeometry/')
    page.goto(base+'#lat=44.649&lon=-63.575&zone=America%2FHalifax'+example)
    expect(page.locator('#values')).to_contain_text('22:00 GMT-4')
    expect(page.locator('#values')).to_contain_text('above the level horizon')
    page.goto(base+'#lat=49.123456&lon=-122.66&zone=America%2FVancouver&at=2026-12-21T09%3A02%3A00Z&ra=6.75&dec=-16.72&name=Sirius')
    expect(page.locator('#target')).to_have_value('geometry')
    expect(page.locator('#date')).to_have_value('2026-12-20')
    expect(page.locator('#values')).to_contain_text('02:00 GMT-7')
    expect(page.locator('#geometry-link')).to_have_attribute('href','https://coolcode.ca/skygeometry/')
    page.locator('#include-site').check()
    assert '49.123456' in page.locator('#geometry-link').get_attribute('href')
    assert 'Linked+observing+site' not in page.locator('#geometry-link').get_attribute('href')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#lat').fill('49.12345')
    expect(page.locator('#geometry-link')).to_have_attribute('href','https://coolcode.ca/skygeometry/')
    page.set_viewport_size({'width':355,'height':815})
    page.route('**/satpasses/elements.json',lambda r:r.fulfill(path=str(ROOT/'web'/'iss-replay.json'),content_type='application/json'))
    page.goto(base+'?community=Langley%2C+BC&date=2026-12-16#satellite-camera')
    expect(page.locator('#cam-stats')).to_contain_text('10.00 s inside')
    page.locator('#cam-lenses button').last.click()
    expect(page.locator('#cam-stats')).not_to_contain_text('10.00 s inside')
    page.locator('#cam-live').click()
    expect(page.locator('#cam-state')).to_contain_text('Plan · Langley')
    expect(page.locator('#cam-svg polyline')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('a[href="#place-search"]').last.click()
    expect(page.locator('#date')).to_have_value('2026-12-16')
    assert not errors,errors;browser.close()
  finally:server.shutdown();server.server_close()
 print('Nightfinder horizon/browser checks passed')
if __name__=='__main__':main()
