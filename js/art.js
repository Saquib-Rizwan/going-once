// All drawings are original, generic players in team kit. No real person is depicted.
const tv = (t) => `--k:${TEAMS[t].kit};--t:${TEAMS[t].trim};--i:${TEAMS[t].ink}`;
const code = (t) => `<span class="code" style="${tv(t)}">${TEAMS[t].code}</span>`;
let uid = 0;
function fig(role, t) {
  // role: B K A F S
  const k = t == null ? '#e9e4d2' : TEAMS[t].kit,
    r = t == null ? '#1d5140' : TEAMS[t].trim,
    id = 'f' + uid++;
  const S = '#a9714b',
    S2 = '#8a5836',
    W = '#f6f3e7',
    W2 = '#cfcab8';
  const L = (d, c, w) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const torso = (d) =>
    `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${k}"/><g clip-path="url(#${id})"><path d="M108 60h60v140h-50z" fill="#0003"/><path d="M50 118h110v11H50z" fill="${r}"/></g>`;
  const helmet = (x, y) =>
    `<circle cx="${x}" cy="${y + 4}" r="17" fill="${S}"/><path d="M${x - 20} ${y + 3}a20 20 0 0 1 40-3l9 4q-2 4-9 3z" fill="${k}"/><path d="M${x} ${y - 20}a20 20 0 0 1 20 20h-9q0-14-11-20z" fill="#0003"/><path d="M${x + 2} ${y + 8}h20M${x + 3} ${y + 14}h17M${x + 20} ${y + 4}v11" stroke="${W2}" stroke-width="2.4" fill="none"/><path d="M${x - 20} ${y + 1}h38" stroke="${r}" stroke-width="3"/>`;
  const cap = (x, y) =>
    `<circle cx="${x}" cy="${y + 2}" r="17" fill="${S}"/><path d="M${x + 4} ${y + 17}a17 17 0 0 0 13-17h-6q0 10-7 17z" fill="${S2}"/><path d="M${x - 18} ${y - 1}a18 18 0 0 1 36 0l12 3q-2 4-12 3z" fill="${k}"/><circle cx="${x}" cy="${y - 18}" r="2.5" fill="${r}"/>`;
  const bat = (x, y, a) =>
    `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-3.5" y="-22" width="7" height="34" rx="3" fill="#222"/><path d="M-9-24h18v-62q0-10-9-10t-9 10z" fill="#e2bd7c"/><path d="M2-24h7v-62q0-9-7-10z" fill="#b98d4d"/><rect x="-9" y="-76" width="18" height="15" fill="${r}"/></g>`;
  const pad = (x1, y1, x2, y2) =>
    L(`M${x1} ${y1}L${x2} ${y2}`, W, 24) +
    L(`M${x1 + 6} ${y1}L${x2 + 6} ${y2}`, W2, 7) +
    `<path d="M${x2 - 13} ${y2 + 6}h34q4 9-4 11h-30z" fill="${W}"/><path d="M${x2 - 13} ${y2 + 14}h35v4h-35z" fill="${r}"/>`;
  const shoe = (x, y, a = 0) =>
    `<path transform="rotate(${a} ${x} ${y})" d="M${x - 10} ${y - 5}h16l14 8q3 7-4 7h-26z" fill="${W}"/>`;
  const ball = (x, y) =>
    `<circle cx="${x}" cy="${y}" r="8" fill="#d6332d"/><path d="M${x - 5} ${y - 6}q5 6 9 12" stroke="#fff" stroke-width="1.6" fill="none"/>`;
  let g = '';
  if (role === 'B')
    g =
      L('M92 158L72 190', k, 24) +
      pad(70, 192, 60, 236) +
      L('M110 158L136 190', k, 24) +
      L('M112 160L138 190', '#0002', 10) +
      pad(138, 192, 142, 236) +
      bat(140, 52, 48) +
      torso('M76 92Q100 76 126 90L122 164H82Z') +
      L('M118 98L140 82L136 56', k, 17) +
      L('M138 70L138 56', S, 13) +
      L('M82 98L104 78L128 60', k, 17) +
      L('M118 66L134 56', W, 15) +
      helmet(100, 58);
  else if (role === 'K')
    g =
      L('M88 168L56 184L62 232', k, 24) +
      pad(58, 192, 60, 236) +
      L('M116 168L148 184L142 232', k, 24) +
      pad(146, 192, 142, 236) +
      torso('M72 112Q102 92 132 112L124 178H80Z') +
      L('M78 116L66 146L86 166', k, 17) +
      L('M126 116L140 146L118 166', k, 17) +
      `<path d="M72 160q14-14 30 0v26q-15 10-30 0zM102 160q16-14 32 0v26q-16 10-32 0z" fill="${r}"/><path d="M80 162v18M88 160v20M112 160v20M122 162v18" stroke="#0004" stroke-width="3"/>` +
      helmet(102, 82);
  else if (role === 'F')
    g =
      L('M98 158L66 178L44 160', k, 22) +
      shoe(40, 158, -70) +
      L('M108 158L122 200L116 236', k, 22) +
      L('M118 180L124 200L118 234', '#0002', 8) +
      shoe(116, 240) +
      torso('M80 90Q104 74 126 94L118 164H88Z') +
      L('M120 96L142 64L134 26', k, 16) +
      L('M137 44L134 22', S, 12) +
      ball(133, 12) +
      L('M84 98L56 112L40 92', k, 16) +
      L('M46 100L38 86', S, 12) +
      cap(100, 56);
  else if (role === 'S')
    g =
      L('M94 158L80 196L70 236', k, 22) +
      shoe(70, 240) +
      L('M108 158L128 196L146 232', k, 22) +
      L('M114 166L132 196L148 230', '#0002', 8) +
      shoe(148, 238) +
      torso('M78 92Q102 76 126 92L118 164H86Z') +
      L('M120 98L150 92L152 58', k, 16) +
      L('M152 70L152 52', S, 12) +
      ball(154, 38) +
      `<path d="M138 30q12-14 28 0M160 24l8 6-10 3" stroke="${W}" stroke-width="2.6" fill="none"/>` +
      L('M84 98L66 124L88 132', k, 16) +
      L('M80 130L92 132', S, 12) +
      cap(100, 58);
  else
    g =
      L('M92 158L78 192', k, 24) +
      pad(78, 194, 72, 236) +
      L('M110 158L128 192', k, 24) +
      pad(128, 194, 134, 236) +
      bat(62, 84, -34) +
      torso('M76 92Q100 76 126 92L120 164H82Z') +
      L('M82 98L58 122L62 92', k, 17) +
      L('M61 104L62 90', W, 15) +
      L('M122 98L146 122L156 104', k, 17) +
      L('M150 114L158 100', S, 12) +
      ball(162, 88) +
      cap(102, 58);
  return `<svg viewBox="0 0 200 262" aria-hidden="true"><ellipse cx="102" cy="250" rx="74" ry="9" fill="#0004"/>${g}</svg>`;
}
// Portraits: a two-tone sticker per player, drawn from a fixed pattern of his name. Nobody's real face.
// Photos the player adds himself. They stay in this browser (IndexedDB) and are never sent anywhere.
const PIC = {};
const picDb = () =>
  new Promise((ok, no) => {
    const r = indexedDB.open('going-once-photos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('p');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
const picDo = async (mode, f) => {
  const d = await picDb();
  return new Promise((ok, no) => {
    const x = d.transaction('p', mode),
      r = f(x.objectStore('p'));
    x.oncomplete = () => {
      d.close();
      ok(r && r.result);
    };
    x.onerror = x.onabort = () => {
      d.close();
      no(x.error);
    };
  });
};
const setPic = (n, b) => {
  if (PIC[n]) URL.revokeObjectURL(PIC[n]);
  if (b) PIC[n] = URL.createObjectURL(b);
  else delete PIC[n];
};
async function loadPics() {
  try {
    const d = await picDb(),
      s = d.transaction('p').objectStore('p');
    await new Promise((ok, no) => {
      const c = s.openCursor();
      c.onerror = no;
      c.onsuccess = () => {
        const r = c.result;
        if (!r) return ok();
        setPic(r.key, r.value);
        r.continue();
      };
    });
    d.close();
  } catch (e) {}
  return Object.keys(PIC).length;
}
async function savePic(n, b) {
  setPic(n, b);
  try {
    await picDo('readwrite', (s) => s.put(b, n));
    return true;
  } catch (e) {
    return false;
  }
}
async function dropPic(n) {
  if (n == null) Object.keys(PIC).forEach((k) => setPic(k));
  else setPic(n);
  try {
    await picDo('readwrite', (s) => (n == null ? s.clear() : s.delete(n)));
  } catch (e) {}
}
async function shrink(file) {
  // small JPEG, longest side 480
  const u = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = u;
    await im.decode();
    const k = Math.min(1, 480 / Math.max(im.naturalWidth, im.naturalHeight)),
      c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * k));
    c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), 'image/jpeg', 0.86));
  } finally {
    URL.revokeObjectURL(u);
  }
}
// file name to player: whole name, then surname if only one player has it, then a small spelling slip
const words = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,5}$/, '')
    .replace(/[^a-z]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
function slip(a, b) {
  let r = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++)
      q[j] = Math.min(r[j] + 1, q[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    r = q;
  }
  return r[b.length];
}
function whoIs(file, names) {
  const w = words(file),
    j = w.join('');
  if (!j) return null;
  const L = names.map((n) => ({ n, w: words(n) })),
    one = (l) => (l.length === 1 ? l[0].n : null);
  const full = L.filter((x) => x.w.every((y) => w.includes(y)) || x.w.join('') === j).sort(
    (a, b) => b.w.length - a.w.length,
  );
  if (full.length) return full[0].n;
  if (w.length <= 2) {
    const f = w.length === 2 && w[0].length === 1 ? w[0] : '',
      s = w[w.length - 1];
    if (w.length === 1 || f) {
      const h = one(L.filter((x) => x.w[x.w.length - 1] === s && (!f || x.w[0][0] === f)));
      if (h) return h;
    }
  }
  return j.length >= 8 ? one(L.filter((x) => slip(x.w.join(''), j) <= 2)) : null;
}
function face(p, t, sz = 56) {
  if (PIC[p.n]) return `<img class="face" src="${PIC[p.n]}" width="${sz}" height="${sz}" alt="">`;
  const T = t != null && t >= 0 ? TEAMS[t] : { kit: '#2f6f57', trim: '#e9d28a' },
    h = (k) => hash(p.n, k),
    id = 'c' + uid++,
    K = '#15211c',
    F = '#f6f3e7',
    w = 22 + h(50) * 4,
    y = age(p),
    hair = Math.floor(h(51) * 7),
    brd = y < 20 ? 0 : Math.floor(h(52) * 6),
    gear = p.role === 'P' ? (h(53) < 0.3 ? 2 : 0) : h(53) < 0.45 ? 1 : 0;
  const jaw = `M${50 - w} 44Q${50 - w} 24 50 24Q${50 + w} 24 ${50 + w} 44Q${50 + w} 62 ${56 + h(54) * 5} 71Q50 78 ${44 - h(54) * 5} 71Q${50 - w} 62 ${50 - w} 44Z`;
  const top = [
    `M${49 - w} 44Q${46 - w} 17 50 16Q${54 + w} 17 ${51 + w} 44Q${47 + w} 30 50 30Q${53 - w} 30 ${49 - w} 44Z`,
    `M${49 - w} 42Q${44 - w} 13 54 14Q${57 + w} 18 ${51 + w} 42Q${46 + w} 33 60 29Q44 36 ${49 - w} 42Z`,
    `M${50 - w} 38Q${51 - w} 21 50 20Q${49 + w} 21 ${50 + w} 38Q${44 + w} 27 50 27Q${56 - w} 27 ${50 - w} 38Z`,
    `M${48 - w} 50Q${42 - w} 12 50 12Q${58 + w} 12 ${52 + w} 50Q${50 + w} 34 62 28Q50 34 38 28Q${50 - w} 34 ${48 - w} 50Z`,
    `M${50 - w} 40Q${48 - w} 18 40 18L46 10L52 17L60 9L62 18Q${52 + w} 20 ${50 + w} 40Q${46 + w} 30 50 30Q${54 - w} 30 ${50 - w} 40Z`,
    `M${49 - w} 41Q${47 - w} 20 50 18Q${53 + w} 20 ${51 + w} 41Q${49 + w} 31 66 31Q58 24 34 33Q${51 - w} 33 ${49 - w} 41Z`,
    `M${47 - w} 46C${36 - w} 34 ${42 - w} 10 50 11C${58 + w} 10 ${64 + w} 34 ${53 + w} 46Q${50 + w} 30 50 29Q${50 - w} 30 ${47 - w} 46Z`,
  ][hair];
  const beard = [
    '',
    `<path d="M${50 - w} 52Q${52 - w} 74 50 79Q${48 + w} 74 ${50 + w} 52Q${46 + w} 62 50 61Q${54 - w} 62 ${50 - w} 52Z" fill="${K}"/>`,
    `<path d="M42 61q8-5 16 0v3q-8-4-16 0z" fill="${K}"/>`,
    `<path d="M${51 - w} 54Q${52 - w} 72 50 77Q${48 + w} 72 ${49 + w} 54Q${45 + w} 65 50 64Q${55 - w} 65 ${51 - w} 54Z" fill="${K}" opacity=".42"/>`,
    `<path d="M42 60q8-4 16 0v3q-8-3-16 0zM45 70h10l-2 7h-6z" fill="${K}"/>`,
    '',
  ][brd];
  const by = h(55) * 2,
    g =
      gear === 1
        ? `<path d="M${46 - w} 36Q${47 - w} 11 50 11Q${53 + w} 11 ${54 + w} 36Q50 26 ${46 - w} 36Z" fill="${T.trim}"/><path d="M${52 - w} 33Q50 23 ${48 + w} 33L${66 + w * 0.6} 38Q58 30 ${52 - w} 33Z" fill="${K}"/>`
        : gear === 2
          ? `<path d="M${49 - w} 33Q50 24 ${51 + w} 33v6Q50 30 ${49 - w} 39z" fill="${T.trim}"/>`
          : '';
  return `<svg class="face" width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${id}"><rect width="100" height="100" rx="14"/></clipPath><g clip-path="url(#${id})"><rect width="100" height="100" fill="${T.kit}"/><circle cx="50" cy="52" r="44" fill="#fff" opacity=".14"/><path d="M10 104Q12 82 38 78L50 88L62 78Q88 82 90 104Z" fill="${T.trim}"/><path d="M41 66h18v14l-9 9-9-9z" fill="${F}"/><path d="M41 72q9 8 18 0v5l-9 9-9-9z" fill="${T.kit}" opacity=".4"/><path d="${jaw}" fill="${F}"/><path d="M50 24Q${50 + w} 24 ${50 + w} 44Q${50 + w} 62 ${56 + h(54) * 5} 71Q53 77 50 76Q62 52 50 24Z" fill="${T.kit}" opacity=".22"/>${beard}<path d="${top}" fill="${K}"/>${g}<path d="M36 ${43 + by}q5-3 9 0M55 ${43 + by}q5-3 9 0" stroke="${K}" stroke-width="2.8" fill="none" stroke-linecap="round"/><circle cx="41" cy="49" r="2.3" fill="${K}"/><circle cx="59" cy="49" r="2.3" fill="${K}"/><path d="M50 49l-2 8h4M44 66q6 ${2 + h(56) * 3} 12 0" stroke="${K}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
}
const figRole = (p) => (p.role === 'P' ? (p.k === 's' ? 'S' : 'F') : p.role);
const scene = (() => {
  // floodlit ground
  let c = '';
  for (let r = 0; r < 7; r++)
    for (let i = 0; i < 62; i++) {
      const x = i * 13.2 + (r % 2) * 6 - 6,
        y = 176 + r * 12 + Math.pow((x - 400) / 400, 2) * -22;
      if ((i * 7 + r * 13) % 5)
        c += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="4" fill="${['#f6f3e7', '#e9d28a', '#e8403a', '#8fc3a3', '#f6f3e7'][(i * 3 + r * 5) % 5]}" opacity="${0.16 + r * 0.05}"/>`;
    }
  const tower = (x) =>
    `<path d="M${x - 3} 200L${x - 7} 60h14l-4 140z" fill="#0a1d15"/><rect x="${x - 34}" y="28" width="68" height="36" rx="3" fill="#0a1d15"/>${[0, 1, 2, 3, 4].map((i) => [0, 1].map((j) => `<circle cx="${x - 25 + i * 12.5}" cy="${38 + j * 15}" r="4.6" fill="#fffbe2"/>`).join('')).join('')}`;
  return `<svg class="scene" viewBox="0 0 800 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d3b38"/><stop offset="1" stop-color="#2c7a5c"/></linearGradient><linearGradient id="bm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9d6" stop-opacity=".42"/><stop offset="1" stop-color="#fff9d6" stop-opacity="0"/></linearGradient></defs><rect width="800" height="600" fill="url(#sk)"/><path d="M95 60L-60 470H330zM705 60L470 470H860z" fill="url(#bm)"/>${tower(95)}${tower(705)}<path d="M-10 160Q400 196 810 160V280H-10z" fill="#0c2a21"/>${c}<path d="M-10 262Q400 238 810 262V600H-10z" fill="#1c5c43"/><path d="M-10 300Q400 276 810 300V350Q400 326-10 350zM-10 420Q400 396 810 420V500Q400 476-10 500z" fill="#236b4f"/><path d="M-10 262Q400 238 810 262" stroke="#f6f3e7" stroke-width="5" fill="none"/></svg>`;
})();
const paddle = (t) => {
  const T = TEAMS[t];
  return `<svg viewBox="0 0 60 78" aria-hidden="true"><rect x="25" y="44" width="10" height="34" rx="4" fill="#c99a5b"/><rect x="31" y="44" width="4" height="34" fill="#94683a"/><circle cx="30" cy="28" r="27" fill="${T.trim}"/><circle cx="30" cy="28" r="23" fill="${T.kit}"/><path d="M30 5a23 23 0 0 1 0 46z" fill="#0002"/><text x="30" y="35" text-anchor="middle" font-family="Saira Extra Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="${T.code.length > 3 ? 19 : 22}" fill="${T.ink}">${T.code}</text></svg>`;
};
// the prize: a golden gavel on a plinth
const cup = `<svg class="cup" viewBox="0 0 240 300" aria-hidden="true"><defs><linearGradient id="au" x1="0" x2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#eebf45"/><stop offset="1" stop-color="#a8701b"/></linearGradient></defs><path d="M58 262h124l12 38H46z" fill="#2a1a12"/><path d="M58 262h124l3 9H55z" fill="#5b3b22"/><path d="M84 238h72l10 24H74z" fill="url(#au)"/><path d="M111 96h18l6 144h-30z" fill="url(#au)"/><path d="M108 170h24v8h-24zM107 190h26v8h-26z" fill="#a8701b"/><g transform="rotate(-8 120 66)"><rect x="42" y="30" width="156" height="72" rx="10" fill="url(#au)"/><rect x="30" y="22" width="34" height="88" rx="9" fill="url(#au)"/><rect x="176" y="22" width="34" height="88" rx="9" fill="url(#au)"/><path d="M42 78h156v14H42z" fill="#0002"/><circle cx="120" cy="66" r="21" fill="#d6332d"/><path d="M106 52q15 13 27 29M111 49q15 13 26 27" stroke="#fff" stroke-width="2.4" stroke-dasharray="4 3" fill="none"/></g></svg>`;
// sound: everything is made in the browser, no audio files. One bus, a big-ground echo, then a limiter
let AC = null,
  mute = false,
  BUS = null,
  HALL = null,
  NZ = null,
  hornAt = -9,
  bids = 0;
