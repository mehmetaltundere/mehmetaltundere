// Draws a night (and a dawn) Istanbul from the last year of GitHub contributions.
// One week = one plot of land. One lit window = one contribution. No dependencies.
// Usage: GITHUB_TOKEN=... node city/build.mjs <login>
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

const weeks = calendar.weeks.map(w => ({
  start: w.contributionDays[0].date,
  count: w.contributionDays.reduce((sum, d) => sum + d.contributionCount, 0),
}));

const W = 1000, H = 430, QUAY = 338, LEFT = 38;
const PLOT = (W - LEFT * 2) / weeks.length;
const BW = PLOT - 2.2;
const COLS = 3;
const maxFloors = Math.ceil(Math.max(...weeks.map(w => w.count)) / COLS);
const FLOOR = Math.min(6.2, 215 / Math.max(1, maxFloors));

// Small deterministic random, so the city only changes when the data does.
const rand = seed => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const n = v => +v.toFixed(1);

const THEMES = {
  dark: { sky: ['#0a0f2c', '#1a1d4d', '#4b2e63', '#b4553f'], far: '#2a2456', hill: '#4b3f7c', body: ['#10132e', '#141838', '#0e1129'],
    house: '#12152f', tree: '#0f2430', win: ['#ffd27a', '#ffb454', '#ffe6ae', '#9fd8ff'], quay: '#0b0d20', water: ['#1a1b45', '#0a0d26'],
    text: '#fff1d6', sub: '#c9c3e6', boat: '#f4ead8', hull: '#0b0d20', trim: '#e0a63c', shine: '#ffc46b', star: true },
  light: { sky: ['#8fc3e8', '#c4dff0', '#fbe2c4', '#f9b98c'], far: '#b9bfd6', hill: '#a3adc9', body: ['#46557a', '#52628a', '#3d4b6e'],
    house: '#7c89a8', tree: '#5d8a76', win: ['#ffe9a8', '#fff4cf', '#ffdc80', '#e6f6ff'], quay: '#5a6484', water: ['#86b3cf', '#5f95b8'],
    text: '#22304f', sub: '#42537a', boat: '#fffaf0', hull: '#22304f', trim: '#d98a1f', shine: '#ffffff', star: false },
};

function skyline(t) {
  // Galata Tower, the Bosphorus Bridge and a mosque, behind the commit city.
  const y = QUAY;
  return `<path fill="${t.far}" d="M0 ${y}V262Q120 214 250 246T470 268Q560 280 640 262T860 226Q940 214 1000 240V${y}Z"/>
<g fill="${t.hill}"><path d="M150 ${y}V176h4v-10h2l12-34 12 34h2v10h4V${y}Z"/><rect x="146" y="182" width="44" height="5"/><rect x="167" y="120" width="2" height="14"/>
<path d="M770 ${y}V244q0-10 14-14q6-26 36-28q30 2 36 28q14 4 14 14V${y}Z"/><rect x="819" y="192" width="2" height="12"/>
<path d="M752 ${y}V176l3-22 3 22V${y}ZM882 ${y}V176l3-22 3 22V${y}Z"/><rect x="749.5" y="196" width="11" height="3"/><rect x="879.5" y="196" width="11" height="3"/></g>
<g stroke="${t.hill}" fill="none"><path stroke-width="5" d="M388 ${y}V168M612 ${y}V168"/><path stroke-width="2" d="M280 262Q340 240 388 170Q500 330 612 170Q660 240 720 262"/><path stroke-width="4" d="M270 270H730"/>
<path stroke-width=".8" d="${Array.from({ length: 21 }, (_, i) => { const x = 398 + i * 10.2, u = (x - 388) / 224; return `M${n(x)} 270V${n(170 + 4 * 80 * u * (1 - u))}`; }).join('')}"/></g>`;
}

function city(t) {
  const bodies = ['', '', ''], wins = ['', '', '', ''], blink = [];
  let houses = '', trees = '', shine = '';
  weeks.forEach((w, i) => {
    const x = LEFT + i * PLOT, r = rand(i + 1);
    if (!w.count) { // a quiet week: a sleeping house or a few trees
      if (r < 0.5) { const h = 9 + r * 26; houses += `M${n(x)} ${QUAY}v${n(-h)}l${n(BW / 2)} -6l${n(BW / 2)} 6v${n(h)}Z`; }
      else { const h = 7 + r * 9; trees += `M${n(x + BW / 2 - 1)} ${QUAY}v-6h2v6ZM${n(x + BW / 2)} ${n(QUAY - h - 11)}q7 ${n(h / 2 + 3)} 5 ${n(h + 6)}h-10q-2 ${n(-h / 2)} 5 ${n(-h - 6)}Z`; }
      return;
    }
    const floors = Math.ceil(w.count / COLS), h = floors * FLOOR + 9, top = QUAY - h;
    let b = `M${n(x)} ${QUAY}V${n(top)}h${n(BW)}V${QUAY}Z`;
    if (r < 0.3) b += `M${n(x + BW / 2 - 0.6)} ${n(top)}v-12h1.2v12Z`;
    else if (r < 0.6) b += `M${n(x + 3)} ${n(top)}v-4h${n(BW - 6)}v4Z`;
    else if (r < 0.8) b += `M${n(x + 2)} ${n(top)}l${n(BW / 2 - 2)} -7l${n(BW / 2 - 2)} 7Z`;
    bodies[i % 3] += b;
    const step = (BW - 3) / COLS, ww = step - 1.3, wh = Math.min(3.6, FLOOR * 0.6);
    for (let k = 0; k < w.count; k++) {
      const wx = x + 2.1 + (k % COLS) * step, wy = QUAY - 6 - Math.floor(k / COLS) * FLOOR - wh, q = rand(i * 97 + k * 13 + 5);
      const d = `M${n(wx)} ${n(wy)}h${n(ww)}v${n(wh)}h${n(-ww)}Z`;
      if (q > 0.95 && blink.length < 26) blink.push(`<path class="b" style="animation-delay:${n(q * 90 % 9)}s" fill="${t.win[0]}" d="${d}"/>`);
      else wins[q < 0.5 ? 0 : q < 0.75 ? 1 : q < 0.9 ? 2 : 3] += d;
    }
    shine += `M${n(x + BW / 2)} ${QUAY + 28}v${n(Math.min(58, 6 + h * 0.3))}`;
  });
  return `<path fill="${t.house}" d="${houses}"/><path fill="${t.tree}" d="${trees}"/>${bodies.map((d, i) => `<path fill="${t.body[i]}" d="${d}"/>`).join('')}
${wins.map((d, i) => `<path fill="${t.win[i]}" d="${d}"/>`).join('')}${blink.join('')}
<path class="s" stroke="${t.shine}" stroke-width="${n(BW * 0.55)}" stroke-dasharray="2 5" opacity=".28" d="${shine}"/>`;
}

