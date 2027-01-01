// Growth, ageing, new faces and the years after the first season.
const BASEP = P.map((p) => [p.bat, p.hit, p.bowl]);
const FN =
    'Aarav,Vivaan,Reyansh,Ishaan,Kabir,Advait,Rudra,Shaurya,Ayaan,Dhruva,Nivaan,Parth,Tejas,Ojas,Samarth,Veer,Yuvan,Hriday,Laksh,Moksh,Nakul,Pranav,Ranveer,Siddhant,Uttam,Zaid,Imran,Farhan,Joel,Alwin'.split(
      ',',
    ),
  LN =
    'Rathore,Menon,Kulkarni,Bhandari,Sodhi,Chauhan,Naidu,Pillai,Barot,Dhanda,Solanki,Hegde,Kapadia,Thampi,Mishra,Nambiar,Gowda,Panwar,Saini,Bora,Tandel,Shetye,Wagh,Dhillon,Rawal,Kurien,Ansari,Sheikh,Gill,Varghese'.split(
      ',',
    );
const NAMES = {
  SL: [
    'Nuwanidu,Sahan,Dinura,Kavinda,Tharindu,Lasith'.split(','),
    'Wickramage,Senanayaka,Jayalath,Abeyratne,Gunasena,Karunathilaka'.split(','),
  ],
  AFG: [
    'Zahid,Nasir,Wafadar,Bilal,Samiullah,Hashmat'.split(','),
    'Safi,Stanikzai,Noorzai,Ahmadzai,Wardak,Momand'.split(','),
  ],
  BAN: [
    'Tahsin,Rakib,Nayeem,Shoriful,Arafat,Mahfuz'.split(','),
    'Talukder,Sarkar,Chowdhury,Biswas,Mridha,Howlader'.split(','),
  ],
};
const OFN = 'Liam,Josh,Kyle,Marco,Tom,Harry,Caleb,Theo,Ruan,Dewan,Jayden,Shane,Ollie,Finn,Aiden'.split(','),
  OLN =
    'Whitlock,van Aswegen,Hartley,Pretorius,Brathwaite,Mercer,Lindqvist,Coetsee,Radford,Beaumont,Holloway,Dunmore,Kruger,Ashby,Fairlie'.split(
      ',',
    );
// Real young internationals who are not in the 2027 list. Ratings and ceilings are estimates; they can enter from 2028.
const YOUNG = `Sam Konstas|B|AUS|67|74|0||1;2005;0;;84
Oliver Peake*|B|AUS|62|71|0||4;2006;1;;85
Callum Vidler*|P|AUS|10|14|68|f|11;2005;0;rf;86
Rocky Flintoff*|B|ENG|59|74|0||4;2008;0;;85
Farhan Ahmed*|P|ENG|28|32|67|s|9;2008;0;ob;86
Thomas Rew*|K|ENG|62|68|0||4;2007;0;;84
Eddie Jack*|P|ENG|10|14|68|f|11;2005;0;rf;83
Jewel Andrew|K|WI|64|77|0||3;2006;0;;86
Ackeem Auguste|B|WI|65|77|0||1;2003;1;;80
Adithya Ashok|P|NZ|16|20|69|s|10;2002;0;lb;79`
  .split('\n')
  .map((x) => x.split(';'));
