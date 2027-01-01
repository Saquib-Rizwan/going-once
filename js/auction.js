// ---- money is whole lakh everywhere
const cr = (x) => (x >= 100 ? (x / 100).toFixed(2).replace(/\.?0+$/, '') + ' Cr' : x + ' L');
const step = (p) => (p < 100 ? 5 : p < 200 ? 10 : p < 300 ? 20 : 25);
const PURSE = 12500,
  MAXSQ = 25,
  MINSQ = 18,
  MAXOS = 8;
const age = (p) => S_YEAR() - p.by,
  nice = (x) => (x >= 1000 ? Math.round(x / 100) * 100 : x >= 300 ? Math.round(x / 50) * 50 : x);
const T = (t) => S.teams[t],
  human = (t) => S.humans.includes(t),
  osN = (t) => T(t).sq.filter((x) => P[x[0]].os).length;
const reserve = (t) => Math.max(0, MINSQ - T(t).sq.length - 1) * 30;
const can = (t, p, price) =>
  T(t).sq.length < MAXSQ && (!p.os || osN(t) < MAXOS) && T(t).purse - reserve(t) >= price;
const nextPrice = () => {
  const A = S.A;
  return A.lead == null ? P[A.cur].base : A.price + step(A.price);
};
let vals = [],
  aiAt = 0,
  tick = null,
  last = 0,
  skipTo = null,
  tabA = 'log',
  stampH = '',
  endAt = 0,
  scout = false;

