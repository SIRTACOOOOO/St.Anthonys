// node tools/build-calendar.js  → writes calendar/{of|ef}-{all|white|red|green|violet|rose|black}.ics (2025–2040)
const fs = require('fs'), path = require('path');
const L = require('../js/liturgy.js');
const out = path.join(__dirname, '..', 'calendar'); fs.mkdirSync(out, { recursive: true });
const COLORS = ['white', 'red', 'green', 'violet', 'rose', 'black'];
const FORMS = { of: 'Ordinary Form', ef: 'Traditional 1962' };
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const fold = (l) => { const b = []; while (l.length > 73) { b.push(l.slice(0, 73)); l = ' ' + l.slice(73); } b.push(l); return b.join('\r\n'); };
const ymd8 = (d) => L.ymd(d).replace(/-/g, '');
const BASE = 'https://sirtacooooo.github.io/St.Anthonys/';
const HEX = { white: '#f5f0e1', red: '#a3231f', green: '#3d7a45', violet: '#5b3a82', rose: '#d98aa6', black: '#222222' };
for (const f of Object.keys(FORMS)) {
  const days = [];
  for (let y = 2025; y <= 2040; y++) { let d = L.U(y, 1, 1); while (d.getUTCFullYear() === y) { days.push([d, L.compute(d, f)]); d = L.add(d, 1); } }
  for (const col of ['all'].concat(COLORS)) {
    const L1 = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//St. Anthonys Catholic Search//Liturgical Calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + esc('Catholic calendar — ' + FORMS[f] + (col === 'all' ? '' : ' — ' + col + ' days')), 'X-WR-TIMEZONE:UTC', 'COLOR:' + (col === 'all' ? 'darkgoldenrod' : ({white:'ivory',red:'crimson',green:'forestgreen',violet:'purple',rose:'pink',black:'black'})[col]), 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D'];
    for (const [d, r] of days) {
      if (col !== 'all' && r.color !== col) continue;
      const next = L.add(d, 1); const lk = L.links(r, f, d, BASE); const desc = [r.color[0].toUpperCase() + r.color.slice(1) + (r.label ? ' · ' + r.label : '') + ' · ' + r.season].concat(r.also.length ? ['Also: ' + r.also.join('; ')] : [], r.optional.length ? ['Optional: ' + r.optional.join('; ')] : [], [''], lk.map((x) => x[0] + ': ' + x[1])).join('\n');
      L1.push('BEGIN:VEVENT', 'UID:' + f + '-' + ymd8(d) + '-' + col + '@st-anthonys-catholic-search', 'DTSTAMP:20250101T000000Z', 'DTSTART;VALUE=DATE:' + ymd8(d), 'DTEND;VALUE=DATE:' + ymd8(next),
        fold('SUMMARY:' + esc(r.name)), fold('URL:' + lk[0][1]), fold('DESCRIPTION:' + esc(desc)), 'CATEGORIES:' + esc(r.color), 'TRANSP:TRANSPARENT', 'END:VEVENT');
    }
    L1.push('END:VCALENDAR'); fs.writeFileSync(path.join(out, f + '-' + col + '.ics'), L1.join('\r\n') + '\r\n');
  }
}
console.log('calendar feeds written to', out);
