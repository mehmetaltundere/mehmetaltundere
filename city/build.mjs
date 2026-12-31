// Draws Istanbul from my last year on GitHub, under tonight's real moon and weather.
//   one week = one plot of land, one contribution = one lit window
//   the three busiest days launch the fireworks (not in the rain), the busiest week gets the cat
//   the sky says hello in handwriting that draws itself, one language at a time
// No dependencies. Usage: GITHUB_TOKEN=... node city/build.mjs <login>
import { writeFile } from 'node:fs/promises';

const login = process.argv[2] ?? 'mehmetaltundere';
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('GITHUB_TOKEN is required');

const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'commit-city' },
  body: JSON.stringify({ query, variables: { login } }),
});
if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
const calendar = (await res.json()).data?.user?.contributionsCollection?.contributionCalendar;
if (!calendar) throw new Error('No contribution data');

// Weather over the Bosphorus. If the service is down, the sky is simply clear.
async function readWeather() {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=41.01&longitude=28.98&current=temperature_2m,weather_code', { signal: AbortSignal.timeout(10_000) });
    const { temperature_2m: temp, weather_code: code } = (await r.json()).current;
    if (!Number.isFinite(temp) || !Number.isInteger(code)) return null;
    const kind = code <= 1 ? 'clear' : code <= 3 ? 'clouds' : code <= 48 ? 'fog' : code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'rain';
    return { temp: Math.round(temp), kind };
  } catch { return null; }
}
const weather = process.env.CITY_WEATHER ? { temp: 4, kind: process.env.CITY_WEATHER } : await readWeather();
const kind = weather?.kind ?? 'clear';
const LABEL = { clear: 'clear sky', clouds: 'cloudy', fog: 'fog', storm: 'thunderstorm', snow: 'snow', rain: 'rain' };

const weeks = calendar.weeks.map((w, i) => ({ i, start: w.contributionDays[0].date, count: w.contributionDays.reduce((s, d) => s + d.contributionCount, 0) }));
const bestDays = calendar.weeks.flatMap((w, i) => w.contributionDays.map(d => ({ week: i, n: d.contributionCount })))
  .filter(d => d.n).sort((a, b) => b.n - a.n).slice(0, 3);
const total = calendar.totalContributions;

const W = 1000, H = 460, QUAY = 338, SHORE = 363, LEFT = 38;
const PLOT = (W - LEFT * 2) / weeks.length, BW = PLOT - 2.2, COLS = 3;
const maxFloors = Math.max(1, Math.ceil(Math.max(...weeks.map(w => w.count)) / COLS));
const FLOOR = Math.min(6.2, 190 / maxFloors);
const height = w => Math.ceil(w.count / COLS) * FLOOR + 9;

// Small deterministic random, so the picture only changes when the data does.
const rand = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const n = v => +v.toFixed(1);
const range = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');

const THEMES = {
  dark: { night: true, sky: ['#070b24', '#161a48', '#4b2e63', '#b4553f'], far: '#2a2456', hill: '#4b3f7c', body: ['#10132e', '#141838', '#0e1129'],
    house: '#12152f', tree: '#0f2430', win: ['#ffd27a', '#ffb454', '#ffe6ae', '#9fd8ff'], quay: '#0b0d20', water: ['#1a1b45', '#080a20'],
    text: '#fff1d6', sub: '#cdc7ea', boat: '#f4ead8', hull: '#0b0d20', trim: '#e0a63c', cloud: '#3b3768', ink: '#060818', ports: '#e8952e', rock: '#1b1c3d', tower: '#cfc3e6' },
  light: { night: false, sky: ['#7fb9e3', '#bcdcf0', '#fbe2c4', '#f9b98c'], far: '#b9bfd6', hill: '#a3adc9', body: ['#46557a', '#52628a', '#3d4b6e'],
    house: '#7c89a8', tree: '#5d8a76', win: ['#ffe9a8', '#fff4cf', '#ffdc80', '#e6f6ff'], quay: '#8093ad', water: ['#86b3cf', '#558bb0'],
    text: '#1d2b4a', sub: '#33466e', boat: '#fffaf0', hull: '#22304f', trim: '#d98a1f', cloud: '#ffffff', ink: '#1d2b4a', ports: '#42537a', rock: '#5b6b86', tower: '#fff7ea' },
};