function newGame(mode, humans, pace) {
  // real: actual 2027 rosters and purses. mega: everyone in. quick: 60 star lots, then the scout fills up
  S = null;
  syncP();
  S = {
    v: 4,
    h0: [...humans],
    ceil: {},
    m0: mode === 'real' ? 2028 : 2030,
    mgr: { n: H.name || '', rep: 40, titles: 0, log: [] },
    skip: {},
    lead: {},
    capr: {},
    fame: {},
    love: {},
    year: 2027,
    screen: 'retain',
    mega: mode !== 'real',
    mode,
    humans,
    pace,
    star: [],
    cap: PURSE,
    dev: {},
    regen: [],
    gone: {},
    h2h: {},
    hist: [],
    car: {},
    focus: {},
    trust: {},
    teams: TEAMS.map(() => ({ purse: PURSE, sq: [], rtm: mode === 'real' ? 0 : 6, ai: owner() })),
    A: null,
    sea: null,
  };
  newcomers();
  syncP();
  if (mode === 'real') {
    S.con = TEAMS.map((t) => roster(t.i, 1));
    S.keep = S.con.map((c) => c.map((x) => x[0]));
    S.base = TEAMS.map((t) => Math.round(ROST[t.code][0] * 100) + S.con[t.i].reduce((q, x) => q + x[1], 0));
    S.ri = 0;
    S.lim = MAXSQ;
  } else {
    // a mega auction starts from the real 2026 squads, before that winter's trades and mini auction: keep three, the rest go in, right-to-match cards for the difference
    S.con = TEAMS.map((t) =>
      P.slice(0, BASEN)
        .filter((p) => PREV0[p.i] === t.i && !away(p))
        .map((p) => [p.i, 0]),
    );
    S.base = TEAMS.map(() => PURSE);
    S.ri = 0;
    S.lim = 3;
    lastClub();
    S.keep = S.con.map((c, t) => keepFor(t));
  }
  save();
  draw();
}
const owner = () => ({
  star: 0.92 + Math.random() * 0.22,
  noise: 0.1 + Math.random() * 0.08,
  home: 1.08 + Math.random() * 0.12,
  youth: 0.9 + Math.random() * 0.3,
});
function skipAuction() {
  // the squads as they really stand
  TEAMS.forEach((t) => {
    const x = T(t.i);
    x.sq = [...roster(t.i, 1).map((q) => [...q, 'kept']), ...roster(t.i, 2).map((q) => [...q, ''])];
    x.purse = Math.max(0, S.base[t.i] - x.sq.reduce((a, q) => a + q[1], 0));
  });
  delete S.keep;
  S.fill = [];
  S.A = { log: [], cur: null, st: 'done' };
  S.screen = 'review';
  S.odds = null;
  save();
  draw();
}
const conPrice = (t, i) => {
  const x = S.con[t].find((q) => q[0] === i);
  return x ? x[1] : 0;
};
// what it costs to keep a list: contract prices, or the fixed ladder before a mega auction
function keepCost(t, k) {
  if (!S.mega) return k.reduce((a, i) => a + conPrice(t, i), 0);
  const L = [1800, 1400, 1100];
  let c = 0,
    j = 0;
  k.forEach((i) => {
    if (P[i].un) c += 400;
    else c += L[Math.min(j++, 2)];
  });
  return c;
}
function lockKeep() {
  S.keep.forEach((k, t) => {
    const x = T(t);
    x.sq = k.map((i, j) => [
      i,
      S.mega ? keepCost(t, k.slice(0, j + 1)) - keepCost(t, k.slice(0, j)) : conPrice(t, i),
      'kept',
    ]);
    x.purse = S.base[t] - keepCost(t, k);
    x.rtm = S.mega ? 6 - k.length : 0;
  });
  delete S.keep;
  openAuction();
  S.screen = 'auction';
  save();
  draw();
}
const pool = () => {
  const own = new Set(S.teams.flatMap((t) => t.sq.map((x) => x[0])));
  return P.filter((p) => !own.has(p.i) && !away(p) && !S.gone[p.i]);
};
function openAuction() {
  const all = pool().sort((a, b) => guide(b) - guide(a)),
    mega = (S.mode !== 'real' && !S.hist.length) || S.mega,
    slots = S.teams.reduce((q, t) => q + MAXSQ - t.sq.length, 0);
  const cut = mega ? all : all.slice(0, Math.max(90, Math.round(slots * 1.7))),
    sh = (a) =>
      a
        .map((p) => [Math.random(), p.i])
        .sort((a, b) => a[0] - b[0])
        .map((x) => x[1]);
  const sets = [],
    m = mega ? 14 : 8;
  sets.push({ n: 'Marquee 1', ids: sh(cut.slice(0, m)) });
  sets.push({ n: 'Marquee 2', ids: sh(cut.slice(m, m * 2)) });
  if (mega) sets.push({ n: 'Marquee 3', ids: sh(cut.slice(m * 2, m * 3)) });
  const rest = cut.slice(m * (mega ? 3 : 2)),
    nm = [
      ['B', 'Batters'],
      ['A', 'All-rounders'],
      ['K', 'Keepers'],
      ['f', 'Fast bowlers'],
      ['s', 'Spinners'],
    ];
  let k = 1;
  for (let i = 0; i < rest.length; i += 60, k++) {
    const ch = rest.slice(i, i + 60);
    nm.forEach(([r, n]) => {
      const x = ch.filter((p) => (p.role === 'P' ? p.k === r : p.role === r));
      if (x.length) sets.push({ n: n + ' ' + k, ids: sh(x) });
    });
  }
  S.star = [...new Set([...S.star, ...(S.watch || [])])];
  peek = null;
  S.A = {
    sets,
    si: 0,
    ii: -1,
    cur: null,
    price: 0,
    lead: null,
    hist: [],
    left: 0,
    tot: 1,
    st: 'idle',
    unsold: [],
    log: [],
    acc: 0,
    n: 0,
  };
  nextLot();
}
const left = () => {
  const A = S.A;
  let o = A.sets[A.si] ? A.sets[A.si].ids.slice(A.ii) : [];
  A.sets.slice(A.si + 1).forEach((s) => (o = o.concat(s.ids)));
  return o;
};
function nextLot() {
  const A = S.A;
  A.ii++;
  while (A.sets[A.si] && A.ii >= A.sets[A.si].ids.length) {
    A.si++;
    A.ii = 0;
    if (skipTo === 'set') stopSkip();
  }
  const done = S.teams.every((t) => t.sq.length >= MAXSQ);
  if (S.mode === 'quick' && !S.hist.length && A.si >= 4 && !skipTo) {
    skipTo = 'end';
    scout = true;
    toast('Stars done. Your scout is filling the squad.');
  }
  if (!A.sets[A.si] || done) {
    if (!A.acc && A.unsold.length && !done) {
      A.acc = 1;
      const u = A.unsold
        .splice(0)
        .sort((a, b) => guide(P[b]) - guide(P[a]))
        .slice(0, 70);
      A.sets.push({ n: 'Accelerated round', ids: u });
      A.si = A.sets.length - 1;
      A.ii = 0;
    } else return endAuction();
  }
  A.cur = A.sets[A.si].ids[A.ii];
  A.price = 0;
  A.lead = null;
  A.hist = [];
  A.st = 'bid';
  A.n++;
  stampH = '';
  const f = [14, 9, 5][S.pace] * (A.acc ? 0.6 : 1);
  A.tot = A.left = f;
  if (skipTo === 'star' && S.star.includes(A.cur)) stopSkip();
  A.str = 0;
  bids = 0;
  value();
  think(true);
  if (!skipTo && guide(P[A.cur]) >= 1200) snd.star();
}
let why = {};
const cat = (p) => (p.role === 'P' ? p.k : p.role);
function value() {
  // each owner's private limit for this lot. Prices fall out of who needs him, who can pay and who loves him
  const A = S.A,
    p = P[A.cur],
    g = guide(p),
    up = left(),
    f = fameOf(p.i),
    LV = loveOf(p.i),
    want = { B: 4, K: 2, A: 4, f: 5, s: 3 }[cat(p)];
  const pool = up.map((i) => guide(P[i])).sort((a, b) => b - a),
    open = S.teams.reduce((s, t) => s + Math.max(0, 22 - t.sq.length), 0),
    cash = S.teams.reduce((s, t) => s + t.purse, 0);
  const infl = E.cl(
      (cash * 0.93) /
        Math.max(
          1,
          pool.slice(0, Math.max(open, 1)).reduce((a, b) => a + b, 0),
        ),
      0.72,
      S.mega || (S.mode !== 'real' && !S.hist.length) ? 1.55 : 1.15,
    ),
    avg = cash / Math.max(1, open);
  // the mood of the room: plenty of alternatives still to come cools a lot, being the last good one of a kind heats it
  const near = up
      .slice(1)
      .filter((i) => cat(P[i]) === cat(p) && P[i].ovr >= p.ovr - 2 && (P[i].os === p.os || !P[i].os)).length,
    early = A.n <= (S.mode === 'real' ? 5 : 10),
    doubt = p.fit < 66 || age(p) >= 35;
  let mood = Math.exp(E.gauss() * (f >= 2 ? 0.05 : 0.13));
  if (f < 3) {
    if (near >= 5) mood *= 1 - Math.random() * (f === 2 ? 0.16 : 0.46);
    else if (near === 0 && p.ovr >= 78) mood *= 1.02 + Math.random() * 0.22;
    if (early) mood *= 0.88 + Math.random() * 0.12;
    if (doubt && f < 2) mood *= 0.7 + Math.random() * 0.3;
  }
  why = { skip: 0, g, near, early, doubt, last: near === 0, os: 0, cash: 0, cover: 0, cool: 0, in: [] };
  vals = S.teams.map((t, i) => {
    const n = t.sq.length;
    if (n >= MAXSQ) return 0;
    if (p.os && osN(i) >= MAXOS) {
      why.os++;
      return 0;
    }
    if (!can(i, p, p.base)) {
      why.cash++;
      return 0;
    }
    const ps = t.sq.map((x) => P[x[0]]),
      same = ps.filter((x) => cat(x) === cat(p)),
      good = same.filter((x) => x.ovr >= Math.min(p.ovr - 3, 82)).length;
    let need = !good ? 1.16 : good === 1 ? 1.02 : good < want * 0.6 ? 0.92 : good < want ? 0.74 : 0.5;
    if (same.length >= want + 2) need *= 0.75;
    const lv = LV[i] || (p.prev === i ? t.ai.home : 1);
    if (f === 3) need = Math.max(need, 0.93);
    else if (f === 2) need = Math.max(need, 0.78);
    if (lv >= 1.3) need = Math.max(need, 0.98);
    // some rooms simply are not looking for this kind of player: they only come in for a bargain
    const keen =
      Math.random() <
        (f === 3 ? 1 : f === 2 ? 0.88 : need >= 1.1 ? 0.86 : need >= 0.9 ? 0.62 : need >= 0.7 ? 0.3 : 0.1) ||
      lv >= 1.2;
    let v =
      g * mood * Math.pow(infl, 0.75) * need * lv * Math.exp(E.gauss() * t.ai.noise * (f === 3 ? 0.7 : 1));
    if (!keen) {
      v *= 0.3 + Math.random() * 0.25;
      if (need < 0.7) why.cover++;
      else why.cool++;
    }
    if (p.os) {
      const o = osN(i);
      v *= o < 4 ? 1 : o < 6 ? 0.86 : 0.7;
    }
    if (
      p.ld >= 76 &&
      p.ovr >= 74 &&
      (lv >= 1.4 || Math.max(0, ...ps.map((x) => (x.ovr >= 74 ? x.ld : 0))) < 70)
    ) {
      v *= 1.1 + (p.ld - 76) * 0.009;
      why.skip++;
    } // no captain in the room yet
    if (p.ovr >= 85) v *= t.ai.star;
    if (p.pot - p.ovr >= 4) v *= t.ai.youth;
    v *= E.cl(Math.pow(t.purse / Math.max(1, 22 - n) / avg, 0.5), 0.6, 1.7);
    if (n >= 20 && p.ovr < 74 && p.pot < 82) v *= 0.35;
    if (n < MINSQ && A.acc) v = Math.max(v, p.base * 1.35);
    // money set aside for a favourite who is still to come
    let hold = 0;
    up.slice(1).forEach((j) => {
      const l = loveOf(j)[i];
      if (l >= 1.4 && fameOf(j) >= 2) hold = Math.max(hold, guide(P[j]) * l * 0.85);
    });
    const room = t.purse - reserve(i),
      top = Math.min(
        room - (lv >= 1.4 ? 0 : Math.min(hold, room * 0.7)),
        (n < 8 ? S.cap * 0.24 : t.purse * (0.55 + Math.random() * 0.32)) * (lv >= 1.4 ? 1.2 : 1),
        2700 + Math.random() * 400,
      );
    if (v > top && top < g * 0.8) why.cash++;
    v = Math.min(v, top);
    if (v >= g * 0.75) why.in.push(i);
    return v;
  });
}
const auto = (t) => scout || (NET ? !NET.all.includes(t) || robo(t) : !human(t));
function keen() {
  const A = S.A,
    np = nextPrice(),
    p = P[A.cur];
  return S.teams.map((_, i) => i).filter((i) => i !== A.lead && auto(i) && vals[i] >= np && can(i, p, np));
}
function bid(t, price) {
  const A = S.A;
  A.lead = t;
  A.price = price;
  A.hist.push([t, price]);
  const re = [8, 5.5, 3][S.pace] * (A.acc ? 0.7 : 1);
  A.left = Math.max(A.left, re);
  A.tot = Math.max(re, A.left);
  think();
}
// How long the room takes to answer. Early on it is quick; near a limit owners hesitate, and some wait for the last second.
function think(first) {
  const A = S.A,
    np = nextPrice(),
    p = P[A.cur],
    f = [1.15, 0.8, 0.42][S.pace],
    c = S.teams.map((_, i) => i).filter((i) => i !== A.lead && auto(i) && can(i, p, np)),
    top = Math.max(0, ...c.map((i) => vals[i])),
    r = np / Math.max(1, top),
    rnd = (a, b) => a + Math.random() * (b - a);
  const late = () => Math.max(0.15, A.left - rnd(0.35, Math.min(2.6, A.left * 0.42))),
    duel = A.hist.slice(-5).some((h) => !auto(h[0]));
  A.reach = false;
  if (r > 1) {
    // nobody would pay it on paper, but now and then an owner cannot let go
    if (!first && r < 1.12 && A.str < 2 && Math.random() < (duel ? 0.42 : 0.2)) {
      A.reach = true;
      aiAt = late();
    } else aiAt = 99;
    return;
  }
  if (r < 0.55) aiAt = rnd(0.3, 1.1) * f;
  else if (r < 0.8) aiAt = Math.random() < (duel ? 0.38 : 0.2) ? late() : rnd(0.5, 2.5) * f;
  else aiAt = Math.random() < (duel ? 0.75 : 0.5) ? late() : rnd(0.8, 3) * f;
}
function aiBid() {
  const A0 = S.A;
  if (A0.reach) {
    A0.reach = false;
    const q = nextPrice(),
      p = P[A0.cur],
      l = S.teams
        .map((_, i) => i)
        .filter((i) => i !== A0.lead && auto(i) && can(i, p, q) && vals[i] >= q * 0.88);
    if (l.length) {
      const t = l[Math.floor(Math.random() * l.length)];
      A0.str++;
      vals[t] = Math.max(vals[t], q);
      bid(t, q);
      return true;
    }
  }
  const c = keen();
  if (!c.length) return false;
  const A = S.A;
  let np = nextPrice();
  // rivals already in the fight are likelier to answer
  const w = c.map((i) => (A.hist.slice(-4).some((h) => h[0] === i) ? 3 : 1) * (vals[i] / np > 1.5 ? 1.5 : 1));
  let r = Math.random() * w.reduce((a, b) => a + b, 0),
    k = 0;
  while (k < c.length - 1 && (r -= w[k]) > 0) k++;
  const t = c[k];
  if (A.lead != null && np >= 200 && vals[t] > np * 1.35 && Math.random() < 0.6)
    np = Math.min(np + step(np) * (2 + Math.floor(Math.random() * 4)), Math.floor(vals[t] / 25) * 25);
  bid(t, np);
  return true;
}
function hammer() {
  const A = S.A,
    p = P[A.cur];
  if (A.lead == null) {
    A.unsold.push(p.i);
    log('un', p.i);
    A.st = 'gap';
    stampH = '<b>UNSOLD</b>';
    snd.no();
    return;
  }
  const o = p.prev;
  if (cardOk(o, p)) {
    if (auto(o)) {
      if (p.ovr >= 74 && vals[o] >= A.price * 0.86) return rtm(true);
    } else {
      A.st = 'rtm';
      snd.tick();
      return;
    }
  }
  sold(A.lead, '');
}
// Right to match, as at the 2025 mega auction. Six players in all between keeping and matching, five capped and two uncapped at most.
function cardOk(o, p) {
  const A = S.A;
  if (
    o < 0 ||
    !(T(o).rtm > 0) ||
    (S.con && !S.con[o].some((x) => x[0] === p.i)) ||
    o === A.lead ||
    !can(o, p, A.price)
  )
    return false;
  return (
    T(o).sq.filter((x) => (x[2] === 'kept' || x[2] === 'rtm') && P[x[0]].un === p.un).length < (p.un ? 2 : 5)
  );
}
function rtm(y) {
  // step one: the old club signals, or lets him go
  const A = S.A,
    p = P[A.cur],
    L = A.lead;
  if (!y) return sold(L, '');
  A.was = A.price;
  if (!auto(L)) {
    A.st = 'raise';
    A.up = can(L, p, A.price + step(A.price)) ? A.price + step(A.price) : A.price;
    snd.tick();
    return;
  }
  // step two: the buyer gets one last raise
  const v = vals[L] * (1 + Math.random() * 0.12);
  let q = A.price;
  if (v > q + step(q) && Math.random() < 0.6)
    q = Math.round((q + (v - q) * (0.35 + Math.random() * 0.65)) / 25) * 25;
  raise(q > A.price && can(L, p, q) ? q : A.price);
}
function raise(q) {
  // step three: match the final figure, or keep the card for someone else
  const A = S.A,
    p = P[A.cur],
    o = p.prev;
  A.price = q;
  if (!can(o, p, q)) return match(false);
  if (!auto(o)) {
    if (q === A.was) return match(true);
    A.st = 'match';
    snd.tick();
    return;
  }
  match(q === A.was || vals[o] * 1.18 >= q);
}
function match(y) {
  const A = S.A,
    o = P[A.cur].prev,
    L = A.lead,
    up = A.price > A.was,
    B = TEAMS[L].city;
  if (y) {
    T(o).rtm--;
    A.rn = up
      ? `${B} raised it to ₹${cr(A.price)} and ${TEAMS[o].city} matched.`
      : `${TEAMS[o].city} matched ${B}.`;
    sold(o, 'rtm');
  } else {
    A.rn = up ? `${B} raised it from ₹${cr(A.was)} and ${TEAMS[o].city} let him go.` : '';
    sold(L, '');
  }
}
const asking = () => ['rtm', 'raise', 'match'].includes(S.A.st);
function settle() {
  let g = 0;
  while (asking() && g++ < 4) {
    const A = S.A,
      o = P[A.cur].prev;
    if (A.st === 'rtm') rtm(vals[o] >= A.price * 0.86);
    else if (A.st === 'raise') raise(A.price);
    else match(vals[o] * 1.18 >= A.price);
  }
}
function verdict() {
  // say why a price was unusual, from what the rooms were actually thinking
  const A = S.A,
    p = P[A.cur],
    r = A.price / why.g,
    n = why.in.length;
  if (why.g < 250) return '';
  if (r <= 0.72) {
    const x = [
      [why.near >= 5 ? why.near * 0.8 : 0, `${why.near} players like him were still to come`],
      [why.doubt ? 6 : 0, age(p) >= 35 ? 'his age put rooms off' : 'fitness doubts put rooms off'],
      [why.early ? 3.5 : 0, 'it was early and rooms were guarding their money'],
      [why.os, `${why.os} teams had no overseas slot left`],
      [why.cash, `${why.cash} teams could not afford him`],
      [why.cover, `${why.cover} teams already had that role covered`],
      [why.cool, `${why.cool} teams were waiting for someone else`],
    ].sort((a, b) => b[0] - a[0])[0];
    return (
      'Well under the guide. ' +
      (x[0] > 1
        ? x[1][0].toUpperCase() + x[1].slice(1) + '.'
        : n < 2
          ? 'Only one room really wanted him.'
          : 'The room went quiet early.')
    );
  }
  if (r >= 1.45) {
    if (why.skip >= 2 && p.ld >= 82) return `${why.skip} rooms were looking for a captain.`;
    if (why.last) return `Last top ${roleOf(p).toLowerCase()} on the list, and the rooms knew it.`;
    const u = [...new Set(A.hist.slice(-6).map((h) => TEAMS[h[0]].city))];
    return u.length > 1 ? `Bidding war between ${u.slice(0, 2).join(' and ')}.` : 'Well over the guide.';
  }
  return '';
}
function sold(t, how) {
  const A = S.A,
    p = P[A.cur];
  T(t).purse -= A.price;
  T(t).sq.push([p.i, A.price, how]);
  A.lead = t;
  A.st = 'gap';
  A.note = A.rn || verdict();
  A.rn = '';
  log('sold', p.i, t, A.price, how, A.note);
  stampH = `<b>SOLD<small>${how === 'rtm' ? 'Right to match: ' : ''}${TEAMS[t].city}, ₹${cr(A.price)}${A.note ? '<br>' + A.note : ''}</small></b>`;
  snd.gavel();
  if (human(t)) snd.won();
}
const log = (...a) => {
  S.A.log.unshift(a);
};
function instant() {
  let g = 0;
  while (aiBid() && g++ < 400);
  const m = mute;
  mute = true;
  hammer();
  mute = m;
}
function stopSkip() {
  skipTo = null;
  scout = false;
}
function doSkip(k) {
  if (k === 'lot') {
    if (S.A.st === 'bid') {
      instant();
      endAt = 0.7;
      upAuc(true);
    }
    closeSheet();
    return;
  }
  skipTo = k === 'scout' ? 'end' : k;
  scout = k === 'scout';
  closeSheet();
  if (k === 'scout') settle();
  toast(k === 'scout' ? 'Your scout is finishing the auction' : 'Skipping ahead');
}
let secs = 0;
function loop(now) {
  tick = requestAnimationFrame(loop);
  loop.step(now);
}
// Online, guests only count the clock down; the room's device decides. Returns false when there is nothing more to do here.
function netStep(A, dt) {
  if (guest()) {
    if (A.st === 'bid') {
      A.left = Math.max(0, A.left - dt);
      const s = Math.ceil(A.left);
      if (s !== secs) {
        secs = s;
        if (s <= 3 && s > 0) snd.tick();
      }
      upTime();
    } else if (asking() && bnk !== Math.ceil((NET.askEnd - Date.now()) / 1000)) {
      bnk = Math.ceil((NET.askEnd - Date.now()) / 1000);
      upTime();
    }
    return false;
  }
  if (asking()) {
    if (A.askS !== A.n + A.st) {
      A.askS = A.n + A.st;
      A.askT = 25;
    }
    A.askT -= dt;
    NET.askEnd = Date.now() + A.askT * 1000;
    if (A.askT <= 0 || auto(decider())) {
      A.askT = 0;
      settle();
      upAuc(true);
    } else if (bnk !== Math.ceil(A.askT)) {
      bnk = Math.ceil(A.askT);
      upTime();
    }
  }
  aucPub();
  return true;
}
let bnk = 0;
loop.step = function (now) {
  const dt = Math.min(document.hidden ? 1.5 : 0.25, (now - last) / 1000);
  last = now;
  if (!S || S.screen !== 'auction' || !S.A || (!NET && !document.getElementById('sheet').hidden)) return;
  const A = S.A;
  if (NET) {
    if (!netStep(A, dt)) return;
  }
  if (skipTo && !asking()) {
    const t0 = performance.now();
    let n = 0;
    while (skipTo && S.screen === 'auction' && performance.now() - t0 < 14 && n++ < 2) {
      if (A.st === 'bid') instant();
      if (asking()) {
        upAuc(true);
        return;
      }
      nextLot();
    }
    if (S.screen === 'auction') upAuc(true);
    if (!skipTo) save();
    return;
  }
  if (A.st === 'gap') {
    if (!endAt) endAt = [1.7, 1.2, 0.6][S.pace];
    endAt -= dt;
    if (endAt <= 0) {
      endAt = 0;
      nextLot();
      save();
      if (S.screen === 'auction') upAuc(true);
    } else if (!document.querySelector('.stamp')) upAuc(false);
    return;
  }
  if (A.st !== 'bid') return;
  A.left -= dt;
  aiAt -= dt;
  if (aiAt <= 0) {
    if (aiBid()) {
      snd.bid();
      upAuc(false, 1);
    } else aiAt = 99;
  }
  const s = Math.ceil(A.left);
  if (s !== secs) {
    secs = s;
    if (s <= 3 && s > 0) snd.tick();
  }
  if (A.left <= (NET ? -0.35 : 0)) {
    hammer();
    upAuc(false);
    if (NET) aucPub();
  } else upTime();
};
function endAuction() {
  let free = pool().sort((a, b) => b.ovr - a.ovr);
  S.fill = [];
  // every side must reach 18 and have a keeper: gaps are filled at base price from the unsold list
  S.teams.forEach((t, i) => {
    const need = () => t.sq.length < MINSQ || !t.sq.some((x) => P[x[0]].role === 'K');
    let g = 0;
    while (need() && g++ < 30) {
      const kp = !t.sq.some((x) => P[x[0]].role === 'K'),
        bw = t.sq.filter((x) => P[x[0]].bowl >= 60).length < 7;
      const f =
        free.find((p) => (!p.os || osN(i) < MAXOS) && (kp ? p.role === 'K' : bw ? p.bowl >= 60 : true)) ||
        free.find((p) => !p.os);
      if (!f) break;
      free = free.filter((x) => x !== f);
      t.sq.push([f.i, Math.min(f.base, Math.max(0, t.purse)), 'fill']);
      t.purse = Math.max(0, t.purse - f.base);
      if (real(i)) S.fill.push(f.i);
    }
  });
  stopSkip();
  S.A.st = 'done';
  S.A.cur = null;
  S.screen = 'review';
  S.odds = null;
  save();
  draw();
}

