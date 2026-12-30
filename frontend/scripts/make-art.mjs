// Draws the sample product pictures. Replace them with real photos from the admin page.
import { writeFileSync } from 'node:fs';

const out = new URL('../public/', import.meta.url);

const hanger = `
  <g fill="none" stroke="url(#gold)" stroke-linecap="round">
    <path d="M300 150v-22c0-9 17-11 17-27a17 17 0 1 0-34 0" stroke-width="5"/>
    <path d="M196 196c30-14 76-30 104-46 28 16 74 32 104 46" stroke-width="11" stroke-linejoin="round"/>
  </g>`;

const goldDef = `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#8a5510"/><stop offset=".45" stop-color="#f4cf78"/><stop offset="1" stop-color="#9a6114"/></linearGradient>`;

// Folds fan out from the waist to the hem; dark and light ones alternate.
function folds(top, waist, hem, half, n, { dark, light }) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n * 2 - 1;
    const x0 = 300 + t * waist * 0.9;
    const x1 = 300 + t * half;
    const w = (half / n) * 0.62;
    const bend = t * half * 0.42;
    const mid = (top + hem) / 2;
    s += `<path d="M${x0} ${top}C${x0 + bend * 0.3} ${mid - 60} ${x1 - w - bend * 0.25} ${mid + 40} ${x1 - w} ${hem + 30}L${x1 + w} ${hem + 30}C${x1 + w * 0.4 - bend * 0.25} ${mid + 40} ${x0 + bend * 0.3 + 3} ${mid - 60} ${x0} ${top}Z" fill="${i % 2 ? light : dark}" opacity="${i % 2 ? 0.3 : 0.38}"/>`;
  }
  return s;
}

function garment(o) {
  const { c, dark, light, hem, half, sleeve = 'none', waist = 56, neck = 'v', dots, band, belt, pallu, skirtOnly, n = 9 } = o;
  const top = skirtOnly ? 230 : 392;
  const hip = Math.min(half, waist + 38);
  const wave = `Q${300 + half * 0.6} ${hem + 26} ${300 + half * 0.25} ${hem + 10}T${300 - half * 0.3} ${hem + 12}T${300 - half} ${hem}`;
  const straps = sleeve === 'none';
  const sh = straps ? 74 : 96;
  const dip = { v: 'L300 292', round: 'Q300 262', sweet: 'Q330 262 300 286Q270 262' }[neck];
  const neckPath = neck === 'v' ? `${dip}L346 188` : neck === 'round' ? `${dip} 346 188` : `${dip} 254 188`;
  const midX = hip + (half - hip) * 0.35;
  const midY = 392 + (hem - 392) * 0.45;
  const sides = hem < 560
    ? `C${300 + waist + 6} 430 ${300 + half - 4} ${hem - 60} ${300 + half} ${hem}${wave}C${300 - half + 4} ${hem - 60} ${300 - waist - 6} 430 ${300 - waist} 392`
    : `C${300 + waist + 6} 430 ${300 + hip + 8} 452 ${300 + midX} ${midY}S${300 + half * 0.96} ${hem - 30} ${300 + half} ${hem}${wave}C${300 - half * 0.96} ${hem - 30} ${300 - midX} ${midY + 40} ${300 - midX} ${midY}S${300 - waist - 6} 430 ${300 - waist} 392`;
  const body = skirtOnly
    ? `M${300 - waist} 206H${300 + waist}L${300 + waist + 2} 236C${300 + hip + 14} 330 ${300 + half * 0.86} ${hem - 150} ${300 + half} ${hem}${wave}C${300 - half * 0.86} ${hem - 150} ${300 - hip - 14} 330 ${300 - waist - 2} 236Z`
    : `M254 188${neck === 'sweet' ? 'Q270 262 300 286Q330 262 346 188' : neckPath}L${300 + sh} 200C${300 + sh - 14} 240 ${300 + sh - 12} 262 380 292C378 330 ${300 + waist + 2} 356 ${300 + waist} 392${sides}C${300 - waist - 2} 356 222 330 220 292C${300 - sh + 12} 262 ${300 - sh + 14} 240 ${300 - sh} 200Z`;

  const arm = {
    none: '',
    short: `M390 198C424 210 446 250 452 306L384 322C384 290 380 262 372 240Z`,
    long: `M390 198C432 220 450 330 462 560L418 568C408 440 396 340 372 262Z`,
  }[sleeve];
  const arms = arm
    ? `<g><path d="${arm}" fill="${c}"/><path d="${arm}" fill="${dark}" opacity=".35"/></g><g transform="matrix(-1 0 0 1 600 0)"><path d="${arm}" fill="${c}"/><path d="${arm}" fill="${light}" opacity=".18"/></g>`
    : '';

  let dotted = '';
  if (dots) for (let y = 200; y < hem; y += 34) for (let x = 90 + ((y / 34) % 2 | 0) * 20; x < 520; x += 40) dotted += `<circle cx="${x}" cy="${y}" r="4" fill="${dots}"/>`;

  return `
  <clipPath id="b"><path d="${body}"/></clipPath>
  ${skirtOnly ? `<g fill="none" stroke="url(#gold)" stroke-linecap="round"><path d="M300 160v-22c0-9 17-11 17-27a17 17 0 1 0-34 0" stroke-width="5"/><path d="M216 166H384" stroke-width="10"/><path d="M250 166v44M350 166v44" stroke-width="12"/></g>` : hanger}
  ${arms}
  <path d="${body}" fill="${c}"/>
  <g clip-path="url(#b)">
    ${folds(top, waist, hem, half, n, { dark, light })}
    ${dotted}
    ${skirtOnly ? '' : `<path d="M220 280C250 350 246 370 ${300 - waist} 400L200 400V190H232C222 230 222 256 220 280Z" fill="${light}" opacity=".22"/><path d="M340 200C372 250 372 330 ${300 + waist - 20} 400H400V190Z" fill="${dark}" opacity=".35"/>`}
    <path d="M${300 + half * 0.35} ${top + 40}C${300 + half * 0.5} ${hem - 200} ${300 + half * 0.62} ${hem - 80} ${300 + half * 0.6} ${hem + 40}H${300 + half + 40}V${top}Z" fill="${dark}" opacity=".28"/>
    ${band ? `<path d="M${300 - half - 10} ${hem - 44}Q300 ${hem - 2} ${300 + half + 10} ${hem - 44}V${hem + 50}H${300 - half - 10}Z" fill="url(#gold)"/><path d="M${300 - half - 10} ${hem - 58}Q300 ${hem - 16} ${300 + half + 10} ${hem - 58}" fill="none" stroke="url(#gold)" stroke-width="4"/>` : ''}
    ${belt ? `<path d="${skirtOnly ? `M200 204H400V234H200Z` : `M200 384Q300 400 400 384V404Q300 420 200 404Z`}" fill="url(#gold)"/>` : ''}
  </g>
  ${pallu ? `
    <path d="M378 192C330 262 262 318 238 400C226 440 268 452 300 440C352 400 396 290 400 204Z" fill="${c}"/>
    <path d="M378 192C330 262 262 318 238 400C232 420 238 432 250 438C272 340 350 270 392 198Z" fill="${light}" opacity=".3"/>
    <path d="M400 204C396 290 352 400 300 440" fill="none" stroke="url(#gold)" stroke-width="11"/>
    <path d="M376 192C420 230 452 380 462 640L396 652C404 470 396 320 362 214Z" fill="${c}"/>
    <path d="M430 330C446 430 452 540 455 641L432 645C432 520 428 420 412 300Z" fill="${dark}" opacity=".45"/>
    <path d="M462 604L396 616L396 652L462 640Z" fill="url(#gold)"/>
    <path d="M376 192C420 230 452 380 462 640" fill="none" stroke="url(#gold)" stroke-width="6"/>` : ''}`;
}

