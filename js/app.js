const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
let S = null,
  H = { name: '', mode: 'real', humans: [3], pace: 1 },
  tmr = null;
const $ = (q) => document.querySelector(q);
const icon = (n) =>
  `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{ x: '<path d="M6 6l12 12M18 6L6 18"/>', snd: '<path d="M4 10v4h4l5 4V6l-5 4zM17 9q3 3 0 6"/>', mute: '<path d="M4 10v4h4l5 4V6l-5 4zM17 9l5 6M22 9l-5 6"/>', star: '<path fill="#e9d28a" stroke="#e9d28a" d="M12 3l2.7 6 6.3.6-4.800 4.300 1.500 6.300L12 17l-5.700 3.200 1.500-6.300L3 9.600 9.300 9z"/>', nostar: '<path d="M12 3l2.700 6 6.300.6-4.800 4.300 1.500 6.300L12 17l-5.700 3.200 1.500-6.300L3 9.600 9.300 9z"/>' }[n]}</svg>`;
const KEY = 'going-once-v1',
  hasCloud = () => !!(window.Cloud && Cloud.on);
function save() {
  if (NET) return netSave();
  clearTimeout(tmr);
  tmr = setTimeout(() => {
    if (NET) return;
    try {
      S ? localStorage.setItem(KEY, JSON.stringify(plain())) : localStorage.removeItem(KEY);
    } catch (e) {}
    if (S) cloud('solo');
  }, 250);
}
const cloud = (k) => {
  if (hasCloud()) Cloud.touched(k);
};
const plain = () => (S ? { ...S, screen: S.screen === 'live' ? 'season' : S.screen } : {});
window.claude?.hot?.snapshot?.(() => plain());
let tt;
const toast = (m) => {
  const t = $('#toast');
  t.textContent = m;
  clearTimeout(tt);
  tt = setTimeout(() => (t.textContent = ''), 2400);
};
function sheet(h, lock) {
  const s = $('#sheet');
  s.innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`;
  s.hidden = false;
  s.dataset.lock = lock ? 1 : '';
}
const closeSheet = () => {
  $('#sheet').hidden = true;
  $('#sheet').innerHTML = '';
  last = performance.now();
};
function draw() {
  if (NET && NET.hold) return;
  scrollTo(0, 0);
  document.body.dataset.s = S ? S.screen : NET ? 'lobby' : 'home';
  if (!S) return NET ? drawLobby() : drawHome();
  ({
    off: drawOff,
    auction: drawAuction,
    retain: drawRetain,
    review: drawReview,
    season: drawSeason,
    champ: drawChamp,
  })[S.screen]();
  if (NET) dress();
}
function drawHome() {
  let sv = null;
  try {
    sv = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {}
  const yj = P[NM['Yashasvi Jaiswal']],
    rs = P[NM['Rohit Sharma']];
  $('#app').innerHTML = `<header class="nav"><div class="wrap"><b class="d">Going Once</b><nav>${[
    ['year', 'The job'],
    ['captains', 'Captains'],
    ['faq', 'Questions'],
  ]
    .map(([k, n]) => `<button data-a="jumpto" data-v="${k}">${n}</button>`)
    .join('')}${hasCloud() ? Cloud.btn() : ''}</nav></div></header>
  <main class="home">${scene}<div class="wrap in"><div class="hl"><h1>Going Once</h1><p>You are the director of cricket. Win the auction, pick the captain, play the season, and still have a job next year.</p><div class="heroes">${fig('F', H.humans[1] ?? 2)}${fig('B', H.humans[0])}${fig('K', H.humans[2] ?? 0)}</div></div><div class="hr">
  ${sv && sv.v ? `<button class="go" style="width:100%;margin-top:6px;background:var(--chalk);color:#10271d" data-a="cont">Continue as ${TEAMS[sv.humans[0]].city}, ${sv.year || 2027}</button>` : ''}
  ${hasCloud() ? Cloud.line() : ''}${CAN ? '<button class="onl" data-a="onl"><b class="d">Play online with friends</b><span>Same auction, same league, each on your own screen</span></button>' : ''}
  <div class="lab" style="margin-top:16px">${H.multi ? 'Teams on this screen, up to four' : 'Your team'}</div><div class="pick">${TEAMS.map((t) => `<button style="${tv(t.i)}" data-a="hteam" data-v="${t.i}" aria-pressed="${H.humans.includes(t.i)}"><b>${t.code}</b>${t.city}</button>`).join('')}</div>
  <div class="opt two2"><div><label class="lab" for="dname">Your name</label><input id="dname" maxlength="24" autocomplete="off" placeholder="Director of cricket" value="${esc(H.name)}"></div><div style="display:grid;align-items:end"><button class="ghost" data-a="hmulti" aria-pressed="${!!H.multi}">${H.multi ? 'Back to one player' : 'Share this ' + (innerWidth > 1079 ? 'screen' : 'phone') + ' with friends'}</button></div></div>
  <div class="lab">Start with</div><div class="starts">${[
    [
      'real',
      'A real squad',
      'The actual 2027 side, captain and purse. Fill the gaps in a mini auction, then play.',
    ],
    [
      'mega',
      'A mega auction',
      'Keep up to three of the real 2026 squad, hold right-to-match cards, and bid ₹125 Cr on everyone else.',
    ],
    [
      'quick',
      'A quick mega',
      'Same start: keep three and hold right-to-match cards. Bid on 50 or so stars, then your scout fills the rest.',
    ],
  ]
    .map(
      ([k, n, d]) =>
        `<button data-a="hmode" data-v="${k}" aria-pressed="${H.mode === k}"><b>${n}</b><span>${d}</span></button>`,
    )
    .join('')}</div>
  <div class="opt"><div><div class="lab">Clock</div><div class="seg">${['Relaxed', 'Normal', 'Blitz'].map((n, i) => `<button data-a="hpace" data-v="${i}" aria-pressed="${H.pace === i}">${n}</button>`).join('')}</div></div><div style="display:grid;align-items:end"><button class="go" data-a="new">${H.mode === 'real' ? 'Take the job' : 'Choose who to keep'}</button></div></div><button class="ghost" style="width:100%" data-a="photos">${Object.keys(PIC).length ? `Player photos (${Object.keys(PIC).length} added)` : 'Add player photos'}</button></div></div></main>
  <section class="band chalk" id="year"><div class="wrap"><h2>One year in the job</h2><div class="steps">${[
    [
      paddle(H.humans[0]),
      'Auction',
      'Nine rival owners bid on need, purse and loyalty. Bargains happen for a reason.',
    ],
    [
      fig('B', H.humans[0]),
      'Season',
      '74 matches, ball by ball. Match-ups, pitches, dew, form and injuries all count.',
    ],
    [cup, 'Playoffs', 'Four teams, four nights, one golden gavel.'],
    [
      face(yj, 5, 120),
      'Off-season',
      'Youngsters kick on, legends retire, and the owner decides whether to keep you.',
    ],
  ]
    .map(([a, n, d]) => `<div><div class="art">${a}</div><h3>${n}</h3><p>${d}</p></div>`)
    .join('')}</div>
  <h3 style="margin-top:34px">Every third year, it all resets</h3><p style="max-width:62ch">Mini auctions keep you ticking over. Then comes the mega: you keep up to three players, hold right-to-match cards for three more, and rebuild everything else.</p><div class="cyc">${[
    ['2028', 'Mega auction', 1],
    ['2029', 'Mini auction', 0],
    ['2030', 'Mini auction', 0],
    ['2031', 'Mega auction', 1],
  ]
    .map(([y, n, m]) => `<div class="${m ? 'meg' : ''}"><b>${y}</b><span>${n}</span></div>`)
    .join('')}</div></div></section>
  <section class="band kit" id="captains"><div class="wrap two"><div><h2>Captains are made, not bought</h2><p style="margin-top:12px;max-width:46ch">A good captain lifts the side a little, bowls the right man more often and brings youngsters on. He also costs more. Or back a young one: he learns with every match in charge, and faster in big ones.</p></div><div class="caplist">${[
    [rs, 1],
    [yj, 5],
  ]
    .map(
      ([p, t]) =>
        `<div>${face(p, t, 72)}<div class="sp"><b class="d">${p.n}</b><div class="ldb"><i style="--w:${p.ld0}%;--p:${p.lp}%"></i></div><span class="sm">Leadership ${p.ld0} today, up to ${p.lp}</span></div></div>`,
    )
    .join('')}</div></div></section>
  <section class="band" id="faq"><div class="wrap"><h2>Questions</h2>${[
    [
      'Can I lose my job?',
      'Yes. Each owner sets a target before the season. Miss it too often and his trust runs out, and you pick from the clubs still willing to have you. Do well and better offers come to you.',
    ],
    [
      'Is the best team certain to win?',
      'No. Everything is a probability. A bowler who troubles a batter gets him out more often, not every time.',
    ],
    [
      'How does the impact player work?',
      'As in the real league. After the toss you name eleven and five substitutes. Once per match, one of them can replace a starter at the start of an innings, the end of an over or the fall of a wicket. He can bat and bowl his full four overs, and the man he replaces is done for the night. Start four overseas players and only an Indian can come on.',
    ],
    [
      'Does it save?',
      hasCloud()
        ? 'Yes. Without an account it saves in this browser only. Sign in and it saves to your account as you play, so you can carry on from any phone or laptop. Photos stay on each device.'
        : 'Yes, on this device and in this browser. Clearing your browser data clears your career.',
    ],
    [
      'Can friends join?',
      CAN
        ? 'Yes. Tap Play online with friends, share the room code, and up to ten of you run your own teams in the same auction and league. The computer runs the rest, and the career carries on for as many years as you like.'
        : 'Up to four people can share one phone, each with their own team. Online rooms, where everyone plays on their own device, work on the website version of the game.',
    ],
    [
      'How real is it?',
      'Squads, captains, purses, past prices and who is available follow the 2027 season as reported in December 2026. Players who retired are out, and those who skipped 2027 can return from 2028. Ratings, leadership, traits and guide prices are the game’s own estimates. Drawn portraits are invented, and so is every result. Photos you add yourself stay in your browser.',
    ],
  ]
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
    .join('')}</div></section>
  <footer class="band"><div class="wrap row"><b class="d" style="font-size:30px">Going Once</b><p class="dim sm sp">A free, fan-made game. Not connected to or endorsed by the league, its teams or any player.</p><button class="go" data-a="jumpto" data-v="app">Pick a team</button></div></footer>`;
}
function info(i) {
  const p = P[i],
    o = S.teams.findIndex((t) => t.sq.some((x) => x[0] === i)),
    x = o >= 0 && T(o).sq.find((x) => x[0] === i),
    q = S.sea && S.sea.st[i],
    full = S.screen !== 'auction',
    tm = o >= 0 ? o : S.keep ? S.con.findIndex((c) => c.some((z) => z[0] === i)) : -1,
    c = S.car[i];
  const head = `<div class="row"><h2 class="sp">${p.n}</h2><button data-a="close">Close</button></div><div class="pc" style="${tm >= 0 ? tv(tm) : '--k:#1d5140;--i:#fff;--t:#e9d28a'}">${face(p, tm, 104)}<div class="sp"><p><b>${roleOf(p)}</b>, ${age(p)}, ${p.c}${p.un ? ', uncapped' : ''}</p><p>${p.lh ? 'Left' : 'Right'}-hand bat${p.bt && p.bowl >= 40 ? ', ' + BT[p.bt].toLowerCase() : ''}</p><p>${x ? `₹${cr(x[1])}${{ kept: ', retained', rtm: ', right to match', fill: ', joined after the auction' }[x[2]] || ''}` : 'Guide ₹' + cr(nice(guide(p)))}</p></div><div class="big"><b class="d">${p.ovr}</b>${full && p.pot > p.ovr ? `<span>could reach ${p.pot}${potT(i)}</span>` : ''}</div></div>`;
  const ph = full
    ? `<div class="phb"><label class="up">${PIC[p.n] ? 'Change photo' : 'Add a photo'}<input type="file" accept="image/*" data-ph="${i}"></label>${PIC[p.n] ? `<button class="ghost" data-a="phdel" data-v="${i}">Remove photo</button>` : ''}</div>`
    : '';
  const bar = (l) =>
    l
      .map(
        ([n, v]) =>
          `<div class="st"><span>${n}</span><i style="--w:${v}%"></i><span>${v || '–'}</span></div>`,
      )
      .join('');
  if (!full)
    return sheet(
      head +
        `<div style="margin-top:12px">${bar([
          ['Batting', p.bat],
          ['Power', p.hit],
          ['Bowling', p.bowl],
        ])}</div><p class="dim sm" style="margin-top:12px">Sign him to see the full scouting report.</p>`,
    );
  // comfort bars run left (uneasy) or right (at home) from the middle
  const div = (l) =>
    `<div class="dv">${l
      .map(([n, v]) => {
        const k = E.cl(v, -12, 12);
        return `<div><span>${n}</span><i><u class="${k < 0 ? 'bd' : 'gd'}" style="${k < 0 ? 'right' : 'left'}:50%;width:${(Math.abs(k) / 12) * 50}%"></u></i><span>${k > 5 ? 'Loves it' : k > 2 ? 'Good' : k < -5 ? 'Struggles' : k < -2 ? 'Wary' : 'Steady'}</span></div>`;
      })
      .join('')}</div>`;
  const bt = p.role !== 'P' || p.bat >= 45,
    bw = p.bowl >= 45,
    du = [];
  new Set([...Object.keys(REAL), ...Object.keys(S.h2h)]).forEach((k) => {
    const [b, w] = k.split('_').map(Number);
    if (b === i || w === i) {
      const d = E.duel(S.h2h, b, w);
      if (d.n >= 12) du.push([b === i ? w : b, b === i, d]);
    }
  });
  du.sort((a, b) => b[2].o * 8 + b[2].n * 0.3 - a[2].o * 8 - a[2].n * 0.3);
  sheet(
    head +
      ph +
      `<div class="two" style="margin-top:14px">${
        bt
          ? `<div><h3>With the bat</h3>${bar([
              ['Timing', p.bat],
              ['Power', p.hit],
              ['Rotation', E.cl(p.rot, 5, 99)],
              ['Fielding', p.fld],
            ])}<h4>Against</h4>${div(TY.map((k) => [BT[k], p.vs[k]]))}<h4>When</h4>${div([
              ['Powerplay', p.ph[0]],
              ['Middle overs', p.ph[1]],
              ['Death overs', p.ph[2]],
              ['Starting out', p.start],
              ['Chasing', p.chase],
            ])}<h4>On</h4>${div(DECKS.map((k) => [DECKN[k], p.deck[k]]))}</div>`
          : ''
      }${
        bw
          ? `<div><h3>With the ball</h3>${bar([['Threat', p.bowl], ['Control', E.cl(p.bowl + p.ctl * 2, 5, 99)], ['Fitness', p.fit], ...(bt ? [] : [['Fielding', p.fld]])])}<h4>Bowling to</h4>${div(
              [
                ['Right-handers', p.wh[0]],
                ['Left-handers', p.wh[1]],
              ],
            )}<h4>When</h4>${div([
              ['New ball', p.wph[0]],
              ['Middle overs', p.wph[1]],
              ['Death overs', p.wph[2]],
            ])}<h4>On</h4>${div(DECKS.map((k) => [DECKN[k], p.wdeck[k]]))}</div>`
          : ''
      }</div>
  ${
    S.sea && o >= 0 && side(o).includes(i) && links(i, o, side(o)).length
      ? `<h3>In this dressing room</h3><div class="list">${links(i, o, side(o))
          .map(
            ([j, w]) =>
              `<div>${face(P[j], o, 40)}<span class="sp"><b>${P[j].n}</b><br><span class="tag">${w[0].toUpperCase() + w.slice(1)}. About 2% better on the day, and faster growth.</span></span></div>`,
          )
          .join('')}</div>`
      : ''
  }
  <h3>As a leader</h3><div class="st" style="grid-template-columns:62px 1fr 26px"><span>Now</span><i style="--w:${p.ld}%"></i><span>${Math.floor(p.ld)}</span></div><p class="dim sm">${word(p.ld)}${p.lp - p.ld >= 4 ? `, and could reach ${p.lp} with time in charge` : ''}.${S.capr[i] && S.capr[i][0] ? ` Led ${S.capr[i][0]} matches in this career, won ${S.capr[i][1]}${S.capr[i][2] ? `, ${S.capr[i][2]} title${S.capr[i][2] > 1 ? 's' : ''}` : ''}.` : ''}</p>
  ${
    du.length
      ? `<h3>Head to head</h3><div class="list">${du
          .slice(0, 6)
          .map(
            ([j, isB, d]) =>
              `<div>${face(P[j], -1, 40)}<span class="sp"><b>${P[j].n}</b><br><span class="tag">${isB ? `${d.r} runs off ${d.n} balls, out ${d.o} time${d.o === 1 ? '' : 's'}` : `${d.o} wicket${d.o === 1 ? '' : 's'}, ${d.r} runs off ${d.n} balls`}</span></span></div>`,
          )
          .join('')}</div>`
      : ''
  }
  ${q ? `<table style="margin-top:14px"><tr><th>${S.year}</th><th>M</th><th>Runs</th><th>SR</th><th>Wkts</th><th>Econ</th></tr><tr><td>${formW(S.sea.form[i] || 0)}</td><td>${q.m}</td><td>${q.r}</td><td>${q.b ? ((q.r / q.b) * 100).toFixed(0) : '–'}</td><td>${q.w}</td><td>${q.bb ? ((q.br / q.bb) * 6).toFixed(1) : '–'}</td></tr></table>` : ''}${
    (S.yr[i] || []).length
      ? `<h3>Season by season</h3><table><tr><th>Year</th><th>Team</th><th>M</th><th>Runs</th><th>SR</th><th>Wkts</th><th>Econ</th><th>Rated</th></tr>${[
          ...S.yr[i],
        ]
          .reverse()
          .map(
            (y) =>
              `<tr><td>${y[0]}</td><td>${code(y[1])}</td><td>${y[2]}</td><td>${y[3]}</td><td>${y[4] ? ((y[3] / y[4]) * 100).toFixed(0) : '–'}</td><td>${y[5]}</td><td>${y[6] ? ((y[7] / y[6]) * 6).toFixed(1) : '–'}</td><td>${y[8]}</td></tr>`,
          )
          .join('')}</table>`
      : lineOf(i)
        ? `<p class="dim" style="margin-top:12px">${lineOf(i)}</p>`
        : ''
  }`,
  );
}
// ---- photos
const allNames = () => {
  const s = new Set(P.filter((p) => !p.gone).map((p) => p.n));
  try {
    (JSON.parse(localStorage.getItem(KEY)) || {}).regen?.forEach((r) =>
      s.add(r.l.split('|')[0].replace('*', '')),
    );
  } catch (e) {}
  YOUNG.forEach(([l, by]) => {
    if (+by < 2008) s.add(l.split('|')[0].replace('*', ''));
  });
  return [...s];
};
const wanted = (n) =>
  P.filter((p) => !p.gone && !PIC[p.n])
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, n)
    .map((p) => p.n);
function photoSheet(msg) {
  const n = Object.keys(PIC).length;
  sheet(
    `<div class="row"><h2 class="sp">Player photos</h2><button data-a="close">Close</button></div>${msg || ''}<p style="margin:10px 0">Name each picture after the player, like <b>Virat Kohli.jpg</b>. Then pick a ZIP of the folder, or pick all the pictures at once. Anyone without one keeps his drawing.</p><label class="up go">Choose a ZIP or photos<input type="file" accept=".zip,application/zip,application/x-zip-compressed,image/*" multiple id="phall"></label><div class="drop" id="drop">On a laptop you can also drag the whole folder here</div><p class="dim sm" style="margin-top:10px">${n ? `${n} added. ` : ''}They stay in this browser and are not uploaded. Send friends the same ZIP and they pick it here once.</p><h3>Biggest names without a photo</h3><p class="sm">${wanted(12).join(', ')}.</p><div class="phb"><button data-a="phnames">Copy the top 60 names</button>${n ? '<button class="ghost" data-a="phclear">Remove all photos</button>' : ''}</div>`,
  );
}
// read a ZIP without any library: the list at the end says where each picture sits
async function unzip(file) {
  const b = new Uint8Array(await file.arrayBuffer()),
    v = new DataView(b.buffer),
    out = [];
  let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('zip');
  let p = v.getUint32(e + 16, true);
  const n = v.getUint16(e + 10, true);
  for (let k = 0; k < n && p + 46 <= b.length; k++) {
    const how = v.getUint16(p + 10, true),
      size = v.getUint32(p + 20, true),
      nl = v.getUint16(p + 28, true),
      xl = v.getUint16(p + 30, true),
      cl = v.getUint16(p + 32, true),
      at = v.getUint32(p + 42, true),
      name = new TextDecoder().decode(b.slice(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    if (!/\.(jpe?g|png|webp|gif|avif)$/i.test(name) || /(^|\/)(\.|__MACOSX)/.test(name) || size > 3e7)
      continue;
    const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true),
      raw = b.slice(s, s + size);
    let blob;
    if (how === 0) blob = new Blob([raw]);
    else if (how === 8)
      blob = await new Response(
        new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')),
      ).blob();
    else continue;
    out.push(
      new File([blob], name.split(/[\\/]/).pop(), {
        type: 'image/' + name.split('.').pop().toLowerCase().replace('jpg', 'jpeg'),
      }),
    );
  }
  return out;
}
async function flat(items) {
  // folders dropped from a laptop
  const out = [],
    go = async (e) => {
      if (e.isFile)
        await new Promise((r) =>
          e.file((f) => {
            out.push(f);
            r();
          }, r),
        );
      else if (e.isDirectory) {
        const d = e.createReader();
        for (;;) {
          const l = await new Promise((r, j) => d.readEntries(r, j));
          if (!l.length) break;
          for (const x of l) await go(x);
        }
      }
    };
  for (const e of [...items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean))
    await go(e);
  return out;
}
document.addEventListener('dragover', (e) => {
  if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) {
    e.preventDefault();
    const d = $('#drop');
    if (d) d.classList.add('on');
  }
});
document.addEventListener('dragleave', (e) => {
  const d = $('#drop');
  if (d && !e.relatedTarget) d.classList.remove('on');
});
document.addEventListener('drop', async (e) => {
  if (!e.dataTransfer || !e.dataTransfer.items.length) return;
  e.preventDefault();
  if ((S && S.screen === 'auction') || L) return;
  const all = [...e.dataTransfer.files],
    g = await flat(e.dataTransfer.items),
    f = g.length ? g : all;
  if (f.length) addPhotos(f);
});
async function addPhotos(list0) {
  let files = [];
  for (const f of list0) {
    if (/\.zip$/i.test(f.name)) {
      toast('Opening the ZIP…');
      try {
        files.push(...(await unzip(f)));
      } catch (x) {
        toast('That ZIP could not be opened');
      }
    } else if (/\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name) || /^image\//.test(f.type)) files.push(f);
  }
  const names = allNames(),
    miss = [],
    bad = [];
  let k = 0,
    kept = true;
  for (const f of files) {
    const n = whoIs(f.name, names);
    if (!n) {
      miss.push(f.name);
      continue;
    }
    try {
      if (k % 10 === 0) toast(`Adding photos, ${k + 1} of ${files.length}`);
      if (!(await savePic(n, await shrink(f)))) kept = false;
      k++;
    } catch (e) {
      bad.push(f.name);
    }
  }
  const list = (l) =>
    l.slice(0, 15).map(esc).join(', ') + (l.length > 15 ? ` and ${l.length - 15} more` : '');
  if (!S && !NET) keepY(drawHome);
  toast('');
  photoSheet(
    `<p style="margin-top:10px"><b>${k} photo${k === 1 ? '' : 's'} added.</b>${kept ? '' : ' This browser would not save them, so they last until you close the page.'}</p>${miss.length ? `<p class="sm" style="margin-top:8px">No player found for: ${list(miss)}. Rename them, or add them from the player’s card.</p>` : ''}${bad.length ? `<p class="sm" style="margin-top:8px">Could not open: ${list(bad)}. Save them as JPG or PNG.</p>` : ''}`,
  );
}
const redrawFor = (i) => {
  if (S && S.screen !== 'live') keepY(draw);
  info(i);
};
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.id === 'phall' && t.files.length) return addPhotos([...t.files]);
  if (t.dataset && t.dataset.ph != null && t.files && t.files[0]) {
    const i = +t.dataset.ph;
    try {
      const ok = await savePic(P[i].n, await shrink(t.files[0]));
      redrawFor(i);
      toast(ok ? 'Photo added' : 'Added until you close the page');
    } catch (x) {
      toast('Could not open that picture. Try a JPG or PNG');
    }
  }
});
loadPics().then((n) => {
  if (!n) return;
  if (!S) NET || keepY(drawHome);
  else if (S.screen === 'auction') upAuc(true);
  else if (S.screen !== 'live' && $('#sheet').hidden) keepY(draw);
});
const ACT = {
  photos() {
    photoSheet();
  },
  phdel(v) {
    dropPic(P[+v].n).then(() => redrawFor(+v));
  },
  phclear() {
    sheet(
      `<h2>Remove all photos?</h2><p style="margin:10px 0 16px">Every player goes back to his drawing. Your own files are not touched.</p><div class="acts" style="grid-template-columns:1fr 1fr"><button data-a="photos">Keep them</button><button class="go" data-a="phclear2">Remove</button></div>`,
    );
  },
  phclear2() {
    dropPic().then(() => {
      if (!S) keepY(drawHome);
      photoSheet();
    });
  },
  phnames() {
    const t = wanted(60).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
      () => toast('60 names copied'),
      () =>
        sheet(
          `<div class="row"><h2 class="sp">Top 60 names</h2><button data-a="photos">Back</button></div><p style="margin-top:10px;user-select:text">${wanted(60).join('<br>')}</p>`,
        ),
    );
  },
  hteam(v) {
    const i = +v,
      h = H.humans;
    if (!H.multi) H.humans = [i];
    else if (h.includes(i)) {
      if (h.length > 1) H.humans = h.filter((x) => x !== i);
    } else if (h.length < 4) H.humans = [...h, i];
    keepY(drawHome);
  },
  hmode(v) {
    H.mode = v;
    keepY(drawHome);
  },
  hpace(v) {
    H.pace = +v;
    keepY(drawHome);
  },
  hmulti() {
    H.multi = !H.multi;
    if (!H.multi) H.humans = [H.humans[0]];
    keepY(drawHome);
  },
  new() {
    stopSkip();
    newGame(H.mode, [...H.humans], H.pace);
  },
  cont() {
    try {
      S = JSON.parse(localStorage.getItem(KEY));
      syncP();
      boot();
    } catch (e) {
      S = null;
      drawHome();
    }
  },
  close() {
    closeSheet();
  },
  jumpto(v) {
    (v === 'app' ? document.body : document.getElementById(v)).scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
    });
  },
  mute() {
    mute = !mute;
    try {
      localStorage.setItem('go-mute', mute ? 1 : 0);
    } catch (e) {}
    if (BUS) BUS.gain.value = mute ? 0 : 0.8; // also cuts a horn that is already playing
    const b = $('.lmute');
    if (!b) return draw();
    b.innerHTML = icon(mute ? 'mute' : 'snd'); // in a match, leave the rest of the screen alone
    b.setAttribute('aria-pressed', !mute);
  },
  quit() {
    sheet(
      `<h2>Leave for now?</h2><p style="margin:10px 0 16px">${hasCloud() && Cloud.me ? 'Your game is saved to your account and on this device.' : 'Your game is saved on this device.'} Pick Continue on the first screen to come back.</p><div class="acts" style="grid-template-columns:1fr 1fr"><button data-a="close">Stay</button><button class="go" data-a="home">Leave</button></div><button class="ghost" style="width:100%;margin-top:10px" data-a="restart">Restart career</button>`,
    );
  },
  restart() {
    sheet(
      `<h2>Start again from 2027?</h2><p style="margin:10px 0 16px">You go back to day one with ${S.humans.length === 1 ? TEAMS[(S.h0 || S.humans)[0]].city : 'the same teams'} and straight to a new auction. This career is erased.</p><div class="acts" style="grid-template-columns:1fr 1fr"><button data-a="close">Keep this one</button><button class="go" data-a="restart2">Restart</button></div>`,
    );
  },
  restart2() {
    const m = S.mode === 'mini' ? 'real' : S.mode,
      h = [...(S.h0 || S.humans)],
      p = S.pace;
    H.name = (S.mgr && S.mgr.n) || H.name;
    closeSheet();
    stopSkip();
    clearTimeout(liveT);
    L = null;
    newGame(m, h, p);
  },
  home() {
    closeSheet();
    stopSkip();
    if (S)
      try {
        localStorage.setItem(KEY, JSON.stringify(plain()));
        cloud('solo');
      } catch (e) {}
    clearTimeout(tmr);
    S = null;
    syncP();
    draw();
  },
  keep(v) {
    const t = S.humans[S.ri],
      k = S.keep[t],
      i = +v;
    if (k.includes(i)) k.splice(k.indexOf(i), 1);
    else {
      if (k.length >= S.lim) return toast('You can keep three at most');
      if (S.mega && P[i].un && k.filter((j) => P[j].un).length >= 2)
        return toast('Two uncapped players at most');
      const c = keepCost(t, [...k, i]);
      if (c > S.base[t] - Math.max(0, MINSQ - k.length - 1) * 30)
        return toast('Not enough purse to keep him');
      if (P[i].os && k.filter((j) => P[j].os).length >= MAXOS) return toast('Eight overseas at most');
      k.push(i);
    }
    save();
    keepY(drawRetain);
  },
  lock() {
    if (S.ri < S.humans.length - 1) {
      S.ri++;
      save();
      draw();
    } else lockKeep();
  },
  bid(v) {
    const t = +v,
      A = S.A;
    if (A.st !== 'bid' || A.lead === t || !can(t, P[A.cur], nextPrice())) return;
    bid(t, nextPrice());
    snd.mine();
    upAuc(false, 1);
  },
  jump() {
    const t = S.humans[0],
      A = S.A;
    if (A.st !== 'bid' || A.lead === t) return;
    const n = nextPrice() + 100;
    if (!can(t, P[A.cur], n)) return;
    bid(t, n);
    snd.mine();
    upAuc(false, 1);
  },
  pass() {
    doSkip('lot');
  },
  rtm(v) {
    if (S.A.st !== 'rtm') return;
    rtm(v === '1');
    upAuc(true);
    save();
  },
  match(v) {
    if (S.A.st !== 'match') return;
    match(v === '1');
    upAuc(true);
    save();
  },
  raise() {
    if (S.A.st !== 'raise') return;
    raise(S.A.up);
    upAuc(true);
    save();
  },
  up(v) {
    const A = S.A;
    if (A.st !== 'raise') return;
    const q = Math.max(A.price, A.up + 25 * v);
    if (q === A.price || can(A.lead, P[A.cur], q)) A.up = q;
    drawDock();
  },
  skip() {
    sheet(
      `<div class="row"><h2 class="sp">Skip ahead</h2><button data-a="close">Close</button></div><div style="display:grid;gap:10px;margin-top:14px"><button data-a="doskip" data-v="set">To the next set. I sit this one out.</button><button data-a="doskip" data-v="star" ${S.star.some((i) => left().slice(1).includes(i)) ? '' : 'disabled'}>To my next starred player</button><button data-a="doskip" data-v="scout">Let my scout finish the auction for me</button></div><p class="dim sm" style="margin-top:12px">Rivals keep buying while you skip. Star players under Coming up.</p>`,
    );
  },
  doskip(v) {
    doSkip(v);
  },
  star(v) {
    const i = +v,
      k = S.star.indexOf(i);
    k < 0 ? S.star.push(i) : S.star.splice(k, 1);
    save();
    drawApan();
  },
  atab(v) {
    tabA = v;
    drawApan();
  },
  team(v) {
    if (S.screen !== 'auction') return sheet(squadHtml(+v));
    openPeek(peek === +v && !peekBy ? null : +v);
    scrollTo({ top: 0 });
  },
  squad() {
    const h = S.humans,
      k = h.indexOf(peek);
    openPeek(k < 0 ? h[0] : k < h.length - 1 ? h[k + 1] : null);
    scrollTo({ top: 0 });
  },
  unpeek() {
    openPeek(null);
  },
  rep(v, b) {
    repM = v;
    document.getElementById('rep' + b.dataset.d).innerHTML = squadReport(+b.dataset.d);
  },
  scf(v) {
    scF = v;
    drawSpan();
  },
  watch(v) {
    const i = +v,
      k = S.watch.indexOf(i);
    k < 0 ? S.watch.push(i) : S.watch.splice(k, 1);
    save();
    drawSpan();
  },
  info(v) {
    info(+v);
  },
  job(v) {
    sheet(
      `<h2>Take over ${TEAMS[+v].city}?</h2><p style="margin:10px 0 16px">You leave your current squad behind and start with theirs.</p><div class="acts" style="grid-template-columns:1fr 1fr"><button data-a="close">Not yet</button><button class="go" data-a="job2" data-v="${v}">Take the job</button></div>`,
    );
  },
  job2(v) {
    closeSheet();
    takeJob(+v);
  },
  cap(v, b) {
    const t = +b.dataset.d,
      i = +v,
      [c, d] = S.skip[t];
    if (i === c) return;
    S.skip[t] = [i, d === i ? c : d];
    save();
    drawSpan();
    toast(P[i].n + ' is your captain');
  },
  vc(v, b) {
    const t = +b.dataset.d;
    S.skip[t] = [S.skip[t][0], +v];
    save();
    drawSpan();
  },
  noauc() {
    skipAuction();
  },
  career() {
    offSeason();
  },
  toretain() {
    S.screen = 'retain';
    save();
    draw();
  },
  focus(v, b) {
    const t = +b.dataset.d,
      f = slots(t),
      i = +v,
      k = f.indexOf(i);
    if (k >= 0) f.splice(k, 1);
    else if (f.length >= 3) return toast('All three places are taken. Tap one in focus to free it');
    else f.push(i);
    save();
    drawSpan();
  },
  nx(v) {
    const m = L.m,
      n = m.inn[m.inn.length - 1];
    n.want = +v;
    drawTac();
  },
  begin() {
    newSeason();
  },
  stab(v) {
    tabS = v;
    selX = null;
    keepY(drawSeason);
  },
  ctab(v) {
    tabC = v;
    drawSpan();
  },
  sim(v) {
    const r = simTo(v);
    draw();
    if (r.length && S.screen === 'season') {
      if (v === 'one' && r[0].c.inn.length) openCard(S.sea.fx.indexOf(r[0]));
      else toast(`${r.length} match${r.length > 1 ? 'es' : ''} played`);
    }
  },
  live() {
    goLive();
  },
  toss(v) {
    toss(v);
  },
  resume() {
    closeSheet();
    L.atBreak = false;
    newBall();
  },
  pp() {
    if (L.q) return nextStop();
    L.pause = !L.pause;
    drawLd();
    if (!L.pause) beat();
    else clearTimeout(liveT);
  },
  spd(v) {
    L.sp = +v;
    drawLd();
  },
  over() {
    if (L.q) return nextStop();
    if (!busy()) skipOver();
  },
  fin() {
    skipEnd();
  },
  it(v) {
    const m = L.m;
    L.it[m.inn[m.inn.length - 1].t] = +v;
    drawTac();
  },
  fd(v) {
    const m = L.m;
    L.fd[m.inn[m.inn.length - 1].o] = +v;
    upLive();
  },
  nb(v) {
    const m = L.m;
    m.inn[m.inn.length - 1].next = v === '' ? null : +v;
    drawTac();
  },
  ltab(v) {
    liveTab = v;
    $('#lp').dataset.c = '';
    document
      .querySelectorAll('[data-a=ltab]')
      .forEach((b) => b.setAttribute('aria-selected', b.dataset.v === v));
    upLive();
  },
  hub() {
    draw();
  },
  card(v) {
    openCard(+v);
  },
  sctl(v) {
    setCtl(+v);
  },
  sbat(v) {
    L.stop.pick = +v;
    drawStop();
  },
  sbowl(v) {
    atNow().cb = +v;
    drawStop();
  },
  sit(v) {
    L.it[atNow().t] = +v;
    drawStop();
  },
  sfd(v) {
    L.fd[atNow().o] = +v;
    drawField();
    drawStop();
  },
  sgo() {
    stopGo();
  },
  sfast() {
    stopGo(1);
  },
  tsel(v) {
    tsel(+v);
  },
  tsok() {
    tsok();
  },
  ip(v) {
    askImp(+v);
  },
  ipin(v) {
    L.ip.in = +v;
    L.ip.now = false;
    drawImp();
  },
  ipout(v) {
    L.ip.out = +v;
    drawImp();
  },
  ipnow(v) {
    L.ip.now = !!v;
    drawImp();
  },
  ipgo() {
    ipgo();
  },
  ipno() {
    endImp();
  },
  ipplan(v, b) {
    const t = S.xt != null && human(S.xt) ? S.xt : S.humans[0],
      x = side(t),
      s = S.sea,
      p = E.plan(x, onField(t, x), (s.ip || {})[t]).slice();
    p[+b.dataset.d] = +v;
    (s.ip = s.ip || {})[t] = p;
    save();
    const y = scrollY;
    drawSpan();
    scrollTo(0, y);
  },
  xsel(v) {
    xsel(+v);
  },
  xteam(v) {
    S.xt = +v;
    selX = null;
    drawSpan();
  },
  best() {
    const t = S.xt != null && human(S.xt) ? S.xt : S.humans[0];
    delete S.sea.xi[t];
    selX = null;
    save();
    drawSpan();
    toast('Best available side picked');
  },
  mv(v, b) {
    const t = S.xt != null && human(S.xt) ? S.xt : S.humans[0],
      x = side(t),
      k = +v,
      j = k + +b.dataset.d;
    if (j < 0 || j > 11) return;
    [x[k], x[j]] = [x[j], x[k]];
    S.sea.xi[t] = x;
    save();
    drawSpan();
  },
  again() {
    newSeason();
  },
  copy() {
    navigator.clipboard.writeText(S.share).then(
      () => toast('Copied'),
      () => toast('Copy is blocked here'),
    );
  },
};
const busy = () => !L || L.m.done || L.brk;
const keepY = (f) => {
  const y = scrollY;
  f();
  scrollTo(0, y);
};
document.addEventListener('click', (e) => {
  const s = $('#sheet');
  if (e.target === s && !s.dataset.lock) return closeSheet();
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled || !b.dataset.a) return;
  if (NET && netAct(b.dataset.a, b.dataset.v, b)) return;
  ACT[b.dataset.a](b.dataset.v, b);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'dname') {
    H.name = e.target.value.trim();
    try {
      localStorage.setItem('go-name', H.name);
    } catch (x) {}
  }
});
try {
  H.name = localStorage.getItem('go-name') || '';
} catch (e) {}
addEventListener('keydown', (e) => {
  if (
    S &&
    S.screen === 'auction' &&
    $('#sheet').hidden &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !/INPUT|SELECT/.test(e.target.tagName)
  ) {
    const k = e.key.toLowerCase(),
      q = { j: 'jump', p: 'pass', s: 'squad' }[k],
      b = q ? $(`#dock [data-a=${q}]`) : /^[0-9]$/.test(k) ? $(`#pads [data-v="${(+k + 9) % 10}"]`) : null;
    if (b && !b.disabled) {
      e.preventDefault();
      return b.click();
    }
  }
  if (e.key === 'Escape' && !$('#sheet').hidden && !$('#sheet').dataset.lock) closeSheet();
  if (e.code === 'Space' && S && S.A && S.screen === 'auction' && !/INPUT/.test(e.target.tagName)) {
    e.preventDefault();
    const b = $('#dock [data-a=bid]');
    if (b && !b.disabled) b.click();
  }
});
function boot() {
  peek = null;
  draw();
  if (S && S.screen === 'auction' && S.A.cur != null) value();
}
function start(d) {
  if (d && d.v) S = d;
  syncP();
  last = performance.now();
  boot();
  tick = requestAnimationFrame(loop);
}