/* ---------- the handwriting in the sky ---------- */
// A small one-line script, drawn for this page. Each letter starts where the last one ended:
// [width, joined stroke, strokes added afterwards (dots, bars)]. Baseline is y=0, up is negative.
const PEN = {
  Y: [32, 'M0-38C2-45 7-44 8-36C9-26 8-18 14-18C21-18 26-32 28-42C25-22 22 8 15 17C10 23 4 19 7 13C11 6 24 2 32 0'],
  a: [28, 'C6-2 12-18 19-19C10-23 3-12 4-5C5 3 14 1 18-8C19-12 20-16 20-19C19-12 17 0 21 1C24 1 26 0 28 0'],
  b: [27, 'C9-4 18-28 16-42C15-49 8-47 7-36C6-24 3-4 8 0C13 4 21 0 21-10C21-16 18-19 16-17C15-13 21-13 27-15'],
  c: [22, 'C4-3 8-18 14-19C18-20 18-16 17-15C15-22 4-18 4-7C4 2 12 2 16 1C19 0 21 0 22 0'],
  e: [22, 'C8-1 17-9 16-16C15-22 6-21 5-11C4-2 10 1 14 1C18 1 20 0 22 0'],
  'ğ': [26, 'C6-2 12-18 19-19C10-23 3-12 4-5C5 3 14 1 18-8C19-12 20-16 20-19C18-5 17 12 12 18C8 23 1 20 4 14C7 8 18 3 26 0', ['M9-32C11-26 19-26 21-33']],
  h: [30, 'C9-4 18-28 16-42C15-49 8-47 7-36C6-24 5.5-10 5 1C6-8 11-20 17-20C22-20 21-12 20-6C19.5-1 21 1 24 1C27 1 29 0 30 0'],
  i: [17, 'C4-5 7-14 9-19C7-10 5 1 10 1C13 1 15 0 17 0', ['M11-29l.6-.6']],
  j: [14, 'C4-5 8-14 10-19C8-5 6 12 2 18C-2 23-8 20-5 14C-2 8 6 3 14 0', ['M12-29l.6-.6']],
  l: [21, 'C10-4 19-28 17-42C16-49 9-47 8-36C7-20 5 1 14 1C17 1 19 0 21 0'],
  m: [40, 'C3-6 5-18 8-19C11-20 9-8 7 1C8-8 13-20 18-20C22-20 19-8 18 1C19-8 24-20 29-20C33-20 31-10 30-5C29.5-1 31 1 34 1C37 1 39 0 40 0'],
  n: [29, 'C3-6 5-18 8-19C11-20 9-8 7 1C8-8 13-20 18-20C22-20 20-10 19-5C18.5-1 20 1 23 1C26 1 28 0 29 0'],
  o: [25, 'C4-3 8-18 15-19C6-21 3-10 4-5C5 3 15 3 18-6C20-14 17-20 13-19C12-14 19-14 25-16'],
  r: [24, 'C4-5 7-16 8-22C9-18 13-17 17-18C15-12 12-1 17 1C20 2 22 0 24 0'],
  t: [19, 'C5-6 9-22 11-34C9-20 5 1 11 1C14 1 17 0 19 0', ['M3-22C8-23 14-23 19-24']],
  u: [29, 'C4-5 6-14 8-19C6-10 4 1 10 1C16 1 19-10 21-19C19-10 17 1 22 1C25 1 27 0 29 0'],
};
const KANA = {
  'こ': ['M5-25C12-27 19-27 23-25C21-22 19-21 17-20', 'M4-9C5-1 16 1 26-3'],
  'ん': ['M16-30C12-19 7-8 3 0C7-10 11-15 15-14C19-13 15-1 20 0C24 1 27-5 28-10'],
  'に': ['M6-28C3-18 3-8 6 0C7-3 8-5 9-7', 'M14-23C18-24 22-24 26-23', 'M13-9C13-2 20-1 27-3'],
  'ち': ['M4-23C11-23 18-24 25-26', 'M13-31C11-23 9-16 7-11C14-18 25-18 25-9C25-2 17 0 10 0'],
  'は': ['M6-28C3-18 3-8 6 0C7-3 8-5 9-7', 'M13-21C18-21 23-22 28-23', 'M21-29C21-20 21-10 21-4C20 1 12 0 12-4C13-8 22-7 28-1'],
};
const WORDS = ['Yiğit', 'merhaba', 'hello', 'hola', 'bonjour', 'ciao', 'こんにちは'];
const SLOT = 4; // seconds per word

