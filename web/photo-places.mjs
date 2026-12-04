// Public photography presets, official coordinate sources checked 2026-11-26.
export const photoPlaces = [
  {
    "id": "peggys-cove",
    "name": "Peggy’s Cove · Peggys Point, NS",
    "lat": 44.491778,
    "lon": -63.918667,
    "zone": "America/Halifax",
    "tide": "halifax",
    "note": "Sky coordinates are near Peggys Point lighthouse. Halifax is a regional tide reference, not a prediction for Peggy’s Cove; local timing, height and wave exposure differ.",
    "source": "https://notmar.gc.ca/publications/list-lights/atl/atl327-en.php"
  },
  {
    "id": "stanley-park",
    "name": "Stanley Park · approximate centre, BC",
    "lat": 49.304167,
    "lon": -123.144722,
    "zone": "America/Vancouver",
    "tide": "vancouver",
    "note": "Sky coordinates are the park’s approximate centre. Change coordinates for your camera position. Vancouver Harbour is the tide reference; it does not describe local seawall access or waves.",
    "source": "https://apps.gov.bc.ca/pub/bcgnws/names/53257.html"
  }
];

// Match public names in the bundled gazetteer. Do not copy coordinates or
// numeric array positions here, as both can change between editions.
export const observingIdeas = [
  ['Atlantic shores', "St. John's, NL", 'Compare morning blue light here and in Halifax. Check the half-hour difference in their local time zones.'],
  ['Atlantic shores', 'Charlottetown, PE', 'Compare how long evening golden light and blue light last over the next week.'],
  ['Atlantic shores', 'Halifax, NS', 'Compare the Moon near midnight with Langley on the same date. Open Crater Light for the same observing site.'],
  ['Atlantic shores', 'Lunenburg, NS', 'Use the evening blue-light window to plan a harbour silhouette. Check the Moon’s bearing on the altitude chart.'],
  ['Atlantic shores', 'Gaspé, QC', 'Compare morning and evening light windows along the Gulf of St. Lawrence.'],
  ['Atlantic shores', 'Tadoussac, QC', 'Move the time slider through twilight to see the Moon’s bearing change above the St. Lawrence.'],
  ['Lakes and open country', 'Kejimkujik, NS', 'Compare the next 14 nights and pick the longest stretch of darkness with the Moon down.'],
  ['Lakes and open country', 'Tobermory, ON', 'Try a one-hour session with the Moon below the horizon, then compare the available targets without that constraint.'],
  ['Lakes and open country', 'Churchill, MB', 'Compare June and December. Notice how the length of astronomical darkness changes near Hudson Bay.'],
  ['Lakes and open country', 'Regina, SK', 'Follow the Moon across a flat reference horizon, then add a local obstruction and compare the visible hours.'],
  ['Lakes and open country', 'Saskatoon, SK', 'Look for a two-hour dark window and compare it with the shorter sessions available on the same night.'],
  ['Mountains and Pacific communities', 'Banff, AB', 'Try a higher minimum altitude to see which targets could clear a mountain skyline. Add your own ridge heights for a particular view.'],
  ['Mountains and Pacific communities', 'Lake Louise, AB', 'Compare the Moon’s bearing at the start and end of evening blue light. Local peaks can hide it.'],
  ['Mountains and Pacific communities', 'Jasper, AB', 'Choose Andromeda on the altitude chart. Compare its highest point with the start of astronomical darkness.'],
  ['Mountains and Pacific communities', 'Penticton, BC', 'Try a long lens and a wide lens. Compare how much of the frame the Pleiades would fill.'],
  ['Mountains and Pacific communities', 'Langley, BC', 'Compare the Moon near midnight with Halifax on the same date. Open Crater Light to explore the lunar surface.'],
  ['Mountains and Pacific communities', 'Fort Langley, BC', 'Try the evening blue-light window, then see how long it takes the sky to reach astronomical darkness.'],
  ['Northern skies', 'Whitehorse, YT', 'Compare the June and December light windows. Long summer twilight can leave no astronomical darkness.'],
  ['Northern skies', 'Dawson City, YT', 'Move the time slider across local midnight in June and check how far the Sun dips.'],
  ['Northern skies', 'Yellowknife, NT', 'Compare the next two weeks of Moon-down darkness. Aurora activity requires a separate forecast.'],
  ['Northern skies', 'Inuvik, NT', 'Try June 21 and December 21. Look at the Sun’s altitude at local noon and midnight on each date.'],
  ['Northern skies', 'Iqaluit, NU', 'Compare the same date in Vancouver. Look at the duration of astronomical darkness and the evening light windows.'],
  ['Northern skies', 'Cambridge Bay, NU', 'Try June 21. Follow the Sun through the full 24-hour chart and see whether it crosses the horizon.']
];

export function photographyPresets(places, stations, ideas=observingIdeas) {
  const byName=new Map(places.map(p=>[p.display,p]));
  return [
    ...photoPlaces.map(p=>({...p,group:'Coastal landmarks',kind:'landmark'})),
    ...stations.map(p=>({...p,id:'station-'+p.id,station:p.id,kind:'station',group:'Coastal tide stations',
      name:p.name+', '+p.province,source:'https://tides.gc.ca/en/stations/'+p.code,
      note:'Use the golden and blue light table, then open Tide & Dark for the same date at station '+p.code+'. The gauge coordinates are a reference point. Adjust them for your camera position.'})),
    ...ideas.flatMap(([group,label,note])=>{
      const p=byName.get(label);
      return p?[{...p,id:'community-'+label,kind:'community',group,note,community:p}]:[];
    })
  ];
}
