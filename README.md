# Nightfinder

[Open Nightfinder](https://coolcode.ca/nightfinder/) to plan a photo session from over 3,500 Canadian locations, a photography preset or your own coordinates. Filter by province or territory, type a place name, then select the matching location to fill its coordinates and time zone. Searches tolerate accents and common punctuation. The display covers local noon to the following noon, including daylight saving changes. Compare astronomical dark hours, Moon phase and altitude, planet and deep-sky target positions, and the frame from your sensor and focal length. The time slider is keyboard accessible. Export a local JSON plan with UTC timestamps.

A calculated Langley or Halifax plan opens [Crater Light](https://coolcode.ca/otherworldnames/crater-light/?feature=1296) for Copernicus at the same observing site and local date. The planner uses the USGS lunar Gazetteer and JPL Horizons geometry. The link to Crater Light omits custom coordinates.

<!-- coolcode:guide -->
Choose a photography preset for a suggested observation anywhere from Peggy’s Cove to Cambridge Bay. Compare northern summer and winter, or open a coastal station to match blue light with tides. The summary gives local dark hours and Moon phase. Save a local horizon to find when a target clears your balcony, set a minimum Moon separation or check a week of golden and blue light. Cloud forecasts are optional and send the selected coordinates to Open-Meteo.
<!-- /coolcode:guide -->

Open [Vancouver tonight](https://coolcode.ca/nightfinder/?community=Vancouver%2C+BC#sky-summary) or use the link below a calculated summary to share a public location and date. Recipients get the default lens and observing settings. The link omits private profiles and is unavailable for arbitrary coordinates. Tide & Dark can also open a plan at a public station using its station ID and date. Keep `web/tide-stations.mjs` aligned with [the Tide & Dark station list](https://github.com/jsdyer/tide-and-dark/blob/main/web/daylight-config.json).

[See tonight’s sky at Peggy’s Cove](https://coolcode.ca/nightfinder/?photo_place=peggys-cove#sky-summary).

The catalogue card is maintained in [tool.json](tool.json). Its practical example appears in the marked excerpt above.

## Comparing observing nights

The 14-night table intersects astronomical darkness (Sun centre below −18°) with the Moon’s centre below a zero-degree geometric horizon. Astronomy Engine finds the altitude crossings for each local noon-to-noon interval. The table distinguishes total overlap from the longest continuous stretch and links each night to the target planner. The JSON export includes every overlapping interval in UTC milliseconds. Times ignore clouds, refraction, terrain and the user’s target-specific visibility constraints.

The [June and December 2027 comparison](https://coolcode.ca/nightfinder/canadian-dark-hours/) uses the same algorithm and supplies dated plans for all 13 provincial and territorial capitals.

## Canadian place search

The offline gazetteer uses community centres from the [GeoNames cities500 export](https://download.geonames.org/export/dump/), adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The edition date appears under “How Nightfinder calculates the sky”. The November 19, 2026 edition offers 3,527 choices across all ten provinces and three territories, including original local presets. GeoNames supplies the time zone for each place. An observer can adjust the coordinates for a campsite or switch to custom coordinates anywhere. The date belongs to the observing site, and the browser supplies its IANA time-zone rules, including Newfoundland’s half-hour offset and regional daylight saving changes. To support browsers with older rules, Nightfinder applies [year-round UTC−7](https://news.gov.bc.ca/releases/2026AG0013-000209) to America/Vancouver from the last spring change on March 8, 2026. It also preserves UTC−6 for [Edmonton](https://www.alberta.ca/albertas-new-time-system-abt) and [the Northwest Territories](https://www.gov.nt.ca/en/newsroom/northwest-territories-ends-seasonal-time-change). The fallback only runs for zones where the browser still applies the old winter offset.

Run `python3 scripts/update_places.py` to regenerate the gazetteer from the current upstream archive, or pass `--zip /path/to/cities500.zip` to reproduce a dated download. The build bundles the saved edition and works independently of GeoNames availability at visiting time.

## Build

Run `python3 scripts/build.py` to generate the site, then `node --test tests/*.test.mjs` to check calculations. Preview with `python3 -m http.server 8000 --directory dist`. Open http://localhost:8000/. The build pins and checks the integrity of [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy), under its bundled MIT notice. GitHub Pages serves the compiled directory. The calculations run in your browser. Loading the optional cloud forecast sends coordinates to Open-Meteo.

## Methods

Astronomy Engine evaluates the Sun, Moon and planets. A small curated J2000 catalogue contains standard positions and approximate angular sizes for common imaging targets, with object designations searchable in [SIMBAD](https://simbad.cds.unistra.fr/simbad/). Positions use a geometric horizon and samples every six minutes. The session finder checks every sample including both ends, and retains the earliest block in an exact clearance tie. A session ends on the following local date when it crosses midnight. The export records the duration, Moon setting and UTC millisecond bounds of each recommendation. Dark intervals interpolate Sun altitude at −18°. Target windows use the altitude filter and a sampled dark period. Framing assumes a rectilinear lens and the ability to rotate the camera. Weather and actual terrain visibility need a separate check. Forecasts are linked from the app.


## Added browser workflow

Choose a location to calculate seven days of golden light (Sun −4° to +6°) and blue light (−6° to −4°), alongside dark-sky target sessions. Optionally load cloud-cover forecasts for those windows; that click sends coordinates to Open-Meteo. Download the plan to retain the calculated windows.

## Saved horizons and Moon separation

Open **Your balcony, buildings and local horizon**. Enter azimuth/obstruction-altitude pairs (degrees), for example `0, 10`, `90, 40`, `180, 10`, `270, 5`. Azimuth is clockwise from true north. The app linearly interpolates between points and across north; use points close together at building edges. A single point defines a flat obstruction. Values must be 0–360° azimuth and 0–90° obstruction height. Enable the profile, choose extra clearance, then calculate.

**Save site and horizon** keeps up to 20 named profiles with latitude, longitude and time zone in namespaced localStorage. Saving an existing name replaces that profile. **Load saved site** restores it; changing location disables the active profile to avoid applying one balcony to another town. Saved values never leave the browser. Exported JSON plans include the applied profile, clearance and constraints.

The chart reports the target's sampled geometric visibility above the obstruction separately from dark observing windows. Observing windows meet the maximum of your altitude cutoff and obstruction plus clearance. A requested Moon separation applies while the Moon is above the geometric horizon, except to the Moon itself. Angular separation uses topocentric horizontal directions through the spherical cosine rule; it is independent of phase and is not a sky-brightness estimate. The best continuous block maximizes its lowest clearance above the combined cutoff, with the earliest block winning exact ties. Existing sensor/focal-length camera framing and photography windows remain intact.

Sampling is every six minutes; a narrow obstacle or brief opening can be missed. No atmospheric refraction or automatic terrain model is used. All calculations remain local using the pinned [Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md); no additional key, service or scheduled collector is required.

## Photography presets and forecast coverage

The grouped menu starts with 32 choices across all provinces and territories. Two coastal landmarks use their original public links, seven Canadian Hydrographic Service stations share the existing tide station IDs, and 23 observing ideas use named public locations. Choosing a preset calculates immediately and keeps an explicitly chosen date. Changing location disables the current obstruction profile. Adjust the reference coordinates and verify the local horizon before planning a photograph.

Try [Cambridge Bay in June](https://coolcode.ca/nightfinder/?community=Cambridge+Bay%2C+NU&date=2027-06-21#sky-summary) and [December](https://coolcode.ca/nightfinder/?community=Cambridge+Bay%2C+NU&date=2027-12-21#sky-summary). Follow the Sun on the altitude chart. For a coastal example, open [Tofino](https://coolcode.ca/nightfinder/?tide_station=tofino#photography) and follow the station link into Tide & Dark.

To add a community, append its menu group, exact public display name and observing suggestion to `observingIdeas` in `web/photo-places.mjs`. The menu reuses coordinates and time zones from the bundled place list. The station group follows `web/tide-stations.mjs` automatically. Reserve the landmark IDs for places also recognized by Tide & Dark. After a place refresh, rerun the build and Node tests above, then run `python3 tests/browser_smoke.py` with the Playwright dependencies in `tests/browser-requirements.txt` and Chromium installed. Push to main to publish the checked site.


Peggy’s Cove (Peggys Point lighthouse) and Stanley Park (approximate centre) are configured in `web/photo-places.mjs`, with official coordinate sources and regional tide-reference notes. Coordinates remain editable; a preset is not a claim about access, an unobstructed horizon or the best camera position. `?photo_place=peggys-cove&date=2026-11-26` and `?photo_place=stanley-park` are shareable entry points. Tide & Dark uses the same IDs.

The existing saved-site profiles now retain their enabled/disabled obstruction state. Save a location with **Apply this obstruction profile** unchecked to keep coordinates without inventing a horizon. Older saved profiles load as enabled for backward compatibility. All named profiles stay in local browser storage and can be deleted.

**Maximum forecast cloud** filters every candidate observing block, not just the previously selected best block. It requires uninterrupted hourly forecast coverage and checks the maximum hourly cloud amount, then chooses the eligible block with the highest minimum target clearance. Unloaded, missing, invalid or out-of-range forecast hours cannot qualify. Average cloud percentages in the light-window table are duration-weighted; no partial forecast is presented as complete. Forecasts are approximate, and low cloud cover does not guarantee transparency or seeing. No new keys, Worker route or scheduled collector is required.