const shift = (d, x) => { let k = 0; return d.replace(/[MCl]|-?\d*\.?\d+/g, c => /[MCl]/.test(c) ? (k = c === 'l' ? -1e9 : 0, c) : k < 0 ? ` ${c}` : ` ${n(+c + (k++ % 2 ? 0 : x))}`); };
function strokes(word) { // -> [path, how long it takes to write]
  if (KANA[word[0]]) return [...word].flatMap((ch, i) => KANA[ch].map(d => [shift(d, i * 33), 26]));
  let x = 0, line = '';
  const later = [];
  for (const ch of word) {
    const [w, d, extra = []] = PEN[ch];
    line += (line || d[0] === 'M' ? '' : 'M0 0') + shift(d, x);
    extra.forEach(e => later.push([shift(e, x), e.includes('l') ? 6 : 14]));
    x += w;
  }
  return [[line, word.length * 45], ...later];
}

function show(t) {
  const all = WORDS.length * SLOT, pct = s => `${+(s / all * 100).toFixed(2)}%`;
  let css = '', body = '';
  WORDS.forEach((word, w) => {
    const parts = strokes(word), sum = parts.reduce((s, p) => s + p[1], 0), begin = w * SLOT + 0.15;
    let at = begin;
    const lines = parts.map(([d, cost], k) => {
      const end = at + cost / sum * 2, id = `p${w}_${k}`;
      css += `@keyframes ${id}{0%,${pct(at)}{stroke-dashoffset:100;opacity:0}${pct(at + 0.02)}{stroke-dashoffset:99.5;opacity:1}${pct(end)},100%{stroke-dashoffset:0;opacity:1}}`;
      at = end;
      return `<path pathLength="100" style="animation-name:${id}" d="${d.trim()}"/>`;
    }).join('');
    css += `@keyframes w${w}{0%,${pct(begin + 3.3)}{opacity:1}${pct(begin + 3.75)},100%{opacity:0}}`;
    body += `<g id="h${w}" class="word"${w ? ' opacity="0"' : ''} style="animation-name:w${w}">${lines}</g>`;
  });
  const T = 'translate(50 90) skewX(-9) scale(1.5)';
  return {
    css: `.word,.word path{animation-duration:${all}s;animation-iteration-count:infinite;animation-timing-function:linear}.word path{stroke-dasharray:100 200;animation-timing-function:cubic-bezier(.4,.1,.5,.95)}${css}`,
    defs: `<linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="0" x2="190">${(t.night ? ['#ffd9a0', '#ff9ec4', '#a9b4ff', '#8fe9ff'] : ['#ffffff', '#fffaf0', '#ffffff', '#ffffff']).map((c, i) => `<stop offset="${n(i / 3)}" stop-color="${c}"/>`).join('')}</linearGradient><filter id="glow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="${t.night ? 3.2 : 1.6}"/></filter>`,
    body: `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="${T}" filter="url(#glow)" stroke="${t.night ? 'url(#ink)' : '#2f6ea3'}" stroke-width="${t.night ? 5 : 4}" opacity="${t.night ? 0.55 : 0.4}">${body.replace(/ id="h\d"/g, '')}</g><g transform="${T}" stroke="url(#ink)" stroke-width="3">${body}</g></g>`,
  };
}

function moon() {
  // Age of the real moon, counted from the new moon of 6 January 2000.
  const age = ((Date.now() / 864e5 - 10962.76) / 29.530588) % 1, r = 25, waxing = age < 0.5;
  const k = Math.cos(age * 2 * Math.PI), rx = n(Math.abs(k) * r);
  const lit = `M0-${r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}A${rx} ${r} 0 0 ${(k > 0) === waxing ? 0 : 1} 0-${r}Z`;
  return `<g opacity="${kind === 'clear' ? 1 : 0.55}" transform="translate(600 66) rotate(-18)"><circle r="64" fill="url(#mg)"/><circle r="${r}" fill="#23264f"/><path fill="#ffeec2" d="${lit}"/></g>`;
}