function months(t) {
  let out = '', last = '';
  weeks.forEach((w, i) => {
    const m = new Date(`${w.start}T00:00:00Z`).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
    if (m !== last && i < weeks.length - 1 && (i > 0 || weeks[1].start.slice(5, 7) === w.start.slice(5, 7))) out += `<text x="${n(LEFT + i * PLOT)}" y="${QUAY + 18}">${m}</text>`;
    last = m;
  });
  return `<g font-size="10.5" fill="${t.sub}">${out}</g>`;
}

function draw(name) {
  const t = THEMES[name], total = calendar.totalContributions;
  const stars = t.star ? Array.from({ length: 90 }, (_, i) => i).filter(i => rand(i + 400) * W > 380 || rand(i + 900) * 190 > 96).map(i => `<circle ${i % 6 ? '' : `class="b" style="animation-delay:${i % 7}s" `}cx="${n(rand(i + 400) * W)}" cy="${n(rand(i + 900) * 190)}" r="${n(0.5 + rand(i + 50) * 0.9)}"/>`).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="An Istanbul skyline built from ${total} contributions">
<style>text{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.b{animation:b 7s ease-in-out infinite}@keyframes b{0%,72%,100%{opacity:1}82%{opacity:.15}}
.s{animation:s 5s linear infinite}@keyframes s{to{stroke-dashoffset:-14}}
.f{transform:translateX(610px);animation:f 80s linear -48s infinite}@keyframes f{from{transform:translateX(-120px)}to{transform:translateX(1040px)}}
.r{animation:r 4s ease-in-out infinite alternate}@keyframes r{from{transform:translateY(-1px)}to{transform:translateY(1.5px)}}
.p{animation:p 5s ease-out infinite}@keyframes p{from{opacity:.5;transform:translate(0,0)}to{opacity:0;transform:translate(-26px,-22px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<defs><linearGradient id="k" x2="0" y2="1">${t.sky.map((c, i) => `<stop offset="${[0, 0.45, 0.78, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
<linearGradient id="w" x2="0" y2="1"><stop stop-color="${t.water[0]}"/><stop offset="1" stop-color="${t.water[1]}"/></linearGradient><clipPath id="c"><rect width="${W}" height="${H}" rx="14"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${QUAY}" fill="url(#k)"/><g fill="#fff">${stars}</g>
${t.star ? `<path fill="#ffeec2" d="M905 44a27 27 0 1 0 21 43a22 22 0 1 1-21-43Z"/>` : `<circle cx="905" cy="80" r="26" fill="#fff6da"/>`}
<path fill="none" stroke="${t.sub}" stroke-width="1.6" stroke-linecap="round" d="M690 92q6-6 10 0q4-6 10 0M724 112q5-5 8 0q3-5 8 0M668 118q4-4 7 0q3-4 7 0"/>
${skyline(t)}
<text x="38" y="56" font-size="26" font-weight="700" fill="${t.text}">${total} windows lit</text><text x="38" y="78" font-size="13" fill="${t.sub}">one for every contribution in the past year</text>
<rect y="${QUAY}" width="${W}" height="${H - QUAY}" fill="url(#w)"/>${city(t)}
<rect y="${QUAY}" width="${W}" height="25" fill="${t.quay}" opacity="${t.star ? 1 : 0.18}"/>${months(t)}
<g class="f"><g class="r"><g fill="${t.sub}"><circle class="p" cx="37" cy="378" r="4"/><circle class="p" style="animation-delay:1.7s" cx="37" cy="378" r="5"/><circle class="p" style="animation-delay:3.4s" cx="37" cy="378" r="3"/></g>
<rect x="33" y="380" width="9" height="13" fill="${t.trim}"/><rect x="33" y="380" width="9" height="3" fill="${t.hull}"/><rect x="18" y="391" width="58" height="8" rx="1.5" fill="${t.boat}"/><rect x="10" y="398" width="76" height="8" fill="${t.boat}"/>
<path fill="${t.hull}" d="M2 405h96l-9 11H11Z"/><path stroke="${t.trim}" stroke-width="1.5" d="M4 407h92"/>
<path stroke="${t.star ? '#e8952e' : '#42537a'}" stroke-width="3" stroke-dasharray="4 3" d="M15 402h66M23 395h48"/></g></g></g></svg>
`;
}

for (const name of Object.keys(THEMES)) await writeFile(new URL(`./${name}.svg`, import.meta.url), draw(name));
console.log(`${calendar.totalContributions} windows, ${weeks.filter(w => w.count).length} buildings, tallest ${Math.max(...weeks.map(w => w.count))}`);
