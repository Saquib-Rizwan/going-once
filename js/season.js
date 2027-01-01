const ovs = (b) => Math.floor(b / 6) + (b % 6 ? '.' + (b % 6) : '');
const sc = (n) => (n.w < 10 ? n.r + '/' + n.w : n.r + ' all out');
const ids = (t) => T(t).sq.map((x) => x[0]);
let tabS = 'next',
  tabC = 'runs',
  selX = null,
  L = null,
  liveT = null,
  liveTab = 'com';

// ---- review after the auction
function ratings(t) {
  const xi = E.pickSide(ids(t)),
    ps = xi.map((i) => P[i]),
    top = (a, n) => {
      const s = a.sort((x, y) => y - x).slice(0, n);
      return s.length ? s.reduce((x, y) => x + y, 0) / n : 0;
    };
  return {
    t,
    xi,
    bat: Math.round(
      top(
        ps.map((p) => p.bv),
        7,
      ),
    ),
    pace: Math.round(
      top(
        ps.filter((p) => p.k === 'f').map((p) => p.bowl),
        3,
      ),
    ),
    spin: Math.round(
      top(
        ps.filter((p) => p.k === 's').map((p) => p.bowl),
        2,
      ),
    ),
    depth: Math.round(
      top(
        ids(t)
          .filter((i) => !xi.includes(i))
          .map((i) => P[i].ovr),
        6,
      ),
    ),
    score: E.sideScore(xi),
  };
}
function drawReview() {
  const R = TEAMS.map((t) => ratings(t.i)),
    rk = [...R].sort((a, b) => b.score - a.score);
  S.rk = rk.map((r) => r.t);
  const h = S.humans[0],
    me = R[h]; /* review */
  const buys = S.teams.flatMap((t, i) =>
    t.sq
      .filter((x) => x[2] !== 'kept' && x[2] !== 'fill')
      .map((x) => ({ i: x[0], c: x[1], t: i, v: guide(P[x[0]]) })),
  );
  const st = [...buys]
      .filter((b) => P[b.i].ovr >= 76)
      .sort((a, b) => b.v - b.c - (a.v - a.c))
      .slice(0, 3),
    op = [...buys].sort((a, b) => (b.c / b.v) * Math.log(b.c) - (a.c / a.v) * Math.log(a.c)).slice(0, 3);
  const g = (v) => (v >= 84 ? 'Elite' : v >= 78 ? 'Strong' : v >= 71 ? 'Solid' : v >= 63 ? 'Thin' : 'Weak'),
    place = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'][S.rk.indexOf(h)];
  $('#app').innerHTML =
    `<div style="${tv(h)};background:var(--k);color:var(--i);padding:26px 0"><div class="wrap"><h1 style="font-size:clamp(46px,12vw,84px)">${TEAMS[h].city} rank ${place} on paper</h1><p style="margin:8px 0 14px">${T(h).sq.length} players, ₹${cr(T(h).purse)} unspent.${
      S.fill.some((i) => T(h).sq.some((x) => x[0] === i))
        ? ' Your squad was short, so ' +
          S.fill
            .filter((i) => T(h).sq.some((x) => x[0] === i))
            .map((i) => P[i].n)
            .join(', ') +
          ' joined at base price.'
        : ''
    }</p>${[
      ['Batting', me.bat],
      ['Pace', me.pace],
      ['Spin', me.spin],
      ['Bench', me.depth],
    ]
      .map(
        ([n, v]) =>
          `<div class="st" style="grid-template-columns:62px 1fr 56px"><span>${n}</span><i style="--w:${v}%"></i><span>${g(v)}</span></div>`,
      )
      .join('')}</div></div>
  <div class="wrap sec" style="padding-bottom:110px"><div class="two"><div><h3>Title odds</h3><p class="dim sm" id="oddn">Playing 60 test seasons with these squads…</p><div class="odds" id="odds"></div></div><div><h3>Bargains of the auction</h3><div class="list">${st.map((b) => plRow(b.i, 'info', `${code(b.t)}<b class="num">₹${cr(b.c)}</b>`)).join('')}</div><h3>Paid over the odds</h3><div class="list">${op.map((b) => plRow(b.i, 'info', `${code(b.t)}<b class="num">₹${cr(b.c)}</b>`)).join('')}</div></div></div>
  <h3>All squads</h3><div class="row">${TEAMS.map((t) => `<button data-a="team" data-v="${t.i}" style="${tv(t.i)};background:var(--k);color:var(--i)">${t.code}</button>`).join('')}</div></div><div class="dock"><div class="in"><button class="go" data-a="begin">Start the season</button></div></div>`;
  S.teams.forEach((t, k) => captains(k));
  const xi = R.map((r) => r.xi),
    cp = xi.map((x, t) => onField(t, x));
  if (S.odds) return showOdds(S.odds, 60);
  const c = Array(10).fill(0);
  let n = 0;
  const fx = E.fixtures();
  (function go() {
    if (S.screen !== 'review' || !$('#odds')) return;
    const t0 = performance.now();
    do {
      c[E.oneSeason(xi, fx, cp).champ]++;
      n++;
    } while (n < 60 && performance.now() - t0 < 24);
    showOdds(c, n);
    if (n < 60) setTimeout(go, 16);
    else {
      S.odds = c;
      save();
      $('#oddn').textContent = 'Titles won across 60 test seasons with these squads.';
    }
  })();
}
function showOdds(c, n) {
  const m = Math.max(...c, 1);
  $('#odds').innerHTML = c
    .map((v, t) => [v, t])
    .sort((a, b) => b[0] - a[0])
    .map(
      ([v, t]) =>
        `<div style="${tv(t)}">${code(t)}<i style="--w:${(v / m) * 100}%"></i><b class="num">${Math.round((v / n) * 100)}%</b></div>`,
    )
    .join('');
}

// ---- season
function newSeason() {
  const o0 = {};
  S.teams.forEach((t) => t.sq.forEach((x) => (o0[x[0]] = P[x[0]].ovr)));
  S.wide = {};
  S.humans.forEach(slots);
  S.sea = {
    o0,
    gr: 0,
    fx2: 1,
    fx: E.fixtures(),
    tab: E.blank(),
    st: {},
    form: {},
    inj: {},
    news: [],
    xi: {},
    champ: null,
    rk: S.rk || TEAMS.map((t) => t.i),
  };
  S.teams.forEach((t, k) => captains(k));
  S.screen = 'season';
  tabS = 'next';
  save();
  draw();
}
const side = (t) => {
  const s = S.sea,
    av = (i) => !(s.inj[i] > 0);
  let x = s.xi[t];
  if (x) {
    x = x.slice();
    x.forEach((i, k) => {
      if (!av(i)) {
        let b = null,
          bs = -1e9;
        ids(t)
          .filter((j) => av(j) && !x.includes(j))
          .forEach((j) => {
            const c = x.slice();
            c[k] = j;
            const v = E.sideScore(c, s.form);
            if (v > bs) {
              bs = v;
              b = j;
            }
          });
        if (b != null) x[k] = b;
      }
    });
    return x;
  }
  return E.pickSide(ids(t), s.inj, s.form);
};
const deckOf = (f) => DECK[f.ko === 'Final' ? 8 : f.h];
const nxt = () => S.sea.fx.findIndex((f) => !f.c);
const mine = (f) => human(f.h) || human(f.a);
const fit = (t) => ids(t).filter((i) => !(S.sea.inj[i] > 0));
function mk(f) {
  const xh = side(f.h),
    xa = side(f.a);
  return E.newMatch({
    h: f.h,
    a: f.a,
    xi: { [f.h]: xh, [f.a]: xa },
    cap: { [f.h]: onField(f.h, xh), [f.a]: onField(f.a, xa) },
    lift: { ...lifts(f.h, xh), ...lifts(f.a, xa) },
    sq: { [f.h]: fit(f.h), [f.a]: fit(f.a) },
    ip: S.sea.ip || {},
    vc: { [f.h]: (S.skip[f.h] || [])[1], [f.a]: (S.skip[f.a] || [])[1] },
    form: S.sea.form,
    h2h: S.h2h,
    ko: !!f.ko,
    neutral: f.ko === 'Final',
    v: f.ko === 'Final' ? 8 : f.h,
  });
}
const news = (t, x) => {
  S.sea.news.unshift([t, x, S.sea.fx.filter((f) => f.c).length + 1]);
  S.sea.news.length = Math.min(S.sea.news.length, 90);
};
function record(f, m) {
  const s = S.sea,
    c = (f.c = E.card(m));
  if (!f.ko) E.addTable(s.tab, f.h, f.a, c);
  if (c.w < 0)
    news(
      f.h,
      `Rain wins at ${TEAMS[f.h].ground}. ${TEAMS[f.h].city} and ${TEAMS[f.a].city} share the points.`,
    );
  else {
    const l = c.w === f.h ? f.a : f.h;
    if (s.rk.indexOf(c.w) - s.rk.indexOf(l) >= 6)
      news(c.w, `Upset: ${TEAMS[c.w].city} beat ${TEAMS[l].city} ${c.txt.replace('won by ', 'by ')}.`);
    if (c.so) news(c.w, `${TEAMS[c.w].city} edge ${TEAMS[l].city} in a super over.`);
    const fw = s.tab[c.w].f.slice(-5);
    if (!f.ko && fw.length === 5 && fw.every((x) => x === 'W'))
      news(c.w, `Five in a row for ${TEAMS[c.w].city}.`);
  }
  c.inn.forEach((n) => {
    const o = n.t === f.h ? f.a : f.h;
    if (n.r >= 240) news(n.t, `${TEAMS[n.t].city} pile up ${n.r}/${n.w} against ${TEAMS[o].city}.`);
    if (n.w === 10 && n.r < 100 && c.max === 20)
      news(o, `${TEAMS[n.t].city} bundled out for ${n.r} by ${TEAMS[o].city}.`);
    n.bat.forEach(([i, r, b, f4, s6, how]) => {
      const q = stat(i, n.t);
      q.r += r;
      q.b += b;
      q.f += f4;
      q.s += s6;
      q.in++;
      if (how) q.o++;
      if (r > q.hs || (r === q.hs && !how)) {
        q.hs = r;
        q.no = !how;
      }
      if (r >= 100) {
        q.c++;
        news(n.t, `${P[i].n} makes ${r}${how ? '' : ' not out'} off ${b} balls against ${TEAMS[o].city}.`);
      } else if (r >= 50) q.h++;
      q.pts += E.impBat({ r, b, s: s6 });
      if (b >= 4) fm(i, (r - 24) / 40);
    });
    n.bo.forEach(([i, b, r, w, d]) => {
      const q = stat(i, o);
      q.bb += b;
      q.br += r;
      q.w += w;
      q.d += d;
      if (w > q.bw || (w === q.bw && r < q.bR)) {
        q.bw = w;
        q.bR = r;
      }
      if (w >= 4) q.w4++;
      if (w >= 5) news(o, `${P[i].n} takes ${w}/${r} against ${TEAMS[n.t].city}.`);
      q.pts += E.impBowl({ r, b, w });
      if (b >= 6) fm(i, (w - 1.2) / 3 + (1.6 * b - r) / 45);
    });
  });
  [f.h, f.a].forEach((t) => {
    ids(t).forEach((i) => {
      if (s.inj[i] > 0 && --s.inj[i] === 0) {
        delete s.inj[i];
        if (P[i].ovr >= 80) news(t, `${P[i].n} is fit again for ${TEAMS[t].city}.`);
      }
    });
    if (c.w >= 0)
      m.all[t].forEach((i) => {
        stat(i, t).m++;
        if (
          Math.random() <
          (P[i].k === 'f' && P[i].bowl >= 60 ? 0.017 : 0.008) * (1 + (80 - P[i].fit) * 0.03)
        ) {
          const n = 1 + Math.floor(Math.random() * Math.random() * 7);
          s.inj[i] = n;
          if (P[i].ovr >= 74 || human(t))
            news(
              t,
              `${P[i].n} picks up a ${E.pick(['hamstring strain', 'side strain', 'finger injury', 'ankle sprain', 'back spasm', 'calf niggle'])} and misses ${n} match${n > 1 ? 'es' : ''}.`,
            );
        }
      });
  });
  if (c.pom != null) stat(c.pom, c.w).pm++;
  for (const k in m.duel) {
    const d = m.duel[k];
    if (d[0]) {
      const q = S.h2h[k] || (S.h2h[k] = [0, 0, 0]);
      q[0] += d[0];
      q[1] += d[1];
      q[2] += d[2];
    }
  }
  if (c.w >= 0)
    [f.h, f.a].forEach((t) => {
      const q = m.cap[t];
      if (q != null) ledMatch(t, q, c.w === t, f.ko);
    });
  if (c.w >= 0)
    [f.h, f.a].forEach((t) => {
      const lf = lifts(t, m.all[t]);
      ids(t).forEach((i) => {
        const pl = m.all[t].includes(i);
        let v = 0;
        m.inn.slice(0, 2).forEach((n) => (v += E.impBat(n.bat[i]) + E.impBowl(n.bo[i])));
        const ce = ceiling(i, v, pl);
        if (ce > 0 && P[i].pot >= 84 && P[i].pot % 2 === 0)
          news(t, `${P[i].n} is forcing a rethink. He could now reach ${P[i].pot}.`);
        if (
          grow(i, v, pl, (S.focus[t] || []).includes(i), E.lk(m, t), lf[i] || 0) &&
          (P[i].ovr >= 82 || human(t))
        )
          news(t, `${P[i].n} is improving: now rated ${P[i].ovr}.`);
      });
    });
  delete f.live;
  const pl = s.fx.filter((x) => x.c).length;
  if (!f.ko && pl % 14 === 0)
    abroad()
      .slice(0, 2)
      .forEach((i) => news(-1, `${P[i].n} (${P[i].c}) is making a name abroad: now rated ${P[i].ovr}.`));
  after();
}
const stat = (i, t) =>
  S.sea.st[i] ||
  (S.sea.st[i] = {
    t,
    m: 0,
    in: 0,
    r: 0,
    b: 0,
    o: 0,
    f: 0,
    s: 0,
    hs: 0,
    no: false,
    c: 0,
    h: 0,
    bb: 0,
    br: 0,
    w: 0,
    d: 0,
    bw: 0,
    bR: 999,
    w4: 0,
    pts: 0,
    pm: 0,
  });