function newcomers() {
  // stored with the save, after any invented players, so old careers keep their numbering
  if (S.nc) return;
  S.nc = 1;
  const have = new Set(P.map((p) => p.n));
  YOUNG.forEach(([l, by, lh, bt, pot]) => {
    const q = l.split('|');
    if (have.has(q[0].replace('*', ''))) return;
    S.regen.push({ l, by: +by, lh: +lh, bt, pot: +pot, b: [+q[3], +q[4], +q[5]], real: 1, out: 2028 });
  });
}
// ---- everyone outside the league keeps playing somewhere: runs, wickets, growth and all
const outside = () => {
  const own = new Set(S.teams.flatMap((t) => t.sq.map((x) => x[0])));
  return P.filter(
    (p) => !own.has(p.i) && !p.gone && !S.gone[p.i] && (p.ovr >= 70 || (p.pot >= 79 && p.ovr >= 56)),
  );
};
function abroad(n = 3) {
  const up = [];
  outside().forEach((p) => {
    const w = S.wide[p.i] || (S.wide[p.i] = [0, 0, 0, 0, 0, 0, p.ovr, 0, p.pot]);
    for (let k = 0; k < n; k++) {
      let r = 0,
        b = 0,
        s = 0,
        wk = 0,
        bb = 0,
        br = 0;
      const day = E.gauss() * 4;
      if (p.bv >= 45) {
        r = Math.round(-Math.log(1 - Math.random() * 0.985) * Math.max(6, (p.bv + day - 44) * 0.78));
        r = Math.min(r, 128);
        b = Math.max(1, Math.round(r / Math.max(0.9, 1.42 + (p.hit - 76) * 0.013 + E.gauss() * 0.18)));
        s = Math.round(r / 22);
      }
      if (p.bowl >= 58) {
        bb = 24;
        const m = Math.max(0.3, (p.bowl + day - 48) * 0.038);
        for (let z = 0; z < 5; z++) if (Math.random() < m / 5) wk++;
        br = Math.max(8, Math.round(34 - (p.bowl + day - 72) * 0.55 + E.gauss() * 7 - wk * 1.5));
      }
      const v = E.impBat({ r, b, s }) + (bb ? E.impBowl({ b: bb, r: br, w: wk }) : 0);
      w[0]++;
      w[1] += r;
      w[2] += b;
      w[3] += wk;
      w[4] += bb;
      w[5] += br;
      w[7] = +(w[7] + v).toFixed(1);
      ceiling(p.i, v * 0.9, true);
      if (grow(p.i, v * 0.8, true, false) && p.os && p.ovr >= 76) up.push(p.i);
    }
  });
  return up;
}
// one line on how a man has done lately, for the auction and the scout's desk
function lineOf(i) {
  const w = S.wide && S.wide[i],
    y = ((S.yr && S.yr[i]) || []).slice(-1)[0],
    f = (m, r, b, wk, bb, br) => {
      const p = P[i],
        o = [];
      if (p.bv >= 60 && b) o.push(`${r} runs, SR ${Math.round((r / b) * 100)}`);
      if (p.bowl >= 60 && bb) o.push(`${wk} wkt${wk === 1 ? '' : 's'}, econ ${((br / bb) * 6).toFixed(1)}`);
      return o.join('; ');
    };
  if (y && y[0] === S.year - 1 && y[2]) return 'Last season: ' + f(y[2], y[3], y[4], y[5], y[6], y[7]);
  if (w && w[0] >= 3)
    return `${P[i].os ? 'Abroad' : 'Domestic'} this year: ` + f(w[0], w[1], w[2], w[3], w[4], w[5]);
  return '';
}
// how a year moves a price: good form lifts it, a poor one drags it
function stock(i) {
  return (S && S.stock && S.stock[i]) || 0;
}
function setStock() {
  const rows = [];
  Object.entries(S.sea.st).forEach(([i, x]) => x.m >= 6 && rows.push([+i, x.pts / x.m]));
  Object.entries(S.wide || {}).forEach(([i, w]) => w[0] >= 6 && !S.sea.st[i] && rows.push([+i, w[7] / w[0]]));
  S.stock = {};
  [(p) => p.role === 'P', (p) => p.role !== 'P'].forEach((f) => {
    const l = rows.filter((x) => f(P[x[0]])),
      n = l.length;
    if (n < 8) return;
    const mx = l.reduce((a, x) => a + P[x[0]].ovr, 0) / n,
      my = l.reduce((a, x) => a + x[1], 0) / n;
    let sxy = 0,
      sxx = 0;
    l.forEach((x) => {
      sxy += (P[x[0]].ovr - mx) * (x[1] - my);
      sxx += (P[x[0]].ovr - mx) ** 2;
    });
    const b = sxy / sxx;
    l.forEach(
      (x) => (S.stock[x[0]] = +E.cl((x[1] - my - b * (P[x[0]].ovr - mx)) / 42, -0.24, 0.36).toFixed(2)),
    );
  });
}
// training places belong to players who are here and still have room to grow
const slots = (t) => {
  const l = new Set(T(t).sq.map((x) => x[0]));
  return (S.focus[t] = (S.focus[t] || []).filter((i) => l.has(i) && P[i].pot > P[i].ovr));
};
// the club each player last belonged to, rebuilt on every load so right to match always goes to the right side
const PREV0 = P.slice(0, BASEN).map((p) => p.prev);
function lastClub() {
  P.forEach((p) => (p.prev = p.i < BASEN ? PREV0[p.i] : -1));
  if (!S) return;
  for (const i in S.last || {}) if (P[i]) P[i].prev = S.last[i];
  (S.con || []).forEach((c, t) =>
    c.forEach((x) => {
      if (P[x[0]]) P[x[0]].prev = t;
    }),
  );
}
function syncP() {
  // rebuild the player list for the current save
  P.length = BASEN;
  BASEP.forEach((b, i) => {
    [P[i].bat, P[i].hit, P[i].bowl] = b;
  });
  if (S) {
    S.year = S.year || 2027;
    S.cap = S.cap || PURSE;
    S.dev = S.dev || {};
    S.regen = S.regen || [];
    S.gone = S.gone || {};
    S.h2h = S.h2h || {};
    S.hist = S.hist || [];
    S.car = S.car || {};
    S.focus = S.focus || {};
    S.trust = S.trust || {};
    S.m0 = S.m0 || 2028;
    S.mgr = S.mgr || { n: H.name || '', rep: 40, titles: 0, log: [] };
    for (const k of ['skip', 'lead', 'capr', 'fame', 'love', 'ceil', 'wide', 'yr', 'stock'])
      S[k] = S[k] || {};
    S.watch = S.watch || [];
    newcomers();
    S.regen.forEach((r) => {
      const p = addPlayer(r.l, -1);
      p.by = r.by;
      p.lh = r.lh;
      p.bt = r.bt;
      p.sh = p.n.replace(/^(\S)\S*\s/, '$1 ');
      traits(p);
      leader(p);
      p.pot = p.pot0 = Math.max(p.ovr, r.pot);
      p.fic = !r.real;
      if (r.out) p.out = r.out;
    });
    S.teams.forEach((t, k) => (t.ai = t.ai && t.ai.youth ? t.ai : owner()));
  }
  lastClub();
  P.forEach((p) => {
    applyDev(p);
    p.ld = p.ld0 + ((S && S.lead[p.i]) || 0);
  });
  if (S && S.sea) {
    S.teams.forEach((t, k) => captains(k));
  }
  if (S && S.sea && !S.sea.fx2) {
    S.sea.fx2 = 1;
    const k = S.sea.fx,
      d = k.filter((f) => f.c && !f.ko),
      r = k.filter((f) => !f.c && !f.ko);
    if (r.length > 1)
      S.sea.fx = [
        ...d,
        ...E.sched(
          r.map((f) => [f.h, f.a]),
          d,
        ),
      ];
  } // respace a season that was drawn up before repeats were ruled out
  if (S && S.sea && !S.sea.o0) {
    S.sea.o0 = {};
    S.teams.forEach((t) => t.sq.forEach((x) => (S.sea.o0[x[0]] = P[x[0]].ovr)));
  }
}
function applyDev(p) {
  const d = S && S.dev[p.i];
  if (d) {
    const b = p.i < BASEN ? BASEP[p.i] : S.regen[p.i - BASEN].b;
    p.bat = E.cl(b[0] + d[0], 4, 99);
    p.hit = E.cl(b[1] + d[1], 4, 99);
    p.bowl = b[2] ? E.cl(b[2] + d[2], 10, 99) : 0;
  }
  rerate(p);
  p.pot = E.cl(Math.round((p.pot0 || p.pot) + ((S && S.ceil && S.ceil[p.i]) || 0)), p.ovr, 98);
}
function bump(i, n) {
  // move a player by n points in what he does
  const p = P[i],
    d = S.dev[i] || (S.dev[i] = [0, 0, 0, 0]),
    o = p.ovr;
  if (p.bv >= p.bowl || p.role !== 'P') {
    d[0] += n;
    d[1] += n;
  }
  if (p.bowl >= 55 && p.role !== 'K') d[2] += n;
  applyDev(p);
  return p.ovr - o;
}
// after a match: playing and performing brings young players on
// Potential is not fixed. Young players who play and perform raise their own ceiling; a poor run or a year on the bench lowers it.
function ceiling(i, pts, played) {
  const p = P[i],
    a = age(p);
  if (a > 29) return 0;
  const s = a <= 20 ? 1 : a <= 23 ? 0.85 : a <= 26 ? 0.55 : 0.28,
    o = p.pot;
  const x = played ? E.cl((pts - 13) / 42, -0.3, 1.5) * 0.5 : a <= 23 ? -0.045 : 0,
    c = S.ceil[i] || 0;
  S.ceil[i] = +E.cl(c + x * s * (x > 0 ? 1 / (1 + Math.max(0, c) * 0.18) : 1), -7, 12).toFixed(2);
  applyDev(p);
  return p.pot - o;
}
// Who a player shares a dressing room with. Each link is worth about two percent on the day, and quicker growth.
function links(i, t, xi) {
  const p = P[i],
    o = [],
    c = onField(t, xi),
    q = P[c];
  if (c !== i && q.ld >= 74) {
    if (q.c === p.c && p.os) o.push([c, 'led by a countryman']);
    if (q.bowl >= 70 && p.bowl >= 60 && q.k === p.k)
      o.push([c, `led by a fellow ${p.k === 's' ? 'spinner' : 'quick'}`]);
    else if (q.bv >= 78 && p.bv >= 68 && age(p) <= 25) o.push([c, 'a young batter under a leading one']);
  }
  if (age(p) <= 25) {
    const m = xi.find(
      (j) =>
        j !== i &&
        j !== c &&
        age(P[j]) >= 30 &&
        P[j].ovr >= 85 &&
        (p.bowl >= 60 && p.role !== 'B' && p.role !== 'K'
          ? P[j].bt === p.bt && P[j].bowl >= 82
          : P[j].bv >= 82 && p.bv >= 62),
    );
    if (m != null) o.push([m, 'learning from a senior']);
  }
  return o.slice(0, 2);
}
const lifts = (t, xi) => Object.fromEntries(xi.map((i) => [i, links(i, t, xi).length]));
function grow(i, pts, played, focus, lk = 0, ln = 0) {
  const p = P[i],
    a = age(p),
    room = p.pot - p.ovr;
  if (room <= 0) return 0;
  const g = a <= 19 ? 1.05 : a <= 22 ? 0.86 : a <= 25 ? 0.64 : a <= 28 ? 0.3 : 0.05,
    d = S.dev[i] || (S.dev[i] = [0, 0, 0, 0]);
  d[3] +=
    g *
    (played ? 0.15 + 0.2 * E.cl(pts / 38, 0, 2.6) : 0.015) *
    (1 + ln * 0.12) *
    (focus ? 1.7 : 1) *
    (1 + lk * 0.2) *
    Math.min(1, 0.35 + room / 9);
  if (d[3] >= 1) {
    d[3] -= 1;
    return bump(i, 1);
  }
  return 0;
}
const goalOf = (t) => {
  const r = (S.rk || []).indexOf(t);
  return r < 3 ? ['Win the title', 1] : r < 6 ? ['Reach the playoffs', 4] : ['Finish in the top six', 6];
};
// ---- captaincy
const capScore = (i) => P[i].ld + (P[i].lp - P[i].ld) * 0.12 + (P[i].ovr - 78) * 0.9 + (P[i].os ? -3 : 0);
function captains(t) {
  // keep the sitting pair if they are still here, else appoint
  const l = T(t).sq.map((x) => x[0]);
  let [c, v] = S.skip[t] || [];
  if (c == null && S.year === 2027) {
    const r = NM[SKIP[TEAMS[t].code]];
    if (l.includes(r)) c = r;
  }
  const r = l.filter((i) => P[i].ovr >= 74).sort((a, b) => capScore(b) - capScore(a));
  if (!l.includes(c) || (!human(t) && r.length && capScore(r[0]) > capScore(c) + 16 && S.year > 2027))
    c = l.includes(v) && P[v].ld >= 60 ? v : r[0] != null ? r[0] : l[0];
  if (!l.includes(v) || v === c) v = r.find((i) => i !== c);
  S.skip[t] = [c, v];
}
const onField = (t, xi) => {
  const [c, v] = S.skip[t] || [];
  return xi.includes(c) ? c : xi.includes(v) ? v : [...xi].sort((a, b) => P[b].ld - P[a].ld)[0];
};
function learn(i, n) {
  const p = P[i],
    o = Math.floor(p.ld),
    room = p.lp - p.ld;
  if (room <= 0) return 0;
  S.lead[i] = +((S.lead[i] || 0) + n * Math.min(1, 0.3 + room / 22)).toFixed(2);
  p.ld = Math.min(p.lp, p.ld0 + S.lead[i]);
  return [60, 70, 80, 90].find((k) => o < k && p.ld >= k) || 0;
}
function ledMatch(t, i, won, ko) {
  // every match in charge teaches something, big ones most
  const r = S.capr[i] || (S.capr[i] = [0, 0, 0]);
  r[0]++;
  if (won) r[1]++;
  const hit = learn(i, 0.4 + (won ? 0.27 : 0.04) + (ko ? 0.9 : 0)),
    v = (S.skip[t] || [])[1];
  if (v != null && v !== i) learn(v, 0.17);
  if (hit) news(t, `${P[i].n} is growing into the captaincy. Leadership now ${hit}.`);
}
const nextMega = () => {
  let y = S.year + 1;
  while ((y - S.m0) % 3) y++;
  return y;
};
function closeYear() {
  // file the season in the record book
  const s = S.sea,
    q = (x) => x[0],
    ord = E.sorted(s.tab).map((x) => x.t),
    fin = s.fx[73],
    r = q(best((x) => x.r)),
    w = q(best((x) => x.w * 1000 - x.br)),
    m = q(best((x) => x.pts));
  S.rk2 = ord;
  S.hist.push({
    y: S.year,
    hs: [...S.humans],
    champ: s.champ,
    run: s.champ === fin.h ? fin.a : fin.h,
    pos: S.humans.map((t) => (t === s.champ ? 0 : t === fin.h || t === fin.a ? -1 : ord.indexOf(t) + 1)),
    r: [r.i, r.q.r],
    w: [w.i, w.q.w],
    m: m.i,
  });
  Object.entries(s.st).forEach(([i, x]) => {
    const c = S.car[i] || (S.car[i] = [0, 0, 0, 0, 0, 0, 0]);
    [x.m, x.r, x.b, x.w, x.bb, x.br, x.c].forEach((v, k) => (c[k] += v));
    if (x.m) {
      const l = S.yr[i] || (S.yr[i] = []);
      l.push([S.year, x.t, x.m, x.r, x.b, x.w, x.bb, x.br, P[i].ovr]);
      if (l.length > 12) l.shift();
    }
  });
  // stars are made here: big seasons and trophies raise a name, and time at a club builds a bond
  const star = (i, n) => {
    const o = fameOf(i);
    S.fame[i] = Math.min(3, (S.fame[i] != null ? S.fame[i] : FAME[i] || 0) + n);
    return fameOf(i) > o;
  };
  S.rise = [];
  [
    [r.i, 0.5],
    [w.i, 0.5],
    [m.i, 0.6],
  ].forEach(([i, n]) => {
    if (star(i, n)) S.rise.push(i);
  });
  const cc = (S.skip[s.champ] || [])[0];
  if (cc != null) {
    if (star(cc, 0.8)) S.rise.push(cc);
    (S.capr[cc] || (S.capr[cc] = [0, 0, 0]))[2]++;
    P[cc].lp = Math.min(97, P[cc].lp + 1);
    learn(cc, 2);
  }
  Object.entries(s.st).forEach(([i, x]) => {
    if (x.m < 8) return;
    const l = S.love[i] || (S.love[i] = {}),
      c = loveOf(i)[x.t] || 1;
    l[x.t] = +Math.max(
      c,
      Math.min(1.6, c + 0.05 + ((S.skip[x.t] || [])[0] === +i ? 0.07 : 0) + (x.t === s.champ ? 0.04 : 0)),
    ).toFixed(2);
  });
  S.rise = [...new Set(S.rise)];
  const M = S.mgr;
  if (S.humans.length === 1 && !NET) {
    const t = S.humans[0],
      k = ord.indexOf(t) + 1,
      q = t === s.champ ? 14 : t === fin.h || t === fin.a ? 7 : k <= 4 ? 4 : k <= 6 ? 0 : -4;
    M.rep = E.cl(M.rep + q, 5, 100);
    if (t === s.champ) M.titles++;
    M.log.push([S.year, t, t === s.champ ? 0 : t === fin.h || t === fin.a ? -1 : k]);
  }
  S.humans.forEach((t) => {
    const g = goalOf(t)[1],
      k = t === s.champ ? 1 : ord.indexOf(t) + 1,
      ok = t === s.champ || (k <= g && g > 1);
    S.trust[t] = E.cl(
      (S.trust[t] == null ? 60 : S.trust[t]) + (t === s.champ ? 25 : ok ? 12 : k <= g + 2 ? -5 : -13),
      0,
      100,
    );
  });
}
function offSeason() {
  closeYear();
  setStock();
  const own = {};
  S.teams.forEach((t, k) => t.sq.forEach((x) => (own[x[0]] = k)));
  const news = { up: [], down: [], out: [], in: [] },
    old = {};
  P.forEach((p) => {
    if (!S.gone[p.i] && !p.gone) old[p.i] = p.ovr;
  });
  S.year++;
  const back = P.filter((p) => p.out === S.year && own[p.i] == null && !p.gone)
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 8)
    .map((p) => p.i);
  S.o0 = old;
  S.capG = [];
  P.forEach((p) => {
    if (old[p.i] == null) return;
    if (own[p.i] != null && age(p) >= 23) learn(p.i, 0.7);
    const a = age(p),
      o = p.ovr,
      q = S.sea.st[p.i];
    // retirement: likelier with age and with fading returns
    const ch = a < 35 ? 0 : a < 37 ? 0.08 : a < 39 ? 0.2 : a < 41 ? 0.4 : 0.75;
    if (Math.random() < ch * (p.ovr >= 84 ? 0.45 : p.ovr < 76 ? 1.4 : 1)) {
      S.gone[p.i] = 1;
      if (o >= 76 || human(own[p.i])) news.out.push(p.i);
      return;
    }
    if (a <= 26 && p.pot > p.ovr) {
      const n = Math.round(Math.random() * Math.min(2, (p.pot - p.ovr) * 0.22) + (q && q.m > 7 ? 0.2 : 0));
      if (n) bump(p.i, n);
    } else if (a >= 32) {
      const n = Math.round(Math.random() * (a - 30) * (p.role === 'P' && p.k === 'f' ? 0.5 : 0.36));
      if (n) bump(p.i, -Math.min(n, 5));
    } else if (Math.random() < 0.3) bump(p.i, Math.random() < 0.5 ? 1 : -1);
    const d = p.ovr - o;
    if (d >= 2 && p.ovr >= 74) news.up.push([p.i, d]);
    if (d <= -2 && o >= 78) news.down.push([p.i, d]);
  });
  // new names. These are invented players.
  const used = new Set(P.map((p) => p.n));
  for (let k = 0; k < 19; k++) {
    const os = k % 5 < 2,
      na = os ? E.pick(['AUS', 'ENG', 'SA', 'NZ', 'WI', 'SL', 'AFG', 'BAN']) : '',
      [f1, f2] = !os ? [FN, LN] : NAMES[na] || [OFN, OLN];
    let n;
    do n = E.pick(f1) + ' ' + E.pick(f2);
    while (used.has(n));
    used.add(n);
    const role = E.pick(['B', 'B', 'K', 'A', 'A', 'P', 'P', 'P']),
      kd = Math.random() < (os ? 0.72 : 0.55) ? 'f' : 's',
      hi = 55 + Math.round(Math.random() * 16),
      alt =
        role === 'A'
          ? hi - 4 + Math.round(Math.random() * 8)
          : role === 'P'
            ? 8 + Math.round(Math.random() * 22)
            : 0;
    const bat = role === 'P' ? alt : hi - 2,
      hit = role === 'P' ? alt + 4 : hi + Math.round(Math.random() * 12 - 2),
      bowl = role === 'P' ? hi + 2 : role === 'A' ? alt : 0,
      kk = bowl ? kd : '',
      pos = role === 'P' ? 11 : E.pick(role === 'A' ? [5, 6, 7] : [1, 1, 3, 4, 5]);
    const lh = Math.random() < 0.32 ? 1 : 0,
      bt =
        kk === 'f'
          ? lh
            ? 'lf'
            : 'rf'
          : kk === 's'
            ? lh
              ? E.pick(['la', 'la', 'lw'])
              : E.pick(['ob', 'lb'])
            : '',
      c = na;
    const r = {
      l: [n + '*', role, c, bat, hit, bowl, kk, pos].join('|'),
      by: S.year - 17 - Math.floor(Math.random() * 5),
      lh,
      bt,
      pot: Math.min(97, hi + 8 + Math.round(Math.pow(Math.random(), 1.8) * 20)),
      b: [bat, hit, bowl],
    };
    S.regen.push(r);
    const p = addPlayer(r.l, -1);
    p.by = r.by;
    p.lh = lh;
    p.bt = bt;
    p.sh = p.n.replace(/^(\S)\S*\s/, '$1 ');
    traits(p);
    leader(p);
    p.pot = p.pot0 = Math.max(p.ovr, r.pot);
    p.fic = 1;
    if (p.pot >= (os ? 82 : 86)) news.in.push(p.i);
  }
  news.up.sort((a, b) => b[1] - a[1]);
  news.down.sort((a, b) => a[1] - b[1]);
  news.out.sort((a, b) => P[b].ovr - P[a].ovr);
  news.in.sort((a, b) => P[b].pot - P[a].pot);
  // contracts, cap and keepers
  S.mega = (S.year - S.m0) % 3 === 0;
  S.cap += 500;
  S.lim = S.mega ? 3 : MAXSQ;
  S.last = S.last || {};
  (S.con || []).forEach((c, t) => c.forEach((x) => (S.last[x[0]] = t)));
  S.teams.forEach((t, k) => t.sq.forEach((x) => (S.last[x[0]] = k)));
  S.con = S.teams.map((t) => t.sq.filter((x) => !S.gone[x[0]] && !P[x[0]].gone).map((x) => [x[0], x[1]]));
  S.teams.forEach((t, k) => t.sq.forEach((x) => (P[x[0]].prev = k)));
  S.prev = Object.fromEntries(Object.entries(own));
  S.base = S.teams.map(() => S.cap);
  S.keep = S.con.map((c, t) => keepFor(t));
  S.off = {
    up: news.up.slice(0, 8),
    down: news.down.slice(0, 6),
    out: news.out.slice(0, 8),
    in: news.in.slice(0, 8),
    abroad: Object.keys(S.wide)
      .map(Number)
      .filter(
        (i) =>
          P[i].os &&
          !S.gone[i] &&
          !P[i].gone &&
          (P[i].out || 0) <= S.year &&
          P[i].ovr - S.wide[i][6] >= 1 &&
          P[i].ovr >= 72,
      )
      .sort((a, b) => P[b].ovr - S.wide[b][6] - P[a].ovr + S.wide[a][6] || P[b].ovr - P[a].ovr)
      .slice(0, 8),
    back: back.filter((i) => !S.gone[i]),
    rise: S.rise.filter((i) => !S.gone[i]),
  };
  offers();
  const keepSea = S.sea;
  S.sea = null;
  S.ri = 0;
  S.star = [];
  S.A = null;
  Object.keys(S.h2h).forEach((k) => {
    if (S.h2h[k][0] < 9 && S.h2h[k][2] < 2) delete S.h2h[k];
  });
  S.screen = 'off';
  save();
  draw();
}
function keepFor(t) {
  let k = S.mega ? bestThree(t) : human(t) ? S.con[t].map((x) => x[0]) : aiKeep(t);
  // a purse can never start below zero
  while (keepCost(t, k) > S.cap - Math.max(0, MINSQ - k.length) * 30 && k.length) {
    k.sort((a, b) => guide(P[b]) / Math.max(30, conPrice(t, b)) - guide(P[a]) / Math.max(30, conPrice(t, a)));
    k.pop();
  }
  return k;
}
function offers() {
  // the job market, for a director on his own
  if (S.humans.length > 1 || NET) return;
  const t = S.humans[0],
    h = S.hist[S.hist.length - 1],
    o = S.rk2.filter((x) => x !== t),
    sack = (S.trust[t] == null ? 60 : S.trust[t]) <= 18;
  S.off.sack = sack;
  S.off.jobs = sack
    ? o.slice(-3)
    : S.mgr.rep >= 58
      ? o
          .slice(3)
          .sort(() => Math.random() - 0.5)
          .slice(0, S.mgr.rep >= 78 ? 2 : 1)
      : [];
}
function takeJob(t) {
  const o = S.humans[0];
  S.humans = [t];
  S.off.moved = t;
  S.off.sack = false;
  S.off.jobs = [];
  S.trust[t] = 60;
  S.focus = {};
  S.xt = null;
  S.keep[o] = keepFor(o);
  S.keep[t] = keepFor(t);
  save();
  draw();
}
const bestThree = (t) => {
  const k = [];
  let un = 0;
  for (const x of [...S.con[t]].sort((a, b) => worth(t, b[0]) - worth(t, a[0]))) {
    const p = P[x[0]];
    if (k.length >= 3) break;
    if (p.un && p.ovr < 92) {
      if (un >= 1 || worth(t, p.i) < 450) continue;
      un++;
    } else if (!human(t) && worth(t, p.i) < [1300, 1050, 850][k.length]) continue;
    k.push(p.i);
  }
  return k;
};
const worth = (t, i) => guide(P[i]) * (loveOf(i)[t] || 1) * ((S.skip[t] || [])[0] === i ? 1.2 : 1);
function aiKeep(t) {
  // drop bad value, make room to rebuild
  let k = S.con[t].map((x) => x[0]);
  const sc = (i) => worth(t, i) / Math.max(30, conPrice(t, i));
  k = k.filter((i) => P[i].ovr >= 66 || P[i].pot >= 78);
  k = k.filter((i) => !(conPrice(t, i) >= 400 && sc(i) < 0.6));
  const o = k
    .filter((i) => P[i].os)
    .sort((a, b) => P[b].ovr - P[a].ovr)
    .slice(6);
  k = k.filter((i) => !o.includes(i));
  while ((k.length > 19 || S.cap - keepCost(t, k) < 1200) && k.length > 11) {
    let w = k[0];
    k.forEach((i) => {
      const f = (i) => sc(i) * (P[i].ovr / 80) ** 4 * (conPrice(t, i) < 100 ? 0.8 : 1);
      if (f(i) < f(w)) w = i;
    });
    k = k.filter((i) => i !== w);
  }
  return k;
}
function jobsHtml() {
  const o = S.off;
  if (o.moved != null)
    return `<div class="wrap"><p style="padding:16px 0 0"><b>You have taken charge of ${TEAMS[o.moved].city}.</b> New owner, clean slate.</p></div>`;
  if (!o.jobs || !o.jobs.length) return '';
  return `<div class="wrap" style="padding-top:18px"><h3 style="font-size:28px">${o.sack ? `${TEAMS[S.humans[0]].city} have let you go` : 'Your phone is ringing'}</h3><p class="dim" style="margin:4px 0 10px">${o.sack ? 'The owner’s patience ran out. These clubs want a rebuild.' : 'Your record has been noticed. Move, or ignore it and stay.'}</p><div class="jobs">${o.jobs.map((t) => `<button data-a="job" data-v="${t}" style="${tv(t)}"><b>${TEAMS[t].city}</b><span>Finished ${ordn(S.rk2.indexOf(t) + 1)}${P[(S.skip[t] || [])[0]] ? ', led by ' + P[S.skip[t][0]].sh : ''}</span></button>`).join('')}</div></div>`;
}
function drawOff() {
  const o = S.off,
    h = S.hist[S.hist.length - 1],
    pr = (l, f) =>
      l
        .map((x) => {
          const i = Array.isArray(x) ? x[0] : x,
            p = P[i];
          return `<button class="pl" data-a="info" data-v="${i}">${face(p, S.prev[i], 44)}<span class="sp"><b>${p.n}</b><br><span class="tag">${S.prev[i] != null ? TEAMS[S.prev[i]].city : 'New'}, ${roleOf(p)}, ${age(p)}</span></span>${f(x, p)}</button>`;
        })
        .join('');
  $('#app').innerHTML =
    `<div style="${tv(S.humans[0])};background:var(--k);color:var(--i);padding:26px 0"><div class="wrap"><h1 style="font-size:clamp(50px,14vw,96px)">The ${S.year} off-season</h1><p style="margin-top:10px;max-width:56ch">${TEAMS[h.champ].city} hold the title. ${S.mega ? 'This is a mega auction year: each side keeps three at most and everything else is up for grabs.' : 'A mini auction comes next, so trim, upgrade and go again.'} Every purse is now ₹${cr(S.cap)}.</p>${S.humans.map((t) => `<p style="margin-top:10px">${S.humans.length > 1 ? TEAMS[t].city + ': ' : ''}Owner’s trust <b>${S.trust[t]}/100</b>${S.humans.length === 1 ? `. Your reputation <b>${S.mgr.rep}/100</b>` : ''}</p>`).join('')}</div></div>${jobsHtml()}
  <div class="wrap sec" style="padding-bottom:110px"><div class="two"><div>${o.rise && o.rise.length ? `<h3>New box office</h3><p class="dim sm">Big seasons have made these names bigger. Rooms will pay more for them now.</p><div class="list">${pr(o.rise, (x, p) => `<b class="d" style="font-size:30px">${p.ovr}</b>`)}</div>` : ''}<h3>Kicked on</h3><div class="list">${pr(o.up, (x, p) => `<b class="d" style="font-size:30px">${p.ovr}</b><span style="color:#9be0a8;font-weight:600">▲${x[1]}</span>`) || '<p class="dim">Nobody made a big jump.</p>'}</div>${o.abroad && o.abroad.length ? `<h3>Risen abroad</h3><p class="dim sm">Internationals who grew this year and can be bought now.</p><div class="list">${pr(o.abroad, (x, p) => `<b class="d" style="font-size:30px">${p.ovr}</b><span style="color:#9be0a8;font-weight:600">▲${p.ovr - S.wide[p.i][6]}</span>`)}</div>` : ''}${o.back && o.back.length ? `<h3>Joining the auction list</h3><p class="dim sm">Not available in 2027, on the list now.</p><div class="list">${pr(o.back, (x, p) => `<b class="d" style="font-size:30px">${p.ovr}</b>`)}</div>` : ''}<h3>Prospects to watch</h3><p class="dim sm">Invented youngsters, new to the auction list.</p><div class="list">${pr(o.in, (x, p) => `<span class="sm">${p.ovr}, could reach <b>${p.pot}</b></span>`)}</div></div><div><h3>Slowing down</h3><div class="list">${pr(o.down, (x, p) => `<b class="d" style="font-size:30px">${p.ovr}</b><span style="color:#ff9b93;font-weight:600">▼${-x[1]}</span>`) || '<p class="dim">No big drops.</p>'}</div><h3>Retired</h3><div class="list">${pr(o.out, () => '') || '<p class="dim">Nobody notable.</p>'}</div></div></div></div><div class="dock"><div class="in"><button class="go" data-a="toretain" ${o.sack ? 'disabled' : ''}>${o.sack ? 'Pick your next club first' : 'Choose who stays'}</button></div></div>`;
}