try {
  mute = localStorage.getItem('go-mute') === '1';
} catch (e) {}
function rig() {
  if (!AC || mute) return false;
  if (BUS && BUS.context === AC) return true;
  const c = AC.createDynamicsCompressor();
  c.threshold.value = -14;
  c.knee.value = 10;
  c.ratio.value = 8;
  c.attack.value = 0.004;
  c.release.value = 0.2;
  BUS = AC.createGain();
  BUS.gain.value = 0.8;
  BUS.connect(c).connect(AC.destination);
  const r = AC.sampleRate,
    n = (r * 1.9) | 0,
    ir = AC.createBuffer(2, n, r);
  for (let k = 0; k < 2; k++) {
    const a = ir.getChannelData(k);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      y += (Math.random() * 2 - 1 - y) * (0.75 - 0.55 * u);
      a[i] = y * Math.pow(1 - u, 3.2) * (i < r * 0.018 ? 0 : 1);
    }
    [0.09, 0.17, 0.29].forEach((t, q) => {
      a[((t + k * 0.011) * r) | 0] += 0.5 - 0.12 * q;
    });
  }
  const v = AC.createConvolver(),
    w = AC.createGain();
  v.buffer = ir;
  w.gain.value = 0.55;
  HALL = AC.createGain();
  HALL.connect(v).connect(w).connect(BUS);
  NZ = AC.createBuffer(1, r * 4, r);
  const a = NZ.getChannelData(0);
  let l = 0;
  for (let i = 0; i < a.length; i++) {
    const x = Math.random() * 2 - 1;
    l = 0.96 * l + 0.04 * x;
    a[i] = x * 0.45 + l * 2.6;
  }
  for (let i = 0; i < 4000; i++) {
    const u = i / 4000;
    a[i] = a[i] * u + a[a.length - 4000 + i] * (1 - u);
  }
  return true;
}
const out = (g, wet = 0.3) => {
  g.connect(BUS);
  if (wet) {
    const w = AC.createGain();
    w.gain.value = wet;
    g.connect(w).connect(HALL);
  }
  return g;
};
function env(t, pts) {
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  pts.forEach(([d, v]) => g.gain.linearRampToValueAtTime(Math.max(v, 0.0001), t + d));
  return g;
}
function tone(f, d, ty = 'sine', v = 0.14, to, at = 0, wet = 0.12) {
  if (!rig()) return;
  const t = AC.currentTime + at,
    o = AC.createOscillator(),
    g = AC.createGain();
  o.type = ty;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g);
  out(g, wet);
  o.start(t);
  o.stop(t + d + 0.02);
}
function hiss(at, d, v, f, q = 1, wet = 0.2) {
  if (!rig()) return;
  const t = AC.currentTime + at,
    s = AC.createBufferSource(),
    b = AC.createBiquadFilter(),
    g = AC.createGain();
  s.buffer = NZ;
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  s.connect(b).connect(g);
  out(g, wet);
  s.start(t, Math.random() * 3);
  s.stop(t + d + 0.02);
}
// the crowd: noise through throat-shaped filters, swelling and sagging. low turns a cheer into a groan
function crowd(v, d = 2.2, low) {
  if (!rig()) return;
  const t = AC.currentTime,
    s = AC.createBufferSource(),
    g = env(
      t,
      low
        ? [
            [0.12, v],
            [d * 0.4, v * 0.6],
            [d, 0],
          ]
        : [
            [0.16, v],
            [d * 0.35, v * 0.85],
            [d * 0.6, v * 0.5],
            [d, 0],
          ],
    ),
    l = AC.createOscillator(),
    lg = AC.createGain();
  s.buffer = NZ;
  s.loop = true;
  (low
    ? [
        [330, 1.6, 1.5],
        [700, 2, 0.8],
      ]
    : [
        [520, 1.1, 1.1],
        [1150, 1.4, 0.9],
        [2500, 1.2, 0.4],
      ]
  ).forEach(([f, q, k]) => {
    const b = AC.createBiquadFilter(),
      h = AC.createGain();
    b.type = 'bandpass';
    b.frequency.setValueAtTime(low ? f * 1.35 : f * 0.85, t);
    b.frequency.linearRampToValueAtTime(low ? f * 0.7 : f * 1.15, t + (low ? d * 0.7 : 0.35));
    b.Q.value = q;
    h.gain.value = k;
    s.connect(b).connect(h).connect(g);
  });
  l.frequency.value = 6.5;
  lg.gain.setValueAtTime(v * 0.13, t);
  lg.gain.linearRampToValueAtTime(0, t + d * 0.85);
  l.connect(lg).connect(g.gain);
  out(g, 0.35);
  s.start(t, Math.random() * 3);
  s.stop(t + d + 0.05);
  l.start(t);
  l.stop(t + d);
}
// a stand full of people shouting one syllable
function shout(at, v = 0.3, d = 0.34) {
  if (!rig()) return;
  const t = AC.currentTime + at,
    m = AC.createGain(),
    g = env(t, [
      [0.03, v],
      [d * 0.6, v * 0.8],
      [d, 0],
    ]);
  m.gain.value = 0.16;
  for (let i = 0; i < 11; i++) {
    const o = AC.createOscillator(),
      f = 128 + Math.random() * 190;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.88, t);
    o.frequency.linearRampToValueAtTime(f * 1.06, t + 0.08);
    o.frequency.linearRampToValueAtTime(f * 0.9, t + d);
    o.connect(m);
    o.start(t + Math.random() * 0.03);
    o.stop(t + d + 0.03);
  }
  [
    [640, 5, 1.5],
    [1500, 6, 1],
    [2600, 5, 0.4],
  ].forEach(([f, q, k]) => {
    const b = AC.createBiquadFilter(),
      h = AC.createGain();
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = q;
    h.gain.value = k;
    m.connect(b).connect(h).connect(g);
  });
  out(g, 0.45);
  hiss(at, d, v * 0.5, 1100, 0.8, 0.4);
}
// the stadium trumpet: three players, never quite together, through the ground's tin speakers
let TRUMPET = null;
function brass(at, n, d, v = 0.2) {
  const t = AC.currentTime + at,
    F = 440 * Math.pow(2, (n - 69) / 12),
    g = env(t, [
      [0.022, v],
      [0.08, v * 0.8],
      [Math.max(0.09, d - 0.05), v * 0.74],
      [d, 0],
    ]),
    lo = AC.createBiquadFilter(),
    pa = AC.createBiquadFilter(),
    q = AC.createBiquadFilter();
  if (!TRUMPET || TRUMPET.ac !== AC) {
    const h = [0, 0.5, 0.75, 1, 0.95, 0.8, 0.62, 0.45, 0.32, 0.22, 0.15, 0.1, 0.07];
    TRUMPET = { ac: AC, w: AC.createPeriodicWave(new Float32Array(h.length), new Float32Array(h)) };
  }
  lo.type = 'highpass';
  lo.frequency.value = 380;
  pa.type = 'peaking';
  pa.frequency.value = 1900;
  pa.gain.value = 5;
  q.type = 'lowpass';
  q.frequency.setValueAtTime(1100, t);
  q.frequency.linearRampToValueAtTime(7000, t + 0.04);
  q.frequency.linearRampToValueAtTime(4200, t + Math.max(0.09, d));
  [-9, 2, 10].forEach((c, i) => {
    const o = AC.createOscillator(),
      h = AC.createGain(),
      vb = AC.createOscillator(),
      vg = AC.createGain(),
      z = t + i * 0.006 + Math.random() * 0.008;
    o.setPeriodicWave(TRUMPET.w);
    o.detune.value = c;
    o.frequency.setValueAtTime(F * 0.955, z);
    o.frequency.exponentialRampToValueAtTime(F, z + 0.04);
    vb.frequency.value = 5.1 + i * 0.5;
    vg.gain.setValueAtTime(0, z);
    vg.gain.linearRampToValueAtTime(d > 0.3 ? F * 0.009 : 0, z + Math.min(d, 0.4));
    vb.connect(vg).connect(o.frequency);
    h.gain.value = 0.42;
    o.connect(h).connect(lo);
    o.start(z);
    vb.start(z);
    o.stop(t + d + 0.03);
    vb.stop(t + d + 0.03);
  });
  lo.connect(pa).connect(q).connect(g);
  out(g, 0.55);
  hiss(at, 0.04, v * 0.25, 3200, 1, 0.2);
}
const dhol = (at, v = 0.4) => {
    tone(118, 0.22, 'sine', v, 52, at, 0.2);
    hiss(at, 0.05, v * 0.45, 2100, 1.2, 0.15);
  },
  tak = (at, v = 0.16) => {
    tone(410, 0.06, 'triangle', v, 300, at, 0.2);
    hiss(at, 0.045, v, 3400, 1.5, 0.15);
  };