// ---- screens
function drawAuction() {
  $('#app').innerHTML =
    `<div class="auc"><div class="stage" id="stage">${scene}<div class="wrap"><div class="bar"><b id="setn"></b><span class="sp"></span><button data-a="skip">Skip</button><button class="icon" data-a="mute" aria-label="Sound">${icon(mute ? 'mute' : 'snd')}</button><button class="icon" data-a="quit" aria-label="Leave game">${icon('x')}</button></div><div class="lot" id="lot"></div></div><div id="peek"></div><div id="stamp"></div></div>
  <div class="money"><div class="fuse"><i id="fuse"></i></div><div class="wrap"><div class="sp"><div class="price num" id="price"></div><div class="call" id="call"></div></div><svg class="ring" viewBox="0 0 66 66" aria-hidden="true"><circle cx="33" cy="33" r="29" fill="none" stroke="#2b5a48" stroke-width="6"/><circle id="arc" cx="33" cy="33" r="29" fill="none" stroke="#e8403a" stroke-width="6" stroke-dasharray="182.2" transform="rotate(-90 33 33)"/><text id="sec" x="33" y="42" text-anchor="middle"></text></svg></div></div>
  <div style="background:#0d2a20"><div class="pads" id="pads">${TEAMS.map((t) => `<button data-a="team" data-v="${t.i}" aria-label="${t.city} squad">${paddle(t.i)}</button>`).join('')}</div></div>
  <div class="wrap" id="aside"><div id="mine"></div><div class="tabs" id="atabs"></div><div id="apan"></div></div><div class="dock"><div class="in" id="dock"></div></div></div>`;
  upAuc(true);
}
function upAuc(full, pop) {
  const A = S.A;
  if (!$('#stage') || A.cur == null) return;
  const p = P[A.cur],
    L = A.lead,
    TT = L == null ? null : TEAMS[L];
  $('#stage').style.cssText = TT ? `--lead:${TT.kit};--li:${TT.ink}` : '';
  drawPeek();
  if (full || $('#lot').dataset.k != p.i + '/' + L) {
    $('#lot').dataset.k = p.i + '/' + L;
    $('#lot').innerHTML =
      `<div class="fig">${PIC[p.n] ? `<img src="${PIC[p.n]}" alt="">` : fig(figRole(p), L)}</div><div class="who"><h2>${p.n}</h2><p class="meta">${roleOf(p)}, ${p.c}${p.un ? ', uncapped' : ''}, age ${age(p)}<br>${p.prev >= 0 ? 'Last with ' + TEAMS[p.prev].city : 'First time in this league'}${lineOf(p.i) ? '<br>' + lineOf(p.i) : ''}</p>${[
        ['Batting', p.bat],
        ['Power', p.hit],
        ['Bowling', p.bowl],
      ]
        .map(
          ([n, v]) =>
            `<div class="st"><span>${n}</span><i style="--w:${v}%"></i><span>${v || '–'}</span></div>`,
        )
        .join('')}</div>`;
  }
  $('#price').innerHTML = '₹' + cr(L == null ? p.base : A.price).replace(/ (Cr|L)/, ' <small>$1</small>');
  if (pop) {
    const e = $('#price');
    e.classList.remove('pop');
    void e.offsetWidth;
    e.classList.add('pop');
  }
  $('#stamp').innerHTML = A.st === 'gap' && !skipTo ? `<div class="stamp">${stampH}</div>` : '';
  $('#pads')
    .querySelectorAll('button')
    .forEach((b, i) => {
      b.className =
        (i === L ? 'up' : '') +
        (can(i, p, nextPrice()) || i === L ? '' : ' out') +
        (i === peek ? ' see' : '');
    });
  drawDock();
  if (full || A.st === 'gap') drawApan();
  upTime();
}
function upTime() {
  const A = S.A;
  if (!$('#arc')) return;
  const f = A.st === 'bid' ? E.cl(A.left / A.tot, 0, 1) : 0;
  $('#arc').style.strokeDashoffset = 182.2 * (1 - f);
  $('#fuse').style.width = f * 100 + '%';
  $('#sec').textContent =
    A.st === 'bid'
      ? Math.max(0, Math.ceil(A.left))
      : NET && asking()
        ? Math.max(0, Math.ceil((NET.askEnd - Date.now()) / 1000))
        : '';
  const w =
    A.lead == null
      ? 'Base price. May fetch about ₹' + cr(nice(guide(P[A.cur])))
      : TEAMS[A.lead].city + (human(A.lead) && !scout ? ', you lead' : ' lead');
  const c = asking()
    ? { rtm: 'Right to match?', raise: 'One final raise', match: 'Match the raise?' }[A.st]
    : A.st === 'gap'
      ? A.lead == null
        ? 'No takers'
        : 'Gone'
      : A.left < A.tot * 0.2 && A.left < 2
        ? 'Going twice… ' + w
        : A.left < A.tot * 0.42 && A.left < 3.6
          ? 'Going once… ' + w
          : w;
  if ($('#call').textContent !== c) $('#call').textContent = c;
}
// Look inside any squad without leaving the bidding: it covers the player, never the price, clock or bid button
let peek = null,
  peekBy = '', // how it was opened: 'hover', 'hold' and 'tap' close by themselves, '' stays
  peekT = 0,
  padHold = null, // the finger on a paddle
  padUp = 0;