const fm = (i, d) => {
  const s = S.sea.form;
  s[i] = +E.cl((s[i] || 0) * 0.7 + E.cl(d, -1, 1.2) * 0.42, -1, 1).toFixed(2);
};
function after() {
  // league to playoffs
  const s = S.sea,
    k = s.fx;
  if (k.some((f) => !f.c)) return;
  const d = k[k.length - 1].d + 2,
    o = E.sorted(s.tab).map((x) => x.t),
    lose = (f) => (f.c.w === f.h ? f.a : f.h);
  if (k.length === 70) {
    k.push({ d, h: o[0], a: o[1], ko: 'Qualifier 1' }, { d: d + 1, h: o[2], a: o[3], ko: 'Eliminator' });
    news(
      o[0],
      `${TEAMS[o[0]].city} finish top. ${o
        .slice(1, 4)
        .map((t) => TEAMS[t].city)
        .join(', ')} also reach the playoffs.`,
    );
  } else if (k.length === 72) k.push({ d, h: lose(k[70]), a: k[71].c.w, ko: 'Qualifier 2' });
  else if (k.length === 73) k.push({ d: d + 1, h: k[70].c.w, a: k[72].c.w, ko: 'Final' });
  else {
    s.champ = k[73].c.w;
    news(s.champ, `${TEAMS[s.champ].city} win the Golden Gavel.`);
    S.screen = 'champ';
  }
}
function simOne() {
  const f = S.sea.fx[nxt()],
    m = mk(f);
  if (!m.done) {
    E.start(m);
    E.run(m);
  }
  record(f, m);
  return f;
}
function simTo(k) {
  const s = S.sea;
  let n = 0,
    res = [];
  while (s.champ == null && n < 80) {
    const f = s.fx[nxt()];
    if (k === 'mine' && mine(f)) break;
    if (k === 'po' && f.ko) break;
    res.push(simOne());
    n++;
    if (k === 'one') break;
  }
  save();
  return res;
}
const best = (fn, n = 1, ok = () => true) =>
  Object.entries(S.sea.st)
    .map(([i, q]) => ({ i: +i, q, v: fn(q) }))
    .filter((x) => ok(x.q, P[x.i]))
    .sort((a, b) => b.v - a.v)
    .slice(0, n);
const dateOf = (d) => {
  const x = new Date(S.year, 2, 27 + d);
  return x.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};

function drawSeason() {
  const s = S.sea,
    i = upNext(),
    f = s.fx[i],
    me = mine(f),
    t0 = E.sorted(s.tab),
    pos = (t) => t0.findIndex((x) => x.t === t) + 1,
    ha = [f.h, f.a];
  const sd = (t, r) =>
    `<div style="${tv(t)}"><div class="big">${TEAMS[t].code}</div><b style="z-index:1">${TEAMS[t].city}</b><span class="sm" style="z-index:1">${s.tab[t].p ? `${pos(t)}${['th', 'st', 'nd', 'rd'][pos(t) > 3 ? 0 : pos(t)]} with ${s.tab[t].pts} pts` : 'Season opener'}</span>${fig(r, t)}</div>`;
  $('#app').innerHTML =
    `<div class="poster">${sd(f.h, 'B')}${sd(f.a, 'F')}<span class="vs">${f.ko || 'Match ' + (i + 1)}</span></div>
  <div class="cap"><div class="wrap"><div class="row"><div class="sp"><b>${f.ko === 'Final' ? 'Motera, neutral ground' : TEAMS[f.h].ground}</b><br><span class="dim sm">${dateOf(f.d)}, ${pitchWord(f)}</span></div><button class="ghost" data-a="mute">${mute ? 'Sound off' : 'Sound on'}</button><button class="ghost" data-a="quit">Exit</button></div>
  <div class="btns">${me ? `<button class="go" data-a="live">Play this match</button><button data-a="sim" data-v="one">Quick result</button>` : `<button class="go" data-a="sim" data-v="mine">Go to my next match</button><button data-a="live">Watch this one</button>`}<button data-a="sim" data-v="${f.ko ? 'all' : 'po'}">${f.ko ? 'Finish the season' : 'Skip to playoffs'}</button></div><div class="mini">${tableHtml()}</div></div></div>
  <div class="wrap sec"><div class="tabs">${[
    ['next', 'Next'],
    ['table', 'Table'],
    ['caps', 'Leaders'],
    ['xi', 'My side'],
    ['fx', 'Games'],
    ['scout', 'Scout'],
    ['club', 'Job'],
  ]
    .map(([k, n]) => `<button data-a="stab" data-v="${k}" aria-selected="${tabS === k}">${n}</button>`)
    .join('')}</div><div id="span"></div></div>`;
  drawSpan();
}
const pitchWord = (f) => {
  const d = Object.entries(deckOf(f)).sort((a, b) => b[1] - a[1])[0][0];
  return {
    flat: 'flat deck, runs on offer',
    pace: 'bounce and carry for the quicks',
    turn: 'it will turn',
    slow: 'slow and low, hard to hit through',
  }[d];
};
// why one player has the wood on another, in plain words
function reason(b, w, deck, good) {
  const p = P[b],
    q = P[w],
    d = E.duel(S.h2h, b, w),
    o = [];
  if (d && d.n >= 18 && Math.abs(d.wk - 1) > 0.1)
    o.push([Math.abs(d.wk - 1) * 40, d.wk > 1, `${d.o} dismissals in ${d.n} balls`]);
  if (d && d.n >= 40 && Math.abs(d.rn - 1) > 0.08)
    o.push([Math.abs(d.rn - 1) * 40, d.rn < 1, `${d.r} runs off ${d.n} balls`]);
  o.push([
    Math.abs(p.vs[q.bt]),
    p.vs[q.bt] < 0,
    `${p.vs[q.bt] < 0 ? 'dislikes' : 'enjoys'} ${BT[q.bt].toLowerCase()}`,
  ]);
  const h = q.wh[p.lh ? 1 : 0];
  o.push([
    Math.abs(h) * 0.8,
    h > 0,
    `${p.sh} is ${p.lh ? 'left' : 'right'}-handed, which ${h > 0 ? 'suits' : 'does not suit'} ${q.sh}`,
  ]);
  const k = E.mix(deck, q.wdeck);
  o.push([Math.abs(k) * 0.6, k > 0, `this deck ${k > 0 ? 'suits' : 'blunts'} ${q.sh}`]);
  const x = o.filter((z) => z[1] === good).sort((a, b) => b[0] - a[0])[0];
  return x ? x[2] : '';
}
function plans(f) {
  // best and worst pairings in the coming match for the first human side in it
  const me = human(f.h) ? f.h : f.a,
    op = me === f.h ? f.a : f.h,
    A = side(me),
    B = side(op),
    dk = deckOf(f),
    bat = (l) =>
      E.eleven(l)
        .filter((i) => P[i].bv >= 62)
        .slice(0, 8),
    bow = (l) => l.filter((i) => P[i].bowl >= 62),
    mkp = (bs, ws) =>
      bs.flatMap((b) =>
        ws.map((w) => ({
          b,
          w,
          e: E.edge(b, w, 1, dk, S.h2h) + (P[w].bowl - 76) * 0.25 + (P[b].bv - 74) * 0.12,
        })),
      );
  const uniq = (l, k) => {
    const u = {},
      o = [];
    l.forEach((x) => {
      if (!u[x[k]] && o.length < 3) {
        u[x[k]] = 1;
        o.push(x);
      }
    });
    return o;
  };
  const at = uniq(
      mkp(bat(B), bow(A)).sort((x, y) => y.e - x.e),
      'b',
    ),
    av = uniq(
      mkp(bat(A), bow(B)).sort((x, y) => y.e - x.e),
      'b',
    ),
    tg = uniq(
      mkp(bat(A), bow(B)).sort((x, y) => x.e - y.e),
      'w',
    );
  const row = (x, good, s) =>
    `<div>${face(P[x.b], s ? me : op, 40)}<span class="sp"><b>${P[x.w].n}</b> to <b>${P[x.b].n}</b><br><span class="tag">${reason(x.b, x.w, dk, good)}</span></span></div>`;
  return `<div class="two"><div><h3>Bowl these match-ups</h3><div class="list">${at.map((x) => row(x, true, 0)).join('')}</div></div><div><h3>Watch out for</h3><div class="list">${av
    .slice(0, 2)
    .map((x) => row(x, true, 1))
    .join('')}</div><h3>Go after</h3><div class="list">${tg
    .slice(0, 2)
    .map((x) => row(x, false, 1))
    .join('')}</div></div></div>`;
}
const tableHtml = () =>
  `<table class="pts"><tr><th>#</th><th class="l">Team</th><th>P</th><th>W</th><th>L</th><th>NRR</th><th>Pts</th><th>Form</th></tr>${E.sorted(
    S.sea.tab,
  )
    .map(
      (x, i) =>
        `<tr class="${human(x.t) ? 'me ' : ''}${i === 4 ? 'cut' : ''}"><td class="dim">${i + 1}</td><td class="l">${code(x.t)}</td><td>${x.p}</td><td>${x.w}</td><td>${x.l}</td><td>${(E.nrr(x) >= 0 ? '+' : '') + E.nrr(x).toFixed(2)}</td><td><b>${x.pts}</b></td><td class="form">${x.f
          .slice(-5)
          .map((q) => `<i class="${q}" title="${q}"></i>`)
          .join('')}</td></tr>`,
    )
    .join('')}</table><p class="dim sm" style="margin-top:8px">Top four go to the playoffs.</p>`;
function leaders() {
  const o = {
    runs: [
      'Runs',
      (q) => q.r,
      (q) => `${q.in} inns, SR ${q.b ? ((q.r / q.b) * 100).toFixed(0) : 0}, best ${q.hs}${q.no ? '*' : ''}`,
      (q) => q.r,
    ],
    wk: [
      'Wickets',
      (q) => q.w * 1000 - q.br,
      (q) =>
        `${ovs(q.bb)} overs, economy ${q.bb ? ((q.br / q.bb) * 6).toFixed(2) : 0}, best ${q.bw}/${q.bw ? q.bR : '–'}`,
      (q) => q.w,
    ],
    six: ['Sixes', (q) => q.s, (q) => `${q.f} fours, ${q.r} runs`, (q) => q.s],
    mvp: [
      'MVP',
      (q) => q.pts,
      (q) => `${q.r} runs, ${q.w} wickets, ${q.pm} match awards`,
      (q) => Math.round(q.pts),
    ],
  };
  const c = o[tabC];
  return `<div class="seg" style="margin:8px 0">${Object.keys(o)
    .map((k) => `<button data-a="ctab" data-v="${k}" aria-pressed="${k === tabC}">${o[k][0]}</button>`)
    .join('')}</div><div class="list">${
    best(c[1], 15)
      .map(
        (x) =>
          `<button class="pl" data-a="info" data-v="${x.i}">${code(x.q.t)}<span class="sp"><b>${P[x.i].n}</b><br><span class="tag">${c[2](x.q)}</span></span><b class="d num" style="font-size:30px">${c[3](x.q)}</b></button>`,
      )
      .join('') || '<p class="dim">No matches played yet.</p>'
  }</div>`;
}
const fxRow = (f) => {
  const c = f.c,
    sc = (t) => {
      const n = c && c.inn.find((n) => n.t === t);
      return n ? `<span class="num">${n.r}${n.w < 10 ? '/' + n.w : ''}</span>` : '';
    };
  return `<button class="pl" data-a="${c && c.inn.length ? 'card' : ''}" data-v="${S.sea.fx.indexOf(f)}" ${c && c.inn.length ? '' : 'disabled style="opacity:1"'}><span style="display:grid;gap:4px"><span class="row" style="gap:8px">${code(f.h)}${sc(f.h)}</span><span class="row" style="gap:8px">${code(f.a)}${sc(f.a)}</span></span><span class="sp sm" style="text-align:right">${f.ko ? `<b>${f.ko}</b><br>` : ''}${c ? (c.w < 0 ? c.txt : `<b>${TEAMS[c.w].city}</b> ${c.txt}`) : `<span class="dim">${dateOf(f.d)}<br>${TEAMS[f.h].ground}</span>`}</span></button>`;
};
function drawSpan() {
  const s = S.sea,
    e = $('#span'),
    on = $('.tabs [aria-selected=true]');
  if (on)
    on.parentNode.scrollLeft =
      on.offsetLeft - on.parentNode.offsetLeft - on.parentNode.clientWidth / 2 + on.offsetWidth / 2;
  if (tabS === 'table') e.innerHTML = tableHtml();
  else if (tabS === 'caps') e.innerHTML = leaders();
  else if (tabS === 'fx') {
    const u = s.fx.filter((f) => !f.c).slice(0, 12),
      d = s.fx.filter((f) => f.c).reverse();
    e.innerHTML = `<div class="two"><div><h3>Next up</h3><div class="list">${u.map(fxRow).join('')}</div></div><div><h3>Results</h3><div class="list">${d.map(fxRow).join('') || '<p class="dim">None yet.</p>'}</div></div></div>`;
  } else if (tabS === 'xi') drawXI(e);
  else if (tabS === 'club') drawClub(e);
  else if (tabS === 'scout') drawScout(e);
  else {
    const d = s.fx
        .filter((f) => f.c)
        .slice(-4)
        .reverse(),
      nf = s.fx[upNext()];
    e.innerHTML =
      (NET ? `<div id="mday">${mday()}</div>` : '') +
      (mine(nf) ? plans(nf) : '') +
      `<div class="two"><div><h3>Headlines</h3><div class="list">${
        s.news
          .slice(0, 14)
          .map(
            (n) =>
              `<div>${n[0] < 0 ? '<span class="code" style="--k:#2b5a48;--i:#fff;--t:#e9d28a">INT</span>' : code(n[0])}<span class="sp">${n[1]}</span></div>`,
          )
          .join('') ||
        '<p class="dim">Seventy league matches, then four playoffs. The first headline is yours to write.</p>'
      }</div></div><div><h3>Latest results</h3><div class="list">${d.map(fxRow).join('') || '<p class="dim">Nothing played yet.</p>'}</div></div></div>`;
  }
}
const potT = (i) => {
  const d = P[i].pot - Math.max(P[i].pot0 || 0, 0);
  return d > 0 ? ` <em class="gd">+${d}</em>` : d < 0 ? ` <em class="bd">−${-d}</em>` : '';
};
const formW = (f) =>
  f > 0.55
    ? 'in great form'
    : f > 0.2
      ? 'in form'
      : f < -0.55
        ? 'badly out of form'
        : f < -0.2
          ? 'short of runs or rhythm'
          : 'steady';