function picture(name, o) {
  const [bg1, bg2] = o.bg;
  writeFileSync(new URL(`products/${name}.svg`, out), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <defs>${goldDef}
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
  </defs>
  <path d="M0 0H600V800H0Z" fill="url(#bg)"/>
  <path d="M340 0H600V800H470C560 520 470 220 340 0Z" fill="#fff" opacity="${o.night ? 0.03 : 0.22}"/>
  <ellipse cx="300" cy="768" rx="${o.half * 0.95}" ry="12" fill="#000" opacity="${o.night ? 0.4 : 0.12}"/>
  ${garment(o)}
</svg>`);
}

const blush = ['#fbf1ea', '#ecd6c8'];
const sand = ['#f3e3c8', '#dcc094'];
const night = ['#2a211a', '#120e0b'];

const black = { c: '#26211f', dark: '#000', light: '#8b7d72' };
const ivory = { c: '#f6ecdc', dark: '#b79a74', light: '#fff' };
const gold = { c: '#d6a046', dark: '#6f430a', light: '#ffe9ae' };

picture('black-tie-gown', { ...black, hem: 742, half: 205, bg: sand, belt: true, neck: 'sweet' });
picture('champagne-gown', { c: '#e2bd84', dark: '#80531c', light: '#fff3d2', hem: 742, half: 220, bg: night, night: true, neck: 'sweet', n: 11 });
picture('emerald-gown', { c: '#17614b', dark: '#04261c', light: '#6fc4a4', hem: 742, half: 180, sleeve: 'long', bg: blush });
picture('gold-saree', { ...ivory, hem: 744, half: 130, sleeve: 'short', band: true, pallu: true, bg: night, night: true, neck: 'round' });
picture('maroon-saree', { c: '#7c1c2c', dark: '#2f040c', light: '#d9707c', hem: 744, half: 130, sleeve: 'short', band: true, pallu: true, bg: blush, neck: 'round' });
picture('rose-midi', { c: '#c98583', dark: '#6d3233', light: '#fbd9d2', hem: 664, half: 178, sleeve: 'short', bg: blush });
picture('black-dress', { ...black, hem: 610, half: 128, bg: blush, neck: 'round', n: 7 });
picture('ivory-dress', { ...ivory, hem: 630, half: 160, sleeve: 'short', dots: '#c08a2e', bg: sand, neck: 'round' });
picture('gold-blouse', { ...gold, hem: 528, half: 100, waist: 72, sleeve: 'long', bg: night, night: true, n: 6 });
picture('white-top', { c: '#fffdf9', dark: '#a89a8c', light: '#fff', hem: 516, half: 98, waist: 76, sleeve: 'short', bg: sand, neck: 'round', n: 6 });
picture('black-skirt', { ...black, hem: 726, half: 190, skirtOnly: true, belt: true, bg: sand, n: 9 });
picture('blush-skirt', { c: '#e8b9ac', dark: '#9a5a50', light: '#fff1ea', hem: 640, half: 176, skirtOnly: true, belt: true, bg: night, night: true, n: 15 });