const keepPeek = () => {
  clearTimeout(peekT);
  peekT = 0;
};
// Opens or closes a squad (null) without touching the bid buttons
function openPeek(t, by) {
  keepPeek();
  peek = t;
  peekBy = by || '';
  if (!$('#stage') || !S || !S.A || S.A.cur == null) return;
  drawPeek();
  $('#pads')
    .querySelectorAll('button')
    .forEach((b, i) => b.classList.toggle('see', i === peek));
}
const padOf = (e) => e.target.closest && e.target.closest('#pads button');
const inPeek = (e) => e.target.closest && e.target.closest('#peek,#sheet');
const peekAway = () => {
  if (peek != null && peekBy === 'hover' && !peekT) peekT = setTimeout(openPeek, 250, null);
};
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch') return;
  const b = padOf(e);
  if (b) {
    if (b.contains(e.relatedTarget)) return;
    if (peek == null || peekBy === 'hover') openPeek(+b.dataset.v, 'hover');
  } else if (peekBy === 'hover') inPeek(e) ? keepPeek() : peekAway();
});
document.addEventListener('pointerout', (e) => {
  if (e.pointerType !== 'touch' && !e.relatedTarget) peekAway();
});
document.addEventListener('pointerdown', (e) => {
  padUp = 0;
  const b = padOf(e);
  if (b && e.pointerType === 'touch') {
    const t = +b.dataset.v;
    if (padHold) clearTimeout(padHold.w);
    padHold = { id: e.pointerId, t, was: peek === t && peekBy !== 'hold' };
    padHold.w = setTimeout(() => {
      padHold.long = 1;
      openPeek(t, 'hold');
    }, 250);
  } else if (peekBy === 'tap' && peek != null && !b) {
    if (inPeek(e)) keepPeek();
    else if (!e.target.closest('[data-a=squad],[data-a=team]')) openPeek(null);
  }
});
const padEnd = (e) => {
  const h = padHold;
  if (!h || h.id !== e.pointerId) return;
  clearTimeout(h.w);
  padHold = null;
  if (e.type === 'pointerup') padUp = Date.now();
  if (h.long || (h.was && padUp)) return openPeek(null);
  if (!padUp) return; // the finger scrolled the page
  openPeek(h.t, 'tap');
  peekT = setTimeout(openPeek, 5000, null);
  scrollTo({ top: 0 });
};
document.addEventListener('pointerup', padEnd);
document.addEventListener('pointercancel', padEnd);
// the touch has done its work, so the click that follows it must not
document.addEventListener(
  'click',
  (e) => {
    if (e.isTrusted && Date.now() - padUp < 700) e.stopPropagation();
    if (e.isTrusted) padUp = 0;
  },
  true,
);
document.addEventListener('contextmenu', (e) => {
  if (padHold && padOf(e)) e.preventDefault();
});
function drawPeek() {
  const e = $('#peek'),
    A = S.A;
  if (!e) return;
  $('#setn').textContent =
    peek != null ? P[A.cur].n : A.sets[A.si].n + ', ' + (A.ii + 1) + ' of ' + A.sets[A.si].ids.length;
  if (peek == null) {
    if (e.innerHTML) e.innerHTML = '';
    e.dataset.k = '';
    return;
  }
  const x = T(peek),
    k = peek + '/' + x.sq.length + '/' + x.purse;
  if (e.dataset.k === k) return;
  const y = e.dataset.k && e.dataset.k.split('/')[0] == peek && $('.pk') ? $('.pk').scrollTop : 0;
  e.dataset.k = k;
  const l = x.sq.map((q) => q[0]),
    g = gaps(l),
    row = [
      ['Batters', (p) => p.role === 'B'],
      ['Keepers', (p) => p.role === 'K'],
      ['All-rounders', (p) => p.role === 'A'],
      ['Quicks', (p) => p.role === 'P' && p.k === 'f'],
      ['Spinners', (p) => p.role === 'P' && p.k === 's'],
    ];
  e.innerHTML = `<div class="pk" style="${tv(peek)}"><div class="pkh"><h3>${TEAMS[peek].city}</h3><span><b>₹${cr(x.purse)}</b> left</span><span><b>${x.sq.length}</b>/${MAXSQ}</span><span><b>${osN(peek)}</b>/${MAXOS} overseas</span>${x.rtm ? `<span><b>${x.rtm}</b> RTM</span>` : ''}</div>${g.length ? `<p class="sm">Still short of ${g.slice(0, 3).join(', ')}.</p>` : ''}${row
    .map(([n, f]) => {
      const r = x.sq.filter((q) => f(P[q[0]])).sort((a, b) => P[b[0]].ovr - P[a[0]].ovr);
      return `<div class="pkr"><span>${n}</span><div>${r.map((q) => `<button data-a="info" data-v="${q[0]}">${P[q[0]].sh}${P[q[0]].os ? '*' : ''} <b>${P[q[0]].ovr}</b> <small>${cr(q[1])}</small></button>`).join('') || '<em>none yet</em>'}</div></div>`;
    })
    .join('')}</div><button class="pkx" style="${tv(peek)}" data-a="unpeek" aria-label="Close squad">${icon('x')}</button>`;
  $('.pk').scrollTop = y;
}
// on a wide screen our own squad stays in view beside the lot
function drawMine() {
  const e = $('#mine');
  if (!e || innerWidth < 1080) return;
  const t = S.humans[0],
    x = T(t),
    k = t + '/' + x.sq.length + '/' + x.purse;
  if (e.dataset.k === k) return;
  e.dataset.k = k;
  const g = gaps(x.sq.map((q) => q[0])),
    R = [
      ['Batters', (p) => p.role === 'B'],
      ['Keepers', (p) => p.role === 'K'],
      ['All-rounders', (p) => p.role === 'A'],
      ['Quicks', (p) => p.role === 'P' && p.k === 'f'],
      ['Spinners', (p) => p.role === 'P' && p.k === 's'],
    ];
  e.innerHTML = `<div class="mh" style="${tv(t)}"><b class="d">${TEAMS[t].city}</b><span>₹${cr(x.purse)} left</span><span>${x.sq.length}/${MAXSQ}</span><span>${osN(t)}/${MAXOS} overseas</span>${x.rtm ? `<span>${x.rtm} RTM</span>` : ''}</div>${g.length ? `<p class="dim sm">Still short of ${g.slice(0, 3).join(', ')}.</p>` : ''}${R.map(
    ([n, f]) => {
      const r = x.sq.filter((q) => f(P[q[0]])).sort((a, b) => P[b[0]].ovr - P[a[0]].ovr);
      return `<div class="pkr"><span>${n}</span><div>${r.map((q) => `<button data-a="info" data-v="${q[0]}">${P[q[0]].sh}${P[q[0]].os ? '*' : ''} <b>${P[q[0]].ovr}</b></button>`).join('') || '<em>none yet</em>'}</div></div>`;
    },
  ).join('')}`;
}
function drawDock() {
  const A = S.A,
    p = P[A.cur],
    np = nextPrice();
  if (asking() && NET && !human(decider())) {
    const d = decider();
    $('#dock').innerHTML =
      `<div><b>${esc(who(d))} ${who(d) === 'you' ? 'are' : 'is'} deciding</b><div class="dim sm">${A.st === 'rtm' ? `${TEAMS[d].city} can use a right-to-match card on ${p.n}.` : A.st === 'raise' ? `${TEAMS[d].city} get one final raise for ${p.n}.` : `${TEAMS[d].city} choose whether to match ₹${cr(A.price)}.`}</div></div>`;
    return;
  }
  if (asking()) {
    const o = p.prev,
      L = A.lead,
      cards = (n) => `${n} card${n === 1 ? '' : 's'}`,
      two = (t, a, b, A1, A2) =>
        `<div class="bids"><button class="bid" style="${tv(t)}" data-a="${a}" data-v="1">${A1}</button><button class="ghost" data-a="${a}" data-v="0">${A2}</button></div>`;
    $('#dock').innerHTML =
      A.st === 'rtm'
        ? `<div><b>${TEAMS[L].city} have ${p.n} for ₹${cr(A.price)}. Use a right-to-match card?</b><div class="dim sm">They then get one final raise, and you decide whether to match it. ${TEAMS[o].city} have ${cards(T(o).rtm)} and ₹${cr(T(o).purse)}.</div></div>${two(o, 'rtm', '', 'Use a card', 'Let him go')}`
        : A.st === 'match'
          ? `<div><b>${TEAMS[L].city} raised it from ₹${cr(A.was)} to ₹${cr(A.price)}. Match it?</b><div class="dim sm">Match and ${p.n} comes back to ${TEAMS[o].city}, leaving ₹${cr(T(o).purse - A.price)}. Say no and you keep the card.</div></div>${two(o, 'match', '', 'Match ₹' + cr(A.price), 'Let him go')}`
          : `<div><b>${TEAMS[o].city} want to match ₹${cr(A.price)} for ${p.n}. Make one final raise?</b><div class="dim sm">They must match your new price or lose him. ₹${cr(T(L).purse - A.up)} would remain.</div></div><div class="stepr"><button data-a="up" data-v="-1" aria-label="Lower" ${A.up <= A.price ? 'disabled' : ''}>−</button><b class="d num">₹${cr(A.up)}</b><button data-a="up" data-v="1" aria-label="Raise by 25 lakh" ${can(L, p, A.up + 25) ? '' : 'disabled'}>+</button><button data-a="up" data-v="4" ${can(L, p, A.up + 100) ? '' : 'disabled'}>+1 Cr</button></div><div class="bids"><button class="bid" style="${tv(L)}" data-a="raise" data-v="1">${A.up > A.price ? 'Raise to ₹' + cr(A.up) : 'No raise'}</button></div>`;
    return;
  }
  const solo = S.humans.length === 1,
    np1 = NET && NET.bidN === A.n + '/' + np,
    me = S.humans[0],
    bot = NET && NET.bot[me];
  $('#dock').innerHTML = `<div class="bids">${S.humans
    .map((t) => {
      const ok = A.st === 'bid' && A.lead !== t && can(t, p, np),
        x = T(t),
        why =
          A.lead === t
            ? 'You lead'
            : x.sq.length >= MAXSQ
              ? 'Squad full'
              : p.os && osN(t) >= MAXOS
                ? 'Overseas full'
                : !can(t, p, np)
                  ? 'Purse short'
                  : '₹' + cr(np);
      return `<button class="bid" ${solo ? 'data-key="Space"' : ''} style="${tv(t)}" data-a="bid" data-v="${t}" ${ok ? '' : 'disabled'}>${ok ? (np1 ? 'Bidding…' : (bot ? 'Scout is on. Bid ' : 'Bid ') + why) : why}<small>${solo ? '' : TEAMS[t].code + ' '}₹${cr(x.purse)} left, ${x.sq.length}/${MAXSQ}, ${osN(t)} overseas</small></button>`;
    })
    .join('')}</div>
  <div class="acts">${solo ? `<button data-key="J" data-a="jump" ${A.st === 'bid' && A.lead !== S.humans[0] && can(S.humans[0], p, np + 100) ? '' : 'disabled'}>Jump +1 Cr</button>` : '<button data-a="skip">Skip</button>'}<button data-key="P" data-a="pass" ${A.st === 'bid' && !(NET && NET.passN === A.n) ? '' : 'disabled'}>${NET && NET.passN === A.n ? 'Passed' : 'Pass'}</button><button data-key="S" data-a="squad">My squad</button></div>`;
  drawMine();
}
function drawApan() {
  const A = S.A,
    tabs = [
      ['log', 'Auction log'],
      ['up', 'Coming up'],
      ['top', 'Top buys'],
      ['teams', 'Purses'],
    ];
  $('#atabs').innerHTML = tabs
    .map(([k, n]) => `<button data-a="atab" data-v="${k}" aria-selected="${tabA === k}">${n}</button>`)
    .join('');
  let h = '';
  if (tabA === 'log')
    h = `<div class="log">${
      A.log
        .slice(0, 40)
        .map((l) =>
          l[0] === 'sold'
            ? `<div class="sold">${code(l[2])}<span class="sp">${P[l[1]].n}${l[4] === 'rtm' ? ' <span class="tag">right to match</span>' : ''}${l[5] ? `<br><span class="tag">${l[5]}</span>` : ''}</span><span class="num">₹${cr(l[3])}</span></div>`
            : `<div class="dim"><span class="sp">${P[l[1]].n}</span>unsold</div>`,
        )
        .join('') ||
      '<p class="dim" style="padding:14px 0">First lot is on the table. Tap any paddle to look inside that team while the bidding goes on.</p>'
    }</div>`;
  else if (tabA === 'up') {
    const L = left().slice(1);
    h =
      `<p class="dim sm" style="padding:6px 0">Star a player, then use Skip to jump straight to him. Order inside each set is a surprise. Bidding opens at the base price; the second figure is only what the room expects.</p>` +
      A.sets
        .slice(A.si, A.si + 7)
        .map((s, k) => {
          const ids = k ? s.ids : s.ids.slice(A.ii + 1);
          return ids.length
            ? `<h3 style="font-size:24px;margin:14px 0 2px">${s.n}</h3><div class="list">${[...ids]
                .sort((a, b) => P[b].ovr - P[a].ovr)
                .slice(0, 40)
                .map((i) =>
                  plRow(
                    i,
                    'star',
                    `<span class="num sm" style="text-align:right">Base ₹${cr(P[i].base)}<br><span class="tag">may fetch ${cr(nice(guide(P[i])))}</span></span><span aria-label="${S.star.includes(i) ? 'starred' : 'not starred'}">${icon(S.star.includes(i) ? 'star' : 'nostar')}</span>`,
                  ),
                )
                .join('')}</div>`
            : '';
        })
        .join('');
  } else if (tabA === 'top')
    h = `<div class="list">${
      S.teams
        .flatMap((t, i) => t.sq.filter((x) => x[2] !== 'kept').map((x) => [...x, i]))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map((x) => plRow(x[0], 'info', `${code(x[3])}<b class="num">₹${cr(x[1])}</b>`))
        .join('') || '<p class="dim">Nobody sold yet.</p>'
    }</div>`;
  else
    h = `<table><tr><th>Team</th><th>Purse</th><th>Squad</th><th>Overseas</th></tr>${TEAMS.map((t) => `<tr class="${human(t.i) ? 'me' : ''}"><td><button data-a="team" data-v="${t.i}" style="background:none;padding:0" aria-label="See ${t.city}">${code(t.i)}</button></td><td>₹${cr(T(t.i).purse)}</td><td>${T(t.i).sq.length}</td><td>${osN(t.i)}</td></tr>`).join('')}</table>`;
  $('#apan').innerHTML = h;
}
const plRow = (i, a, r) => {
  const p = P[i];
  return `<button class="pl" data-a="${a}" data-v="${i}"><span class="ov">${p.ovr}</span><span class="sp"><b>${p.n}</b><br><span class="tag">${roleOf(p)}${p.os ? ', ' + p.c : ''}${p.un ? ', uncapped' : ''}</span></span>${r}</button>`;
};
function squadHtml(t) {
  const x = T(t),
    g = [
      ['Batters', 'B'],
      ['Keepers', 'K'],
      ['All-rounders', 'A'],
      ['Bowlers', 'P'],
    ];
  return `<div class="row">${code(t)}<h2 class="sp">${TEAMS[t].city}</h2><button data-a="close">Close</button></div><p class="dim" style="margin:8px 0">₹${cr(x.purse)} left, ${x.sq.length} of ${MAXSQ} players, ${osN(t)} of ${MAXOS} overseas${x.rtm ? `, ${x.rtm} right-to-match` : ''}</p>${g
    .map(([n, r]) => {
      const l = x.sq.filter((q) => P[q[0]].role === r).sort((a, b) => P[b[0]].ovr - P[a[0]].ovr);
      return `<h3 style="font-size:23px;margin-top:12px">${n}, ${l.length}</h3><div class="list">${l.map((q) => plRow(q[0], 'info', `<span class="num sm">₹${cr(q[1])}</span>`)).join('') || '<p class="dim">None yet</p>'}</div>`;
    })
    .join('')}`;
}
function gaps(l) {
  // what a squad is missing
  const ps = l.map((i) => P[i]),
    o = [],
    c = (f) => ps.filter(f).length;
  if (c((p) => p.ld >= 72 && p.ovr >= 74) < 1) o.push('a captain');
  if (c((p) => p.role === 'K' && p.ovr >= 74) < 1) o.push('a first-choice keeper');
  if (c((p) => p.pos <= 2 && p.bv >= 74) < 2) o.push('an opener');
  if (c((p) => p.pos >= 4 && p.pos <= 6 && p.hit >= 80 && p.bv >= 74) < 2) o.push('a finisher');
  if (c((p) => p.k === 'f' && p.bowl >= 80) < 2) o.push('a strike quick');
  if (c((p) => p.k === 'f' && p.bowl >= 74 && p.wph[2] >= 3) < 1) o.push('a death bowler');
  if (c((p) => p.k === 's' && p.bowl >= 77) < 1) o.push('a lead spinner');
  if (c((p) => ['la', 'lb', 'lw'].includes(p.bt) && p.bowl >= 70) < 1)
    o.push('spin that turns away from right-handers');
  if (c((p) => p.lh && p.bv >= 72) < 2) o.push('left-handers up the order');
  if (c((p) => p.bt === 'lf' && p.bowl >= 70) < 1) o.push('a left-arm quick');
  return o;
}
function drawRetain() {
  const t = S.humans[S.ri],
    k = S.keep[t],
    c = keepCost(t, k),
    o = k.filter((i) => P[i].os).length,
    g = gaps(k),
    left = S.base[t] - c;
  $('#app').innerHTML =
    `<div style="${tv(t)};background:var(--k);color:var(--i);padding:22px 0"><div class="wrap">${S.mega && !S.hist.length ? `<p style="margin-bottom:8px">${TEAMS[t].city}’s 2026 squad</p>` : ''}<h1 style="font-size:clamp(44px,12vw,72px)">${S.mega ? `${S.year} mega auction: keep up to three` : `${TEAMS[t].city}, ${S.year}`}</h1><p class="d num" style="font-size:38px;margin-top:10px">₹${cr(left)} to spend</p><p>${k.length} kept, ${o} overseas, ${S.mega ? `${6 - k.length} right-to-match cards` : `${MAXSQ - k.length} places open`}</p>${S.mega ? '' : g.length ? `<p style="margin-top:12px"><b>You are short of</b> ${g.slice(0, 4).join(', ')}.</p>` : '<p style="margin-top:12px"><b>No obvious holes.</b> Look for upgrades.</p>'}</div></div>
  <div class="wrap" style="padding-bottom:130px"><p class="dim sm" style="padding:14px 0 4px">${S.mega ? 'Everyone else goes back into the auction. Capped players cost ₹18, 14 and 11 Cr in the order you keep them, uncapped players ₹4 Cr. The league allows six in all, so every player you do not keep leaves a right-to-match card: keep three and you have three cards.' : 'Release anyone you do not rate and his price goes back into your purse. Tap a name for his report.'}</p><div class="list">${S.con[
    t
  ]
    .map((x) => P[x[0]])
    .sort((a, b) => b.ovr - a.ovr)
    .map((p) => {
      const y = k.includes(p.i);
      return `<div>${face(p, t, 44)}<button class="pl sp" style="padding:0;text-align:left" data-a="info" data-v="${p.i}"><b>${p.n}</b> <b class="d" style="font-size:21px">${p.ovr}</b>${trend(p.i)}<br><span class="tag">${roleOf(p)}, ${age(p)}${p.os ? ', ' + p.c : ''}, ${S.mega ? (p.un ? 'uncapped' : 'capped') + (y ? `, costs ₹${cr(keepCost(t, k.slice(0, k.indexOf(p.i) + 1)) - keepCost(t, k.slice(0, k.indexOf(p.i))))}` : '') : '₹' + cr(conPrice(t, p.i))}${p.ld >= 74 ? ', leader ' + Math.round(p.ld) : ''}</span></button><button data-a="keep" data-v="${p.i}" aria-pressed="${y}" style="width:92px;${y ? '' : 'background:var(--ball);color:#fff'}">${y ? 'Kept' : S.mega ? 'Keep' : 'Released'}</button></div>`;
    })
    .join('')}</div></div>
  <div class="dock"><div class="in"><button class="go" data-a="lock">${S.ri < S.humans.length - 1 ? 'Next team' : 'Enter the auction room'}</button>${S.year === 2027 && S.mode === 'real' ? '<button class="ghost" data-a="noauc">Skip it. Use the real 2027 squads</button>' : ''}</div></div>`;
}
const trend = (i) => {
  const o = (S.sea && S.sea.o0) || S.o0,
    d = o && o[i] != null ? P[i].ovr - o[i] : 0;
  return d
    ? ` <span style="color:${d > 0 ? '#9be0a8' : '#ff9b93'};font-size:14px;font-weight:600">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</span>`
    : '';
};