const word = (l) =>
  l >= 88 ? 'Commanding' : l >= 78 ? 'Assured' : l >= 68 ? 'Capable' : l >= 56 ? 'Finding his feet' : 'Raw';
function office() {
  // the director's desk: job, cycle and record
  const M = S.mgr,
    n = nextMega(),
    yrs = [n - 3, n - 2, n - 1, n];
  return `${S.humans.length === 1 && !NET ? `<div class="row" style="margin-top:14px"><h3 style="margin:0;font-size:34px" class="sp">${esc(M.n || 'Director of cricket')}</h3></div><p class="dim">Reputation ${M.rep} of 100${M.titles ? `, ${M.titles} title${M.titles > 1 ? 's' : ''}` : ''}${M.log.length ? `, season ${M.log.length + 1} in the job` : ', first season in the job'}</p>` : ''}<div class="cyc">${yrs.map((y, k) => `<div class="${y === S.year ? 'now' : ''} ${k === 0 || k === 3 ? 'meg' : ''}"><b>${y}</b><span>${k === 0 || k === 3 ? 'Mega auction' : 'Mini auction'}</span></div>`).join('')}</div><p class="dim sm">Next mega auction: ${n}. You can keep three players, so start thinking about who.</p>`;
}
function leaders2(t) {
  const [c, v] = S.skip[t],
    l = ids(t)
      .filter((i) => P[i].ovr >= 70 || i === c || i === v)
      .sort(
        (a, b) =>
          (b === c) - (a === c) ||
          (b === v) - (a === v) ||
          P[b].ld * 0.7 + P[b].lp * 0.3 - P[a].ld * 0.7 - P[a].lp * 0.3,
      )
      .slice(0, 7);
  return `<h3>Captaincy</h3><p class="dim sm">A good captain lifts the side a little, bowls the right man more often and brings youngsters on. Leadership grows with matches in charge, and a deputy learns too.</p><div class="list">${l
    .map((i) => {
      const p = P[i],
        r = S.capr[i];
      return `<div style="flex-wrap:wrap">${face(p, t, 46)}<button class="pl sp" style="padding:0;text-align:left;min-width:120px" data-a="info" data-v="${i}"><b>${p.n}</b><br><span class="tag">${word(p.ld)}${r && r[0] ? `, led ${r[0]}, won ${r[1]}` : ''}</span></button><span class="ldb" aria-label="Leadership ${Math.floor(p.ld)}, could reach ${p.lp}"><i style="--w:${p.ld}%;--p:${p.lp}%"></i><span class="tag num">${Math.floor(p.ld)}, up to ${p.lp}</span></span><button data-a="cap" data-v="${i}" data-d="${t}" aria-pressed="${i === c}" ${i === c ? 'style="background:var(--straw);color:#10271d"' : ''}>${i === c ? 'Captain' : 'Make captain'}</button>${i === c ? '' : `<button class="ghost" data-a="vc" data-v="${i}" data-d="${t}" aria-pressed="${i === v}" ${i === v ? 'style="background:var(--chalk);color:#10271d"' : ''}>${i === v ? 'Deputy' : 'Make deputy'}</button>`}</div>`;
    })
    .join('')}</div>`;
}
function drawClub(e) {
  const s = S.sea;
  e.innerHTML =
    office() +
    S.humans
      .map((t) => {
        const g = goalOf(t),
          f = slots(t),
          up = ids(t)
            .map((i) => [i, P[i].ovr - (s.o0[i] || P[i].ovr)])
            .filter((x) => x[1] > 0)
            .sort((a, b) => b[1] - a[1]),
          yg = ids(t)
            .filter((i) => P[i].pot > P[i].ovr)
            .sort((a, b) => f.includes(b) - f.includes(a) || P[b].pot - P[a].pot);
        return `<div class="row" style="margin-top:14px">${code(t)}<h3 style="margin:0" class="sp">${TEAMS[t].city}</h3></div><p style="margin:8px 0">Owner’s target: <b>${g[0]}</b>. Trust ${S.trust[t] == null ? 60 : S.trust[t]} of 100.</p>${leaders2(t)}<div class="two"><div><h3>Training focus, ${f.length} of 3 used</h3><p class="dim sm">Change them whenever you like. A place frees up by itself when a player leaves or reaches his ceiling. Pick up to three. They grow faster, but only matches raise a ceiling: play them and a good run lifts it, leave them out and it slips.</p><div class="list">${yg.map((i) => `<div>${face(P[i], t, 44)}<button class="pl sp" style="padding:0;text-align:left" data-a="info" data-v="${i}"><b>${P[i].n}</b>${trend(i)}<br><span class="tag">${P[i].ovr}, could reach ${P[i].pot}${potT(i)}, age ${age(P[i])}</span><span class="nxt" aria-label="Progress to the next point"><i style="--w:${Math.round(Math.min(1, (S.dev[i] || [0, 0, 0, 0])[3]) * 100)}%"></i></span></button><button data-a="focus" data-v="${i}" data-d="${t}" aria-pressed="${f.includes(i)}" ${f.includes(i) ? 'style="background:var(--straw);color:#10271d"' : ''}>${f.includes(i) ? 'In focus' : 'Focus'}</button></div>`).join('') || '<p class="dim">No young players with room to grow.</p>'}</div></div><div><h3>Grown this season</h3><div class="list">${
          up
            .slice(0, 8)
            .map(
              ([i]) =>
                `<button class="pl" data-a="info" data-v="${i}">${face(P[i], t, 44)}<span class="sp"><b>${P[i].n}</b></span><b class="d" style="font-size:28px">${P[i].ovr}</b>${trend(i)}</button>`,
            )
            .join('') || '<p class="dim">Nobody yet. Give the kids a game.</p>'
        }</div></div></div>`;
      })
      .join('') +
    (S.hist.length ? `<h3>Record book</h3>${histHtml()}` : '') +
    '<button class="ghost" style="margin-top:28px;width:100%" data-a="restart">Restart career from 2027</button>';
}
const ordn = (n) =>
  n === 0 ? 'Champions' : n === -1 ? 'Runners-up' : n + ['th', 'st', 'nd', 'rd'][n > 3 ? 0 : n];
const histHtml = () =>
  `<table><tr><th>Year</th><th class="l">Champions</th><th>You</th><th>Most runs</th></tr>${S.hist
    .map(
      (h) =>
        `<tr><td>${h.y}</td><td class="l">${code(h.champ)}</td><td>${
          h.pos
            .filter((x, k) => !h.hs || !NET || h.hs[k] === NET.me)
            .map(ordn)
            .join(', ') || '–'
        }</td><td>${P[h.r[0]].sh}, ${h.r[1]}</td></tr>`,
    )
    .join('')}</table>`;
