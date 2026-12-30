/** Build the regional comparison from the same ephemeris and locations as the planner. */
import { mkdirSync, writeFileSync } from 'node:fs';
import engine from '../dist/astronomy.js';
import { capitals } from '../web/capitals.mjs';
import { regions, sourceDate } from '../web/location-search.mjs';
import { darknessNight, durationText } from '../web/dark-nights.mjs';

const base = 'https://coolcode.ca/nightfinder/';
const route = 'canadian-dark-hours/';
const target = new URL('../dist/', import.meta.url);
const times = ['2027-06-21', '2027-12-21'];
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const rows = Object.entries(capitals).sort(([a],[b]) => regions[a].localeCompare(regions[b])).map(([code, site]) => {
  const city = escape(site.name.split(', ')[0]);
  const nights = times.map(date => darknessNight(engine, site, date));
  const cells = nights.map(n => {
    const href = '../?capital=' + code + '&amp;date=' + n.date + '#dark-nights';
    return '<td><a href="' + href + '" aria-label="' + city + ' on ' + n.date + ', ' + durationText(n.darkMs) +
      ' of astronomical darkness">' + durationText(n.darkMs) + '</a></td><td>' + durationText(n.moonDownDarkMs) + '</td>';
  });
  return '<tr><th scope="row">' + city + ', ' + escape(regions[code]) + '</th>' + cells.join('') + '</tr>';
});
const html = `<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Summer and winter stargazing hours in 13 Canadian capitals · Nightfinder</title>
<meta name="description" content="Compare astronomical darkness and time with the Moon down in 13 Canadian capitals on June 21 and December 21, 2027. Open a local 14-night observing plan.">
<link rel="canonical" href="${base}${route}"><link rel="icon" type="image/svg+xml" href="../favicon.svg"><link rel="stylesheet" href="../style.css">
<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body data-tool-id="nightfinder"><header class="mast"><div class="wrap"><nav><a class="brand" href="https://coolcode.ca/">CoolCode.ca</a><a href="../">Nightfinder</a></nav>
<div class="hero"><div><h1>Summer and winter dark hours in Canada</h1><p>Two nights in 13 provincial and territorial capitals, calculated for June 21 and December 21, 2027.</p></div></div></div></header>
<main class="wrap"><section class="panel"><h2>How long does the sky stay dark?</h2>
<p>On June 21, the Sun barely dips below astronomical twilight in Victoria. In Edmonton and all three territorial capitals, it stays above that threshold all night. Farther south, even hours of astronomical darkness can coincide with a bright Moon.</p>
<p>Each date runs from local noon to the following noon. “Moon down” counts only the portion of astronomical darkness when the Moon’s centre is below a level horizon. Select a duration to explore the following 14 nights at that city.</p>
<div class="scroll" tabindex="0" role="region" aria-label="Canadian observing hours"><table><thead><tr><th rowspan="2" scope="col">Capital</th><th colspan="2" scope="colgroup">June 21, 2027</th><th colspan="2" scope="colgroup">December 21, 2027</th></tr><tr><th scope="col">Darkness</th><th scope="col">Moon down</th><th scope="col">Darkness</th><th scope="col">Moon down</th></tr></thead>
<tbody>${rows.join('')}</tbody></table></div></section><section class="panel"><h2>What these hours measure</h2>
<p>Astronomical darkness begins when the Sun’s centre drops below −18°. The Moon calculation uses its centre at 0° geometric altitude. The timings ignore atmospheric refraction and local obstructions. Streetlights, haze and cloud can reduce visibility during any of these windows.</p>
<p>Durations are rounded to the nearest minute. These examples use the planner’s city-centre coordinates. The full planner also accepts a campsite or other observing location.</p>
<p><a href="../">Calculate another site or date</a> · <a href="https://aa.usno.navy.mil/faq/RST_defs">U.S. Naval Observatory twilight definitions</a> · <a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a></p>
<p>Community coordinates adapted from <a href="https://www.geonames.org/">GeoNames</a>, gazetteer edition ${sourceDate}, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p></section></main></body></html>`;
mkdirSync(new URL(route, target), { recursive: true });
writeFileSync(new URL(route + 'index.html', target), html);
writeFileSync(new URL('sitemap.xml', target), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}</loc></url><url><loc>${base}${route}</loc></url><url><loc>${base}explain-the-light/</loc></url><url><loc>${base}observatoryatlas/</loc></url><url><loc>${base}explainthelight/</loc></url></urlset>\n`);