function fireworks() {
  const hues = ['#ff8fa3', '#8fe3ff', '#ffe08a'];
  return bestDays.map((d, k) => {
    const x = Math.min(W - 50, Math.max(50, LEFT + d.week * PLOT + BW / 2 + [0, 74, -66][k])), y = [50, 84, 104][k], big = 34 - k * 3;
    const rays = (len, off, m) => range(m, i => { const a = (i + off) * 2 * Math.PI / m; return `M${n(Math.cos(a) * 5)} ${n(Math.sin(a) * 5)}L${n(Math.cos(a) * len)} ${n(Math.sin(a) * len + len * 0.12)}`; });
    const from = QUAY - height(weeks[d.week]);
    return `<g transform="translate(${n(x)} ${y})" stroke="${hues[k]}" stroke-linecap="round" fill="none" style="--t:${n(k * 2.7)}s"><path class="up" stroke-width="1.600" pathLength="10" d="M0 ${n(from - y)}V0"/><path class="boom" stroke-width="1.700" pathLength="${18 * 10}" d="${rays(big, 0, 18)}"/><path class="boom" stroke-width="1.300" stroke="#fff" pathLength="${12 * 10}" d="${rays(big * 0.6, 0.5, 12)}"/></g>`;
  }).join('');
}

function sky(t) {
  const wet = kind !== 'clear';
  let out = '';
  if (t.night) {
    out += `<g fill="#fff" opacity="${wet ? 0.35 : 1}">${range(95, i => { const x = rand(i + 400) * W, y = rand(i + 900) * 200; return x < 440 && y < 112 ? '' : `<circle ${i % 5 ? '' : `class="tw" style="animation-delay:${i % 7}s" `}cx="${n(x)}" cy="${n(y)}" r="${n(0.5 + rand(i + 50) * 0.9)}"/>`; })}</g>${moon()}`;
    if (!wet) out += '<path class="star" stroke="url(#sg)" stroke-width="1.800" stroke-linecap="round" d="M0 0L-70-26"/>';
  } else out += `<circle cx="600" cy="66" r="74" fill="url(#mg)"/><circle cx="600" cy="66" r="25" fill="#fff6da" opacity="${wet ? 0.6 : 1}"/>`;
  return out;
}
const cloud = (x, y, s, dur, o, fill) => `<g class="drift" style="animation-duration:${dur}s;animation-delay:${-n(dur * x / W)}s" opacity="${o}"><path transform="translate(0 ${y}) scale(${s})" fill="${fill}" d="M0 30q-18-2-16-16q3-13 18-11q6-20 28-17q18 3 21 18q22-6 27 10q3 15-13 16Z"/></g>`;
function fall(t) { // whatever comes down from the sky, in front of the city
  if (kind === 'rain' || kind === 'storm') return `<g class="rain" stroke="${t.night ? '#a9c4ff' : '#3f6d99'}" stroke-width="1.100" stroke-linecap="round" opacity=".5"><path d="${range(150, i => `M${n(rand(i + 7) * 1160 - 60)} ${n(rand(i + 77) * H - H)}l-3 13m3-13m0 ${H}l-3 13`)}"/></g>${kind === 'storm' && t.night ? `<g class="bolt"><path fill="#dfe6ff" opacity=".13" d="M0 0H${W}V${QUAY}H0Z"/><path fill="none" stroke="#f3f5ff" stroke-width="2" d="M548 0l-14 46l16 8l-22 52l14 6l-20 48"/></g>` : ''}`;
  if (kind === 'snow') return [[60, 1.700, 14], [70, 1.100, 22]].map(([k, r, dur], l) => `<g class="snow" style="animation-duration:${dur}s" fill="#fff" opacity="${l ? 0.6 : 0.9}">${range(k, i => { const x = n(rand(i + 13 + l * 99) * W), y = n(rand(i + 131 + l * 99) * H); return `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${n(y - H)}" r="${r}"/>`; })}</g>`).join('');
  if (kind === 'fog') return `<g fill="url(#fg)"><rect class="mist" x="-120" y="215" width="1240" height="80"/><rect class="mist" style="animation-delay:-9s" x="-120" y="275" width="1240" height="90"/></g>`;
  return '';
}

function skyline(t) {
  // Galata Tower, the Bosphorus Bridge and a mosque, behind the commit city.
  const y = QUAY;
  return `<path fill="${t.far}" d="M0 ${y}V262Q120 214 250 246T470 268Q560 280 640 262T860 226Q940 214 1000 240V${y}Z"/>
<g fill="${t.hill}"><path d="M150 ${y}V176h4v-10h2l12-34 12 34h2v10h4V${y}Z"/><rect x="146" y="182" width="44" height="5"/><rect x="167" y="120" width="2" height="14"/>
<path d="M770 ${y}V244q0-10 14-14q6-26 36-28q30 2 36 28q14 4 14 14V${y}Z"/><rect x="819" y="192" width="2" height="12"/>
<path d="M752 ${y}V176l3-22 3 22V${y}ZM882 ${y}V176l3-22 3 22V${y}Z"/><rect x="749.500" y="196" width="11" height="3"/><rect x="879.500" y="196" width="11" height="3"/></g>
<g stroke="${t.hill}" fill="none"><path stroke-width="5" d="M388 ${y}V168M612 ${y}V168"/><path stroke-width="2" d="M280 262Q340 240 388 170Q500 330 612 170Q660 240 720 262"/><path stroke-width="4" d="M270 270H730"/>
<path stroke-width=".8" d="${range(21, i => { const x = 398 + i * 10.2, u = (x - 388) / 224; return `M${n(x)} 270V${n(170 + 320 * u * (1 - u))}`; })}"/></g>
${t.night ? `<g fill="none" stroke-width="2" stroke-linecap="round"><path class="cars" stroke="#ffe9b8" stroke-dasharray="1 23" d="M270 266.500H730"/><path class="cars back" stroke="#ff6b5e" stroke-dasharray="1 31" d="M270 268.800H730"/></g>
<path class="cable" fill="none" stroke-width="2.200" stroke-linecap="round" stroke-dasharray=".1 7" d="M388 170Q500 330 612 170"/>` : ''}`;
}

function city(t) {
  let houses = '', trees = '', out = '';
  weeks.forEach((w, i) => {
    const x = LEFT + i * PLOT, r = rand(i + 1);
    if (!w.count) { // a quiet week: a sleeping house or a tree
      if (r < 0.5) { const h = 9 + r * 26; houses += `M${n(x)} ${QUAY}v${n(-h)}l${n(BW / 2)} -6l${n(BW / 2)} 6v${n(h)}Z`; }
      else { const h = 7 + r * 9; trees += `M${n(x + BW / 2 - 1)} ${QUAY}v-6h2v6ZM${n(x + BW / 2)} ${n(QUAY - h - 11)}q7 ${n(h / 2 + 3)} 5 ${n(h + 6)}h-10q-2 ${n(-h / 2)} 5 ${n(-h - 6)}Z`; }
      return;
    }
    const top = QUAY - height(w), star = w === tallest;
    let b = `M${n(x)} ${QUAY}V${n(top)}h${n(BW)}V${QUAY}Z`;
    if (!star) {
      if (r < 0.3) b += `M${n(x + BW / 2 - 0.6)} ${n(top)}v-12h1.200v12Z`;
      else if (r < 0.6) b += `M${n(x + 3)} ${n(top)}v-4h${n(BW - 6)}v4Z`;
      else if (r < 0.8) b += `M${n(x + 2)} ${n(top)}l${n(BW / 2 - 2)} -7l${n(BW / 2 - 2)} 7Z`;
    }
    const step = (BW - 3) / COLS, ww = step - 1.3, wh = Math.min(3.6, FLOOR * 0.6), wins = ['', '', '', ''], blink = [];
    for (let k = 0; k < w.count; k++) {
      const wx = x + 2.1 + (k % COLS) * step, wy = QUAY - 6 - Math.floor(k / COLS) * FLOOR - wh, q = rand(i * 97 + k * 13 + 5);
      const d = `M${n(wx)} ${n(wy)}h${n(ww)}v${n(wh)}h${n(-ww)}Z`;
      if (q > 0.96 && blink.length < 2) blink.push(`<path class="tw" style="animation-delay:${n(q * 90 % 9)}s" fill="${t.win[0]}" d="${d}"/>`);
      else wins[q < 0.5 ? 0 : q < 0.75 ? 1 : q < 0.9 ? 2 : 3] += d;
    }
    out += `<path fill="${t.body[i % 3]}" d="${b}"/><g class="on" style="animation-delay:${n(0.4 + i * 0.07)}s">${wins.map((d, c) => d && `<path fill="${t.win[c]}" d="${d}"/>`).join('')}${blink.join('')}</g>`;
  });
  return `<path fill="${t.house}" d="${houses}"/><path fill="${t.tree}" d="${trees}"/>${out}`;
}
const tallest = weeks.reduce((a, b) => b.count > a.count ? b : a);
const cat = t => `<g transform="translate(${n(LEFT + tallest.i * PLOT + BW / 2 - 7)} ${n(QUAY - height(tallest) - 11)})" fill="${t.night ? '#d98b3a' : '#c9752a'}"><path class="tail" d="M12 10.500q5-1 4-6q-.3-2 1.200-2.200q1.600 0 1.500 2.600q0 7-6 8Z"/><path d="M1 11.500q-.6-4 1.400-5.800Q1 4.500 1.400 0L3.500 1.600H6L8 0q.6 3.500-.8 5q6 .6 6 6.500Z"/><g class="tw" fill="${t.hull}"><circle cx="3.500" cy="3.400" r=".6"/><circle cx="6" cy="3.400" r=".6"/></g></g>`;

function water(t) {
  // The reflection is the city itself, cut into slices that sway out of step.
  const slices = 16, h = 3.4;
  return {
    defs: range(slices, i => `<clipPath id="w${i}"><rect x="-10" y="${n(SHORE + i * h)}" width="${W + 20}" height="${h + 0.2}"/></clipPath>`),
    body: `<g opacity="${t.night ? 0.62 : 0.3}">${range(slices, i => `<g class="sway" style="--s:${n(0.6 + i * 0.22)}px;animation-delay:${n(-i * 0.37)}s;opacity:${n(1 - i / slices * 0.85)}"><g clip-path="url(#w${i})"><use href="#city" transform="matrix(1 0 0 -.42 0 ${n(SHORE + QUAY * 0.42)})"/></g></g>`)}</g>
<path stroke="${t.night ? '#8f86c9' : '#fff'}" stroke-width="1" stroke-linecap="round" opacity=".28" class="glint" d="${range(34, i => `M${n(rand(i + 31) * W)} ${n(SHORE + 8 + rand(i + 61) * 84)}h${n(5 + rand(i + 91) * 18)}`)}"/>`,
  };
}
function maiden(t) {
  // The Maiden's Tower, on the little island where the lighthouse never sleeps.
  return `<g transform="translate(196 408)">${t.night ? '<g class="beam"><path fill="url(#bm)" d="M0-39L250-66V-14Z"/><path fill="url(#bm)" transform="scale(-1 1)" d="M0-39L250-66V-14Z"/></g>' : ''}
<path fill="${t.rock}" d="M-40 6q4-9 16-10h44q14 1 20 10Z"/><path fill="${t.tower}" d="M-22-4v-12h24v12ZM-5-4v-28H7v28Z"/><path fill="${t.trim}" d="M-24-16l14-7l14 7ZM-7-32h16v2H-7Z"/><path fill="${t.hull}" d="M-3-42h8v10h-8ZM-4-42l5-9l5 9ZM.6-58h.9v8h-.9Z"/>
<g fill="${t.ports}"><path d="M-18-12h3v4h-3ZM-12-12h3v4h-3ZM-1-25h3v4h-3ZM-1-15h3v4h-3Z"/><circle cx="1" cy="-37.500" r="2.400" fill="#ffe9a8" class="lamp"/></g></g>`;
}
const ferry = t => `<g class="ferry"><g class="rock"><path class="wake" stroke="${t.boat}" stroke-width="1.200" stroke-linecap="round" fill="none" d="M-6 452h-34M-14 456h-46M-2 448h-16"/><g fill="${t.sub}"><circle class="puff" cx="37" cy="412" r="4"/><circle class="puff" style="animation-delay:1.700s" cx="37" cy="412" r="5"/><circle class="puff" style="animation-delay:3.400s" cx="37" cy="412" r="3"/></g>
<rect x="33" y="414" width="9" height="13" fill="${t.trim}"/><rect x="33" y="414" width="9" height="3" fill="${t.hull}"/><rect x="18" y="425" width="58" height="8" rx="1.500" fill="${t.boat}"/><rect x="10" y="432" width="76" height="8" fill="${t.boat}"/>
<path fill="${t.hull}" d="M2 439h96l-9 11H11Z"/><path stroke="${t.trim}" stroke-width="1.500" d="M4 441h92"/><path stroke="${t.ports}" stroke-width="3" stroke-dasharray="4 3" d="M15 436h66M23 429h48"/></g></g>`;

function months(t) {
  let out = '', last = '';
  weeks.forEach((w, i) => {
    const m = new Date(`${w.start}T00:00:00Z`).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
    if (m !== last && i < weeks.length - 1 && (i > 0 || weeks[1].start.slice(5, 7) === w.start.slice(5, 7))) out += `<text x="${n(LEFT + i * PLOT)}" y="${QUAY + 17}">${m}</text>`;
    last = m;
  });
  return `<g font-size="10.500" fill="${t.sub}">${out}</g>`;
}

const CSS = `text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.on{animation:on .9s steps(4) both}@keyframes on{from{opacity:0}}
.tw{animation:tw 7s ease-in-out infinite}@keyframes tw{0%,72%,100%{opacity:1}82%{opacity:.15}}
.star{opacity:0;animation:star 13s linear 4s infinite}@keyframes star{0%{opacity:0;transform:translate(520px,30px)}1%{opacity:1}6%,100%{opacity:0;transform:translate(760px,120px)}}
.up{stroke-dasharray:2 30;stroke-dashoffset:2;animation:up 9s ease-out var(--t) infinite}@keyframes up{0%{stroke-dashoffset:2;opacity:1}9%{stroke-dashoffset:-10;opacity:1}10%,100%{stroke-dashoffset:-10;opacity:0}}
.boom{stroke-dasharray:0 10;opacity:0;animation:boom 9s cubic-bezier(.1,.7,.3,1) var(--t) infinite}@keyframes boom{0%,9%{stroke-dasharray:0 10;opacity:0}10%{stroke-dasharray:1 9;opacity:1}18%{stroke-dasharray:7 3;opacity:1}32%,100%{stroke-dasharray:0 7 .5 2.500;opacity:0}}
.cars{animation:cars 3s linear infinite}.back{animation:cars 4s linear infinite reverse}@keyframes cars{to{stroke-dashoffset:-96}}
.cable{animation:hue 14s linear infinite}@keyframes hue{0%,100%{stroke:#ff7ab8}25%{stroke:#8f9bff}50%{stroke:#6fe3e1}75%{stroke:#ffc46b}}
.sway{animation:sway 3.800s ease-in-out infinite alternate}@keyframes sway{from{transform:translateX(calc(var(--s)*-1))}to{transform:translateX(var(--s))}}
.glint{animation:glint 6s ease-in-out infinite alternate}@keyframes glint{from{transform:translateX(-6px);opacity:.12}to{transform:translateX(6px);opacity:.35}}
.beam{transform-origin:1px -38px;animation:beam 9s ease-in-out infinite}@keyframes beam{0%,100%{transform:scaleX(1)}50%{transform:scaleX(-1)}}
.lamp{animation:lamp 4.500s ease-in-out infinite}@keyframes lamp{50%{opacity:.4}}
.tail{transform-origin:12px 11px;animation:tail 3s ease-in-out infinite alternate}@keyframes tail{from{transform:rotate(-9deg)}to{transform:rotate(14deg)}}
.ferry{transform:translateX(600px);animation:ferry 80s linear -46s infinite}@keyframes ferry{from{transform:translateX(-120px)}to{transform:translateX(1070px)}}
.rock{animation:rock 4s ease-in-out infinite alternate}@keyframes rock{from{transform:translateY(-1px)}to{transform:translateY(1.500px)}}
.wake{animation:wake 2s ease-in-out infinite alternate}@keyframes wake{from{opacity:.15}to{opacity:.45}}
.puff{animation:puff 5s ease-out infinite}@keyframes puff{from{opacity:.5;transform:translate(0,0)}to{opacity:0;transform:translate(-26px,-22px)}}
.drift{animation:drift 90s linear infinite}@keyframes drift{from{transform:translateX(-160px)}to{transform:translateX(1060px)}}
.rain{animation:rain .9s linear infinite}@keyframes rain{to{transform:translate(-106px,${H}px)}}
.snow{animation:snow 14s linear infinite}@keyframes snow{to{transform:translateY(${H}px)}}
.mist{animation:mist 18s ease-in-out infinite alternate}@keyframes mist{from{transform:translateX(-60px)}to{transform:translateX(60px)}}
.bolt{opacity:0;animation:bolt 11s linear infinite}@keyframes bolt{0%,60%{opacity:0}61%{opacity:1}66%,100%{opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

function draw(name) {
  const t = THEMES[name], s = show(t), w = water(t), wet = kind !== 'clear';
  const place = weather ? `Istanbul now: ${weather.temp}°C, ${LABEL[kind]}` : 'Istanbul';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Istanbul drawn from ${total} contributions. ${place}.">
<style>${s.css}${CSS}</style>
<defs><linearGradient id="k" x2="0" y2="1">${t.sky.map((c, i) => `<stop offset="${[0, 0.45, 0.78, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
<linearGradient id="w" x2="0" y2="1"><stop stop-color="${t.water[0]}"/><stop offset="1" stop-color="${t.water[1]}"/></linearGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="14"/></clipPath>
<radialGradient id="mg"><stop offset=".35" stop-color="#ffeec2" stop-opacity=".22"/><stop offset="1" stop-color="#ffeec2" stop-opacity="0"/></radialGradient><linearGradient id="sg"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="bm"><stop stop-color="#ffe9a8" stop-opacity=".38"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient>
<linearGradient id="fg" x2="0" y2="1"><stop stop-color="#e8ebf5" stop-opacity="0"/><stop offset=".5" stop-color="#e8ebf5" stop-opacity=".42"/><stop offset="1" stop-color="#e8ebf5" stop-opacity="0"/></linearGradient>
${s.defs}${w.defs}</defs>
<g clip-path="url(#c)"><rect width="${W}" height="${QUAY}" fill="url(#k)"/>${sky(t)}
${wet || !t.night ? cloud(700, 60, 0.9, 150, 0.55, t.cloud) + cloud(320, 128, 0.6, 190, 0.45, t.cloud) : ''}${wet ? cloud(90, 96, 1.2, 130, 0.6, t.cloud) + cloud(820, 110, 1.1, 170, 0.6, t.cloud) + cloud(480, 30, 0.8, 210, 0.5, t.cloud) : ''}
${skyline(t)}${t.night && !['rain', 'storm'].includes(kind) ? fireworks() : ''}
<rect y="${QUAY}" width="${W}" height="${H - QUAY}" fill="url(#w)"/>${w.body}
<g id="city">${city(t)}</g>${cat(t)}${s.body}
<rect y="${QUAY}" width="${W}" height="${SHORE - QUAY}" fill="${t.quay}"/>${months(t)}
${maiden(t)}${ferry(t)}${fall(t)}
<text x="966" y="23" text-anchor="end" font-size="11.5" fill="${t.sub}">${total} lights on. ${place}</text></g></svg>
`;
  return svg.replace(/(\.\d*?[1-9])0+(?=[^\d.])/g, '$1');
}

await writeFile(new URL('./night.svg', import.meta.url), draw('dark'));
await writeFile(new URL('./day.svg', import.meta.url), draw('light'));
console.log(`${total} windows, ${weeks.filter(w => w.count).length} buildings, weather: ${kind}`);