// how every one of ours has done, one row each
let repM = 'bat';
const grade = (i, q) => {
  const x = T(q.t).sq.find((z) => z[0] === i),
    c = x ? x[1] : 100,
    v = q.m ? q.pts / q.m : 0,
    n = v - (8 + Math.min(16, Math.sqrt(c) * 0.42));
  return q.m < 3 ? '–' : n > 13 ? 'A+' : n > 6 ? 'A' : n > 0 ? 'B' : n > -7 ? 'C' : 'D';
};
function squadReport(t) {
  const l = ids(t).map((i) => ({
      i,
      q: S.sea.st[i] || {
        t,
        m: 0,
        in: 0,
        r: 0,
        b: 0,
        o: 0,
        w: 0,
        bb: 0,
        br: 0,
        hs: 0,
        bw: 0,
        bR: 999,
        pts: 0,
        h: 0,
        c: 0,
        s: 0,
      },
    })),
    bat = repM === 'bat',
    R = l
      .filter((x) => (bat ? true : x.q.bb || P[x.i].bowl >= 60))
      .sort((a, b) =>
        bat
          ? b.q.r - a.q.r || b.q.m - a.q.m
          : b.q.w - a.q.w || a.q.br / (a.q.bb || 1) - b.q.br / (b.q.bb || 1),
      );
  return `<div class="seg" style="margin:8px 0;max-width:340px">${[
    ['bat', 'Batting'],
    ['ball', 'Bowling'],
  ]
    .map(
      ([k, n]) =>
        `<button data-a="rep" data-v="${k}" data-d="${t}" aria-pressed="${repM === k}">${n}</button>`,
    )
    .join(
      '',
    )}</div><table class="rep"><tr><th>Player</th><th>M</th>${bat ? '<th>Runs</th><th>Avg</th><th>SR</th><th>Best</th>' : '<th>Wkts</th><th>Econ</th><th>Avg</th><th>Best</th>'}<th>Grade</th></tr>${R.map(({ i, q }) => `<tr><td><button data-a="info" data-v="${i}"><b>${P[i].sh}</b>${trend(i)}</button></td><td>${q.m}</td>${bat ? `<td><b>${q.r}</b></td><td>${q.o ? (q.r / q.o).toFixed(0) : q.r ? '∞' : '–'}</td><td>${q.b ? ((q.r / q.b) * 100).toFixed(0) : '–'}</td><td>${q.in ? q.hs + (q.no ? '*' : '') : '–'}</td>` : `<td><b>${q.w}</b></td><td>${q.bb ? ((q.br / q.bb) * 6).toFixed(1) : '–'}</td><td>${q.w ? (q.br / q.w).toFixed(0) : '–'}</td><td>${q.bw ? q.bw + '/' + q.bR : '–'}</td>`}<td>${grade(i, q)}</td></tr>`).join('')}</table><p class="dim sm" style="margin-top:6px">Grades weigh what each man gave per match against what he cost. Tap a name for his full card.</p>`;
}
// the wider world: who is rising outside the league, so the next auction is no surprise
let scF = 'rise';
function drawScout(e) {
  const all = outside().filter((p) => S.wide[p.i] || p.pot >= 80),
    up = (p) => p.ovr - (S.wide[p.i] ? S.wide[p.i][6] : p.ovr),
    w = S.watch,
    F = {
      rise: [
        'Risers',
        all.filter((p) => p.os).sort((a, b) => up(b) - up(a) || b.pot - b.ovr - (a.pot - a.ovr)),
      ],
      best: ['Best now', all.filter((p) => p.os).sort((a, b) => b.ovr - a.ovr)],
      kids: ['Under 23', all.filter((p) => p.os && age(p) <= 22).sort((a, b) => b.pot - a.pot)],
      ind: ['Indians', all.filter((p) => !p.os).sort((a, b) => up(b) - up(a) || b.ovr - a.ovr)],
      w: ['Watching', w.map((i) => P[i]).filter(Boolean)],
    };
  e.innerHTML = `<h3>Scout’s desk</h3><p class="dim sm">Players outside the league keep playing and growing. Watch one and he is starred for you at the next auction.</p><div class="chips">${Object.entries(
    F,
  )
    .map(
      ([k, [n, l]]) =>
        `<button data-a="scf" data-v="${k}" aria-pressed="${k === scF}">${n}${k === 'w' ? ' ' + l.length : ''}</button>`,
    )
    .join('')}</div><div class="list">${
    F[scF][1]
      .slice(0, 30)
      .map((p) => {
        const i = p.i,
          d = up(p),
          o = S.teams.findIndex((t) => t.sq.some((x) => x[0] === i));
        return `<div>${face(p, o >= 0 ? o : -1, 46)}<button class="pl sp" style="padding:0;text-align:left" data-a="info" data-v="${i}"><b>${p.n}</b>${d ? ` <em class="${d > 0 ? 'gd' : 'bd'}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</em>` : ''}<br><span class="tag">${roleOf(p)}, ${p.c}, ${age(p)}${o >= 0 ? ', now at ' + TEAMS[o].city : (p.out || 0) > S.year ? ', free from ' + p.out : ''}${lineOf(i) ? '<br>' + lineOf(i).replace(/^.*?: /, '') : ''}</span></button><span style="text-align:right"><b class="d" style="font-size:27px">${p.ovr}</b><br><span class="tag">to ${p.pot}</span></span><button class="ghost" data-a="watch" data-v="${i}" aria-pressed="${w.includes(i)}" aria-label="Watch ${p.n}" style="width:46px;padding:0;display:grid;place-items:center">${icon(w.includes(i) ? 'star' : 'nostar')}</button></div>`;
      })
      .join('') || '<p class="dim">Nobody here yet. Tap a star on any player to follow him.</p>'
  }</div>`;
}
function drawXI(e) {
  const s = S.sea,
    t = S.xt != null && human(S.xt) ? S.xt : S.humans[0],
    x = side(t),
    bn = ids(t)
      .filter((i) => !x.includes(i))
      .sort((a, b) => P[b].ovr - P[a].ovr),
    os = x.filter((i) => P[i].os).length,
    [ix, iy] = E.plan(x, onField(t, x), (s.ip || {})[t]);
  const row = (i, k) =>
    `<div class="${selX === i ? 'sel' : ''}"><button class="fb" data-a="info" data-v="${i}" aria-label="${P[i].n}, full card">${face(P[i], t, 46)}</button><button class="pl sp" style="display:flex;gap:10px;align-items:center;text-align:left;padding:4px 0" data-a="xsel" data-v="${i}"><span class="ov">${P[i].ovr}</span><span class="sp"><b>${P[i].n}</b>${(S.skip[t] || [])[0] === i ? ' (c)' : (S.skip[t] || [])[1] === i ? ' (vc)' : ''}${trend(i)}<br><span class="tag" style="color:inherit;opacity:.75">${roleOf(P[i])}${P[i].os ? ', overseas' : ''}, ${s.inj[i] > 0 ? 'out for ' + s.inj[i] + ' more' : formW(s.form[i] || 0)}${i === ix ? ', extra batter' : i === iy ? ', extra bowler' : ''}</span></span></button>${k != null ? `<span class="mv"><button data-a="mv" data-v="${k}" data-d="-1" aria-label="Move up" ${k ? '' : 'disabled'}>↑</button><button data-a="mv" data-v="${k}" data-d="1" aria-label="Move down" ${k < 11 ? '' : 'disabled'}>↓</button></span>` : ''}</div>`;
  e.innerHTML = `${S.humans.length > 1 ? `<div class="seg" style="margin:8px 0">${S.humans.map((h) => `<button data-a="xteam" data-v="${h}" aria-pressed="${h === t}">${TEAMS[h].city}</button>`).join('')}</div>` : ''}<div class="row" style="margin:12px 0"><p class="sp dim sm">Batting order, twelve names, ${os} of 4 overseas. Eleven start and the twelfth is your impact player. Tap one player then another to swap them, or tap a face for the full card.</p><button data-a="best">Pick best side</button></div><div class="ipp"><h3>Impact player plan</h3><p class="sm">Bat first: <b>${P[ix].n}</b> starts, then <b>${P[iy].n}</b> comes on to bowl.<br>Bowl first: <b>${P[iy].n}</b> starts, then <b>${P[ix].n}</b> comes on to bat.</p>${[
    ['Extra batter', 0, ix, x.filter((i) => i !== iy && P[i].bv >= 55)],
    ['Extra bowler', 1, iy, x.filter((i) => i !== ix && P[i].bowl >= 50)],
  ]
    .map(
      ([n, k, c, l]) =>
        `<div class="sm dim" style="margin-top:8px">${n}</div><div class="chips">${l
          .filter((i) => P[i].role !== 'K' || x.filter((j) => P[j].role === 'K').length > 1)
          .sort((a, b) => (b === c) - (a === c))
          .map(
            (i) =>
              `<button data-a="ipplan" data-v="${i}" data-d="${k}" aria-pressed="${i === c}">${P[i].sh}<br><span class="num">${k ? P[i].bowl : Math.round(P[i].bv)}</span></button>`,
          )
          .join('')}</div>`,
    )
    .join(
      '',
    )}<p class="dim sm">You confirm the final team sheet after the toss, and can change the swap during the match.</p></div><div class="two"><div><h3>Playing twelve</h3><div class="list">${x.map(row).join('')}</div></div><div><h3>Bench</h3><div class="list">${bn.map((i) => row(i)).join('')}</div></div></div><h3>Season so far</h3><div id="rep${t}">${squadReport(t)}</div>`;
}
function xsel(i) {
  const t = S.xt != null && human(S.xt) ? S.xt : S.humans[0],
    x = side(t);
  if (selX == null || selX === i) {
    selX = selX === i ? null : i;
    return drawSpan();
  }
  const a = x.indexOf(selX),
    b = x.indexOf(i),
    j = selX;
  selX = null;
  if (a < 0 && b < 0) {
    selX = i;
    return drawSpan();
  }
  if (a >= 0 && b >= 0) [x[a], x[b]] = [x[b], x[a]];
  else {
    const inn = a < 0 ? j : i,
      k = a < 0 ? b : a;
    if (S.sea.inj[inn] > 0) {
      toast(P[inn].n + ' is injured');
      return drawSpan();
    }
    x[k] = inn;
    if (x.filter((q) => P[q].os).length > 4) {
      toast('Only four overseas players can play');
      return drawSpan();
    }
    if (x.filter((q) => P[q].bowl >= 50).length < 5) {
      toast('You need at least five bowlers');
      return drawSpan();
    }
  }
  S.sea.xi[t] = x;
  save();
  drawSpan();
}

