// Ball-by-ball T20 engine, tuned to the ball-by-ball records of IPL 2024 to 2026, closest to 2026.
const E = (() => {
  const R = Math.random,
    cl = (x, a, b) => Math.max(a, Math.min(b, x)),
    pick = (a) => a[Math.floor(R() * a.length)];
  const gauss = () => {
    let u = 0;
    for (let i = 0; i < 6; i++) u += R();
    return (u - 3) / 0.707;
  };
  const ZONES = [
    ['deep third', 215],
    ['point', 180],
    ['cover', 150],
    ['long-off', 112],
    ['mid-off', 90],
    ['long-on', 66],
    ['midwicket', 28],
    ['square leg', 0],
    ['fine leg', -38],
  ];

  // ---- picking a side: 12 names (XI plus impact player), at most 4 overseas
  function sideScore(ids, f) {
    const ps = ids.map((i) => P[i]),
      fm = (p) => ((f && f[p.i]) || 0) * 2;
    if (ps.filter((p) => p.os).length > 4) return -1e9;
    const b = ps.map((p) => p.bv + fm(p)).sort((x, y) => y - x),
      w = ps.map((p) => p.bowl + fm(p)).sort((x, y) => y - x);
    const wb = [1, 1, 1, 1, 0.95, 0.85, 0.7, 0.35, 0.15],
      ww = [1, 1, 1, 1, 0.95, 0.5];
    let s = 0;
    wb.forEach((k, i) => (s += k * (b[i] || 0)));
    ww.forEach((k, i) => (s += k * 1.25 * (w[i] || 0)));
    if (!ps.some((p) => p.role === 'K')) s -= 60;
    const sp = ps.filter((p) => p.k === 's' && p.bowl > 60).length,
      fa = ps.filter((p) => p.k === 'f' && p.bowl > 60).length;
    if (!sp) s -= 14;
    if (fa < 3) s -= 12 * (3 - fa);
    const top = ps.filter((p) => p.pos <= 3 && p.bv > 60).length;
    if (top < 3) s -= 10 * (3 - top);
    return s;
  }
  const order = (ids) =>
    [...ids].sort((a, b) => {
      const p = P[a],
        q = P[b];
      return p.pos - q.pos || q.bv - p.bv;
    });
  function pickSide(sq, out, f) {
    const av = sq.filter((i) => !(out && out[i] > 0));
    let cur = [],
      os = 0;
    for (const i of [...av].sort((a, b) => P[b].ovr - P[a].ovr)) {
      if (cur.length >= 12) break;
      if (P[i].os) {
        if (os >= 4) continue;
        os++;
      }
      cur.push(i);
    }
    let s = sideScore(cur, f),
      go = true;
    while (go) {
      go = false;
      let best = null;
      for (let a = 0; a < cur.length; a++)
        for (const j of av)
          if (!cur.includes(j)) {
            const c = cur.slice();
            c[a] = j;
            const v = sideScore(c, f);
            if (v > s + 0.01) {
              s = v;
              best = c;
            }
          }
      if (best) {
        cur = best;
        go = true;
      }
    }
    return order(cur);
  }
  const eleven = (ids) => {
    let lo = ids[0];
    ids.forEach((i) => {
      if (P[i].bv < P[lo].bv) lo = i;
    });
    return ids.length > 11 ? ids.filter((i) => i !== lo) : ids;
  };

  // ---- a match
  function newMatch(o) {
    // h,a team indexes; xi {t:ids}; form; neutral; ko
    const g = TEAMS[o.v == null ? o.h : o.v],
      m = {
        h: o.h,
        a: o.a,
        xi: o.xi,
        deck: DECK[o.v == null ? o.h : o.v],
        cap: o.cap || {},
        ld: {},
        h2h: o.h2h || {},
        duel: {},
        ko: !!o.ko,
        form: o.form || {},
        inn: [],
        done: false,
        day: {},
        max: 20,
        pool: {},
        sub: {},
        all: {},
        used: {},
        man: {},
        sq: o.sq || {},
        ip: o.ip || {},
        vc: o.vc || {},
      };
    m.xi = { ...o.xi };
    m.pitch = {
      slow: R() < 0.15, // a slow, dry one: low scores, and no dew to help the chase
      bat: cl(g.bat * (1.02 + gauss() * 0.08), 0.86, 1.24),
      spin: g.spin + gauss() * 0.05,
      pace: g.pace + gauss() * 0.05,
    };
    if (m.pitch.slow) m.pitch.bat *= 0.79;
    m.dew = !m.pitch.slow && R() < 0.55 ? 0.1 + R() * 0.22 : 0;
    [o.h, o.a].forEach((t) =>
      [...new Set([...o.xi[t], ...(m.sq[t] || [])])].forEach((i) => {
        const c = m.cap[t],
          L = lk(m, t);
        m.day[i] =
          gauss() * 2 +
          (m.form[i] || 0) * 2 +
          (t === o.h && !o.neutral ? 0.6 : 0) +
          L * 0.95 +
          ((o.lift && o.lift[i]) || 0) * 1.15 -
          (i === c && P[i].ld < 56 ? 1.4 : 0);
      }),
    );
    if (!o.ko && R() < 0.012) {
      m.done = true;
      m.res = { w: -1, txt: 'Rained off, one point each' };
      return m;
    }
    if (!o.ko && R() < 0.035) m.max = pick([10, 12, 14, 16]);
    m.tw = R() < 0.5 ? o.h : o.a;
    return m;
  }
  const aiToss = (m) => (R() < 0.72 + (m.dew ? 0.1 : 0) ? 'bowl' : 'bat');
  function start(m, choice) {
    m.choice = choice || aiToss(m);
    const ot = m.tw === m.h ? m.a : m.h;
    const f = m.choice === 'bat' ? m.tw : ot;
    m.first = f;
    [m.h, m.a].forEach((t) => {
      m.pool[t] = m.xi[t].slice();
      sheet(m, t);
    });
    innings(m, f, m.max, 10);
    return m;
  }

  // ---- impact player: eleven start, five substitutes are named, and one of them may replace a starter for good
  // The twelve you pick hold one extra batter and one extra bowler. Whoever is not needed first starts on the bench.
  const low = (l, f) => l.reduce((a, b) => (a == null || f(b) < f(a) ? b : a), null),
    osn = (l) => l.filter((i) => P[i].os).length;
  const loneK = (l, i) => P[i].role === 'K' && l.filter((j) => P[j].role === 'K').length < 2;
  function plan(x, cap, ip) {
    const ok = x.filter((i) => !loneK(x, i));
    if (ip && ip[0] !== ip[1] && ok.includes(ip[0]) && ok.includes(ip[1])) return ip;
    const o = ok.filter((i) => i !== cap),
      w = o.filter((i) => P[i].bowl >= 55),
      Y = low(w.length ? w : o, (i) => P[i].bv);
    return [
      low(
        o.filter((i) => i !== Y),
        (i) => P[i].bowl + P[i].fld * 0.25 + P[i].bv * 0.5,
      ),
      Y,
    ];
  }
  function sheet(m, t) {
    const x = m.pool[t];
    let xi = x.slice(),
      sub = [];
    if (x.length > 11) {
      const [X, Y] = plan(x, m.cap[t], m.ip[t]),
        off = t === m.first ? Y : X;
      xi = x.filter((i) => i !== off);
      sub = [off];
    }
    const full = osn(xi) > 3,
      b = (m.sq[t] || []).filter((i) => !x.includes(i) && !(full && P[i].os)),
      top = (f) => {
        const c = b.filter((i) => !sub.includes(i));
        if (c.length && sub.length < 5) sub.push(low(c, (i) => -f(P[i])));
      };
    [
      (p) => p.bv,
      (p) => p.bowl + (p.k === 'f' ? 0 : -30),
      (p) => p.bowl + (p.k === 's' ? 0 : -30),
      (p) => p.ovr,
      (p) => p.ovr,
    ].forEach(top);
    m.xi[t] = xi;
    m.sub[t] = sub;
    m.all[t] = xi.slice();
  }
  function setSide(m, t, xi, sub) {
    // a manager's own team sheet, before the first ball
    m.xi[t] = xi.slice();
    m.sub[t] = sub.slice();
    m.all[t] = xi.slice();
    m.pool[t] = [...xi, ...m.pool[t].filter((i) => !xi.includes(i))];
    lead(m, t);
    m.inn = [];
    innings(m, m.first, m.max, 10);
  }
  const lead = (m, t) => {
    if (m.cap[t] != null && !m.xi[t].includes(m.cap[t]))
      m.cap[t] = m.xi[t].includes(m.vc[t]) ? m.vc[t] : low(m.xi[t], (i) => -P[i].ld);
  };
  const cur = (m) => m.inn[m.inn.length - 1],
    fresh = (n) => !n.b && !n.this.length,
    mid = (n) => !fresh(n) && !n.this.done;
  const open = (m, t) => !m.done && !m.used[t] && m.inn.length < 3 && !!cur(m).open;
  // starting with four overseas players means the substitute must be Indian
  const mayCome = (m, t) => m.sub[t].filter((i) => !P[i].os || osn(m.all[t]) < 4);
  const mayGo = (m, t) => {
    const n = cur(m);
    return m.xi[t].filter((i) =>
      n.t === t ? !(n.bat[i] && !n.bat[i].how && !n.fresh.includes(i)) : !(mid(n) && i === n.cb),
    );
  };
  const seat = (l, i, pool) => {
    const r = (j) => (pool.includes(j) ? pool.indexOf(j) : null),
      a = r(i);
    let k = l.findIndex((j) => (a != null && r(j) != null ? r(j) > a : P[j].pos > P[i].pos));
    if (k < 0) k = l.length;
    return [...l.slice(0, k), i, ...l.slice(k)];
  };
  function bring(m, t, inn, out, now) {
    // now: bat next, or bowl the coming over
    if (!open(m, t) || !mayCome(m, t).includes(inn) || !mayGo(m, t).includes(out)) return null;
    const n = cur(m),
      nb = () => ({ r: 0, b: 0, f: 0, s: 0, how: '' });
    m.xi[t] = seat(
      m.xi[t].filter((i) => i !== out),
      inn,
      m.pool[t],
    );
    m.sub[t] = m.sub[t].filter((i) => i !== inn);
    m.all[t].push(inn);
    const u = (m.used[t] = { t, in: inn, out, k: m.inn.length, b: n.b });
    lead(m, t);
    if (n.t === t) {
      if (fresh(n)) {
        n.order = now ? [inn, ...m.xi[t].filter((i) => i !== inn)] : m.xi[t].slice();
        n.bat = {};
        n.order.slice(0, 2).forEach((i) => (n.bat[i] = nb()));
        n.fresh = n.order.slice(0, 2);
      } else {
        const f = n.fresh[0],
          k = f == null ? -1 : n.order.indexOf(f);
        let rest = n.order.slice(n.nx).filter((i) => i !== out);
        const head = n.order.slice(0, n.nx);
        if (f != null && (now || f === out)) {
          if (f !== out) rest = [f, ...rest];
          rest = now ? [inn, ...rest] : seat(rest, inn, m.pool[t]);
          delete n.bat[f];
          head[k] = rest.shift();
          n.bat[head[k]] = nb();
          n.fresh = [head[k]];
        } else rest = now ? [inn, ...rest] : seat(rest, inn, m.pool[t]);
        n.order = [...head, ...rest];
        if (n.want === out) n.want = null;
      }
    } else {
      if (n.next === out) n.next = null;
      if (!mid(n)) n.cb = now ? inn : n.cb === out || !m.man[t] ? bowler(m, n) : n.cb;
    }
    return u;
  }
  // a wicket has just fallen: send in somebody else instead of the next name on the list
  function sendIn(m, i) {
    const n = cur(m),
      f = n.fresh[0];
    if (f == null || fresh(n)) return false;
    if (f === i) return true;
    const k = n.order.indexOf(i);
    if (k < n.nx) return false;
    const a = n.order.indexOf(f);
    n.order.splice(k, 1);
    n.order.splice(n.nx, 0, f);
    n.order[a] = i;
    delete n.bat[f];
    n.bat[i] = { r: 0, b: 0, f: 0, s: 0, how: '' };
    n.fresh = [i];
    return true;
  }
  // who the fielding side is likely to turn to next
  function likely(m, n, k) {
    const q = Math.ceil(n.max / 5) * 6,
      ph = phase(n),
      v = (i) => P[i].bowl + (P[i].k === 'f' ? [7, -4, 6] : [-6, 6, -5])[ph];
    return m.xi[n.o]
      .filter((i) => i !== n.cb && P[i].bowl >= 50 && (n.bo[i] || { b: 0 }).b < q)
      .sort((a, b) => v(b) - v(a))
      .slice(0, k);
  }
  // what a sensible captain would do at this moment, or null if waiting is better
  const threat = (m, n, i) => {
    const l = n.order.filter((j) => !n.bat[j] || !n.bat[j].how).slice(0, 6);
    return P[i].bowl + (l.reduce((s, j) => s + edge(j, i, 1, m.deck, m.h2h), 0) / (l.length || 1)) * 0.5;
  };
  function advise(m, t) {
    if (!open(m, t)) return null;
    const n = cur(m),
      c = mayCome(m, t),
      x = m.xi[t],
      g = mayGo(m, t).filter((i) => i !== m.cap[t] && !loneK(x, i));
    if (!c.length || !g.length) return null;
    const second = m.inn.length === 2;
    if (n.t === t) {
      const inn = low(c, (i) => -P[i].bv);
      if (second) {
        const out = low(g, (i) => P[i].bv + (n.bat[i] && n.bat[i].how ? -40 : 0));
        return P[inn].bv > P[out].bv + 4 || (n.bat[out] && n.bat[out].how)
          ? { in: inn, out, now: false }
          : null;
      }
      // a collapse: swap a man who is already out for one more batter
      const gone = g.filter((i) => n.bat[i] && n.bat[i].how && P[i].bowl < 50),
        nx = n.fresh[0] != null && n.bat[n.fresh[0]].b === 0 ? n.fresh[0] : n.order[n.nx];
      return n.w >= 5 && n.b < n.max * 3.6 && gone.length && nx != null && P[inn].bv > P[nx].bv + 8
        ? { in: inn, out: low(gone, (i) => P[i].bowl), now: true }
        : null;
    }
    if (!second) return null;
    const inn = low(
      c.filter((i) => P[i].bowl >= 50),
      (i) => -threat(m, n, i),
    );
    if (inn == null) return null;
    const w = x.map((i) => P[i].bowl).sort((a, b) => b - a);
    return P[inn].bowl > (w[4] || 0) + 2 || w.filter((b) => b >= 50).length < 5
      ? { in: inn, out: low(g, (i) => P[i].bowl + P[i].fld * 0.1), now: false }
      : null;
  }
  function auto(m) {
    const r = [],
      n = cur(m);
    if (m.inn.length > 2) return r;
    for (const t of [n.t, n.o]) {
      if (m.man[t] || m.used[t] || (m.inn.length === 1 && (t === n.o || n.w < 5))) continue;
      const a = advise(m, t);
      if (!a) continue;
      // most captains move straight away, some hold on for a wicket or a quiet over
      const late = n.t === t ? n.w >= 2 || n.b >= n.max * 2 : n.b >= n.max * 1.2;
      if (R() < (late ? 0.9 : fresh(n) ? 0.72 : 0.12)) {
        const u = bring(m, t, a.in, a.out, a.now);
        if (u) r.push(u);
      }
    }
    return r;
  }
  function innings(m, t, max, mw, tgt, ord) {
    const o = t === m.h ? m.a : m.h,
      or = ord || eleven(m.xi[t]);
    const n = {
      t,
      o,
      order: or,
      r: 0,
      w: 0,
      b: 0,
      max,
      mw,
      tgt: tgt || 0,
      s: 0,
      ns: 1,
      nx: 2,
      bat: {},
      bo: {},
      ovs: [0],
      wov: [0],
      fow: [],
      ex: 0,
      this: [],
      pr: 0,
      pb: 0,
      wheel: [],
      open: true,
      fresh: or.slice(0, 2),
    };
    or.slice(0, 2).forEach((i) => (n.bat[i] = { r: 0, b: 0, f: 0, s: 0, how: '' }));
    m.inn.push(n);
    n.cb = bowler(m, n);
    return n;
  }
  // a captain's pull, about -1 to 1. 65 is an ordinary skipper.
  const lk = (m, t) => {
    const c = m.cap[t];
    return c == null ? 0 : cl((P[c].ld - 65) / 28, -1.2, 1.1);
  };
  const mix = (d, x) => {
    let s = 0;
    for (const k in d) s += d[k] * x[k];
    return s;
  };
  // past meetings, real and in this career, pulled towards average so small samples stay quiet
  function duel(h, b, w) {
    const a = REAL[b + '_' + w],
      c = h && h[b + '_' + w];
    if (!a && !c) return null;
    const n = (a ? a[0] : 0) + (c ? c[0] : 0),
      r = (a ? a[1] : 0) + (c ? c[1] : 0),
      o = (a ? a[2] : 0) + (c ? c[2] : 0);
    return {
      n,
      r,
      o,
      wk: cl((o + 3) / (n / 21 + 3), 0.68, 1.7),
      rn: cl((r + 72) / (n + 50) / 1.44, 0.8, 1.2),
    };
  }
  // how a pairing leans: batter comfort (rating points) and bowler comfort
  function match(b, w, ph, deck, lh) {
    const p = P[b],
      q = P[w];
    return {
      bat: (p.vs[q.bt] || 0) * 1.1 + mix(deck, p.deck) * 0.6 + p.ph[ph] * 0.6,
      bowl: q.wph[ph] * 0.7 + q.wh[p.lh ? 1 : 0] * 0.8 + mix(deck, q.wdeck) * 0.6,
    };
  }
  function edge(b, w, ph, deck, h) {
    const x = match(b, w, ph, deck),
      d = duel(h, b, w);
    return x.bowl - x.bat + (d ? (d.wk - 1) * 18 + (1 - d.rn) * 30 : 0);
  } // plus: bowler on top
  const phase = (n) => {
    const ov = n.b / 6;
    return ov < n.max * 0.3 ? 0 : ov < n.max * 0.77 ? 1 : 2;
  };
  const rate = (m, i) => {
    const p = P[i];
    let q = p.bowl + (m.day[i] || 0);
    return (q - 74) / 12 + ((p.k === 's' ? m.pitch.spin : m.pitch.pace) - 1) * 2.2;
  };
  function choices(m, n) {
    // bowlers who may legally bowl the next over
    const q = Math.ceil(n.max / 5);
    return m.xi[n.o].filter((i) => P[i].bowl >= 30 && i !== n.lb && (n.bo[i] || { b: 0 }).b < q * 6);
  }
  const keeper = (m, t) => m.xi[t].find((i) => P[i].role === 'K');
  function legal(m, n) {
    // everyone the laws allow, for a person who wants to gamble. The computer teams use choices()
    const q = Math.ceil(n.max / 5) * 6,
      k = keeper(m, n.o);
    return m.xi[n.o].filter(
      (i) => i !== n.lb && (n.bo[i] || { b: 0 }).b < q && (i !== k || P[i].bowl >= 20),
    );
  }
  function bowler(m, n) {
    const ov = Math.floor(n.b / 6),
      left = n.max - ov,
      q = Math.ceil(n.max / 5),
      ph = ov < n.max * 0.3 ? 0 : ov < n.max * 0.77 ? 1 : 2;
    let c = choices(m, n);
    if (!c.length) c = m.xi[n.o].filter((i) => i !== n.lb && P[i].bowl > 0);
    if (!c.length) c = m.xi[n.o].filter((i) => i !== n.lb);
    const rank = [...m.xi[n.o]].sort((a, b) => rate(m, b) - rate(m, a)).slice(0, 5);
    const L = lk(m, n.o);
    let best = c[0],
      bs = -1e9;
    const at = [n.order[n.s], n.order[n.ns]].filter((i) => i != null && n.bat[i] && !n.bat[i].how);
    c.forEach((i) => {
      const p = P[i],
        d = n.bo[i] || { b: 0, r: 0, w: 0 },
        ql = q - d.b / 6;
      let s = rate(m, i) * 10 + R() * (6 - L * 4);
      at.forEach((b) => (s += edge(b, i, ph, m.deck, m.h2h) * 0.38 * (1 + L * 0.6)));
      if (p.k === 'f') s += [7, -4, 6][ph];
      else s += [-6, 6, -5][ph];
      if (rank.includes(i)) {
        s += 8;
        if (ql * 2 >= left) s += 14;
        if (ph < 2 && p.k === 'f' && ql <= 2 && left > 5 && rank.indexOf(i) < 3) s -= 16;
      }
      if (d.b) {
        s -= cl(((d.r / d.b) * 6 - 9.5) * 1.1, -6, 9);
      }
      if (s > bs) {
        bs = s;
        best = i;
      }
    });
    return best;
  }
  const BASE = [
    // weights: wicket,0,1,2,3,4,6
    [0.0365, 0.305, 0.3, 0.05, 0.005, 0.213, 0.082],
    [0.0365, 0.23, 0.45, 0.085, 0.004, 0.119, 0.062],
    [0.078, 0.18, 0.37, 0.1, 0.003, 0.146, 0.107],
  ];
  function autoIntent(m, n, st) {
    const ov = n.b / 6,
      left = n.max * 6 - n.b,
      wl = n.mw - n.w;
    let I = 0;
    if (n.tgt) {
      const need = n.tgt - n.r,
        rr = (need / left) * 6;
      I = cl((rr - 9.6) * 0.13, -0.55, 1.7);
      if (left <= 12 && rr > 9) I += 0.2;
    } else if (ov >= n.max * 0.85) I += 0.45;
    else if (ov >= n.max * 0.7) I += 0.15;
    if (wl <= 5 && ov < n.max * 0.65) I -= 0.4;
    if (wl >= 8 && ov > n.max * 0.5) I += 0.3;
    if (st.b < 4) I -= 0.3;
    return I;
  }
  function probs(m, n, o) {
    const si = n.order[n.s],
      p = P[si],
      st = n.bat[si],
      ov = n.b / 6,
      ph = ov < n.max * 0.3 ? 0 : ov < n.max * 0.77 ? 1 : 2;
    const mu = match(si, n.cb, ph, m.deck),
      du = duel(m.h2h, si, n.cb),
      bo =
        cl(
          mu.bat +
            (n.tgt ? p.chase * 0.5 : 0) +
            (ph === 2 || n.w >= 4 ? lk(m, n.t) * 1.6 : 0) +
            (st.b < 7 ? p.start * 0.6 : 0),
          -15,
          15,
        ) * (p.bat > 40 ? 1 : 0.4);
    const d = m.day[si] || 0,
      h = cl((p.hit + d - 76) / 15, -2.4, 1.3) + bo * 0.036,
      t = cl((p.bat + d - 76) / 14, -2.5, 1.0) + bo * 0.062;
    let q = cl(rate(m, n.cb), -2.4, 2.3) + cl(mu.bowl, -14, 14) * 0.055 + (ph === 2 ? lk(m, n.o) * 0.1 : 0);
    if (n === m.inn[1]) q -= m.dew;
    q -= Math.max(0, 30 - P[n.cb].bowl) * 0.03; // part-timers
    const I = autoIntent(m, n, st) + (o.intent || 0) * 0.75,
      F = o.field || 0,
      B = m.pitch.bat;
    let [w, z, s1, s2, s3, f4, f6] = BASE[ph];
    w *= Math.exp(-0.23 * t + 0.25 * q + 0.42 * I + 0.12 * F);
    z *= Math.exp(0.2 * q - 0.14 * t - 0.12 * I + 0.05 * F);
    s1 *= Math.exp(-0.16 * I - 0.1 * F);
    f4 *= Math.exp(0.14 * h + 0.16 * t - 0.2 * q + 0.2 * I + 0.09 * F) * B;
    f6 *= Math.exp(0.46 * h - 0.22 * q + 0.46 * I + 0.05 * F) * B * B;
    w /= B * B; // a good pitch also keeps batters in, a slow one gets them out
    w *= 1.06 * Math.exp(-0.45 * cl(n.w - ov * 0.33 - 1.2, 0, 4)); // wickets down early: they rebuild
    w *= Math.exp(-0.25 * Math.max(0, ((n.bo[n.cb] || {}).w || 0) - 1)); // a bowler on a roll gets seen off
    // above 11.5 an over it gets harder to keep going, below it a little easier. Stops 300s, allows 260s
    const hot = n.b >= 30 ? cl((n.r / n.b) * 6 - 11.5, -3, 6) : 0;
    w *= Math.exp(0.04 * hot);
    f4 *= Math.exp(-0.03 * hot);
    f6 *= Math.exp(-0.045 * hot);
    if (st.b < 6) {
      w *= 1.12;
      f4 *= 0.82;
      f6 *= 0.72;
      z *= 1.15;
    } else if (st.b > 22) {
      w *= st.b > 46 ? 3.4 : st.b > 32 ? 2.15 : 1.08;
      f4 *= 1.05;
      f6 *= 1.12;
    }
    s1 *= Math.exp((p.rot - 75) * 0.008);
    if (du) {
      w *= du.wk;
      f4 *= du.rn;
      f6 *= du.rn;
    }
    if (n.fh) w *= 0.03;
    const a = [w, z, s1, s2, s3, f4, f6],
      T = a.reduce((x, y) => x + y, 0);
    return a.map((x) => x / T);
  }
  const C = {
    0: [
      'beats the outside edge',
      'defended back down the pitch',
      'straight to the fielder',
      'swings and misses',
      'good length, no run',
      'cramped for room, no run',
      'digs out the yorker',
    ],
    1: [
      'pushed into the {z} for one',
      'worked away to {z}, single',
      'drops it and runs',
      'clipped to {z} for a single',
    ],
    2: [
      'into the gap at {z}, they come back for two',
      'hard running, two to {z}',
      'misfield at {z}, two taken',
    ],
    3: ['chased down inside the rope at {z}, three'],
    4: [
      'cracked through {z} for four',
      'races away past {z}, FOUR',
      'threads the gap at {z}, four more',
      'FOUR, timed to perfection through {z}',
      'over the infield at {z}, one bounce, four',
    ],
    6: [
      'launched over {z} for SIX',
      'SIX, that is into the stands at {z}',
      'picks the length and clears {z}, SIX',
      'huge, over {z} and gone, SIX',
      'stands tall and lifts it over {z}, SIX',
    ],
  };
  function ball(m, o = {}) {
    // o.intent -1..1 batting, o.field -1..1 bowling
    if (m.done) return null;
    let n = m.inn[m.inn.length - 1];
    const si = n.order[n.s],
      p = P[si],
      bw = n.cb,
      w = P[bw];
    const st = n.bat[si],
      bo = n.bo[bw] || (n.bo[bw] = { b: 0, r: 0, w: 0, d: 0 });
    const ov = Math.floor(n.b / 6);
    if (n.this.done) {
      n.this = [];
    }
    const e = { ov: ov + '.' + ((n.b % 6) + 1), bat: si, bowl: bw, run: 0, z: null, t: '', c: '', fh: n.fh };
    const x = R(),
      wide = (w.k === 's' ? 0.026 : 0.042) * (1 - w.ctl * 0.06);
    const DU = m.duel[si + '_' + bw] || (m.duel[si + '_' + bw] = [0, 0, 0]);
    const add = (r, bat) => {
      n.r += r;
      n.ovs[ov] = (n.ovs[ov] || 0) + r;
      n.pr += r;
      if (!bat) n.ex += r;
    };
    if (x < wide) {
      add(1);
      bo.r++;
      e.t = 'wd';
      e.run = 1;
      e.c = pick(['wide down leg', 'wide outside off', 'too full and wide, extra run']);
    } else {
      const nb = x > 1 - 0.004,
        pr = probs(m, n, o);
      let y = R(),
        k = 0;
      while (k < 6 && (y -= pr[k]) > 0) k++;
      if (nb) {
        if (k === 0) k = 1;
        add(1);
        bo.r++;
        e.t = 'nb';
      }
      let run = [0, 0, 1, 2, 3, 4, 6][k];
      const z = pick(ZONES);
      e.z = z[1] + (R() * 24 - 12);
      e.zn = z[0];
      if (!nb) {
        n.b++;
        bo.b++;
        n.pb++;
      }
      st.b++;
      DU[0]++;
      let drop = null;
      if (k === 0 && !n.fh && R() < 0.62) {
        const c = pick(m.xi[n.o].filter((i) => i !== bw));
        if (R() < E0((96 - P[c].fld) * 0.0062, 0.01, 0.3)) {
          drop = c;
          k = 1;
        }
      }
      if (k === 0 && !n.fh) {
        // wicket
        const catchers = m.xi[n.o].filter((i) => i !== bw),
          kp = catchers.find((i) => P[i].role === 'K');
        let y = R(),
          how,
          f = null,
          type;
        if (y < 0.66) {
          type = 'c';
          f = R() < 0.17 && kp != null ? kp : pick(catchers);
          how = R() < 0.03 ? ((f = bw), 'c & b ' + w.sh) : 'c ' + P[f].sh + ' b ' + w.sh;
        } else if (y < 0.83) {
          type = 'b';
          how = 'b ' + w.sh;
        } else if (y < 0.92) {
          type = 'lbw';
          how = 'lbw b ' + w.sh;
        } else if (y < 0.95 && w.k === 's' && kp != null) {
          type = 'st';
          f = kp;
          how = 'st ' + P[f].sh + ' b ' + w.sh;
        } else {
          type = 'ro';
          f = pick(catchers);
          how = 'run out (' + P[f].sh + ')';
        }
        st.how = how;
        n.w++;
        if (type !== 'ro') {
          bo.w++;
          DU[2]++;
        }
        bo.d++;
        n.fow.push([n.r, n.w, n.b, si]);
        n.wov[ov] = (n.wov[ov] || 0) + 1;
        e.t = 'W';
        e.f = f;
        e.wt = type;
        e.out = st;
        e.c =
          {
            c: pick([
              'in the air towards {z}, taken by ' + (f != null ? P[f].n : ''),
              'holes out, ' + (f != null ? P[f].n : '') + ' makes no mistake',
              'thick edge and ' + (f != null ? P[f].n : '') + ' holds on',
            ]),
            b: pick(['through the gate, bowled', 'stumps rearranged, bowled', 'yorker, bowled']),
            lbw: 'plumb in front, lbw',
            st: 'down the track, beaten, stumped',
            ro: 'mix-up, direct hit, run out',
          }[type].replace('{z}', z[0]) +
          '. ' +
          p.n +
          ' goes for ' +
          st.r +
          ' (' +
          st.b +
          ')';
        n.pr = 0;
        n.pb = 0;
        if (n.w < n.mw && n.nx < n.order.length) {
          if (n.want != null) {
            const k = n.order.indexOf(n.want, n.nx);
            if (k > n.nx) {
              n.order.splice(k, 1);
              n.order.splice(n.nx, 0, n.want);
            }
            n.want = null;
          }
          const ni = n.order[n.nx];
          n.bat[ni] = { r: 0, b: 0, f: 0, s: 0, how: '' };
          n.s = n.nx++;
          e.in = ni;
        }
      } else {
        if (k === 0) {
          run = 0;
        }
        const pre = st.r;
        DU[1] += run;
        add(run, true);
        bo.r += run;
        st.r += run;
        if (run === 4) st.f++;
        if (run === 6) st.s++;
        if (!run) bo.d++;
        e.run = run + (nb ? 1 : 0);
        e.br = run;
        if (!e.t) e.t = String(run);
        e.c =
          (nb ? 'no ball, free hit to come. ' : '') +
          (drop != null ? `put down! ${P[drop].n} spills it at ${z[0]}` : pick(C[run]).replace('{z}', z[0]));
        if (drop != null) e.drop = drop;
        if (run) n.wheel.push([si, Math.round(e.z), run]);
        for (const M of [50, 100, 150])
          if (pre < M && st.r >= M) {
            e.mile = M;
            e.c += '. ' + M + ' for ' + p.n + ' off ' + st.b + ' balls';
          }
        if (run % 2) [n.s, n.ns] = [n.ns, n.s];
      }
      n.fh = nb;
    }
    n.this.push(e.t === 'W' ? 'W' : e.t === 'wd' ? 'wd' : e.t === 'nb' ? 'nb' : e.t);
    e.r = n.r;
    e.w = n.w;
    const fair = e.t !== 'wd' && e.t !== 'nb';
    const over = n.w >= n.mw || n.b >= n.max * 6 || (n.tgt && n.r >= n.tgt);
    if (fair && n.b % 6 === 0) {
      e.eo = true;
      n.this.done = true;
      [n.s, n.ns] = [n.ns, n.s];
      n.lb = n.cb;
      if (!over) {
        n.ovs.push(0);
        n.wov.push(0);
        n.cb = n.next != null && legal(m, n).includes(n.next) ? n.next : bowler(m, n);
        n.next = null;
      }
    }
    n.open = !over && (!!e.eo || e.t === 'W');
    n.fresh = e.in != null ? [e.in] : [];
    if (over) {
      e.ei = true;
      finish(m, n);
    }
    if (!m.done && cur(m).open) e.sub = auto(m);
    return e;
  }
  function finish(m, n) {
    const k = m.inn.length;
    if (k === 1) {
      innings(m, n.o, m.max, 10, n.r + 1);
      return;
    }
    if (k % 2 === 1) {
      innings(m, n.o, 1, 2, n.r + 1, soBat(m, n.o));
      return;
    }
    const a = m.inn[k - 2],
      so = k > 2;
    if (n.r === a.r) {
      // super over, side batting second goes first
      m.so = true;
      const f = k === 2 ? n.t : n.t;
      innings(m, f, 1, 2, 0, soBat(m, f));
      return;
    }
    const w = n.r > a.r ? n.t : a.t;
    m.done = true;
    const wl = n.mw - n.w,
      bl = n.max * 6 - n.b,
      d = a.r - n.r;
    m.res = {
      w,
      txt: so
        ? 'won the super over'
        : n.r > a.r
          ? `won by ${wl} wicket${wl > 1 ? 's' : ''} (${bl} ball${bl === 1 ? '' : 's'} left)`
          : `won by ${d} run${d > 1 ? 's' : ''}`,
      so,
    };
    m.res.pom = pom(m);
  }
  const soBat = (m, t) => [...m.xi[t]].sort((a, b) => P[b].bv + m.day[b] - P[a].bv - m.day[a]).slice(0, 3);
  const impBat = (b) =>
    b ? b.r + 0.6 * (b.r - 1.5 * b.b) + b.s * 0.8 + (b.r >= 100 ? 16 : b.r >= 50 ? 8 : 0) : 0;
  const impBowl = (b) => (b ? b.w * 21 + 0.7 * (1.62 * b.b - b.r) + (b.w >= 5 ? 16 : b.w >= 3 ? 8 : 0) : 0);
  function pom(m) {
    let best = null,
      bs = -1e9;
    for (const t of [m.h, m.a])
      for (const i of m.all[t]) {
        let s = t === m.res.w ? 14 : 0;
        m.inn.slice(0, 2).forEach((n) => (s += impBat(n.bat[i]) + impBowl(n.bo[i])));
        if (s > bs) {
          bs = s;
          best = i;
        }
      }
    return best;
  }
  function run(m, o) {
    let g = 0;
    while (!m.done && g++ < 2000) ball(m, o);
    return m;
  }
  function winp(m) {
    // chance the side batting first wins
    if (m.done) return m.res.w < 0 ? 0.5 : m.res.w === m.inn[0].t ? 1 : 0;
    const n = m.inn[m.inn.length - 1],
      bl = n.max * 6 - n.b,
      wl = n.mw - n.w,
      L = (x) => 1 / (1 + Math.exp(-1.7 * x));
    const ex =
      bl *
      1.63 *
      m.pitch.bat *
      (n.max === 1
        ? 1.2
        : cl(
            0.42 + 0.58 * Math.pow(wl / 10, 0.55) * Math.min(1, 0.62 + ((wl * 6.5) / Math.max(bl, 1)) * 0.55),
            0.25,
            1.06,
          ));
    if (m.inn.length % 2 === 1) {
      const par = n.max * 9.75 * m.pitch.bat,
        v = L((n.r + ex - par) / Math.sqrt(bl * 3.2 + bl * bl * 0.065 + n.max * 62));
      return n.t === m.inn[0].t ? v : 1 - v;
    }
    const v = L((ex - (n.tgt - n.r) + 0.5) / (Math.sqrt(bl * 3.2 + bl * bl * 0.065) + 0.8));
    return n.t === m.inn[0].t ? v : 1 - v;
  }
  function card(m) {
    return {
      w: m.res.w,
      txt: m.res.txt,
      so: m.so ? m.inn.slice(2).map((n) => [n.t, n.r, n.w]) : 0,
      pom: m.res.pom,
      max: m.max,
      tw: m.tw,
      ch: m.choice,
      imp: Object.values(m.used).map((u) => [u.t, u.in, u.out, u.k, u.b]),
      inn: m.inn.slice(0, 2).map((n) => ({
        t: n.t,
        r: n.r,
        w: n.w,
        b: n.b,
        ex: n.ex,
        ovs: n.ovs,
        wov: n.wov,
        fow: n.fow,
        bat: Object.keys(n.bat)
          .sort((a, b) => n.order.indexOf(+a) - n.order.indexOf(+b))
          .map((i) => {
            const b = n.bat[i];
            return [+i, b.r, b.b, b.f, b.s, b.how];
          }),
        bo: Object.keys(n.bo).map((i) => {
          const b = n.bo[i];
          return [+i, b.b, b.r, b.w, b.d];
        }),
      })),
    };
  }

  // ---- fixtures: 70 league games, 14 each, 7 at home
  function fixtures() {
    const t = [...Array(10).keys()].sort(() => R() - 0.5),
      A = t.slice(0, 5),
      B = t.slice(5),
      g = [];
    A.forEach((a) =>
      B.forEach((b) => {
        g.push([a, b], [b, a]);
      }),
    );
    [A, B].forEach((G) =>
      G.forEach((x, i) => {
        g.push([x, G[(i + 1) % 5]], [x, G[(i + 2) % 5]]);
      }),
    );
    return sched(g, []);
  }
  // Lay games out over the calendar: rest days, no repeat opponents, and return games kept well apart. done = games already played.
  function sched(g, done) {
    let best = null,
      bs = 1e9;
    const n0 = done.length,
      d0 = n0 ? done[n0 - 1].d + 1 : 0,
      key = (a, b) => (a < b ? a * 10 + b : b * 10 + a);
    for (let tr = 0; tr < 70 && bs > 0; tr++) {
      const pool = [...g].sort(() => R() - 0.5),
        last = Array(10).fill(-3),
        cnt = Array(10).fill(0),
        opp = Array(10).fill(-1),
        met = {},
        left = {},
        out = [];
      let day = d0,
        bad = 0;
      done.forEach((f, i) => {
        [
          [f.h, f.a],
          [f.a, f.h],
        ].forEach(([x, y]) => {
          last[x] = f.d;
          cnt[x]++;
          opp[x] = y;
        });
        met[key(f.h, f.a)] = i;
      });
      pool.forEach((x) => {
        const k = key(x[0], x[1]);
        left[k] = (left[k] || 0) + 1;
      });
      while (pool.length) {
        const dbl = day % 7 >= 5 ? 2 : 1;
        for (let s = 0; s < dbl && pool.length; s++) {
          let bi = 0,
            bv = -1e9;
          const at = n0 + out.length;
          pool.forEach((x, i) => {
            const [a, b] = x,
              k = key(a, b),
              r = Math.min(day - last[a], day - last[b]),
              gap = met[k] == null ? 99 : at - met[k];
            const v =
              (r <= 0 ? -100 : r === 1 ? -20 : Math.min(r, 5)) -
              (cnt[a] + cnt[b]) * 2 -
              (opp[a] === b || opp[b] === a ? 70 : 0) -
              (gap < 26 ? (26 - gap) * 1.6 : 0) +
              (left[k] > 1 ? 4 : 0) +
              R() * 2;
            if (v > bv) {
              bv = v;
              bi = i;
            }
          });
          const x = pool.splice(bi, 1)[0],
            [a, b] = x,
            k = key(a, b);
          if (day - last[a] < 2 || day - last[b] < 2) bad += 1;
          if (opp[a] === b || opp[b] === a) bad += 40;
          if (met[k] != null && at - met[k] < 18) bad += 6;
          met[k] = at;
          left[k]--;
          opp[a] = b;
          opp[b] = a;
          x.forEach((t) => {
            last[t] = day;
            cnt[t]++;
          });
          out.push({ d: day, h: a, a: b });
        }
        day++;
      }
      if (bad < bs) {
        bs = bad;
        best = out;
      }
    }
    return best;
  }
  const blank = () =>
    TEAMS.map((_, i) => ({ t: i, p: 0, w: 0, l: 0, n: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0, f: [] }));
  function addTable(T, h, a, c) {
    const H = T[h],
      A = T[a];
    H.p++;
    A.p++;
    if (c.w < 0) {
      [H, A].forEach((x) => {
        x.n++;
        x.pts++;
        x.f.push('N');
      });
      return;
    }
    const W = T[c.w],
      L = c.w === h ? A : H;
    W.w++;
    W.pts += 2;
    L.l++;
    W.f.push('W');
    L.f.push('L');
    c.inn.forEach((n) => {
      const b = n.w >= 10 ? c.max * 6 : n.b,
        X = T[n.t],
        Y = n.t === h ? A : H;
      X.rf += n.r;
      X.bf += b;
      Y.ra += n.r;
      Y.ba += b;
    });
  }
  const nrr = (x) => (x.bf ? (x.rf / x.bf) * 6 - (x.ra / x.ba) * 6 : 0);
  const sorted = (T) => [...T].sort((a, b) => b.pts - a.pts || b.w - a.w || nrr(b) - nrr(a));
  // quick whole seasons for title odds
  function oneSeason(xi, fx, cap) {
    const T = blank(),
      pl = (h, a, ko) => {
        const m = newMatch({
          h,
          a,
          xi: { [h]: xi[h], [a]: xi[a] },
          cap: cap ? { [h]: cap[h], [a]: cap[a] } : {},
          ko,
          neutral: ko,
        });
        if (!m.done) {
          start(m);
          run(m);
        }
        return card2(m);
      };
    const card2 = (m) => ({ w: m.res.w, max: m.max, inn: m.inn.slice(0, 2) });
    fx.forEach((f) => addTable(T, f.h, f.a, pl(f.h, f.a)));
    const s = sorted(T).map((x) => x.t),
      q1 = pl(s[0], s[1], 1).w,
      l1 = q1 === s[0] ? s[1] : s[0],
      el = pl(s[2], s[3], 1).w,
      q2 = pl(l1, el, 1).w;
    return { top4: s.slice(0, 4), champ: pl(q1, q2, 1).w, s, T };
  }
  return {
    sendIn,
    likely,
    plan,
    setSide,
    open,
    mayCome,
    mayGo,
    mid,
    fresh,
    bring,
    advise,
    auto,
    sched,
    lk,
    match,
    edge,
    duel,
    phase,
    mix,
    R,
    cl,
    pick,
    gauss,
    ZONES,
    sideScore,
    order,
    pickSide,
    eleven,
    newMatch,
    aiToss,
    start,
    ball,
    run,
    winp,
    card,
    choices,
    legal,
    keeper,
    bowler,
    fixtures,
    blank,
    addTable,
    nrr,
    sorted,
    oneSeason,
    impBat,
    impBowl,
  };
})();
if (typeof module !== 'undefined') module.exports = E;
