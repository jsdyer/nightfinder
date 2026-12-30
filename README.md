# Nightfinder

[Open Nightfinder](https://coolcode.ca/nightfinder/) to plan a photo session from over 3,500 Canadian locations, a photography preset or your own coordinates. Filter by province or territory, type a place name, then select the matching location to fill its coordinates and time zone. Searches tolerate accents and common punctuation. The display covers local noon to the following noon, including daylight saving changes. Compare astronomical dark hours, Moon phase and altitude, planet and deep-sky target positions, and the frame from your sensor and focal length. The time slider is keyboard accessible. Export a local JSON plan with UTC timestamps.

A calculated Langley or Halifax plan opens [Crater Light](https://coolcode.ca/otherworldnames/crater-light/?feature=1296) for Copernicus at the same observing site and local date. The planner uses the USGS lunar Gazetteer and JPL Horizons geometry. The link to Crater Light omits custom coordinates.

<!-- coolcode:guide -->
Pick a town and open the altitude chart. Jump to a target’s highest sample, compare 14 nights of Moon-down darkness or apply your balcony horizon. Open a fixed target in Sky Geometry to inspect its telescope coordinates and angles. Optional cloud forecasts send the selected coordinates to Open-Meteo.
In Find an observing session, try the Langley example. The Hercules Cluster clears the 30° cutoff in darkness for 42 sampled minutes. Switch the hour to 30 minutes, then inspect the start on the altitude chart.
In the Ontario reconstruction, a light crossed southern Ontario in about 16 seconds on November 19, 2022. From London it started high in the west and ended low in the east. Could it have been the space station?
In Photograph a satellite, change the Langley ISS lens from 35 to 300 mm and watch the trail run out of frame. Choose Find passes for my plan to apply your location, date, lens and horizon.
Search for Trottier in Burnaby. Open the Observatory Atlas card to check dates, reservations and access. Choose Tonight’s sky on the card to see the Moon and darkness for that site.
Try the Manitoba flash in the sighting checker. The sensor peak came 11 seconds later. Change the direction to southwest to see why a time match alone cannot identify a light.
<!-- /coolcode:guide -->

## [Photograph a satellite](https://coolcode.ca/nightfinder/#satellite-camera)

The dated example uses a preserved ISS orbit from the [Satellite Pass snapshot](https://coolcode.ca/satpasses/elements.json) retrieved 13 December 2026 at 22:25 UTC. It models the morning of December 17 over Langley, BC. The example always selects the highest qualifying window first. This shows a calculated trail, independent of whether anyone photographed that pass.

The plan button fetches the same public snapshot which Satellite Pass updates every four hours. It sends no coordinates. The solver uses Satellite Pass’s local SGP4 calculation, geometric sea-level observer, approximate Earth shadow and a solar elevation cutoff of −6°. It samples candidate windows about every five seconds for up to seven days from local noon, applies altitude and enabled obstruction filters, and marks estimates beyond seven days from the epoch. A window needs at least two adjacent qualifying samples. Timing and visibility can change. Clouds, lens distortion, Moon constraints, refraction and brightness are excluded.

The aim slider centres a fixed rectilinear camera at one instant. For each predicted direction the projection divides its right and up components by its forward component, then scales by focal length and sensor dimensions. The exposure extends equally before and after the aim time. The projector samples outward at 250 ms intervals and bisects the first edge crossing to estimate continuous time in frame. The examples do not simulate brightness. Compare sensor formats at the same focal length or align the long edge to the apparent trail tangent.

The SATELLITE-LICENSE file accompanies Satellite.js 6.0.1 in web/vendor, verified with the upstream satpasses/scripts/build.py package digest. When updating, regenerate the module and licence with that builder's vendor function and compare web/satellite-orbits.mjs with satpasses/web/orbits.mjs (Nightfinder additionally exports sampler). Keep the fixed Langley orbit for repeatability. The normal Nightfinder build and publication commands below include this view and tests.

Open [Vancouver tonight](https://coolcode.ca/nightfinder/?community=Vancouver%2C+BC#sky-summary) or use the link below a calculated summary to share a public location and date. Recipients get the default lens and observing settings. The link omits private profiles and is unavailable for arbitrary coordinates. Tide & Dark can also open a plan at a public station using its station ID and date. Keep `web/tide-stations.mjs` aligned with [the Tide & Dark station list](https://github.com/jsdyer/tide-and-dark/blob/main/web/daylight-config.json).

[See tonight’s sky at Peggy’s Cove](https://coolcode.ca/nightfinder/?photo_place=peggys-cove#sky-summary).

The catalogue card is maintained in [tool.json](tool.json). Its practical example appears in the marked excerpt above.

## Nightfinder and Sky Geometry

[Follow Orion across two Canadian skies](https://coolcode.ca/connections/orion/) to compare the same instant or the same local clock time from Langley and Halifax. The lesson links directly into either tool.

Nightfinder answers **when can I observe or photograph this target?** It works with moving planets and the Moon, fixed deep-sky objects, local obstructions, camera framing and optional forecasts. The header Moon is a schematic phase near the middle of the observing night. Its waxing side is drawn on the right. Rotation in your actual sky varies.

[Sky Geometry](https://coolcode.ca/skygeometry/#demo=orion) answers **how do I convert telescope coordinates or measure an angle?** Choose a fixed target on Nightfinder’s altitude chart, move the time slider and open Sky Geometry. Turn off atmospheric refraction there to compare geometric positions. Try the same Orion Nebula direction at the same instant in [Langley](https://coolcode.ca/nightfinder/#lat=49.105&lon=-122.658&zone=America%2FVancouver&at=2026-12-21T02%3A00%3A00Z&ra=5.588138888888889&dec=-5.391111111111111&name=Orion+Nebula) and [Halifax](https://coolcode.ca/nightfinder/#lat=44.649&lon=-63.575&zone=America%2FHalifax&at=2026-12-21T02%3A00%3A00Z&ra=5.588138888888889&dec=-5.391111111111111&name=Orion+Nebula). It is still below a level horizon in Langley.

Both tools use URL fragments with latitude and east-positive longitude in degrees, an IANA zone, an ISO UTC instant, J2000 right ascension in decimal hours, declination in degrees and an optional target name. Nightfinder selects the containing local noon-to-noon plan and the nearest six-minute sample. It keeps the supplied direction, borrowing the label and framing dimensions of a catalogue match within one arcminute. Other directions appear as temporary targets with unknown size. Open a fresh plan to remove a temporary direction. Nightfinder supports observing dates from January 1, 1900 through December 30, 2100, subject to the range needed by the 14-night table.

Public locations can travel with a fixed target. For a custom site, explicitly tick the box below the chart to include coordinates. The fragment is visible to anyone with the link and can appear in browser history. Horizon profiles, camera settings and cloud filters are omitted. Moving bodies link to the separate workbench without carrying a fixed direction.

## Comparing observing nights

The 14-night table intersects astronomical darkness (Sun centre below −18°) with the Moon’s centre below a zero-degree geometric horizon. Astronomy Engine finds the altitude crossings for each local noon-to-noon interval. The table distinguishes total overlap from the longest continuous stretch and links each night to the target planner. The JSON export includes every overlapping interval in UTC milliseconds. Times ignore clouds, refraction, terrain and the user’s target-specific visibility constraints.

The [June and December 2027 comparison](https://coolcode.ca/nightfinder/canadian-dark-hours/) uses the same algorithm and supplies dated plans for all 13 provincial and territorial capitals.

## Plan a public observatory night

Search for a program or city in **Find a town or observatory**. Try [Trottier in Burnaby](https://coolcode.ca/nightfinder/?observatory=trottier#sky-summary). Change the date, calculate the sky and choose **Find a session** to compare targets. **Programs and access in Observatory Atlas** opens [the matching visit card](https://coolcode.ca/nightfinder/observatoryatlas/#site-trottier). Times use the approximate site coordinates and local time zone. The operator sets opening hours, weather cancellations and any limits on telescope use.

The two sections exchange only a public program ID. The separate **Link to this place and date only** includes the selected date. A community with one listed program can link directly to its card while the calculation stays at the community centre. Custom sites and other choices link to the directory without a location. No visit to Atlas, cloud lookup or profile save happens automatically.

The offline public list in `web/observatories.mjs` comes from [Observatory Atlas](merged/observatoryatlas/web/sites.json). For a reviewed update, run `node scripts/sync-observatories.mjs` from this checkout. Review the generated diff, including time zones, run the tests and build, then check the links both ways. Publish any new IDs and their Atlas cards in the same release. Keep the program IDs stable across updates. The script skips restricted entries and those with no verified time zone. Ordinary builds use the committed snapshot.

## Canadian place search

The offline gazetteer uses community centres from the [GeoNames cities500 export](https://download.geonames.org/export/dump/), adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The edition date appears under “How Nightfinder calculates the sky”. The November 19, 2026 edition offers 3,527 choices across all ten provinces and three territories, including original local presets. GeoNames supplies the time zone for each place. An observer can adjust the coordinates for a campsite or switch to custom coordinates anywhere. The date belongs to the observing site, and the browser supplies its IANA time-zone rules, including Newfoundland’s half-hour offset and regional daylight saving changes. To support browsers with older rules, Nightfinder applies [year-round UTC−7](https://news.gov.bc.ca/releases/2026AG0013-000209) to America/Vancouver from the last spring change on March 8, 2026. It also preserves UTC−6 for [Edmonton](https://www.alberta.ca/albertas-new-time-system-abt) and [the Northwest Territories](https://www.gov.nt.ca/en/newsroom/northwest-territories-ends-seasonal-time-change). The fallback only runs for zones where the browser still applies the old winter offset.

Run `python3 scripts/update_places.py` to regenerate the gazetteer from the current upstream archive, or pass `--zip /path/to/cities500.zip` to reproduce a dated download. The build bundles the saved edition and works independently of GeoNames availability at visiting time.

## Build

Run `python3 scripts/build.py` to generate the site, then `node --test tests/*.test.mjs` to check calculations. Preview with `python3 -m http.server 8000 --directory dist`. Open http://localhost:8000/. The build pins and checks the integrity of [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy), under its bundled MIT notice. GitHub Pages serves the compiled directory. The calculations run in your browser. Loading the optional cloud forecast sends coordinates to Open-Meteo.

## Methods

Astronomy Engine evaluates the Sun, Moon and planets. A small curated J2000 catalogue contains standard positions and approximate angular sizes for common imaging targets, with object designations searchable in [SIMBAD](https://simbad.cds.unistra.fr/simbad/). Positions use a geometric horizon and samples every six minutes. The session finder checks every sample including both ends, and retains the earliest block in an exact clearance tie. A session ends on the following local date when it crosses midnight. The export records the duration, Moon setting and UTC millisecond bounds of each recommendation. Dark intervals interpolate Sun altitude at −18°. Target windows use the altitude filter and a sampled dark period. Framing assumes a rectilinear lens and the ability to rotate the camera. Weather and actual terrain visibility need a separate check. Forecasts are linked from the app.


## Checking a target’s session

[Open the Langley example](https://coolcode.ca/nightfinder/?community=Langley%2C+BC&date=2026-12-20&target=M13#sessions). On the night beginning December 20, 2026, the default 30° minimum and darkness overlap for the Hercules Cluster from 06:18 to 07:00 the next morning. The six-minute grid cannot resolve a 45-minute opening exactly. Choose 30 minutes to recover a full session. Selecting the target in either the altitude chart or session panel keeps them in sync.

A strip passes when both endpoint samples pass. The geometry row combines the active sky and horizon checks. The optional forecast row uses the same complete nearest-hour coverage rule as the table. Stripes show unknown coverage. Ignoring a forecast never implies clear skies. The suggested adjustment must produce a valid block using the existing session solver. It tries the closest shorter duration first, followed by a looser cloud rule, the Moon rules, minimum altitude and extra clearance in order. It never removes your obstruction profile or relaxes astronomical darkness. Applying a change preserves the coordinates and any forecast already loaded. If nothing passes and no single change helps, the closest failed interval is the full dark window with the fewest failed or unknown six-minute checks across the individual filters.

Keep threshold options in the planner and session selects in web/index.html. Use multiples of six minutes for duration. The checker reads those options directly. Rebuild with the commands above after editing them.

## Added browser workflow

Choose a location to calculate seven days of golden light (Sun −4° to +6°) and blue light (−6° to −4°), alongside dark-sky target sessions. Optionally load cloud-cover forecasts for those windows; that click sends coordinates to Open-Meteo. Download the plan to retain the calculated windows.

## Saved horizons and Moon separation

Open **Saved locations, balcony and local horizon**. Enter azimuth/obstruction-altitude pairs (degrees), for example `0, 10`, `90, 40`, `180, 10`, `270, 5`. Azimuth is clockwise from true north. The app linearly interpolates between points and across north; use points close together at building edges. A single point defines a flat obstruction. Values must be 0–360° azimuth and 0–90° obstruction height. Enable the profile, choose extra clearance, then calculate.

**Save site and horizon** keeps up to 20 named profiles with latitude, longitude and time zone in namespaced localStorage. Saving an existing name replaces that profile. **Load saved site** restores it; changing location disables the active profile to avoid applying one balcony to another town. Profiles stay in local storage. Optional forecasts and explicit coordinate links can use the selected location. Exported JSON plans include the applied profile, clearance and constraints.

The chart reports the target's sampled geometric visibility above the obstruction separately from dark observing windows. Observing windows meet the maximum of your altitude cutoff and obstruction plus clearance. A requested Moon separation applies while the Moon is above the geometric horizon, except to the Moon itself. Angular separation uses topocentric horizontal directions through the spherical cosine rule; it is independent of phase and is not a sky-brightness estimate. The best continuous block maximizes its lowest clearance above the combined cutoff, with the earliest block winning exact ties. Existing sensor/focal-length camera framing and photography windows remain intact.

Sampling is every six minutes; a narrow obstacle or brief opening can be missed. No atmospheric refraction or automatic terrain model is used. All calculations remain local using the pinned [Astronomy Engine](https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md); no additional key, service or scheduled collector is required.

## Photography presets and forecast coverage

The grouped menu starts with 32 choices across all provinces and territories. Two coastal landmarks use their original public links, seven Canadian Hydrographic Service stations share the existing tide station IDs, and 23 observing ideas use named public locations. Choosing a preset calculates immediately and keeps an explicitly chosen date. Changing location disables the current obstruction profile. Adjust the reference coordinates and verify the local horizon before planning a photograph.

Try [Cambridge Bay in June](https://coolcode.ca/nightfinder/?community=Cambridge+Bay%2C+NU&date=2027-06-21#sky-summary) and [December](https://coolcode.ca/nightfinder/?community=Cambridge+Bay%2C+NU&date=2027-12-21#sky-summary). Follow the Sun on the altitude chart. For a coastal example, open [Tofino](https://coolcode.ca/nightfinder/?tide_station=tofino#photography) and follow the station link into Tide & Dark.

To add a community, append its menu group, exact public display name and observing suggestion to `observingIdeas` in `web/photo-places.mjs`. The menu reuses coordinates and time zones from the bundled place list. The station group follows `web/tide-stations.mjs` automatically. Reserve the landmark IDs for places also recognized by Tide & Dark. After a place refresh, rerun the build and Node tests above, then run `python3 tests/browser_smoke.py` with the Playwright dependencies in `tests/browser-requirements.txt` and Chromium installed. Push to main to publish the checked site.


Peggy’s Cove (Peggys Point lighthouse) and Stanley Park (approximate centre) are configured in `web/photo-places.mjs`, with official coordinate sources and regional tide-reference notes. Coordinates remain editable; a preset is not a claim about access, an unobstructed horizon or the best camera position. `?photo_place=peggys-cove&date=2026-11-26` and `?photo_place=stanley-park` are shareable entry points. Tide & Dark uses the same IDs.

The existing saved-site profiles now retain their enabled/disabled obstruction state. Save a location with **Apply this obstruction profile** unchecked to keep coordinates without inventing a horizon. Older saved profiles load as enabled for backward compatibility. All named profiles stay in local browser storage and can be deleted.

**Maximum forecast cloud** filters every candidate observing block, not just the previously selected best block. It requires uninterrupted hourly forecast coverage and checks the maximum hourly cloud amount, then chooses the eligible block with the highest minimum target clearance. Unloaded, missing, invalid or out-of-range forecast hours cannot qualify. Average cloud percentages in the light-window table are duration-weighted; no partial forecast is presented as complete. Forecasts are approximate, and low cloud cover does not guarantee transparency or seeing. No new keys, Worker route or scheduled collector is required.

Rebuild the worked 2022 WJ1 case with python scripts/ontario_sky.py. Review the generated sky.json against the static transcript, SVG and pass intervals before publishing. This is a historical reconstruction, independent of current orbital elements.

## Observatory Atlas section

[Open Observatory Atlas](https://coolcode.ca/nightfinder/observatoryatlas/) · [Source, inputs and refresh instructions](merged/observatoryatlas/README.md) · [Original revision](https://github.com/jsdyer/observatoryatlas/tree/735d1046c740e964fdb7650a7c998cce9dea5eb8)

Maintain this section in `merged/observatoryatlas/`. The host publishes this section alongside its other pages. Existing URLs under `/observatoryatlas/` redirect to the same relative paths in the section. Keep its original counter ID, saved settings and data filenames so Nightfinder can report sections separately and together. The archived repository holds earlier commits. This section has no scheduled collector.

```sh
(cd merged/observatoryatlas && node --test tests/*.test.mjs && python3 -m unittest discover -s tests && python3 scripts/build.py && python3 tests/browser_smoke.py)
python3 scripts/build.py
```

## Explain the Light

[Open Explain the Light](https://coolcode.ca/nightfinder/explainthelight/?example=manitoba) · [Source, inputs and refresh instructions](merged/explainthelight/README.md) · [Original revision](https://github.com/jsdyer/explainthelight/tree/7d0a1d73986c6d82d90dc1847dc9b030f86705a0)

Maintain this section in `merged/explainthelight/`. A push to the parent repository’s main branch publishes this section alongside the other tools. Old URLs under `/explainthelight/` redirect to their matching paths under `/nightfinder/explainthelight/`. The section keeps its original measurement ID, which rolls into Nightfinder totals.

```sh
(cd merged/explainthelight && node --test tests/*.test.mjs && python3 -m unittest discover -s tests && python3 scripts/build.py && python3 tests/browser_smoke.py)
python3 scripts/build.py
python3 -m unittest discover -s tests -p test_explainthelight_section.py
```

The [2022 WJ1 reconstruction](web/explain-the-light/) remains a separate Ontario case study at `/nightfinder/explain-the-light/`. The general checker uses its own saved editions, which can be updated independently in `merged/explainthelight/`. Keep both paths in `scripts/dark-hours.mjs`.