const ipT = (c, i) => ((c.imp || []).some((u) => u[1] === i) ? ' <span class="ipt">impact</span>' : '');
// ---- scorecards
function cardHtml(f, c) {
  const cum = (n) => {
      let s = 0;
      return [0, ...n.ovs.map((o) => (s += o))];
    },
    mx = Math.max(...c.inn.map((n) => n.r), 60) * 1.08,
    W = 560,
    H = 190,
    X = (o) => 34 + (o / c.max) * (W - 90),
    Y = (r) => H - 24 - (r / mx) * (H - 40);
  const worm = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;display:block;margin:12px 0" role="img" aria-label="Runs by over">${[
    0, 50, 100, 150, 200, 250,
  ]
    .filter((r) => r < mx)
    .map(
      (r) =>
        `<path d="M34 ${Y(r)}H${W - 54}" stroke="#2b5a48"/><text x="28" y="${Y(r) + 5}" fill="#b3c7b9" font-size="14" text-anchor="end">${r}</text>`,
    )
    .join('')}${c.inn
    .map((n, k) => {
      const u = cum(n),
        col = k ? '#e9d28a' : '#f6f3e7',
        lx = X(u.length - 1) + 6,
        other = c.inn[1 - k],
        ly = Y(n.r) + (other && Math.abs(Y(other.r) - Y(n.r)) < 15 ? (n.r >= other.r ? -7 : 11) : 5);
      return `<path d="M${u.map((r, o) => X(o) + ' ' + Y(r)).join('L')}" fill="none" stroke="${col}" stroke-width="3" ${k ? '' : 'stroke-dasharray="7 4"'}/>${n.wov.map((w, o) => (w ? `<circle cx="${X(o + 1)}" cy="${Y(u[o + 1] || n.r)}" r="${4 + w}" fill="#e8403a"/>` : '')).join('')}<text x="${lx}" y="${ly}" fill="${col}" font-size="15" font-weight="700">${TEAMS[n.t].code}</text>`;
    })
    .join(
      '',
    )}<text x="34" y="${H - 4}" fill="#b3c7b9" font-size="14">0</text><text x="${X(c.max)}" y="${H - 4}" fill="#b3c7b9" font-size="14" text-anchor="end">${c.max} overs. Red dots are wickets.</text></svg>`;
  return `${c.max < 20 ? `<p class="dim sm">Rain cut this to ${c.max} overs a side.</p>` : ''}${c.pom != null ? `<p style="margin:8px 0">Player of the match: <b>${P[c.pom].n}</b></p>` : ''}${worm}${c.so ? `<p>Super over: ${c.so.map((x) => `${TEAMS[x[0]].code} ${x[1]}/${x[2]}`).join(', ')}</p>` : ''}${(c.imp || []).length ? `<div class="list">${c.imp.map(([t, a, b, k, bl]) => `<div>${code(t)}<span class="sp sm"><b>${P[a].n}</b> on for ${P[b].n}<br><span class="tag">Impact player, ${bl ? 'after ' + ovs(bl) + ' overs of' : 'start of'} the ${k === 1 ? 'first' : 'second'} innings</span></span></div>`).join('')}</div>` : ''}${c.inn.map((n) => `<div class="row" style="margin-top:20px">${code(n.t)}<b class="sp">${TEAMS[n.t].city}</b><b class="d num" style="font-size:32px">${sc(n)}</b><span class="dim sm">${ovs(n.b)} ov</span></div><table><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr>${n.bat.map(([i, r, b, x, y, h]) => `<tr><td><b style="font-weight:600">${P[i].n}</b>${ipT(c, i)}<br><span class="tag">${h || 'not out'}</span></td><td><b>${r}</b></td><td>${b}</td><td>${x}</td><td>${y}</td><td>${b ? ((r / b) * 100).toFixed(0) : '–'}</td></tr>`).join('')}</table><p class="dim sm" style="padding:6px 0">Extras ${n.ex}. Fall: ${n.fow.map((w) => `${w[0]}/${w[1]} (${ovs(w[2])})`).join(', ') || 'none'}</p><table><tr><th>Bowler</th><th>O</th><th>R</th><th>W</th><th>Dots</th><th>Econ</th></tr>${n.bo.map(([i, b, r, w, d]) => `<tr><td>${P[i].n}${ipT(c, i)}</td><td>${ovs(b)}</td><td>${r}</td><td><b>${w}</b></td><td>${d}</td><td>${b ? ((r / b) * 6).toFixed(1) : '–'}</td></tr>`).join('')}</table>`).join('')}`;
}
const openCard = (k) => {
  const f = S.sea.fx[k];
  sheet(
    `<div class="row"><h2 class="sp">${f.c.w < 0 ? 'No result' : TEAMS[f.c.w].city + ' ' + f.c.txt}</h2><button data-a="close">Close</button></div>${cardHtml(f, f.c)}`,
  );
};

// ---- live match
function goLive(f0, i, rival) {
  const f = f0 || S.sea.fx[nxt()],
    m = mk(f);
  if (m.done) {
    toast(m.res.txt);
    if (NET) {
      host() ? finish(i, m) : act({ t: 'res', i, m: slim(m) });
      return;
    }
    record(f, m);
    save();
    return draw();
  }
  L = NET ? { i, net: rival != null ? { t: rival, ctl: 2 } : null } : {};
  [f.h, f.a].forEach((t) => {
    if (ctlOf(t)) m.man[t] = 1;
  });
  Object.assign(L, { f, m, sp: 1, pause: true, it: {}, fd: {}, com: [], stage: 'toss' });
  S.screen = 'live';
  liveTab = 'com';
  if (L.net && m.tw === L.net.t && here(m.tw)) return hold('toss', false, true);
  if (L.net) sendLv();
  if (human(m.tw)) tossSheet();
  else toss();
}
function tossSheet() {
  const m = L.m,
    f = L.f;
  sheet(
    `<h2>${TEAMS[m.tw].city} win the toss</h2><p style="margin:10px 0">${TEAMS[f.h].ground}: ${m.pitch.slow ? 'a slow, dry pitch tonight, runs will be hard to get' : pitchWord(f)}. ${m.dew ? 'Dew is likely later, which helps the chase.' : 'It should stay dry tonight.'}${m.max < 20 ? ` Rain has cut it to ${m.max} overs a side.` : ''}</p><div class="acts" style="grid-template-columns:1fr 1fr"><button class="go" data-a="toss" data-v="bat">Bat first</button><button class="go" data-a="toss" data-v="bowl">Bowl first</button></div>`,
    1,
  );
}
function toss(ch) {
  const m = L.m;
  E.start(m, ch);
  closeSheet();
  L.com.unshift([
    '',
    '',
    `${TEAMS[m.tw].city} win the toss and ${m.choice === 'bat' ? 'bat' : 'bowl'} first.${m.max < 20 ? ` ${m.max} overs a side after rain.` : ''}`,
  ]);
  if (L.net) {
    if (ctl()) L.ts = { t: NET.me, xi: m.xi[NET.me].slice(), sub: m.sub[NET.me].slice(), sel: null };
    hold('sheet', !!ctl(), !!L.net.ctl);
    if (L && L.wait && L.wait.me) drawTeamSheet();
    return;
  }
  L.todo = ctl() ? [m.h, m.a].filter(human) : [];
  nextSheet();
}

// the team sheet goes in after the toss, as in the real thing: eleven names and five substitutes
function nextSheet() {
  const m = L.m,
    t = L.todo.shift();
  if (t == null) {
    L.ts = null;
    closeSheet();
    L.stage = 'play';
    drawLive();
    return newBall();
  }
  L.ts = { t, xi: m.xi[t].slice(), sub: m.sub[t].slice(), sel: null };
  drawTeamSheet();
}
function drawTeamSheet() {
  const m = L.m,
    { t, xi, sub, sel } = L.ts,
    o = t === m.h ? m.a : m.h,
    first = m.first === t,
    rest = fit(t)
      .filter((i) => !xi.includes(i) && !sub.includes(i))
      .sort((a, b) => P[b].ovr - P[a].ovr),
    os = xi.filter((i) => P[i].os).length,
    y = $('#sheet>div'),
    top = y && !$('#sheet').hidden ? y.scrollTop : 0;
  const row = (i, k) =>
    `<button class="tsr" data-a="tsel" data-v="${i}" aria-pressed="${sel === i}"><span class="dim num">${k != null ? k + 1 : ''}</span><b class="sp">${P[i].n}${P[i].os ? '*' : ''}${m.cap[t] === i ? ' (c)' : ''}</b><span class="tag">${roleOf(P[i])}</span><b class="num">${P[i].ovr}</b></button>`;
  sheet(
    `<h2>${TEAMS[t].city} team sheet</h2><p style="margin:8px 0">You ${first ? 'bat' : 'bowl'} first at ${TEAMS[L.f.h].ground}. ${sub.length ? `<b>${P[sub[0]].n}</b> is held back as your likely impact player.` : ''}</p><p class="dim sm">Tap two names to swap them. The eleven are in batting order. * is overseas.</p><h3>Playing eleven</h3>${xi.map(row).join('')}<h3>Five substitutes</h3><p class="dim sm">${os > 3 ? 'You start four overseas players, so only an Indian can come on.' : 'You start ' + os + ' overseas, so any of these can come on.'}</p>${sub.map((i) => row(i)).join('')}${rest.length ? `<h3>Not in the squad today</h3>${rest.map((i) => row(i)).join('')}` : ''}<p class="dim sm" style="margin-top:14px">${TEAMS[o].city} substitutes: ${m.sub[o].map((i) => P[i].sh + (P[i].os ? '*' : '')).join(', ')}.</p><div class="stick"><button class="go" data-a="tsok">Hand in the team sheet</button></div>`,
    1,
  );
  $('#sheet>div').scrollTop = top;
}
function tsel(i) {
  const q = L.ts;
  if (q.sel == null || q.sel === i) {
    q.sel = q.sel === i ? null : i;
    return drawTeamSheet();
  }
  const a = q.sel,
    put = (l, x, y) => l.map((j) => (j === x ? y : j === y ? x : j));
  q.sel = null;
  q.xi = put(q.xi, a, i);
  q.sub = put(q.sub, a, i);
  drawTeamSheet();
}
function tsok() {
  const q = L.ts,
    x = q.xi.map((i) => P[i]);
  if (x.filter((p) => p.os).length > 4) return toast('Only four overseas players can start');
  if (!x.some((p) => p.role === 'K')) return toast('You need a wicketkeeper in the eleven');
  if (x.filter((p) => p.bowl >= 50).length < 4) return toast('Pick at least four bowlers in the eleven');
  E.setSide(L.m, q.t, q.xi, q.sub);
  if (L.net) return mineDone();
  nextSheet();
}

// ---- who is in charge: 2 stop every over, 1 stop for wickets, 0 the computer plays
const ctl = () => (S.ctl == null ? 2 : S.ctl);
const optsIn = (n) => [...n.fresh.slice(0, 1), ...n.order.slice(n.nx)];
const mustPick = (e) => {
  const n = L.m.inn[L.m.inn.length - 1];
  return !!(e.t === 'W' && !e.ei && e.in != null && ctlOf(n.t) && optsIn(n).length > 1);
};
function setCtl(v) {
  S.ctl = v;
  save();
  [L.m.h, L.m.a].forEach((t) => (L.m.man[t] = human(t) && v ? 1 : 0));
  if (!v) L.ask = null;
  if (L.net && L.stop && L.wait) return L.wait.me ? mineTimed() : upLive();
  if (L.stop) {
    L.stop = null;
    L.q = [];
    return nextStop();
  }
  upLive();
}
function stops(e, quick) {
  // anything to decide after this ball?
  const n = atNow(),
    q = [];
  if (L.ask != null && E.open(L.m, L.ask)) q.push('imp');
  if (L.net && L.askR && E.open(L.m, L.net.t)) q.push('impR');
  if (mustPick(e)) q.push('bat');
  if (e.eo && !e.ei && (ctlOf(n.t) === 2 || ctlOf(n.o) === 2)) q.push('over');
  if (!q.length) return false;
  L.q = q;
  L.pause = true;
  drawLd();
  liveT = setTimeout(nextStop, quick ? 60 : e.t === 'W' ? 1000 : 500);
  return true;
}
function newBall() {
  const n = atNow();
  if (ctlOf(n.o) === 2 && n.max > 1) {
    L.q = ['over'];
    L.pause = true;
    return nextStop();
  }
  L.pause = false;
  upLive();
  beat();
}
function nextStop() {
  clearTimeout(liveT);
  if (!L) return;
  const m = L.m,
    n = atNow(),
    k = (L.q || []).shift();
  L.stop = null;
  if (!k) {
    L.q = null;
    closeSheet();
    if (L.fast) return skipOver();
    L.pause = false;
    upLive();
    liveT = setTimeout(beat, 350);
    return;
  }
  if (k === 'impR') {
    L.askR = false;
    return hold('impR', false, true);
  }
  if (k === 'imp') {
    const t = L.ask;
    L.ask = null;
    return t != null && E.open(m, t) ? openImp(t) : nextStop();
  }
  if (k === 'bat') {
    const o = optsIn(n);
    if (o.length < 2) return nextStop();
    L.stop = { k, rec: coachBat(m, n, o) };
    L.stop.pick = n.want != null ? n.fresh[0] : L.stop.rec;
  } else {
    // the captain has run out of proper bowlers: start from the best man still allowed
    if (ctlOf(n.o) === 2 && !E.legal(m, n).includes(n.cb)) n.cb = bowlers(m, n)[0];
    L.stop = { k, rec: n.cb };
  }
  if (L.net) {
    const q = L.stop,
      a = (t) => (k === 'bat' ? t === n.t && ctlOf(t) > 0 : ctlOf(t) === 2);
    upLive();
    $('#sheet').hidden = true;
    hold(k, a(NET.me), a(L.net.t), { rec: q.rec, pick: q.pick });
    if (L && L.wait && L.wait.me) drawStop();
    return;
  }
  upLive();
  $('#sheet').hidden = true;
  drawStop();
}
// next man in: ability, the bowlers he will meet, and what the overs left call for
function coachBat(m, n, o) {
  const w = [n.cb, ...E.likely(m, n, 2)],
    ph = E.phase(n);
  let b = o[0],
    bs = -1e9;
  o.forEach((i, k) => {
    const p = P[i],
      v =
        p.bv +
        (ph === 2 ? p.hit * 0.35 : 0) +
        (S.sea.form[i] || 0) * 4 -
        (w.reduce((s, j) => s + E.edge(i, j, ph, m.deck, m.h2h), 0) / w.length) * 0.8 -
        k * 2.2;
    if (v > bs) {
      bs = v;
      b = i;
    }
  });
  return b;
}
const sur = (i) => P[i].sh.replace(/^\S (?=.)/, '');
const met = (b, w) => {
  const d = E.duel(S.h2h, b, w);
  return d && d.n >= 6 ? `${d.r} off ${d.n}, out ${d.o}` : '';
};
const word1 = (x) => {
  const h = hint(x);
  return h.replace(' match-up', '').replace('>strong<', '>very good<');
};
function stopRow(i, k, on, l1, l2, tag) {
  return `<button class="tsr" data-a="${k}" data-v="${i}" aria-pressed="${on}">${face(P[i], k === 'sbat' ? atNow().t : atNow().o, 44)}<span class="sp"><b>${P[i].n}</b>${tag ? ` <span class="ipt">${tag}</span>` : ''}<br><span class="tag">${l1}</span>${l2 ? `<br><span class="tag">${l2}</span>` : ''}</span><b class="num">${k === 'sbowl' ? P[i].bowl : P[i].ovr}</b></button>`;
}
// who a person may pick for the next over: the proper bowlers, then part-timers until there are seven
function bowlers(m, n) {
  const l = E.legal(m, n).sort((a, b) => P[b].bowl - P[a].bowl),
    k = l.filter((i) => P[i].bowl >= 30).length;
  return l.slice(0, Math.max(k, 7));
}
function noBowl(m, n, last) {
  const ok = E.legal(m, n),
    q = Math.ceil(n.max / 5) * 6,
    l = m.xi[n.o]
      .filter((i) => !ok.includes(i))
      .map(
        (i) =>
          `${P[i].sh} (${(n.bo[i] || { b: 0 }).b >= q ? 'out of overs' : i === n.lb ? last : 'keeping wicket'})`,
      );
  return l.length ? `<p class="dim sm" style="margin-top:8px">Cannot bowl: ${l.join(', ')}.</p>` : '';
}
const seg3 = (a, o, c) =>
  `<div class="seg" style="margin-top:6px">${o.map(([v, x]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === c}">${x}</button>`).join('')}</div>`;
function drawStop() {
  const m = L.m,
    n = atNow(),
    q = L.stop,
    ph = E.phase(n),
    y = $('#sheet>div'),
    top = y && !$('#sheet').hidden ? y.scrollTop : 0,
    left = n.max * 6 - n.b,
    fig = (i) => {
      const b = n.bo[i];
      return b && b.b ? `${b.w}/${b.r} in ${ovs(b.b)}` : 'yet to bowl';
    },
    Q = Math.ceil(n.max / 5) * 6,
    ql = (i) => Math.floor((Q - (n.bo[i] || { b: 0 }).b) / 6);
  const state = `${TEAMS[n.t].code} ${n.r}/${n.w} after ${ovs(n.b)}. ${n.tgt ? `Need ${n.tgt - n.r} off ${left}.` : `Run rate ${n.b ? ((n.r / n.b) * 6).toFixed(1) : '0.0'}.`}`;
  const imp = [n.t, n.o]
    .filter((t) => human(t) && E.open(m, t))
    .map(
      (t) =>
        `<button class="ipb" data-a="ip" data-v="${t}"><b>${S.humans.length > 1 ? TEAMS[t].city + ' impact' : 'Impact'} player</b><span>Swap one man in, once</span></button>`,
    )
    .join('');
  let h = '';
  if (q.k === 'bat') {
    const o = optsIn(n),
      end = !E.mid(n),
      now = n.cb,
      nx = E.likely(m, n, 3),
      pt = n.order[n.fresh[0] === n.order[n.s] ? n.ns : n.s],
      pb = n.bat[pt],
      f = n.fow[n.fow.length - 1];
    h = `<h2>Who goes in?</h2><p style="margin:8px 0">${P[f[3]].n} is out for ${n.bat[f[3]].r}. ${state}${pb ? ` ${P[pt].n} is ${pb.r} off ${pb.b} at the other end.` : ''}</p>
    <div class="cominup"><div><span class="tag">${end ? 'Next over' : `Now, ${6 - (n.b % 6)} ball${n.b % 6 === 5 ? '' : 's'} left`}</span><b>${P[now].sh}</b><span class="tag">${BT[P[now].bt] || ''}, ${fig(now)}</span></div>${nx.map((i) => `<div><span class="tag">Still to come</span><b>${P[i].sh}</b><span class="tag">${BT[P[i].bt] || ''}, ${ql(i)} left</span></div>`).join('')}</div><p class="dim sm" style="margin-bottom:6px">Match-ups are from your side, so good means good for you.</p>
    ${o.map((i) => stopRow(i, 'sbat', i === q.pick, `${P[i].lh ? 'Left' : 'Right'}-hander, bat ${P[i].bat}, power ${P[i].hit}, ${formW(S.sea.form[i] || 0)}`, [now, ...nx.slice(0, 2)].map((w) => `${sur(w)}: ${word1(-E.edge(i, w, ph, m.deck, m.h2h))}`).join(', ') + (met(i, now) ? `. Has ${met(i, now)} v ${sur(now)}` : ''), i === q.rec ? 'coach' : '')).join('')}
    ${imp}<div class="stick"><button class="go" data-a="sgo">Send in ${P[q.pick].sh}</button><button class="ghost" data-a="sctl" data-v="0">Let the computer play</button></div>`;
  } else {
    const st = E.fresh(n),
      k = n.ovs.length - 2,
      ov = st ? 0 : n.ovs[k],
      wk = st ? 0 : n.wov[k],
      at = [n.order[n.s], n.order[n.ns]],
      mu = (w) => at.map((b) => `${sur(b)}: ${word1(E.edge(b, w, ph, m.deck, m.h2h))}`).join(', ');
    h = `<h2>${st ? 'Who takes the new ball?' : `Over ${n.b / 6}: ${ov} run${ov === 1 ? '' : 's'}${wk ? `, ${wk} wicket${wk > 1 ? 's' : ''}` : ''}`}</h2><p style="margin:8px 0">${st ? `${TEAMS[n.t].city} open with ${P[at[0]].n} and ${P[at[1]].n}.` : `${state} ${at.map((i) => `${P[i].sh} ${n.bat[i].r} (${n.bat[i].b})`).join(', ')}.`}${n.tgt || !st ? ` ${TEAMS[n.t].city} win chance ${Math.round((n.t === m.inn[0].t ? E.winp(m) : 1 - E.winp(m)) * 100)}%.` : ''}</p>`;
    if (human(n.t))
      h += `<h3>Bowling next</h3><div class="tsr" style="border:0">${face(P[n.cb], n.o, 44)}<span class="sp"><b>${P[n.cb].n}</b><br><span class="tag">${BT[P[n.cb].bt] || ''}, ${fig(n.cb)}</span><br><span class="tag">${at.map((b) => `${P[b].sh}: ${word1(-E.edge(b, n.cb, ph, m.deck, m.h2h))}`).join(', ')}</span></span><b class="num">${P[n.cb].ovr}</b></div><div class="sm dim">Your batting plan</div>${seg3(
        'sit',
        [
          [-1, 'Hold'],
          [0, 'Normal'],
          [1, 'Go hard'],
        ],
        L.it[n.t] || 0,
      )}`;
    if (human(n.o)) {
      const c = bowlers(m, n).sort((a, b) => (b === q.rec) - (a === q.rec) || P[b].bowl - P[a].bowl);
      h += `<h3>${st ? 'Pick your bowler' : 'Who bowls next?'}</h3><p class="dim sm">Match-ups are from your side, so good means good for you.</p>${c.map((i) => stopRow(i, 'sbowl', i === n.cb, `${P[i].bowl < 30 ? 'part-timer, a gamble' : BT[P[i].bt] || ''}, ${fig(i)}, ${ql(i)} left`, mu(i), i === q.rec ? 'captain' : '')).join('')}${noBowl(m, n, 'bowled the last over')}<div class="sm dim" style="margin-top:12px">Your field</div>${seg3(
        'sfd',
        [
          [-1, 'Save runs'],
          [0, 'Balanced'],
          [1, 'Attack'],
        ],
        L.fd[n.o] || 0,
      )}`;
    }
    h += `${imp}<div class="stick"><button class="go" data-a="sgo">${st ? 'Start the innings' : 'Play the next over'}</button><div class="acts" style="grid-template-columns:1fr 1fr">${L.net || L.mir ? '' : '<button class="ghost" data-a="sfast">Skip this over</button>'}<button class="ghost" data-a="sctl" data-v="0">Let computer play</button></div></div>`;
  }
  sheet(h, 1);
  $('#sheet>div').scrollTop = top;
}
function stopGo(fast) {
  const q = L.stop,
    n = atNow();
  if (q.k === 'bat' && q.pick != null) {
    E.sendIn(L.m, q.pick);
    L.com.unshift(['', '', `${P[n.fresh[0]].n} walks in`]);
  }
  if (q.k === 'over' && human(n.o)) L.com.unshift(['', '', `${P[n.cb].n} has the ball`]);
  if (L.net) return mineDone();
  if (fast) L.fast = true;
  nextStop();
}

// ---- making the change
const atNow = () => L.m.inn[L.m.inn.length - 1];
const subLine = (u) => `<b class="ipl">Impact player: ${P[u.in].n} comes on for ${P[u.out].n}.</b>`;
function askImp(t) {
  // open now if the game has stopped, otherwise at the next over or wicket
  if (L.m.used[t] || L.m.done) return;
  if (!L.fly && E.open(L.m, t)) return openImp(t);
  L.ask = L.ask === t ? null : t;
  if (L.ask != null && L.pause && !L.fly) {
    L.pause = false;
    beat();
  }
  upLive();
}
function openImp(t) {
  const m = L.m,
    a = E.advise(m, t),
    n = atNow();
  clearTimeout(liveT);
  if (!L.atBreak && !L.stop && !L.q) {
    L.was = L.pause;
    L.pause = true;
  }
  const c = E.mayCome(m, t),
    bat = n.t === t,
    i = a ? a.in : [...c].sort((x, y) => (bat ? P[y].bv - P[x].bv : P[y].bowl - P[x].bowl))[0];
  L.ip = { t, in: i, out: a ? a.out : null, now: a ? a.now : false };
  upLive();
  drawImp();
}
function drawImp() {
  const m = L.m,
    q = L.ip,
    t = q.t,
    n = atNow(),
    bat = n.t === t,
    go = E.mayGo(m, t),
    come = E.mayCome(m, t),
    y = $('#sheet>div'),
    top = y && !$('#sheet').hidden ? y.scrollTop : 0,
    ph = E.phase(n),
    prev = m.inn.find((z) => z !== n);
  const did = (i) => {
    const l = [];
    m.inn.forEach((z) => {
      const b = z.bat[i],
        w = z.bo[i];
      if (b && !(z === n && z.fresh.includes(i))) l.push(`${b.r}${b.how ? '' : '*'} off ${b.b}`);
      if (w && w.b) l.push(`${w.w}/${w.r} in ${ovs(w.b)}`);
    });
    return l.join(', ') || (bat ? 'yet to bat' : 'has not bowled');
  };
  const fitw = (i) => {
    if (bat)
      return `batting ${Math.round(P[i].bv)}, ${hint(-E.edge(i, n.cb, ph, m.deck, m.h2h))} v ${P[n.cb].sh}`;
    const at = [n.order[n.s], n.order[n.ns]].filter((j) => n.bat[j] && !n.bat[j].how);
    return P[i].bowl >= 30
      ? `bowling ${P[i].bowl}, ${hint(at.reduce((s, j) => s + E.edge(j, i, ph, m.deck, m.h2h), 0) / (at.length || 1))} now`
      : 'does not bowl';
  };
  const row = (i, k, ok, tx) =>
    `<button class="tsr" data-a="${k}" data-v="${i}" aria-pressed="${q[k === 'ipin' ? 'in' : 'out'] === i}" ${ok ? '' : 'disabled'}>${face(P[i], t, 40)}<span class="sp"><b>${P[i].n}${P[i].os ? '*' : ''}</b><br><span class="tag">${tx}</span></span><b class="num">${P[i].ovr}</b></button>`;
  const start = E.fresh(n),
    wk = bat && !start && n.fresh.length,
    opt =
      q.in != null &&
      (bat
        ? [
            [true, start ? 'Open the batting' : wk ? 'Send him in now' : 'Bat next'],
            [false, 'Usual place'],
          ]
        : !E.mid(n) && P[q.in].bowl >= 50
          ? [
              [true, 'Bowl this over'],
              [false, 'Captain decides'],
            ]
          : null);
  sheet(
    `<h2>Impact player</h2><p style="margin:8px 0">One change per match. The man who goes off cannot come back${bat ? ', and only eleven can bat' : ', and the new man can bowl his full four overs'}.${!bat && E.mid(n) ? ' He cannot bowl until this over ends.' : ''}</p><h3>Coming on</h3>${m.sub[t].map((i) => row(i, 'ipin', come.includes(i), come.includes(i) ? fitw(i) : 'overseas, and you started with four')).join('')}<h3>Going off</h3>${m.xi[t].map((i) => row(i, 'ipout', go.includes(i), go.includes(i) ? did(i) : bat ? 'at the crease' : 'in the middle of his over')).join('')}${opt ? `<div class="seg" style="margin-top:14px">${opt.map(([v, x]) => `<button data-a="ipnow" data-v="${v ? 1 : ''}" aria-pressed="${v === q.now}">${x}</button>`).join('')}</div>` : ''}<div class="stick"><button class="go" data-a="ipgo" ${q.in == null || q.out == null ? 'disabled' : ''}>${q.in != null && q.out != null ? `${P[q.in].sh} on for ${P[q.out].sh}` : 'Pick who goes off'}</button><button class="ghost" data-a="ipno">Not yet</button></div>`,
    1,
  );
  $('#sheet>div').scrollTop = top;
}
function endImp() {
  L.ip = null;
  closeSheet();
  if (L.net) sendLv();
  if (L.atBreak) return pauseBreak();
  if (L.stop) return drawStop();
  if (L.q) return nextStop();
  L.pause = L.was;
  upLive();
  if (!L.pause) liveT = setTimeout(beat, 500);
}
function ipgo() {
  const q = L.ip,
    m = L.m,
    x = m.xi[q.t].filter((i) => i !== q.out);
  if (
    P[q.out].role === 'K' &&
    P[q.in].role !== 'K' &&
    !x.some((i) => P[i].role === 'K') &&
    !(atNow().t === q.t && m.inn.length === 2)
  )
    return toast('That would leave you without a wicketkeeper');
  const nn = atNow(),
    u = E.bring(m, q.t, q.in, q.out, q.now);
  if (!u) return toast('That change is not allowed now');
  if (nn.t === q.t && q.now && L.q) L.q = L.q.filter((k) => k !== 'bat');
  if (L.stop && L.stop.k === 'bat') {
    if (q.now) L.stop = null;
    else L.stop.pick = nn.fresh[0];
  }
  L.com.unshift(['', '', subLine(u)]);
  snd.mine();
  if (!L.atBreak && !L.stop) toast(`${P[u.in].n} is on`);
  endImp();
}
// where the nine fielders stand: [angle, distance], 100 or more is outside the circle. Drawing only, the engine never reads it
const FLD = {
  pp: {
    '-1': [[215, 118], [2, 120], [180, 64], [152, 64], [130, 64], [108, 62], [66, 62], [28, 64], [-38, 58]],
    0: [[215, 118], [2, 120], [253, 38], [180, 64], [148, 64], [110, 62], [66, 62], [28, 64], [-38, 58]],
    1: [[2, 120], [253, 38], [241, 39], [218, 40], [180, 58], [146, 60], [112, 58], [66, 58], [28, 58]],
  },
  late: {
    '-1': [[154, 124], [112, 124], [66, 124], [28, 122], [-10, 122], [218, 60], [180, 64], [134, 64], [-38, 58]],
    0: [[156, 124], [110, 124], [30, 122], [-10, 122], [218, 60], [180, 64], [138, 64], [68, 62], [-38, 58]],
    1: [[152, 124], [28, 122], [253, 38], [180, 60], [146, 62], [112, 60], [66, 60], [0, 60], [-38, 58]],
  },
};
// lh: a left-handed batter sees everything the other way round
const XY = (a, r, lh) => [
  160 + Math.cos((a * Math.PI) / 180) * r * 1.1 * (lh ? -1 : 1),
  112 + Math.sin((a * Math.PI) / 180) * r * 0.82,
];
const KEEP = 9, // places in the list of eleven circles, after the nine fielders
  BOWL = 10;
function drawField() {
  const g = $('#fds'),
    n = atNow();
  if (!g) return;
  // while a ball is on its way the field stays as it was when it was bowled
  if (!L.fly || !L.fv)
    L.fv = {
      bo: n.o,
      bt: n.t,
      lh: (P[n.order[n.s]] || {}).lh,
      pp: n.max >= 5 && Math.floor(n.b / 6) < n.max * 0.3,
    };
  const v = L.fv,
    sets = FLD[v.pp ? 'pp' : 'late'],
    set = sets[ctlOf(v.bo) || L.mir ? L.fd[v.bo] || 0 : 0] || sets[0],
    out = set.filter((x) => x[1] >= 100).length,
    css = ([x, y]) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  v.at = [...set.map(([a, r]) => XY(a, r, v.lh)), [160, 80], [152, 170]];
  if (!g.childElementCount) g.innerHTML = '<circle r="4.6"/>'.repeat(13);
  [...v.at, [v.lh ? 165 : 155, 103], [166, 141]].forEach((p, i) => {
    const c = g.children[i],
      T = TEAMS[i < 11 ? v.bo : v.bt];
    c.setAttribute('fill', T.kit);
    c.setAttribute('stroke', i < 11 ? T.trim : '#fff');
    c.setAttribute('stroke-width', i < 11 ? 2 : 1.5);
    if (L.fly && L.run && L.run.k === L.tok && L.run.i === i) return; // he is after the ball
    c.style.transition = L.sp === 5 ? 'none' : 'transform 0.45s ease-out';
    c.style.transform = css(p);
  });
  $('#fldn').textContent = `${v.pp ? 'Powerplay: ' : ''}${out} outside the circle, limit ${v.pp ? 2 : 5}`;
}
// who goes after this ball: a place in the list of eleven, or null
function chaser(e, x, y) {
  const v = L.fv;
  if (!v || !v.at || e.br === 6) return null;
  if (e.t === 'wd') return KEEP;
  if (e.t === 'W') {
    if (e.wt !== 'c' && e.wt !== 'ro') return null;
    if (e.wt === 'c' && e.f != null) {
      if (e.f === e.bowl) return BOWL;
      if (e.f === E.keeper(L.m, v.bo)) return KEEP;
    }
  }
  const far = ([a, b]) => Math.hypot(a - x, b - y);
  let k = null;
  v.at.forEach((p, i) => {
    if (e.wt === 'c' && (i === KEEP || i === BOWL)) return;
    if (k == null || far(p) < far(v.at[k])) k = i;
  });
  return k;
}
function drawLive() {
  document.body.dataset.s = 'live';
  $('#app').innerHTML =
    `<div class="live"><div class="sb" id="sb"></div><div class="wp" id="wp" role="img" aria-label="Win chance"></div><div class="fieldw"><svg viewBox="0 0 320 236" id="fsvg"><rect width="320" height="236" fill="#0f3527"/><ellipse cx="160" cy="118" rx="154" ry="112" fill="#1f6348"/><clipPath id="ovl"><ellipse cx="160" cy="118" rx="150" ry="108"/></clipPath><path clip-path="url(#ovl)" d="M0 48H320M0 88H320M0 128H320M0 168H320M0 208H320" stroke="#276f52" stroke-width="18"/><ellipse cx="160" cy="118" rx="150" ry="108" fill="none" stroke="#f6f3e7" stroke-width="2.4"/><ellipse cx="160" cy="118" rx="82" ry="62" fill="none" stroke="#f6f3e7" stroke-width="1" stroke-dasharray="4 5" opacity=".55"/><rect x="151" y="92" width="18" height="60" fill="#d9bf86"/><path d="M149 101h22M149 143h22" stroke="#fff" stroke-width="1.5"/><path d="M157 96v5M160 96v5M163 96v5M157 144v5M160 144v5M163 144v5" stroke="#3a2415" stroke-width="1.6"/><g id="wag"></g><g id="fds"></g><circle id="bl" r="4" fill="#e8403a" cx="160" cy="150"/></svg><div id="fl"></div><button class="icon lmute" data-a="mute" aria-label="Sound" aria-pressed="${!mute}">${icon(mute ? 'mute' : 'snd')}</button></div>
  <div class="wrap lside"><p class="dim sm" id="fldn" style="padding-top:8px"></p><div id="tac"></div><div class="crease" id="cr"></div><div class="balls" id="bs"></div><div class="tabs">${[
    ['com', 'Commentary'],
    ['card', 'Scorecard'],
  ]
    .map(([k, n]) => `<button data-a="ltab" data-v="${k}" aria-selected="${liveTab === k}">${n}</button>`)
    .join('')}</div><div id="lp"></div></div>
  <div class="dock"><div class="acts" id="ld"></div></div></div>`;
  upLive();
}
function upLive() {
  const m = L.m,
    n = m.inn[m.inn.length - 1],
    bt = n.t,
    bo = n.o,
    left = n.max * 6 - n.b,
    k = m.inn.length;
  if (!$('#sb')) return;
  $('#sb').style.cssText = tv(bt);
  $('#sb').innerHTML =
    `<div class="wrap"><div class="sc num">${TEAMS[bt].code} ${n.r}/${n.w}<small> ${ovs(n.b)} ov</small></div><div class="sp"></div><div style="text-align:right" class="sm"><b>${k > 2 ? 'Super over, ' : ''}${n.tgt ? `Need ${Math.max(0, n.tgt - n.r)} off ${left}` : 'Run rate ' + (n.b ? ((n.r / n.b) * 6).toFixed(1) : '0.0')}</b><br>${n.tgt ? `Target ${n.tgt}` : 'vs ' + TEAMS[bo].city}</div></div>`;
  const a = m.inn[0].t,
    w = E.winp(m),
    b = a === m.h ? m.a : m.h,
    pc = Math.round(w * 100);
  $('#wp').innerHTML =
    `<span style="${tv(a)};width:${E.cl(pc, 12, 88)}%">${TEAMS[a].code} ${pc}%</span><span style="${tv(b)};flex:1">${TEAMS[b].code} ${100 - pc}%</span>`;
  drawField();
  const s = n.order[n.s];
  $('#wag').innerHTML = n.wheel
    .filter((q) => q[0] === s)
    .slice(-40)
    .map(([, z, r]) => {
      const [x, y] = XY(z, r >= 6 ? 134 : r === 4 ? 126 : r * 32 + 20, P[s].lh);
      return `<path d="M160 103L${x} ${y}" stroke="${r >= 6 ? '#e9d28a' : r === 4 ? '#fff' : '#fff6'}" stroke-width="${r >= 4 ? 1.6 : 1}"/>`;
    })
    .join('');
  const bl = (i) => {
      const q = n.bat[i];
      return q
        ? `<div class="${i === s ? 'on' : ''}">${face(P[i], n.t, 38)}<b>${P[i].sh}</b><span class="num">${q.r} (${q.b})</span></div>`
        : '';
    },
    cb = n.bo[n.cb] || { b: 0, r: 0, w: 0 };
  $('#cr').innerHTML =
    bl(n.order[Math.min(n.s, n.ns)]) +
    `<div>${face(P[n.cb], n.o, 38)}<b>${P[n.cb].sh}</b><span class="num">${cb.w}/${cb.r} (${ovs(cb.b)})</span></div>` +
    bl(n.order[Math.max(n.s, n.ns)]) +
    `<div class="dim"><span>Partnership</span><span class="num">${n.pr} (${n.pb})</span></div>`;
  $('#bs').innerHTML =
    '<span class="dim sm">This over</span>' +
    n.this
      .map(
        (t) =>
          `<i class="${t === 'W' ? 'W' : t === '4' ? 'b4' : t === '6' ? 'b6' : ''}">${t === '0' ? '·' : t}</i>`,
      )
      .join('');
  drawTac();
  drawLd();
  if (liveTab === 'com')
    $('#lp').innerHTML = `<div class="com">${L.com
      .slice(0, 40)
      .map((c) => `<div><span class="dim num">${c[0]}</span><span class="${c[1]}">${c[2]}</span></div>`)
      .join('')}</div>`;
  else if (liveTab === 'card' && (n.b % 6 === 0 || !$('#lp').dataset.c)) {
    $('#lp').innerHTML = cardHtml(L.f, liveCard(m));
  }
  $('#lp').dataset.c = liveTab === 'card' ? 1 : '';
}
const liveCard = (m) => {
  const r = m.res;
  m.res = r || { w: -1, txt: '', pom: null };
  const c = E.card(m);
  m.res = r;
  return c;
};
const hint = (x) =>
  x > 6
    ? '<em class="gd">strong match-up</em>'
    : x > 2.5
      ? '<em class="gd">good match-up</em>'
      : x < -6
        ? '<em class="bd">bad match-up</em>'
        : x < -2.5
          ? '<em class="bd">risky</em>'
          : 'even';
function drawTac() {
  const m = L.m,
    n = m.inn[m.inn.length - 1],
    seg = (t, o, cur, a) =>
      `<div style="padding-top:10px"><div class="sm dim">${t}</div><div class="seg">${o.map(([v, x]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${x}</button>`).join('')}</div></div>`;
  let h = '';
  if (human(n.t)) {
    h += seg(
      TEAMS[n.t].city + ' batting plan',
      [
        [-1, 'Hold'],
        [0, 'Normal'],
        [1, 'Go hard'],
      ],
      L.it[n.t] || 0,
      'it',
    );
    const up = n.order.slice(n.nx);
    if (0)
      h += `<div style="padding-top:10px"><div class="sm dim">Next batter in</div><div class="chips">${up
        .slice(0, 6)
        .map((i, k) => {
          const x = E.edge(i, n.cb, E.phase(n), m.deck, m.h2h);
          return `<button data-a="nx" data-v="${i}" aria-pressed="${n.want != null ? n.want === i : k === 0}">${P[i].sh}<br><span>${hint(-x)}</span></button>`;
        })
        .join('')}</div></div>`;
  }
  if (human(n.o)) {
    h += seg(
      TEAMS[n.o].city + ' field',
      [
        [-1, 'Save runs'],
        [0, 'Balanced'],
        [1, 'Attack'],
      ],
      L.fd[n.o] || 0,
      'fd',
    );
    const q = Math.ceil(n.max / 5) * 6,
      nn = { ...n, lb: n.cb }, // the over after this one
      c = bowlers(m, nn);
    if (n.b < (n.max - 1) * 6 && ctl() === 1)
      h += `<div style="padding-top:10px"><div class="sm dim">Next over</div><div class="chips"><button data-a="nb" data-v="" aria-pressed="${n.next == null}">${P[m.cap[n.o]].sh}<br>decides<br><span>&nbsp;</span></button>${c
        .map((i) => {
          const b = n.bo[i] || { b: 0, r: 0, w: 0 },
            at = [n.order[n.s], n.order[n.ns]].filter((j) => n.bat[j] && !n.bat[j].how),
            x = at.reduce((z, j) => z + E.edge(j, i, E.phase(n), m.deck, m.h2h), 0) / (at.length || 1);
          return `<button data-a="nb" data-v="${i}" aria-pressed="${n.next === i}">${P[i].sh} <b class="num">${P[i].bowl}</b><br><span class="num">${b.b ? `${b.w}/${b.r}, ` : ''}${((q - b.b) / 6) | 0} left</span><br><span>${P[i].bowl < 30 ? 'part-timer, a gamble' : hint(x)}</span></button>`;
        })
        .join('')}</div>${noBowl(m, nn, 'bowling this over')}</div>`;
  }
  h =
    [n.t, n.o]
      .filter((t) => human(t) && m.inn.length < 3)
      .map((t) => {
        const u = m.used[t];
        return u
          ? `<p class="sm" style="padding-top:10px"><span class="ipt">impact</span> ${P[u.in].n} came on for ${P[u.out].n}</p>`
          : `<button class="ipb" data-a="ip" data-v="${t}" aria-pressed="${L.ask === t}"><b>${S.humans.length > 1 ? TEAMS[t].city + ' impact' : 'Impact'} player</b><span>${L.ask === t ? 'Opens at the next over or wicket. Tap to cancel' : 'Swap one man in, once'}</span></button>`;
      })
      .join('') + h;
  if (!ctl())
    h = [n.t, n.o]
      .filter((t) => human(t) && m.used[t])
      .map(
        (t) =>
          `<p class="sm" style="padding-top:10px"><span class="ipt">impact</span> ${P[m.used[t].in].n} came on for ${P[m.used[t].out].n}</p>`,
      )
      .join('');
  if (human(n.t) || human(n.o))
    h =
      seg(
        'Stop for my decisions',
        [
          [2, 'Every over'],
          [1, 'Wickets'],
          [0, 'Computer'],
        ],
        ctl(),
        'sctl',
      ) + h;
  const key = h;
  if ($('#tac').dataset.h !== key) {
    const sc = $('#tac .chips'),
      x = sc ? sc.scrollLeft : 0;
    $('#tac').innerHTML = h;
    $('#tac').dataset.h = key;
    const s2 = $('#tac .chips');
    if (s2) s2.scrollLeft = x;
  }
}
function drawLd() {
  const e = $('#ld');
  if (!e) return;
  const h = L.watch
    ? '<button data-a="unwatch" style="grid-column:1/-1">Stop watching</button>'
    : L.net || L.mir
      ? [1, 2, 5]
          .map(
            (s) =>
              `<button data-a="spd" data-v="${s}" aria-pressed="${L.sp === s}" style="grid-column:span 2">${s}x</button>`,
          )
          .join('')
      : `<button data-a="pp">${L.pause ? 'Play' : 'Pause'}</button>${[1, 2, 5].map((s) => `<button data-a="spd" data-v="${s}" aria-pressed="${L.sp === s}">${s}x</button>`).join('')}<button data-a="over">Over</button><button data-a="fin">End</button>`;
  if (e.dataset.h !== h) {
    e.innerHTML = h;
    e.dataset.h = h;
  }
}
const opts = () => {
  const n = L.m.inn[L.m.inn.length - 1];
  return { intent: ctlOf(n.t) ? L.it[n.t] || 0 : 0, field: ctlOf(n.o) ? L.fd[n.o] || 0 : 0 };
};
function one(quiet) {
  // one delivery, returns event
  const m = L.m,
    k = m.inn.length,
    n = m.inn[k - 1],
    e = E.ball(m, opts());
  L.com.unshift([
    e.ov,
    e.t === 'W' ? 'W' : e.br === 6 ? 'b6' : e.br === 4 ? 'b4' : '',
    `${P[e.bowl].sh} to ${P[e.bat].sh}, ${e.c}${e.in != null && (quiet || !mustPick(e)) ? `. ${P[e.in].n} walks in` : ''}`,
  ]);
  if (e.eo)
    L.com.unshift(['', '', `<b>End of over ${Math.ceil(n.b / 6)}: ${TEAMS[n.t].code} ${n.r}/${n.w}</b>`]);
  L.com.length = Math.min(L.com.length, 120);
  if (e.ei && !m.done) {
    L.brk = true;
    const q = m.inn[m.inn.length - 1];
    L.com.unshift([
      '',
      '',
      `<b>${TEAMS[n.t].city} finish on ${sc(n)}.</b> ${q.max === 1 && !q.tgt ? 'Scores level. We go to a super over.' : `${TEAMS[q.t].city} need ${q.tgt}.`}`,
    ]);
  }
  if (e.ei) L.lastInn = n;
  (e.sub || []).forEach((u) => {
    L.com.unshift(['', '', subLine(u)]);
    if (!quiet && !e.ei) toast(`${TEAMS[u.t].city}: ${P[u.in].sh} on for ${P[u.out].sh}`);
  });
  return e;
}
function beat() {
  clearTimeout(liveT);
  if (!L || L.mir || S.screen !== 'live' || L.pause) return;
  const k = (L.tok = (L.tok || 0) + 1),
    e = one();
  L.fly = true;
  sendLv(e);
  play(e, k, (big) => {
    const v = L.sp;
    if (L.m.done) return (liveT = setTimeout(endLive, 900));
    if (L.brk) return (liveT = setTimeout(pauseBreak, 900));
    if (stops(e)) return;
    liveT = setTimeout(beat, [0, 950, 430, 0, 0, 90][v] + (big ? [0, 650, 350, 0, 0, 130][v] : 0));
  });
}
function play(e, k, then) {
  const v = L.sp,
    rm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    big = e.t === 'W' ? 'OUT' : e.br === 6 ? 'SIX' : e.br === 4 ? 'FOUR' : e.mile ? String(e.mile) : '';
  const done = () => {
    if (!L || L.tok !== k || S.screen !== 'live') return;
    L.fly = false;
    if (big && (v < 5 || big !== 'FOUR')) {
      $('#fl').innerHTML =
        `<div class="flash" style="color:${big === 'OUT' ? '#ff6a60' : big === 'SIX' ? '#e9d28a' : '#fff'};text-shadow:0 5px 0 #0008">${big}</div>`;
    }
    const n = (e.ei && L.lastInn) || atNow(),
      us = human(n.o) ? 1 : human(n.t) ? -1 : 0,
      f = v === 5;
    if (e.t === 'W') snd.wkt(us, f);
    else if (e.br === 6) us > 0 && !human(n.t) ? snd.crowd(0.3) : snd.six(f);
    else if (e.br === 4) us > 0 && !human(n.t) ? snd.crowd(0.18) : snd.four(f);
    else if (e.eo && !f) snd.over();
    upLive();
    then(big);
  };
  const lh = (P[e.bat] || L.fv || {}).lh;
  if (L.fv) {
    L.fv.lh = lh;
    drawField();
  }
  if (rm || v === 5) return (liveT = setTimeout(done, 60));
  if (e.br != null || e.t === 'W') snd.bat(e.br >= 4);
  const b = $('#bl'),
    t0 = performance.now(),
    d1 = v === 1 ? 260 : 130,
    r =
      e.t === 'W'
        ? e.wt === 'c'
          ? 96
          : e.wt === 'ro'
            ? 45
            : 3
        : e.br === 6
          ? 152
          : e.br === 4
            ? 134
            : e.br
              ? e.br * 30 + 26
              : e.t === 'wd'
                ? 0
                : 16,
    hit = XY(e.z || 90, r, lh),
    who = chaser(e, ...hit),
    near = who === KEEP,
    [x, y] = near || (who === BOWL && e.wt === 'c') ? L.fv.at[who] : hit,
    x0 = 160 + (e.t === 'wd' ? (lh ? -14 : 14) : 0),
    d2 = (v === 1 ? 620 : 300) * (e.br === 6 ? 1.25 : 1) * (r < 20 || near ? 0.4 : 1),
    air = e.br === 6 || (e.t === 'W' && e.wt === 'c' && !near);
  let ran = who == null;
  const run = () => {
    // the nearest man runs to the ball. One that reaches the rope beats him
    ran = true;
    const c = $('#fds').children[who],
      [px, py] = L.fv.at[who],
      far = Math.hypot(x - px, y - py),
      u = e.br === 4 ? Math.max(0, Math.min(0.8, 1 - 12 / far)) : 1;
    L.run = { k, i: who };
    c.style.transition = `transform ${d2}ms ease-out`;
    c.style.transform = `translate(${px + (x - px) * u}px,${py + (y - py) * u}px)`;
  };
  (function an(t) {
    const q = t - t0;
    if (!b.isConnected || !L || L.tok !== k) return;
    if (!ran && q >= d1) run();
    if (q < d1) {
      const u = q / d1;
      b.setAttribute('cx', 160 + (x0 - 160) * u);
      b.setAttribute('cy', 146 - u * 44);
      b.setAttribute('r', 3.6);
    } else {
      const u = Math.min(1, (q - d1) / d2),
        h = air ? Math.sin(Math.PI * u) : 0;
      b.setAttribute('cx', x0 + (x - x0) * u);
      b.setAttribute('cy', 102 + (y - 102) * u - h * 46);
      b.setAttribute('r', 3.6 + h * 4.5);
      if (u >= 1) return done();
    }
    requestAnimationFrame(an);
  })(t0);
}
function pauseBreak() {
  const m = L.m,
    n = m.inn[m.inn.length - 1],
    p = L.lastInn;
  L.brk = false;
  L.ask = null;
  L.atBreak = true;
  L.pause = true;
  upLive();
  if (L.net && !(L.stop && L.stop.k === 'break')) {
    hold('break', true, true);
    if (!L || !L.wait) return;
  } else if (L.net && !L.wait.me) return waiting();
  const tb = Object.entries(p.bat).sort((a, b) => b[1].r - a[1].r)[0],
    bw = Object.entries(p.bo).sort((a, b) => b[1].w - a[1].w || a[1].r - b[1].r)[0];
  sheet(
    `<h2>${n.max === 1 && !n.tgt ? 'Scores level: super over' : `${TEAMS[n.t].city} need ${n.tgt}`}</h2><p style="margin:10px 0 16px">${TEAMS[p.t].city} made ${sc(p)}. ${P[tb[0]].n} hit ${tb[1].r} off ${tb[1].b}, and ${P[bw[0]].n} took ${bw[1].w}/${bw[1].r}.${m.dew && n.tgt && n.max > 1 ? ' Dew is settling, so the ball will come on.' : ''}</p>${
      m.inn.length > 2
        ? ''
        : [n.t, n.o]
            .filter((t) => human(t) || m.used[t])
            .map((t) => {
              const u = m.used[t],
                a = u ? null : E.advise(m, t);
              return u
                ? `<p style="margin-bottom:14px"><span class="ipt">impact</span> ${TEAMS[t].city}: <b>${P[u.in].n}</b> is on for ${P[u.out].n}.</p>`
                : `<button class="ipb" style="margin:0 0 14px" data-a="ip" data-v="${t}"><b>${S.humans.length > 1 ? TEAMS[t].city + ': bring' : 'Bring'} on your impact player</b><span>${a ? `Your coach suggests ${P[a.in].n} for ${P[a.out].n}` : 'Pick from your five substitutes'}</span></button>`;
            })
            .join('')
    }<button class="go" style="width:100%" data-a="resume">Continue</button>`,
    1,
  );
}
function skipOver() {
  if (L.mir) return;
  clearTimeout(liveT);
  L.tok++;
  L.fly = false;
  const m = L.m;
  let e,
    g = 0;
  L.fast = true;
  do e = one();
  while (!e.eo && !e.ei && !mustPick(e) && g++ < 20);
  if (e.eo || e.ei) L.fast = false;
  upLive();
  if (m.done) return (liveT = setTimeout(endLive, 400));
  if (L.brk) return pauseBreak();
  if (stops(e, 1)) return;
  if (!L.pause) liveT = setTimeout(beat, 700);
}
function skipEnd() {
  clearTimeout(liveT);
  L.tok++;
  L.m.man = {};
  if (E.open(L.m, atNow().t) || E.open(L.m, atNow().o)) E.auto(L.m);
  while (!L.m.done) one(1);
  L.brk = false;
  endLive();
}
function endLive() {
  clearTimeout(liveT);
  const m = L.m,
    f = L.f,
    i = L.i;
  S.screen = 'season';
  if (NET) {
    const c = E.card(m);
    if (L.net || L.eyes > Date.now()) NET.send({ k: 'lv', i, end: c });
    NET.cardUp = 1;
    const x = slim(m);
    showResult(f, c);
    host() ? finish(i, m) : act({ t: 'res', i, m: x });
    return;
  }
  record(f, m);
  save();
  showResult(f, f.c);
}
function showResult(f, c) {
  const w = c.w;
  if (NET) NET.cardUp = 1;
  human(w) ? snd.win() : human(f.h) || human(f.a) ? snd.lose() : snd.crowd(0.3);
  document.body.dataset.s = 'card';
  $('#app').innerHTML =
    `<div style="${tv(w)};background:var(--k);color:var(--i);padding:26px 0"><div class="wrap"><p>${f.ko || 'Match ' + (S.sea.fx.indexOf(f) + 1)}, ${TEAMS[f.h].ground}</p><h1 style="font-size:clamp(52px,14vw,110px)">${TEAMS[w].city} ${c.txt.replace(/ \(.*/, '')}</h1></div></div><div class="wrap sec" style="padding-bottom:110px">${cardHtml(f, c)}</div><div class="dock"><div class="in"><button class="go" data-a="hub">${S.sea.champ != null ? 'Lift the trophy' : 'Continue the season'}</button></div></div>`;
  L = null;
  scrollTo(0, 0);
}

// ---- champions and awards
let sung = 0;
function drawChamp() {
  if (sung !== S.year) {
    sung = S.year;
    snd.win();
  }
  const s = S.sea,
    c = s.champ,
    q = (x) => x[0],
    r = q(best((x) => x.r)),
    w = q(best((x) => x.w * 1000 - x.br)),
    mv = q(best((x) => x.pts)),
    em = q(
      best(
        (x) => x.pts,
        1,
        (x, p) => p.un,
      ),
    ),
    sx = q(best((x) => x.s)),
    sr = q(
      best(
        (x) => x.r / x.b,
        1,
        (x) => x.b >= 100,
      ),
    ),
    ec = q(
      best(
        (x) => -x.br / x.bb,
        1,
        (x) => x.bb >= 150,
      ),
    ),
    bf = q(best((x) => x.bw * 1000 - x.bR));
  const price = (i) => {
      for (const t of S.teams) {
        const x = t.sq.find((z) => z[0] === i);
        if (x) return x[1];
      }
      return 0;
    },
    val = Object.entries(s.st)
      .filter(([, x]) => x.m >= 5)
      .map(([i, x]) => ({ i: +i, x, p: price(+i) }));
  const gb = val
    .map((z) => ({ ...z, d: P[z.i].ovr - (s.o0 ? s.o0[z.i] || P[z.i].ovr : P[z.i].ovr) }))
    .filter((z) => z.d > 0)
    .sort((a, b) => b.d - a.d || P[b.i].ovr - P[a.i].ovr)[0];
  const st = [...val].sort((a, b) => b.x.pts / (b.p + 150) - a.x.pts / (a.p + 150))[0],
    fl = [...val].filter((z) => z.p >= 500).sort((a, b) => a.x.pts / a.p - b.x.pts / b.p)[0];
  // team of the season: best points with a legal balance
  const ord = best((x) => x.pts, 250).map((x) => x.i),
    ts = [];
  let os = 0,
    cn = { K: 0, bat: 0, bowl: 0 };
  for (const i of ord) {
    const p = P[i],
      k = p.role === 'K' ? 'K' : p.role === 'P' ? 'bowl' : p.role === 'A' ? 'A' : 'bat';
    if (ts.length >= 11) break;
    if (p.os && os >= 4) continue;
    if (k === 'K' && cn.K >= 1) continue;
    if (k === 'bowl' && cn.bowl >= 4) continue;
    if ((k === 'bat' || k === 'A') && ts.filter((j) => 'BA'.includes(P[j].role)).length >= 6) continue;
    ts.push(i);
    os += p.os;
    if (cn[k] != null) cn[k]++;
  }
  const fin = s.fx[73],
    A = (t, x, n, d) =>
      `<div><span class="dim sm">${t}</span><span class="n num">${n}</span><span class="d">${P[x.i].n}</span><span class="sm">${TEAMS[(x.q || x.x).t].city}${d ? ', ' + d : ''}</span></div>`,
    h = S.humans,
    rank = (t) => E.sorted(s.tab).findIndex((x) => x.t === t) + 1;
  const nth = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'],
    run = (t) =>
      t === c
        ? 'champions'
        : t === fin.h || t === fin.a
          ? 'runners-up'
          : nth[rank(t) - 1] + ' in the league' + (rank(t) <= 4 ? ', out in the playoffs' : '');
  const col = [TEAMS[c].trim, '#f6f3e7', '#e8403a', '#e9d28a'];
  $('#app').innerHTML =
    `<div class="champ" style="${tv(c)}"><div class="conf">${Array.from({ length: 44 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${col[i % 4]};animation-duration:${2.6 + (i % 7) * 0.45}s;animation-delay:-${(i % 11) * 0.4}s"></i>`).join('')}</div><h1>${TEAMS[c].city} are champions</h1><p style="margin-top:10px">Beat ${TEAMS[c === fin.h ? fin.a : fin.h].city} in the final, ${fin.c.txt.replace('won by ', 'by ')}</p>${cup}</div>
  <div class="wrap sec"><div class="row" style="margin:6px 0 4px">${h.map((t) => `<p class="sp">${code(t)} <b>Your season: ${run(t)}.</b> ${s.tab[t].w} wins from ${s.tab[t].p}, projected ${['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'][s.rk.indexOf(t)]} on auction night.</p>`).join('')}</div>
  ${h.map((t) => `<h3>How ${TEAMS[t].city} did, player by player</h3><div id="rep${t}">${squadReport(t)}</div>`).join('')}
  <h3>${S.year} awards</h3><div class="aw">${A('Most runs', r, r.q.r, `SR ${((r.q.r / r.q.b) * 100).toFixed(0)}, best ${r.q.hs}${r.q.no ? '*' : ''}`)}${A('Most wickets', w, w.q.w, `economy ${((w.q.br / w.q.bb) * 6).toFixed(2)}`)}${A('Most valuable player', mv, Math.round(mv.q.pts), `${mv.q.r} runs, ${mv.q.w} wickets`)}${A('Best uncapped player', em, Math.round(em.q.pts), `${em.q.r} runs, ${em.q.w} wickets`)}${gb ? A('Biggest riser', gb, '▲' + gb.d, `now rated ${P[gb.i].ovr}`) : ''}${A('Most sixes', sx, sx.q.s)}${A('Best strike rate', sr, ((sr.q.r / sr.q.b) * 100).toFixed(0), '100 balls or more')}${A('Best economy', ec, ((ec.q.br / ec.q.bb) * 6).toFixed(2), '25 overs or more')}${A('Best bowling', bf, bf.q.bw + '/' + bf.q.bR)}${A('Buy of the auction', st, '₹' + cr(st.p), `${st.x.r} runs, ${st.x.w} wickets`)}${fl ? A('Costliest letdown', fl, '₹' + cr(fl.p), `${fl.x.r} runs, ${fl.x.w} wickets`) : ''}</div>
  <div class="two"><div><h3>Team of the season</h3><div class="list">${E.order(ts)
    .map((i) => plRow(i, 'info', code(s.st[i].t)))
    .join(
      '',
    )}</div></div><div><h3>Final table</h3>${tableHtml()}${S.hist.length ? `<h3>Record book</h3>${histHtml()}` : ''}<h3>Playoffs</h3><div class="list">${s.fx.slice(70).map(fxRow).join('')}</div></div></div>
  <div class="row" style="margin-top:26px"><button class="go" style="flex:1 0 100%" data-a="career">Continue to ${S.year + 1}: ${(S.year + 1 - S.m0) % 3 === 0 ? 'mega' : 'mini'} auction next</button><button class="sp" data-a="again" style="min-height:54px">Replay this season</button><button class="sp" data-a="copy" style="min-height:54px">Copy my result</button><button class="ghost sp" data-a="home" style="min-height:54px">New auction</button></div></div>`;
  S.share = `Going Once: ${TEAMS[c].city} won the title. My ${h.map((t) => TEAMS[t].city + ' (' + run(t) + ', ' + s.tab[t].w + ' wins)').join(' and ')}. Most runs: ${P[r.i].n} ${r.q.r}. Most wickets: ${P[w.i].n} ${w.q.w}.`;
}