// our own terrace calls, not anyone's anthem. [note, beats], 0 is a rest, 'S' is the crowd shouting back
const CALLS = {
  four: [
    [67, 0.5],
    [72, 0.5],
    [76, 0.5],
    [79, 1.4],
    ['S', 1],
  ],
  six: [
    [72, 0.5],
    [72, 0.5],
    [76, 0.5],
    [79, 1.5],
    ['S', 1],
    [76, 0.5],
    [76, 0.5],
    [79, 0.5],
    [84, 1.7],
    [0, 0.1],
    ['S', 0.6],
    ['S', 1],
  ],
  over: [
    [67, 0.5],
    [67, 0.5],
    [72, 1],
    [76, 0.5],
    [74, 0.5],
    [72, 1],
    ['S', 1],
  ],
  wkt: [
    [79, 0.33],
    [79, 0.33],
    [79, 0.34],
    [84, 1.4],
    ['S', 0.7],
    ['S', 1],
  ],
  win: [
    [67, 0.5],
    [72, 0.5],
    [76, 0.5],
    [79, 1.5],
    ['S', 1],
    [69, 0.5],
    [74, 0.5],
    [77, 0.5],
    [81, 1.5],
    ['S', 1],
    [79, 0.5],
    [79, 0.5],
    [81, 0.5],
    [83, 0.5],
    [84, 2.4],
    ['S', 0.5],
    ['S', 0.5],
    ['S', 1],
  ],
  // pee pee pee peee, and the whole ground answers
  pee: [
    [81, 0.4],
    [81, 0.4],
    [81, 0.4],
    [86, 1.5],
    ['S', 0.8],
    ['S', 1],
    [81, 0.4],
    [81, 0.4],
    [86, 0.4],
    [90, 1.8],
    ['S', 0.5],
    ['S', 0.5],
    ['S', 1],
  ],
  // the short one
  pip: [
    [81, 0.4],
    [81, 0.4],
    [86, 1.3],
    ['S', 1],
  ],
  sold: [
    [72, 0.33],
    [76, 0.33],
    [79, 1.1],
  ],
};
function horn(k, v = 0.4, at = 0) {
  // never two at once
  if (!rig() || AC.currentTime + at < hornAt) return;
  const b = k === 'win' ? 0.3 : 0.24;
  let t = at + 0.03;
  for (const [n, l] of CALLS[k]) {
    const d = l * b;
    if (n === 'S') {
      shout(t, 0.95);
      dhol(t, 0.5);
    } else if (n) {
      brass(t, n, d * 0.94, v);
      if (l >= 1)
        brass(t, n - ({ 0: 5, 4: 4, 7: 3, 9: 4, 2: 5, 5: 3, 11: 4 }[n % 12] || 4), d * 0.94, v * 0.45);
    }
    t += d;
  }
  if (k === 'win')
    for (let q = 0; q < t - at - 1; q += b)
      Math.round(q / b) % 2 ? tak(at + q + 0.03) : dhol(at + q + 0.03, 0.3);
  hornAt = AC.currentTime + t + 0.5;
}
// now and then, not every ball, so the horns stay special
const some = (p, ...k) => Math.random() < p && horn(k[(Math.random() * k.length) | 0], 0.36);
const snd = {
  bid: () => {
    const k = Math.min(bids++, 14);
    tone(430 * Math.pow(2, k / 12), 0.12, 'triangle', 0.42, 560 * Math.pow(2, k / 12));
    hiss(0, 0.03, 0.3, 2600);
  }, // climbs as the price does
  mine: () => {
    const k = Math.min(bids++, 14),
      f = 523 * Math.pow(2, k / 12);
    tone(f, 0.13, 'triangle', 0.4, f);
    tone(f * 1.5, 0.24, 'triangle', 0.4, f * 1.5, 0.07);
  },
  tick: () => {
    dhol(0, 0.3);
    tone(1150, 0.03, 'square', 0.025);
  },
  gavel: () => {
    bids = 0;
    [0, 0.17].forEach((a, i) => {
      hiss(a, 0.07, 0.8, 950 + i * 150, 1.4, 0.5);
      tone(240, 0.1, 'sine', 0.5, 120, a, 0.4);
    });
  },
  no: () => {
    bids = 0;
    tone(262, 0.2, 'triangle', 0.14, 247);
    tone(196, 0.4, 'triangle', 0.14, 175, 0.19);
  },
  won: () => {
    horn('sold', 0.36, 0.36);
    crowd(0.15, 2);
  },
  star: () => {
    for (let i = 0; i < 9; i++) tak(i * 0.055, 0.04 + i * 0.017);
    dhol(0.52, 0.5);
    shout(0.52, 0.5);
  },
  bat: (big) => {
    hiss(0, 0.05, big ? 2.2 : 1.2, big ? 1500 : 2100, 1.2, 0.35);
    tone(big ? 640 : 760, 0.06, 'triangle', big ? 0.7 : 0.4, 330, 0, 0.3);
  },
  crowd: (v) => crowd(v),
  four: (f) => {
    crowd(f ? 0.3 : 0.17, 2.2);
    if (!f) some(0.4, 'pip', 'four');
  },
  six: (f) => {
    crowd(f ? 0.5 : 0.2, 3.6);
    if (!f) some(0.75, 'pee', 'pee', 'six');
  },
  wkt: (us, f) => {
    hiss(0, 0.06, 0.7, 1900, 1, 0.3);
    tone(900, 0.05, 'square', 0.1, 380, 0.02);
    if (us < 0) crowd(0.34, 2.4, 1);
    else {
      crowd(f ? 0.48 : 0.2, 3);
      if (!f) some(0.75, 'pee', 'wkt');
    }
  },
  over: () => some(0.3, 'pee', 'pip', 'over'),
  win: () => {
    hornAt = -9;
    crowd(0.2, 6.5);
    horn('win', 0.42);
  },
  lose: () => crowd(0.36, 3.2, 1),
};
// the murmur of a full ground while a match is on. It rises when the game gets tight
let AMB = null;
function murmur(l) {
  if (!l || mute || !AC || AC.state !== 'running') {
    if (AMB) {
      const a = AMB;
      AMB = null;
      a.g.gain.setTargetAtTime(0, AC.currentTime, 0.25);
      setTimeout(() => {
        try {
          a.s.stop();
        } catch (e) {}
      }, 1500);
    }
    return;
  }
  if (!rig()) return;
  if (!AMB) {
    const s = AC.createBufferSource(),
      b = AC.createBiquadFilter(),
      b2 = AC.createBiquadFilter(),
      g = AC.createGain();
    s.buffer = NZ;
    s.loop = true;
    b.type = 'bandpass';
    b.frequency.value = 480;
    b.Q.value = 0.7;
    b2.type = 'lowpass';
    b2.frequency.value = 1500;
    g.gain.value = 0;
    s.connect(b).connect(b2).connect(g).connect(BUS);
    s.start();
    AMB = { s, g };
  }
  AMB.g.gain.setTargetAtTime(l * (0.8 + Math.random() * 0.4), AC.currentTime, 0.9);
}
setInterval(() => {
  const on =
    typeof S !== 'undefined' &&
    S &&
    S.screen === 'live' &&
    typeof L !== 'undefined' &&
    L &&
    L.m &&
    !document.hidden;
  let l = 0;
  if (on) {
    const n = L.m.inn[L.m.inn.length - 1];
    l = 0.05;
    if (n) {
      const left = n.max * 6 - n.b;
      if (n.tgt && left <= 30 && Math.abs((n.tgt - n.r) / Math.max(left, 1) - 1.7) < 0.8) l = 0.1;
      else if (left <= 24) l = 0.075;
    }
  }
  murmur(l);
}, 700);
addEventListener(
  'pointerdown',
  () => {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
    } catch (e) {}
  },
  true,
);
