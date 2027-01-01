// Playing online. One player's device runs the room (auction, AI teams, results). The others send their choices and see the outcome.
// Messages go through a public relay, scrambled with a key made from the room code. Settings are in settings.js on the website.
const CFG = Object.assign(
  { servers: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], user: '', pass: '' },
  window.ONLINE || {},
);
const CAN = !window.claude && !!(window.WebSocket && window.crypto && crypto.subtle);
const store = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  } catch (e) {
    return null;
  }
};
const PID = (() => {
  let p = store('go-pid');
  if (!p) {
    p = Math.random().toString(36).slice(2, 12);
    store('go-pid', p);
  }
  return p;
})();
const NKEY = 'going-once-online',
  NOW = () => Date.now();
let NET = null;

// ---- the wire: a very small MQTT client, one per relay
function pipe(url, topic, onMsg, onState) {
  const te = new TextEncoder(),
    td = new TextDecoder();
  let ws,
    buf = new Uint8Array(0),
    dead = false,
    wait = 800,
    heard = 0,
    timer;
  const str = (s) => {
    const b = te.encode(s);
    return [b.length >> 8, b.length & 255, ...b];
  };
  const pkt = (h, body) => {
    let n = body.length;
    const l = [];
    do {
      let d = n % 128;
      n = Math.floor(n / 128);
      if (n) d |= 128;
      l.push(d);
    } while (n);
    const o = new Uint8Array(1 + l.length + body.length);
    o[0] = h;
    o.set(l, 1);
    o.set(body, 1 + l.length);
    return o;
  };
  const me = {
    up: false,
    send(p) {
      if (!me.up) return;
      const t = str(topic),
        b = new Uint8Array(t.length + p.length);
      b.set(t);
      b.set(p, t.length);
      try {
        ws.send(pkt(0x30, b));
      } catch (e) {}
    },
    close() {
      dead = true;
      clearInterval(timer);
      try {
        ws.close();
      } catch (e) {}
    },
    kick() {
      if (!me.up && ws && ws.readyState > 1) open();
    },
  };
  function open() {
    if (dead) return;
    buf = new Uint8Array(0);
    try {
      ws = new WebSocket(url, 'mqtt');
    } catch (e) {
      return;
    }
    const w = ws;
    w.binaryType = 'arraybuffer';
    w.onopen = () => {
      heard = NOW();
      w.send(
        pkt(0x10, [
          ...str('MQTT'),
          4,
          CFG.user ? 0xc2 : 2,
          0,
          40,
          ...str('go' + Math.random().toString(36).slice(2, 14)),
          ...(CFG.user ? [...str(CFG.user), ...str(CFG.pass)] : []),
        ]),
      );
    };
    w.onmessage = (e) => {
      heard = NOW();
      const a = new Uint8Array(e.data),
        b = new Uint8Array(buf.length + a.length);
      b.set(buf);
      b.set(a, buf.length);
      buf = b;
      for (;;) {
        let i = 1,
          n = 0,
          m = 1,
          d;
        do {
          if (i >= buf.length) return;
          d = buf[i++];
          n += (d & 127) * m;
          m *= 128;
        } while (d & 128);
        if (buf.length < i + n) return;
        const h = buf[0] >> 4,
          x = buf.slice(i, i + n);
        buf = buf.slice(i + n);
        if (h === 2) {
          if (x[1]) return w.close();
          w.send(pkt(0x82, [0, 1, ...str(topic), 0]));
        } else if (h === 9) {
          me.up = true;
          wait = 800;
          onState();
        } else if (h === 3) onMsg(x.slice(2 + (x[0] << 8) + x[1]));
      }
    };
    w.onclose = () => {
      if (w !== ws) return;
      const was = me.up;
      me.up = false;
      if (was) onState();
      if (!dead) setTimeout(open, (wait = Math.min(9000, wait * 1.7)));
    };
    w.onerror = () => {};
  }
  timer = setInterval(() => {
    if (!me.up) return;
    if (NOW() - heard > 50000) return ws.close();
    try {
      ws.send(new Uint8Array([0xc0, 0]));
    } catch (e) {}
  }, 18000);
  open();
  return me;
}
const sha = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const squash = async (b, Z) =>
  new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(Z)).arrayBuffer());
const tidy = (k, v) => (typeof v === 'string' ? v.replace(/[<>"&]/g, '').slice(0, 400) : v); // text from other devices never becomes markup
async function wire(code) {
  const n = NET,
    h = [...(await sha('go-room|' + code))]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 28),
    key = await crypto.subtle.importKey('raw', await sha('go-key|' + code), 'AES-GCM', false, [
      'encrypt',
      'decrypt',
    ]),
    seen = new Set();
  let out = Promise.resolve(),
    inn = Promise.resolve();
  const get = (p) => {
    inn = inn.then(async () => {
      try {
        let b = new Uint8Array(
          await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.slice(0, 12) }, key, p.slice(12)),
        );
        const z = b[0];
        b = b.slice(1);
        if (z) b = await squash(b, new DecompressionStream('gzip'));
        const o = JSON.parse(new TextDecoder().decode(b), tidy);
        if (o.f === PID || seen.has(o.id_)) return;
        seen.add(o.id_);
        if (seen.size > 900) seen.delete(seen.values().next().value);
        if (NET === n) hear(o);
      } catch (e) {
        if (e && e.name !== 'OperationError') console.error(e);
      }
    });
  };
  n.pipes = CFG.servers.map((u) =>
    pipe(u, 'going-once/' + h, get, () => {
      if (NET !== n) return;
      if (n.pipes && n.pipes.some((p) => p.up)) {
        if (n.role === 'guest') hello();
        else pubRoom();
      }
      netBadge();
    }),
  );
  n.send = (o) => {
    o.f = PID;
    o.id_ = Math.random().toString(36).slice(2, 11);
    const js = new TextEncoder().encode(JSON.stringify(o));
    out = out.then(async () => {
      try {
        const z = js.length > 900 && window.CompressionStream ? 1 : 0,
          b = z ? await squash(js, new CompressionStream('gzip')) : js,
          q = new Uint8Array(b.length + 1);
        q[0] = z;
        q.set(b, 1);
        const iv = crypto.getRandomValues(new Uint8Array(12)),
          c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, q)),
          r = new Uint8Array(12 + c.length);
        r.set(iv);
        r.set(c, 12);
        n.pipes.forEach((p) => p.send(r));
      } catch (e) {
        console.error(e);
      }
    });
  };
}
const linked = () => !!(NET && NET.pipes && NET.pipes.some((p) => p.up));

// ---- the room
const host = () => !!NET && NET.role === 'host',
  guest = () => !!NET && NET.role === 'guest';
const pl = (t) => NET.pl.find((p) => p.t === t),
  who = (t) => {
    const p = pl(t);
    return p ? (p.id === PID ? 'you' : p.n) : TEAMS[t].city;
  };
const here = (t) => {
  const p = pl(t);
  return !!p && (p.id === PID || NOW() - (NET.seen[p.id] || 0) < 16000);
};
const hostHere = () => host() || NOW() - NET.hostAt < 18000;
const real = (t) => (NET ? NET.all.includes(t) : human(t));
const robo = (t) => !!NET.bot[t] || !here(t);
const newCode = () => {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789',
    r = crypto.getRandomValues(new Uint8Array(6));
  return [...r].map((x) => a[x % a.length]).join('');
};
function openNet(o) {
  NET = Object.assign(
    {
      role: 'guest',
      code: '',
      ep: 1,
      me: null,
      pl: [],
      all: [],
      set: { mode: 'mega', pace: 1 },
      rd: {},
      bat: [],
      auto: {},
      bot: {},
      seen: {},
      hostAt: NOW(),
      acts: {},
      done: {},
      q: 0,
      sig: '',
      ll: 0,
      sl: 0,
      at: 0,
      view: {},
      pr: {},
      want: {},
      ban: [],
      vote: { s: '', l: {} },
    },
    o,
  );
  NET.seen = {};
  NET.t0 = NOW();
  wire(NET.code).catch(() => toast('Online play needs a secure (https) page'));
  NET.tick = setInterval(beatNet, 1000);
}
function closeNet() {
  if (!NET) return;
  clearInterval(NET.tick);
  (NET.pipes || []).forEach((p) => p.close());
  NET = null;
  L = null;
  clearTimeout(liveT);
}
const keepNet = () => {
  if (!NET) return;
  const { role, code, ep, me, pl, all, set, rd, bat, auto, bot, koR, ban } = NET;
  store(
    NKEY,
    JSON.stringify({ role, code, ep, me, pl, all, set, rd, bat, auto, bot, koR, ban, S: S ? plain() : null }),
  );
  cloud('room');
};
const hello = () => NET.send && NET.send({ k: 'hi', n: H.name || 'Player', t: NET.me, j: NET.join });
function pubRoom() {
  if (!host() || !NET.send) return;
  const { ep, pl, all, set, rd, bat, auto, bot, ban, vote } = NET;
  NET.send({ k: 'room', ep, pl, all, set, rd, bat, auto, bot, ban, vote, on: S ? 1 : 0 });
}
function pubS(to) {
  if (!host() || !S || !NET.send) return;
  const o = { k: 'S', s: plain() };
  if (to) {
    o.to = to;
    o.q = NET.q;
  } else {
    o.q = ++NET.q;
    if (S.A) {
      NET.ll = S.A.log.length;
      NET.sl = (S.A.sets || []).length;
    }
    NET.scr = S.screen;
  }
  NET.send(o);
}
// a guest's choice: sent until the room confirms it
function act(x, done) {
  const a = Math.random().toString(36).slice(2, 10);
  NET.acts[a] = { x, done, at: 0, n: 0 };
  pushAct(a);
}
function pushAct(a) {
  const q = NET.acts[a];
  if (!q || !NET.send) return;
  q.at = NOW();
  q.n++;
  NET.send({ k: 'act', a, x: q.x });
}
function hear(o) {
  if (o.to && o.to !== PID) return;
  NET.seen[o.f] = NOW();
  if (o.k === 'room') {
    if (host()) {
      if (o.ep > NET.ep) {
        NET.role = 'guest';
        NET.hostAt = NOW();
        hello();
        toast('Someone else is running the room now');
      } else return;
    }
    if (o.ep < NET.ep) return;
    NET.hostAt = NOW();
    const was = NET.host,
      sig = JSON.stringify([NET.pl, NET.set, NET.rd, NET.bat, NET.auto, NET.bot, NET.all]);
    NET.host = o.f;
    ['ep', 'pl', 'all', 'set', 'rd', 'bat', 'auto', 'bot'].forEach((k) => (NET[k] = o[k]));
    NET.ban = o.ban || [];
    const ov = NET.vote;
    NET.vote = o.vote || { s: '', l: {} };
    if (S && S.screen === 'auction') {
      if (was === o.f)
        Object.keys(NET.vote.l).forEach((t) => (ov.s === NET.vote.s && ov.l[t]) || voteMsg(+t));
      skipBtn();
    }
    const m = NET.pl.find((p) => p.id === PID);
    if (m) {
      NET.me = m.t;
      NET.join = 0;
    } else if (!NET.asked || NOW() - NET.asked > 3000) {
      NET.asked = NOW();
      hello();
    }
    if (o.on && !S && !NET.pend && (!NET.askS || NOW() - NET.askS > 3000)) {
      NET.askS = NOW();
      hello();
    }
    if (was !== o.f || sig !== JSON.stringify([NET.pl, NET.set, NET.rd, NET.bat, NET.auto, NET.bot, NET.all]))
      netDraw();
    return;
  }
  if (o.k === 'S' && guest()) return takeS(o);
  if (o.k === 'auc' && guest()) return takeAuc(o);
  if (o.k === 'ok') {
    const q = NET.acts[o.a];
    if (q) {
      delete NET.acts[o.a];
      if (o.e) toast(o.e);
      if (q.done) q.done(!o.e);
    }
    return;
  }
  if (o.k === 'hb') {
    const p = NET.pl.find((p) => p.id === o.f);
    if (p && p.t != null) {
      NET.want[p.t] = o.w || null;
      tryDuel();
    }
    return;
  }
  if (o.k === 'cfg') {
    if (S && S.sea && real(o.t) && pl(o.t) && pl(o.t).id === o.f) takeCfg(o);
    return;
  }
  if (o.k === 'lv') return takeLive(o);
  if (o.k === 'cmd') return takeCmd(o);
  if (o.k === 'bye') {
    NET.seen[o.f] = 0;
    if (o.next === PID && guest() && o.f === NET.host) ACT.take();
    if (o.gone && host()) dropP(NET.pl.find((p) => p.id === o.f));
    return netDraw();
  }
  if (o.k === 'out') {
    if (guest() && o.f === NET.host) {
      ACT.leave2(1);
      toast('The host removed you from the room');
    }
    return;
  }
  if (!host()) return;
  if (o.k === 'hi') {
    if (NET.ban.includes(o.f)) {
      if (!o.j) return NET.send({ k: 'out', to: o.f });
      NET.ban = NET.ban.filter((x) => x !== o.f);
    }
    let p = NET.pl.find((p) => p.id === o.f);
    const fresh = !p;
    if (!p) {
      if (NET.pl.length >= 10) return;
      p = { id: o.f, n: '', t: null };
      NET.pl.push(p);
    }
    p.n = String(o.n || 'Player').slice(0, 16);
    if (fresh) toast(p.n + ' joined the room');
    pubRoom();
    if (S) pubS(o.f);
    if (fresh) netDraw();
    return;
  }
  if (o.k === 'act') {
    if (!(o.a in NET.done)) {
      const p = NET.pl.find((p) => p.id === o.f);
      let e = '';
      try {
        e = p ? doAct(p, o.x) || '' : 'Join the room first';
      } catch (x) {
        console.error(x.stack || x);
        e = 'That did not work';
      }
      NET.done[o.a] = e;
    }
    NET.send({ k: 'ok', to: o.f, a: o.a, e: NET.done[o.a] });
  }
}
// host only: a player is out for good, so the computer gets the team back
function dropP(p) {
  if (!p) return;
  const t = p.t;
  NET.pl = NET.pl.filter((q) => q !== p);
  if (t != null) {
    NET.all = NET.all.filter((x) => x !== t);
    [NET.rd, NET.bot, NET.auto, NET.want, NET.vote.l].forEach((o) => delete o[t]);
    NET.bat
      .filter((b) => !b.done && b.t.includes(t))
      .forEach((b) => {
        b.t = b.t.filter((x) => x !== t);
        if (!b.t.length) finish(b.i);
      });
  }
  pubRoom();
  keepNet();
}
// who runs the room when the host leaves: the next connected player, with a team once the game is on
const heir = () => NET.pl.find((p) => p.id !== PID && isOn(p) && (!S || NET.all.includes(p.t)));
function takeS(o) {
  if ((L && !L.done) || NET.cardUp) {
    NET.pend = o;
    return;
  }
  NET.pend = null;
  if (NET.me == null || !NET.all.includes(NET.me)) {
    NET.pend = o;
    return netDraw();
  }
  const old = S,
    mine = old && { star: old.star, watch: old.watch, ctl: old.ctl, odds: old.odds },
    t = NET.me,
    same = old && old.screen === o.s.screen;
  const cfg = NET.dirty && old && old.sea && o.s.sea ? getCfg(old) : null,
    kp = old && old.screen === 'retain' && same && old.keep && old.year === o.s.year ? old.keep[t] : null;
  S = o.s;
  S.humans = [t];
  S.ri = 0;
  S.xt = null;
  if (mine) {
    S.star =
      S.screen === 'auction' && !same
        ? [...new Set([...(mine.star || []), ...(mine.watch || [])])]
        : mine.star || [];
    S.watch = mine.watch || [];
    S.ctl = mine.ctl;
  } else ((S.star = []), (S.watch = []));
  if (cfg) takeCfg(cfg);
  if (kp && S.keep) S.keep[t] = kp;
  NET.q = o.q;
  syncP();
  keepNet();
  stampH = S.A && S.A.st === 'gap' ? stampOf() : '';
  if (same) keepY(draw);
  else {
    closeSheet();
    draw();
  }
}
function takeAuc(o) {
  if (!S || S.screen !== 'auction' || o.q !== NET.q + 1) {
    if (!NET.pend && (!NET.askS || NOW() - NET.askS > 1500)) {
      NET.askS = NOW();
      hello();
    }
    return;
  }
  NET.q = o.q;
  const A = S.A,
    n0 = A.n,
    h0 = A.hl || 0,
    l0 = A.lead;
  [
    'si',
    'ii',
    'cur',
    'price',
    'lead',
    'hist',
    'hl',
    'left',
    'tot',
    'st',
    'n',
    'acc',
    'was',
    'up',
    'note',
  ].forEach((k) => (A[k] = o[k]));
  if (o.tm) o.tm.forEach((x, i) => Object.assign(S.teams[i], x));
  if (o.dl.length) A.log = [...o.dl, ...A.log];
  if (A.log.length !== o.ll) {
    NET.askS = NOW();
    return hello();
  }
  stampH = A.st === 'gap' ? stampOf() : '';
  NET.bidN = '';
  NET.askEnd = NOW() + (o.at || 0) * 1000;
  const nl = n0 !== A.n;
  if (o.dl.length && !nl) {
    if (A.log[0][0] === 'sold') {
      snd.gavel();
      if (A.log[0][2] === NET.me) snd.won();
    } else snd.no();
  } else if (A.hl !== h0 && !nl && A.st === 'bid' && l0 !== A.lead) snd.bid();
  if (nl) keepNet();
  if (nl) {
    bids = 0;
    if (P[A.cur] && guide(P[A.cur]) >= 1200) snd.star();
  }
  upAuc(nl || o.dl.length > 0, A.hl !== h0);
}
function stampOf() {
  const l = S.A.log[0];
  if (!l) return '';
  return l[0] === 'sold'
    ? `<b>SOLD<small>${l[4] === 'rtm' ? 'Right to match: ' : ''}${TEAMS[l[2]].city}, ₹${cr(l[3])}${l[5] ? '<br>' + l[5] : ''}</small></b>`
    : '<b>UNSOLD</b>';
}
function aucPub() {
  const A = S.A;
  if (!A || S.screen !== 'auction') return;
  if (NET.scr !== 'auction' || (A.sets || []).length !== NET.sl) {
    NET.sig = '';
    return pubS();
  }
  hurry();
  const sig = [A.n, A.hist.length, A.st, A.price, A.lead, A.log.length, NET.cut].join();
  if (sig === NET.sig) return;
  const t = performance.now();
  if (skipTo && t - NET.at < 260) return;
  NET.sig = sig;
  NET.at = t;
  const dl = A.log.slice(0, A.log.length - NET.ll),
    o = {
      k: 'auc',
      q: ++NET.q,
      si: A.si,
      ii: A.ii,
      cur: A.cur,
      price: A.price,
      lead: A.lead,
      hist: A.hist.slice(-8),
      hl: A.hist.length,
      left: A.left,
      tot: A.tot,
      st: A.st,
      n: A.n,
      acc: A.acc,
      was: A.was,
      up: A.up,
      note: A.note,
      dl,
      ll: A.log.length,
      at: A.askT || 0,
    };
  if (dl.length) o.tm = S.teams.map((x) => ({ purse: x.purse, sq: x.sq, rtm: x.rtm }));
  NET.ll = A.log.length;
  NET.send && NET.send(o);
}
// each team's own settings
const getCfg = (s) => {
  const t = NET.me;
  return {
    k: 'cfg',
    t,
    xi: s.sea.xi[t] || null,
    skip: s.skip[t] || null,
    focus: s.focus[t] || [],
    ip: (s.sea.ip || {})[t] || null,
  };
};
function takeCfg(o) {
  const t = o.t,
    own = new Set(ids(t)),
    ok = (l) => Array.isArray(l) && l.every((i) => own.has(i));
  if (o.xi && ok(o.xi) && o.xi.length === 12) S.sea.xi[t] = o.xi;
  else if (!o.xi) delete S.sea.xi[t];
  if (o.skip && ok(o.skip.filter((i) => i != null))) S.skip[t] = o.skip;
  if (ok(o.focus)) S.focus[t] = o.focus.slice(0, 3);
  if (o.ip && ok(o.ip)) (S.sea.ip = S.sea.ip || {})[t] = o.ip;
}
let cfgT;
function netSave() {
  // called by every save()
  if (host()) {
    clearTimeout(NET.st);
    NET.st = setTimeout(() => {
      if (!host()) return;
      if (!(S && S.screen === 'auction' && NET.scr === 'auction') && !NET.quiet) pubS();
      keepNet();
    }, 160);
  }
  if (S && S.sea && S.screen !== 'retain') {
    NET.dirty = 1;
    clearTimeout(cfgT);
    cfgT = setTimeout(() => {
      if (NET && S && S.sea) {
        NET.dirty = 0;
        NET.send && NET.send(getCfg(S));
        keepNet();
      }
    }, 260);
  }
}
// run a step of the career for every real team at once, then go back to showing only ours
function withAll(f) {
  NET.hold = 1;
  S && (S.humans = [...NET.all]);
  try {
    f();
  } finally {
    NET.hold = 0;
  }
  S.humans = [NET.me];
  S.ri = 0;
  save();
  if (!L && !NET.cardUp) draw();
  pubRoom();
}

// ---- what the room does with a choice
function doAct(p, x) {
  const t = p.t,
    A = S && S.A;
  if (x.t === 'team') {
    if (S && NET.all.includes(p.t)) return 'The game has started';
    if (NET.pl.some((q) => q.t === x.v)) return 'That team is taken';
    if (!(x.v >= 0 && x.v < 10)) return 'Pick a team';
    p.t = x.v;
    if (S) {
      NET.all = [...NET.all, x.v];
      NET.rd[x.v] = 0;
    }
    pubRoom();
    if (S) pubS(p.id);
    netDraw();
    return;
  }
  if (t == null || !S) return 'Pick a team first';
  if (x.t === 'keep') {
    if (S.screen !== 'retain') return;
    const k = [...new Set(x.keep)].filter((i) => S.con[t].some((q) => q[0] === i));
    if (
      k.length > S.lim ||
      keepCost(t, k) > S.base[t] ||
      k.filter((i) => P[i].os).length > MAXOS ||
      (S.mega && k.filter((i) => P[i].un).length > 2)
    )
      return 'That list breaks the rules';
    S.keep[t] = k;
    NET.rd[t] = x.rd ? 1 : 0;
    pubRoom();
    return ready();
  }
  if (x.t === 'bid') {
    if (!A || A.n !== x.n || A.st !== 'bid') return 'Too late, the hammer fell';
    unpass(t);
    if (A.lead === t) return;
    const np = nextPrice();
    if (x.p < np) return `Beaten to it. ${TEAMS[A.lead].city} bid ₹${cr(A.price)} first`;
    const pr = Math.min(x.p, np + 100);
    if (!can(t, P[A.cur], pr)) return 'You cannot afford that';
    delete NET.bot[t];
    bid(t, pr);
    snd.bid();
    upAuc(false, 1);
    aucPub();
    return;
  }
  if (x.t === 'pass') {
    if (A && A.n === x.n) passed(t);
    return;
  }
  if (x.t === 'vote') {
    if (!A || S.screen !== 'auction' || x.s !== setNo()) return 'That set is over';
    return vote(t, x.v);
  }
  if (x.t === 'ans') {
    if (A && A.st === x.st && decider() === t) answer(x.v, x.up);
    return;
  }
  if (x.t === 'bot') {
    NET.bot[t] = x.v ? 1 : 0;
    pubRoom();
    if (x.v && asking() && decider() === t) {
      settle();
      upAuc(true);
      aucPub();
    }
    allBots();
    return;
  }
  if (x.t === 'auto') {
    NET.auto[t] = x.v ? 1 : 0;
    pubRoom();
    if (x.v) runAuto();
    return;
  }
  if (x.t === 'quick') {
    const b = NET.bat.find((b) => b.i === x.i);
    if (b && !b.done && b.t.includes(t)) return finish(x.i);
    return;
  }
  if (x.t === 'res') {
    const b = NET.bat.find((b) => b.i === x.i),
      f = S.sea && S.sea.fx[x.i];
    if (!b || b.done || !f || f.c || !b.t.includes(t) || x.m.h !== f.h || x.m.a !== f.a || !x.m.res) return;
    return finish(x.i, x.m);
  }
}
const ready = () => {
  if (S.screen === 'retain' && NET.all.every((t) => NET.rd[t] || !here(t))) {
    NET.rd = {};
    NET.bot = {};
    withAll(lockKeep);
  } else netDraw();
};
const decider = () => {
  const A = S.A;
  return A.st === 'raise' ? A.lead : P[A.cur].prev;
};
function answer(v, up) {
  const A = S.A;
  A.askT = 0;
  if (A.st === 'rtm') rtm(!!v);
  else if (A.st === 'match') match(!!v);
  else raise(can(A.lead, P[A.cur], up) && up >= A.price ? up : A.price);
  upAuc(true);
  aucPub();
}
function passed(t) {
  const A = S.A;
  if (!NET.pass || NET.pass.n !== A.n) NET.pass = { n: A.n, l: {} };
  NET.pass.l[t] = 1;
  if (A.st === 'bid' && NET.all.every((x) => NET.pass.l[x] || auto(x))) {
    instant();
    endAt = 0.7;
    upAuc(true);
    aucPub();
  }
}
const unpass = (t) => NET.pass && delete NET.pass.l[t];
// one player leads and the others have passed: the computer teams answer fast, or the clock runs down fast
function hurry() {
  const A = S.A,
    l = NET.pass && NET.pass.n === A.n ? NET.pass.l : {};
  if (A.st !== 'bid' || skipTo || !Object.keys(l).length) return;
  if (!NET.all.includes(A.lead) || auto(A.lead) || l[A.lead]) return;
  if (!NET.all.every((t) => t === A.lead || l[t] || auto(t))) return;
  const more = A.reach || keen().length > 0,
    k = [A.n, A.hist.length, more].join('/');
  if (NET.cut === k) return;
  NET.cut = k;
  if (more) aiAt = Math.min(aiAt, 0.4 + Math.random() * 0.6);
  else A.left = Math.min(A.left, 2);
}
// skipping a set: everyone at the table has to agree
const setNo = () => S.year + '/' + S.A.si,
  voted = (t) => NET.vote.s === setNo() && !!NET.vote.l[t],
  voters = () => NET.all.filter((t) => !robo(t)),
  votes = () => voters().filter(voted).length + '/' + voters().length,
  agreed = () => voters().length > 0 && voters().every(voted);
const voteMsg = (t) =>
  toast(
    `${t === NET.me ? 'You' : who(t)} voted to skip this set, ${votes()}${agreed() ? '. Skipping it now' : ''}`,
  );
function vote(t, on) {
  if (skipTo) return;
  if (NET.vote.s !== setNo()) NET.vote = { s: setNo(), l: {} };
  if (on) {
    NET.vote.l[t] = 1;
    voteMsg(t);
  } else delete NET.vote.l[t];
  tally();
  pubRoom();
  skipBtn();
}
function tally() {
  if (host() && S && S.screen === 'auction' && !skipTo && agreed()) skipTo = 'set';
}
function skipBtn() {
  const b = $('.bar [data-a=skip]'),
    e = $('#skv');
  if (!b || !S || S.screen !== 'auction') return;
  b.textContent = voters().some(voted) ? 'Skip ' + votes() : 'Skip';
  const h = e && voteHtml();
  if (e && e.was !== h) e.innerHTML = e.was = h;
}
const voteHtml = () =>
  NET.bot[NET.me]
    ? '<p class="dim">Your scout is bidding for you, so the others decide without your vote.</p>'
    : `<p style="margin:0 0 10px">Everyone still bidding has to agree. The computer teams then buy the rest of this set quickly, and you are still asked about right to match. Votes so far: <b>${votes()}</b></p><button class="go" style="width:100%" data-a="vote" ${agreed() ? 'disabled' : ''}>${agreed() ? 'Skipping this set…' : voted(NET.me) ? 'Take back my vote' : 'Vote to skip this set'}</button>`;
function allBots() {
  if (S.screen === 'auction' && skipTo !== 'end' && NET.all.every((t) => NET.bot[t])) {
    skipTo = 'end';
    scout = true;
    if (asking()) settle();
  }
}

// ---- matchdays: AI games are played at once, and every real side gets its next match to play when it likes
const simF = (f) => {
  const m = mk(f);
  if (!m.done) {
    E.start(m);
    E.run(m);
  }
  record(f, m);
};
function advance() {
  if (!host() || !S.sea || NET.bat.some((b) => !b.done)) return;
  const s = S.sea,
    was = S.screen;
  if (was === 'live') S.screen = 'season';
  NET.bat = [];
  const busy = new Set();
  while (S.screen === 'season') {
    const f = s.fx.find((f) => !f.c && !busy.has(f));
    if (!f) break;
    if ([...busy].some((b) => [b.h, b.a].some((t) => t === f.h || t === f.a))) break;
    const r = [f.h, f.a].filter((t) => NET.all.includes(t));
    if (f.ko && NET.koR !== S.year) {
      NET.koR = S.year;
      NET.auto = {};
    }
    if (!r.length || r.every((t) => NET.auto[t])) {
      simF(f);
      continue;
    }
    busy.add(f);
    NET.bat.push({ i: s.fx.indexOf(f), t: r });
  }
  if (S.screen === 'champ') NET.bat = [];
  pubRoom();
  save();
  if (!L && !NET.cardUp) draw();
}
function finish(i, m) {
  const b = NET.bat.find((b) => b.i === i),
    f = S.sea.fx[i];
  if (!b || b.done || f.c) return;
  const live = S.screen === 'live';
  if (live) S.screen = 'season';
  if (m) record(f, Object.assign(m, { h2h: S.h2h, form: S.sea.form }));
  else simF(f);
  if (live && S.screen === 'season') S.screen = 'live';
  b.done = 1;
  delete NET.view[i];
  pubRoom();
  save();
  if (NET.bat.every((b) => b.done)) advance();
  else if (!L && !NET.cardUp) netDraw();
}
const runAuto = () =>
  NET.bat
    .filter(
      (b) =>
        !b.done &&
        b.t.every((t) => NET.auto[t]) &&
        !(NET.view[b.i] && NOW() - NET.view[b.i].at < 20000) &&
        !(L && L.i === b.i),
    )
    .forEach((b) => finish(b.i));
const myBat = () => NET.bat.find((b) => !b.done && b.t.includes(NET.me) && S.sea.fx[b.i] && !S.sea.fx[b.i].c);
const netNext = () => {
  const b = myBat() || NET.bat.find((b) => !b.done && S.sea.fx[b.i] && !S.sea.fx[b.i].c);
  if (b) return b.i;
  const i = nxt();
  return i < 0 ? S.sea.fx.length - 1 : i;
};
const upNext = () => (NET ? netNext() : nxt());
const duelOf = (b) => (b.t.length > 1 ? b.t.find((t) => t !== NET.me) : null);
// in a head-to-head one of the two devices runs the match: the room's own if it is playing, else the home side's
const runs = (f) => {
  const hs = NET.pl.find((p) => p.id === (host() ? PID : NET.host));
  const t = hs && [f.h, f.a].includes(hs.t) ? hs.t : f.h;
  return t === NET.me;
};
function tryDuel() {
  if (!S || !S.sea || L || NET.cardUp) return;
  const b = myBat();
  if (!b) return;
  const r = duelOf(b),
    w = NET.pr[b.i],
    o = NET.want[r];
  if (r == null) return;
  if (S.screen !== 'season') return;
  netBtns();
  if (!w || !o || o.i !== b.i) return;
  if (runs(S.sea.fx[b.i])) {
    if (w === 'q' && o.v === 'q') {
      delete NET.pr[b.i];
      return host() ? finish(b.i) : act({ t: 'quick', i: b.i });
    }
    if (w === 'p' && o.v === 'p') {
      delete NET.pr[b.i];
      goLive(S.sea.fx[b.i], b.i, r);
    }
  }
}
const pulse = () => {
  const b = S && S.sea && !L ? myBat() : null;
  NET.send && NET.send({ k: 'hb', w: b && NET.pr[b.i] ? { i: b.i, v: NET.pr[b.i] } : null });
};
let bn = 0;
function beatNet() {
  if (!NET || !NET.send) return;
  bn++;
  if (bn % 3 === 0) {
    pulse();
    if (host()) pubRoom();
  }
  for (const a in NET.acts) {
    const q = NET.acts[a];
    if (NOW() - q.at > 2500) {
      if (q.n >= 20) {
        delete NET.acts[a];
        continue;
      }
      pushAct(a);
    }
  }
  if (S && S.screen === 'auction') {
    tally();
    skipBtn();
  }
  const on =
    NET.pl.map((p) => (p.id === PID || NOW() - (NET.seen[p.id] || 0) < 16000 ? 1 : 0)).join('') +
    hostHere() +
    linked();
  if (on !== NET.on) {
    NET.on = on;
    netDraw();
    if (host() && S && S.screen === 'retain' && NOW() - NET.t0 > 20000) ready();
  }
  if (L && L.watch) {
    NET.send({ k: 'cmd', c: 'wt', m: L.i });
    if (NOW() - L.at > 14000) {
      L = null;
      toast('That match has gone quiet');
      draw();
    }
  }
  if (L && L.mir && !L.watch) {
    // the device running this match has left the room
    const p = pl([L.f.h, L.f.a].find((t) => t !== NET.me));
    if (!p || NET.seen[p.id] === 0) ACT.unwatch();
  }
  if (L && L.net && L.wait && NOW() > L.wait.till) {
    if (L.wait.them) theirsDone();
    if (L && L.wait && L.wait.me) mineTimed();
  }
  if (L && L.net && L.wait && L.wait.them && !here(L.net.t)) theirsDone();
  if (host() && S && S.sea && S.screen === 'season' && !NET.bat.length) advance();
}

// ---- a live match on two screens
const slim = (m) => {
  const { h2h, form, day, ...r } = m,
    n = m.inn[m.inn.length - 1];
  return { ...r, td: n && n.this.done ? 1 : 0 };
};
const fat = (m) => {
  m.h2h = S.h2h;
  m.form = S.sea.form;
  m.day = {};
  const n = m.inn[m.inn.length - 1];
  if (n && m.td) n.this.done = true;
  return m;
};
function sendLv(e) {
  if (!NET || !L || L.mir || L.i == null) return;
  const m = L.m,
    n = m.inn[m.inn.length - 1],
    t = NOW();
  if (L.net || L.eyes > t) {
    L.sent = t;
    NET.send({
      k: 'lv',
      i: L.i,
      e: e
        ? { t: e.t, br: e.br, wt: e.wt, z: e.z, mile: e.mile, bat: e.bat, bowl: e.bowl, f: e.f }
        : null,
      m: slim(m),
      com: L.com.slice(0, 14),
      it: L.it,
      fd: L.fd,
      sp: L.sp,
      st:
        L.stop && L.wait
          ? { k: L.stop.k, rec: L.stop.rec, pick: L.stop.pick, id: L.stop.id, me: L.wait.them ? 1 : 0 }
          : null,
      to: null,
    });
  } else if (!L.tick || t - L.tick > 4000) {
    L.tick = t;
    NET.send({ k: 'lv', i: L.i, s: n ? `${TEAMS[n.t].code} ${n.r}/${n.w}, ${ovs(n.b)} ov` : 'Toss' });
  }
}
function takeLive(o) {
  const n = o.m && o.m.inn[o.m.inn.length - 1];
  NET.view[o.i] = { at: NOW(), s: o.s || (n ? `${TEAMS[n.t].code} ${n.r}/${n.w}, ${ovs(n.b)} ov` : 'Toss') };
  if (!S || !S.sea) return;
  const f = S.sea.fx[o.i];
  if (!f) return;
  const mineToo = [f.h, f.a].includes(NET.me) && NET.bat.some((b) => b.i === o.i && b.t.length > 1);
  if (!L && mineToo && o.m && !o.end && !f.c) {
    L = { f, i: o.i, mir: 1, sp: 1, pause: false, it: {}, fd: {}, com: [], stage: 'toss', at: NOW() };
    delete NET.pr[o.i];
    S.screen = 'live';
    liveTab = 'com';
    cmd({ c: 'ctl', v: ctl() });
    if (!n && !(o.st && o.st.me)) waiting();
  }
  if (!L || L.i !== o.i || !L.mir) {
    if (S.screen === 'season' && !L) netBtns();
    return;
  }
  L.at = NOW();
  if (L.watch) o.st = null;
  if (o.end) {
    const c = o.end;
    clearTimeout(liveT);
    S.screen = 'season';
    closeSheet();
    return showResult(f, c);
  }
  if (!o.m) return;
  const had = L.m,
    op = human(f.h) ? f.a : f.h;
  L.m = fat(o.m);
  L.com = o.com;
  L.sp = o.sp;
  const mine = L.stop && o.st && o.st.id === L.stop.id;
  if (!mine) {
    L.it = { ...o.it };
    L.fd = { ...o.fd };
  } else {
    L.it[op] = o.it[op];
    L.fd[op] = o.fd[op];
  }
  if (n && !$('#sb')) {
    L.stage = 'play';
    drawLive();
  }
  if (o.st && o.st.me) {
    if (!mine) {
      L.stop = o.st;
      L.sentId = null;
      L.atBreak = o.st.k === 'break';
      L.lastInn = L.m.inn[L.m.inn.length - 2];
      L.ip = null;
      const go = () => {
        if (L && L.stop && L.stop.id === o.st.id) showStop();
      };
      L.fly ? (liveT = setTimeout(go, 900)) : go();
    } else if (!L.ip && L.sentId !== o.st.id && L.m.used[NET.me] && !(had && had.used[NET.me])) showStop();
  } else if (L.stop) {
    L.stop = null;
    L.atBreak = false;
    L.ip = null;
    closeSheet();
  }
  if (o.st && !o.st.me && !L.watch) {
    if (L.waitId !== o.st.id) {
      L.waitId = o.st.id;
      clearTimeout(liveT);
      liveT = setTimeout(
        () => {
          if (L && L.waitId === o.st.id && !L.stop) waiting();
        },
        L.fly ? 900 : 0,
      );
    }
  } else if (!o.st && L.waitId) {
    L.waitId = null;
    closeSheet();
  }
  if (o.e && n) {
    clearTimeout(liveT);
    L.fly = true;
    const k = (L.tok = (L.tok || 0) + 1);
    play(o.e, k, () => {
      L.fly = false;
    });
  } else if (!L.fly && n) upLive();
}
const waitTx = {
  toss: 'the toss',
  sheet: 'a team sheet',
  bat: 'the next batter',
  over: 'the next over',
  break: 'the second innings',
  impR: 'an impact player',
};
function waiting() {
  const s = L.stop,
    t = L.net ? L.net.t : [L.f.h, L.f.a].find((x) => x !== NET.me);
  sheet(
    `<h2>Waiting for ${esc(who(t))}</h2><p class="dim" style="margin-top:8px">${TEAMS[t].city} are deciding${s && waitTx[s.k] ? ' on ' + waitTx[s.k] : ''}. If nothing comes in 40 seconds, their captain decides.</p>`,
    1,
  );
}
const cmd = (o) => NET.send({ k: 'cmd', m: L ? L.i : null, ...o });
function showStop() {
  // the other device asks for our decision
  const k = L.stop.k;
  if (k === 'toss') return tossSheet();
  if (k === 'sheet') {
    L.ts = { t: NET.me, xi: L.m.xi[NET.me].slice(), sub: L.m.sub[NET.me].slice(), sel: null };
    return drawTeamSheet();
  }
  if (k === 'break') return pauseBreak();
  if (k === 'impR') return openImp(NET.me);
  drawStop();
}
function reply(o) {
  const id = L.stop.id;
  cmd({ c: 'dec', id, ...o });
  L.sentId = id;
  L.waitId = id;
  closeSheet();
  waiting();
}
function hold(k, me, them, x) {
  L.stop = { k, id: Math.random().toString(36).slice(2, 8), ...x };
  L.wait = { me, them: them && here(L.net.t), till: NOW() + 40000 };
  sendLv();
  if (!L.wait.me && !L.wait.them) return onward();
  if (!L.wait.me) waiting();
}
function onward() {
  if (!L || !L.wait) return;
  if (L.wait.me || L.wait.them) {
    if (!L.wait.me && !L.ip) waiting();
    return;
  }
  const k = L.stop.k;
  L.stop = null;
  L.wait = null;
  closeSheet();
  if (k === 'sheet') {
    L.stage = 'play';
    drawLive();
    return newBall();
  }
  if (k === 'break') {
    L.atBreak = false;
    return newBall();
  }
  if (k === 'toss') return toss(L.pickT);
  nextStop();
}
const mineDone = () => {
  if (!L.wait) return;
  L.wait.me = false;
  onward();
};
const theirsDone = () => {
  if (!L || !L.wait) return;
  L.wait.them = false;
  onward();
};
const mineTimed = () => {
  const k = L.stop.k;
  if (L.ip) {
    L.ip = null;
  }
  if (k === 'bat' || k === 'over') return stopGo();
  if (k === 'sheet') return tsok();
  mineDone();
};
function takeCmd(o) {
  if (!L || L.i !== o.m || L.mir) return;
  const p = NET.pl.find((p) => p.id === o.f);
  if (o.c === 'wt') {
    const nu = !(L.eyes > NOW());
    L.eyes = NOW() + 9000;
    if (nu) sendLv();
    return;
  }
  if (!L.net || !p || p.t !== L.net.t) return;
  const t = p.t,
    m = L.m,
    n = m.inn[m.inn.length - 1];
  if (o.c === 'ctl') {
    L.net.ctl = o.v;
    m.man[t] = o.v ? 1 : 0;
    if (!o.v && L.wait && L.wait.them && ['bat', 'over', 'impR', 'sheet'].includes(L.stop.k)) theirsDone();
    return;
  }
  if (o.c === 'it') L.it[t] = o.v;
  else if (o.c === 'fd') L.fd[t] = o.v;
  else if (o.c === 'nb') {
    if (n && n.o === t) n.next = o.v;
  } else if (o.c === 'sp') L.sp = o.v;
  else if (o.c === 'ask') L.askR = !L.askR;
  else if (o.c === 'imp') {
    const u = E.bring(m, t, o.in, o.out, o.now);
    if (u) {
      L.com.unshift(['', '', subLine(u)]);
      toast(`${TEAMS[t].city}: ${P[u.in].sh} on for ${P[u.out].sh}`);
      if (L.stop && L.stop.k === 'bat' && n.t === t) {
        L.stop.pick = L.stop.rec = n.fresh[0];
      }
    }
  } else if (o.c === 'dec') {
    if (!L.stop || o.id !== L.stop.id || !L.wait || !L.wait.them) return;
    const k = L.stop.k;
    if (k === 'toss') L.pickT = o.v === 'bat' ? 'bat' : 'bowl';
    if (k === 'sheet' && o.xi) {
      const own = new Set(fit(t)),
        all = [...o.xi, ...o.sub];
      if (
        o.xi.length === 11 &&
        new Set(all).size === all.length &&
        all.every((i) => own.has(i)) &&
        o.xi.filter((i) => P[i].os).length < 5
      )
        E.setSide(m, t, o.xi, o.sub);
    }
    if (k === 'bat' && o.v != null && n.t === t) {
      if (E.sendIn(m, o.v)) L.com.unshift(['', '', `${P[o.v].n} walks in`]);
    }
    if (k === 'over') {
      if (o.it != null) L.it[t] = o.it;
      if (o.fd != null) L.fd[t] = o.fd;
      if (n.o === t && E.legal(m, n).includes(o.v)) {
        n.cb = o.v;
        L.com.unshift(['', '', `${P[n.cb].n} has the ball`]);
      }
    }
    return theirsDone();
  }
  upLive();
  sendLv();
}
// where each side's choices come from in the current match
const ctlOf = (t) => (human(t) ? ctl() : L && L.net && L.net.t === t && here(t) ? L.net.ctl : 0);

// ---- buttons that mean something different online. Returns true when dealt with here.
function netAct(a, v, b) {
  const A = S && S.A,
    me = NET.me,
    mir = L && L.mir;
  switch (a) {
    case 'bid':
    case 'jump':
      if (host()) {
        delete NET.bot[me];
        unpass(me);
        NET.passN = 0;
        return false;
      }
      if (A.st === 'bid' && A.lead !== me) {
        const n = A.n,
          p = nextPrice() + (a === 'jump' ? 100 : 0);
        if (NET.bidN === n + '/' + p) return true;
        NET.bidN = n + '/' + p;
        NET.passN = 0;
        act({ t: 'bid', n, p });
        snd.mine();
        drawDock();
      }
      return true;
    case 'pass':
      NET.passN = A.n;
      host() ? passed(me) : act({ t: 'pass', n: A.n });
      drawDock();
      return true;
    case 'rtm':
    case 'match':
      host() ? answer(v === '1') : act({ t: 'ans', st: A.st, v: v === '1' ? 1 : 0 });
      return true;
    case 'raise':
      host() ? answer(1, A.up) : act({ t: 'ans', st: A.st, v: 1, up: A.up });
      return true;
    case 'skip':
      botSheet();
      return true;
    case 'vote': {
      const on = voted(me) ? 0 : 1;
      closeSheet();
      host() ? vote(me, on) : act({ t: 'vote', s: setNo(), v: on });
      return true;
    }
    case 'bot': {
      const on = !NET.bot[me];
      closeSheet();
      NET.bot[me] = on ? 1 : 0;
      if (host()) {
        pubRoom();
        if (on && asking() && decider() === me) {
          settle();
          upAuc(true);
        }
        allBots();
      } else act({ t: 'bot', v: on ? 1 : 0 });
      drawDock();
      return true;
    }
    case 'keep':
      if (NET.rd[me]) {
        NET.rd[me] = 0;
        host() ? pubRoom() : act({ t: 'keep', keep: S.keep[me], rd: 0 });
      }
      return false;
    case 'lock': {
      const on = !NET.rd[me];
      NET.rd[me] = on ? 1 : 0;
      if (host()) {
        pubRoom();
        ready();
      } else {
        act({ t: 'keep', keep: S.keep[me], rd: on ? 1 : 0 }, (ok) => {
          if (!ok) {
            NET.rd[me] = 0;
            netDraw();
          }
        });
        netDraw();
      }
      return true;
    }
    case 'lockall':
      NET.all.forEach((t) => (NET.rd[t] = 1));
      ready();
      return true;
    case 'noauc':
      host() && withAll(skipAuction);
      return true;
    case 'begin':
      host() && ((NET.bat = []), withAll(newSeason), advance());
      return true;
    case 'career':
      host() && ((NET.bat = []), (NET.rd = {}), withAll(offSeason));
      return true;
    case 'toretain':
      host() &&
        withAll(() => {
          S.screen = 'retain';
        });
      return true;
    case 'quit':
      ACT.leave();
      return true;
    case 'room':
      roomSheet();
      return true;
    case 'home':
    case 'restart':
    case 'restart2':
    case 'again':
    case 'job':
    case 'job2':
      return true;
    case 'sim': {
      const q = myBat();
      if (!q) return true;
      if (duelOf(q) != null) {
        NET.pr[q.i] = NET.pr[q.i] === 'q' ? null : 'q';
        pulse();
        netBtns();
        tryDuel();
      } else host() ? finish(q.i) : act({ t: 'quick', i: q.i });
      return true;
    }
    case 'live': {
      const q = myBat();
      if (!q) return true;
      const r = duelOf(q);
      if (r != null && here(r)) {
        NET.pr[q.i] = NET.pr[q.i] === 'p' ? null : 'p';
        pulse();
        netBtns();
        tryDuel();
      } else goLive(S.sea.fx[q.i], q.i);
      return true;
    }
    case 'hub':
      NET.cardUp = 0;
      if (NET.pend && guest()) takeS(NET.pend);
      else draw();
      return true;
  }
  if (mir)
    switch (a) {
      case 'toss':
        reply({ v });
        return true;
      case 'tsok': {
        const q = L.ts,
          x = q.xi.map((i) => P[i]);
        if (x.filter((p) => p.os).length > 4) {
          toast('Only four overseas players can start');
          return true;
        }
        if (!x.some((p) => p.role === 'K')) {
          toast('You need a wicketkeeper in the eleven');
          return true;
        }
        if (x.filter((p) => p.bowl >= 50).length < 4) {
          toast('Pick at least four bowlers in the eleven');
          return true;
        }
        reply({ xi: q.xi, sub: q.sub });
        return true;
      }
      case 'sgo':
      case 'sfast': {
        const n = atNow(),
          q = L.stop;
        reply(
          q.k === 'bat'
            ? { v: q.pick }
            : {
                v: human(n.o) ? n.cb : null,
                it: human(n.t) ? L.it[me] || 0 : null,
                fd: human(n.o) ? L.fd[me] || 0 : null,
              },
        );
        return true;
      }
      case 'resume':
        reply({});
        return true;
      case 'it':
        L.it[me] = +v;
        cmd({ c: 'it', v: +v });
        drawTac();
        return true;
      case 'fd':
        L.fd[me] = +v;
        cmd({ c: 'fd', v: +v });
        upLive();
        return true;
      case 'nb':
        atNow().next = v === '' ? null : +v;
        cmd({ c: 'nb', v: v === '' ? null : +v });
        drawTac();
        return true;
      case 'spd':
        L.sp = +v;
        cmd({ c: 'sp', v: +v });
        drawLd();
        return true;
      case 'sctl':
        S.ctl = +v;
        cmd({ c: 'ctl', v: +v });
        if (!+v && L.stop && L.stop.k !== 'break' && L.stop.k !== 'toss') {
          L.stop = null;
          closeSheet();
        }
        upLive();
        return true;
      case 'ip':
        if (L.stop && E.open(L.m, me)) openImp(me);
        else {
          L.ask = L.ask == null ? me : null;
          cmd({ c: 'ask' });
          upLive();
        }
        return true;
      case 'ipgo': {
        const q = L.ip;
        cmd({ c: 'imp', in: q.in, out: q.out, now: q.now });
        L.ip = null;
        L.ask = null;
        if (L.stop && L.stop.k === 'impR') reply({});
        else {
          closeSheet();
          toast('Sent');
        }
        return true;
      }
      case 'ipno':
        L.ip = null;
        if (L.stop && L.stop.k === 'impR') {
          L.ask = null;
          reply({});
        } else showStop();
        return true;
      case 'over':
      case 'fin':
      case 'pp':
        return true;
    }
  return false;
}
Object.assign(ACT, {
  onl() {
    onlineSheet();
  },
  mkroom() {
    if (!nameOk()) return;
    closeSheet();
    openNet({ role: 'host', code: newCode(), pl: [{ id: PID, n: H.name, t: H.humans[0] }], me: H.humans[0] });
    NET.host = PID;
    S = null;
    syncP();
    keepNet();
    draw();
  },
  jnroom() {
    const c = ($('#rcode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!nameOk()) return;
    if (c.length !== 6) return toast('The room code has six letters and numbers');
    joinRoom(c);
  },
  rejoin() {
    try {
      closeSheet();
      const o = JSON.parse(store(NKEY)),
        s = o.S;
      delete o.S;
      S = s;
      if (S) S.humans = [o.me];
      syncP();
      openNet(o);
      if (o.role === 'host') {
        NET.host = PID;
        NET.q = Math.floor(NOW() / 1000) % 1e6;
      }
      boot();
    } catch (e) {
      toast('That room could not be reopened');
    }
  },
  lteam(v) {
    const t = +v;
    if (NET.pl.some((p) => p.t === t && p.id !== PID)) return toast('That team is taken');
    if (host()) {
      const p = NET.pl.find((p) => p.id === PID);
      p.t = NET.me = t;
      pubRoom();
      netDraw();
    } else act({ t: 'team', v: t });
  },
  lmode(v) {
    NET.set.mode = v;
    pubRoom();
    netDraw();
  },
  lpace(v) {
    NET.set.pace = +v;
    pubRoom();
    netDraw();
  },
  lstart() {
    if (NET.me == null) return toast('Pick a team first');
    const l = NET.pl.filter((p) => p.t != null);
    NET.all = l.map((p) => p.t);
    NET.rd = {};
    NET.bat = [];
    NET.auto = {};
    NET.bot = {};
    NET.koR = 0;
    NET.hold = 1;
    try {
      newGame(NET.set.mode, [...NET.all], NET.set.pace);
    } finally {
      NET.hold = 0;
    }
    S.humans = [NET.me];
    S.ri = 0;
    pubRoom();
    save();
    draw();
  },
  room() {
    roomSheet();
  },
  cprm() {
    const u = location.href.split('#')[0] + '#room-' + NET.code;
    navigator.clipboard.writeText(u).then(
      () => toast('Invite link copied'),
      () => toast('Room code: ' + NET.code),
    );
  },
  leave() {
    const q = host() && heir(),
      run = !host()
        ? ''
        : q
          ? `${esc(q.n)} runs the room after you. `
          : S
            ? 'Nobody else is connected to run the room, so it waits until you come back or one of them takes over. '
            : '';
    sheet(
      S
        ? `<h2>Leave the room?</h2><p style="margin:10px 0 16px">${run}Leave for now and the computer looks after your team until you rejoin from the first screen. Leave for good and you give up your team.</p><div class="acts" style="grid-template-columns:1fr 1fr"><button class="go" data-a="leave2">Leave for now</button><button data-a="leave2" data-v="1">Leave for good</button></div><button class="ghost" style="width:100%;margin-top:10px" data-a="close">Stay</button>`
        : `<h2>Leave the room?</h2><p style="margin:10px 0 16px">${run}Your team is free for someone else.</p><div class="acts" style="grid-template-columns:1fr 1fr"><button data-a="close">Stay</button><button class="go" data-a="leave2" data-v="1">Leave</button></div>`,
    );
  },
  leave2(v) {
    const q = host() && heir();
    if (q) pubS();
    NET.send && NET.send({ k: 'bye', gone: v ? 1 : 0, next: q ? q.id : null });
    if (q) NET.role = 'guest';
    v ? store(NKEY, null) : keepNet();
    const n = NET;
    setTimeout(() => (n.pipes || []).forEach((p) => p.close()), 400);
    clearInterval(n.tick);
    NET = null;
    L = null;
    clearTimeout(liveT);
    stopSkip();
    closeSheet();
    S = null;
    syncP();
    if (location.hash) history.replaceState(null, '', location.pathname);
    draw();
  },
  take() {
    NET.role = 'host';
    NET.ep++;
    NET.host = PID;
    NET.hostAt = NOW();
    if (NET.pend) {
      // the newest state was waiting behind a match or a result
      const o = S || {};
      S = Object.assign(NET.pend.s, {
        humans: [NET.me],
        ri: 0,
        xt: null,
        star: o.star || [],
        watch: o.watch || [],
        ctl: o.ctl,
      });
      if (L && S.sea) {
        L.f = S.sea.fx[L.i];
        S.screen = 'live';
      }
      syncP();
    }
    NET.pend = null;
    NET.scr = '';
    NET.q += 1000;
    if (S && S.screen === 'auction' && S.A.cur != null) {
      value();
      aiAt = 1;
    }
    pubRoom();
    pubS();
    keepNet();
    if (!L) closeSheet();
    toast('You are running the room now');
    netDraw();
    if (S && S.sea && S.screen === 'season') advance();
  },
  kick(v) {
    NET.ban = [...NET.ban, v];
    NET.send && NET.send({ k: 'out', to: v });
    dropP(NET.pl.find((p) => p.id === v));
    roomSheet();
    netDraw();
  },
  autop() {
    const on = !NET.auto[NET.me];
    NET.auto[NET.me] = on ? 1 : 0;
    if (host()) {
      pubRoom();
      if (on) runAuto();
      netDraw();
    } else {
      act({ t: 'auto', v: on ? 1 : 0 });
      netBtns();
    }
    toast(
      on ? 'The computer plays your league games until you switch it off' : 'You play your own games again',
    );
  },
  force(v) {
    finish(+v);
  },
  watchm(v) {
    const i = +v,
      f = S.sea.fx[i];
    L = { f, i, mir: 1, watch: 1, sp: 1, it: {}, fd: {}, com: [], at: NOW() };
    S.screen = 'live';
    liveTab = 'com';
    NET.send({ k: 'cmd', c: 'wt', m: i });
    $('#app').innerHTML =
      '<div class="wrap" style="padding:60px 16px"><h2>Finding the match…</h2><button class="ghost" style="margin-top:16px" data-a="unwatch">Back</button></div>';
  },
  unwatch() {
    L = null;
    S.screen = 'season';
    clearTimeout(liveT);
    closeSheet();
    if (NET.pend && guest()) takeS(NET.pend);
    else draw();
  },
});
const nameOk = () => {
  const i = $('#oname');
  if (i) H.name = i.value.trim().slice(0, 16);
  if (!H.name) {
    toast('Add your name first');
    if (i) i.focus();
    return false;
  }
  store('go-name', H.name);
  return true;
};
function joinRoom(c) {
  closeSheet();
  let o = { role: 'guest', code: c };
  try {
    const q = JSON.parse(store(NKEY));
    if (q && q.code === c && q.role === 'guest') {
      o = q;
      delete o.S;
    }
  } catch (e) {}
  o.join = 1;
  openNet(o);
  S = null;
  syncP();
  draw();
}

// ---- screens
function onlineSheet(c) {
  let q = null;
  try {
    q = JSON.parse(store(NKEY));
  } catch (e) {}
  sheet(`<div class="row"><h2 class="sp">Play online</h2><button data-a="close">Close</button></div><p style="margin:8px 0 14px">Everyone runs their own team on their own phone or laptop, in the same auction and the same league, year after year. The computer runs the other teams.</p><label class="lab" for="oname">Your name</label><input id="oname" maxlength="16" autocomplete="off" placeholder="What your friends call you" value="${esc(H.name)}">
  <div class="two" style="margin-top:16px;gap:16px 28px"><div><h3 style="margin-top:0">Join a friend</h3><label class="lab" for="rcode">Room code</label><input id="rcode" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="Six letters and numbers" value="${esc(c || '')}" style="text-transform:uppercase"><button class="go" style="width:100%;margin-top:8px" data-a="jnroom">Join room</button></div><div><h3 style="margin-top:0">Start a room</h3><p class="dim sm" style="min-height:50px">You get a code to share. Your device runs the game, so keep it open while you play.</p><button style="width:100%;min-height:54px;margin-top:8px" data-a="mkroom">Create a room</button></div></div>${q && q.code ? `<button class="ghost" style="width:100%;margin-top:14px" data-a="rejoin">Rejoin room ${esc(q.code)}</button>` : ''}`);
}
const dot = (on) => `<i class="dot ${on ? 'on' : ''}" title="${on ? 'here' : 'away'}"></i>`;
const isOn = (p) => p.id === PID || NOW() - (NET.seen[p.id] || 0) < 16000;
function drawLobby() {
  const n = NET,
    me = n.pl.find((p) => p.id === PID),
    h = host(),
    st = n.on1;
  $('#app').innerHTML =
    `<main class="lobby">${scene}<div class="wrap in"><div class="hl"><p class="lab">Room code</p><h1 class="num">${esc(n.code)}</h1><div class="row"><button class="go" data-a="cprm">Copy invite link</button><button class="ghost" data-a="leave">Leave</button></div><p class="dim" style="margin-top:12px" id="nstat">${linked() ? (h ? 'Friends open the link, or tap Play online and type the code.' : hostHere() && n.host ? 'Connected. Pick your team.' : 'Looking for the room…') : 'Connecting…'}</p>
  <h3 style="margin-top:20px">In the room</h3><div class="list">${n.pl.map((p) => `<div>${dot(isOn(p))}<b class="sp">${esc(p.n)}${p.id === PID ? ' (you)' : ''}${p.id === (h ? PID : n.host) ? ' <span class="tag">runs the room</span>' : ''}</b>${p.t != null ? code(p.t) : '<span class="tag">choosing</span>'}</div>`).join('') || '<p class="dim">Nobody yet.</p>'}</div></div>
  <div class="hr"><div class="lab">Your team</div><div class="pick">${TEAMS.map((t) => {
    const o = n.pl.find((p) => p.t === t.i);
    return `<button style="${tv(t.i)}" data-a="lteam" data-v="${t.i}" aria-pressed="${!!me && me.t === t.i}" ${(o && o.id !== PID) || (n.all.includes(t.i) && !(me && me.t === t.i)) ? 'disabled' : ''}><b>${t.code}</b>${o && o.id !== PID ? esc(o.n.slice(0, 9)) : t.city}</button>`;
  }).join('')}</div>
  ${
    h
      ? `<div class="lab" style="margin-top:14px">Start with</div><div class="starts">${[
          [
            'mega',
            'A mega auction',
            'Everyone keeps up to three of their 2026 squad, then bids for the rest.',
          ],
          ['real', 'A real squad', 'The actual 2027 sides, with gaps to fill in a mini auction.'],
          ['quick', 'A quick mega', 'Bid on 50 or so stars. Scouts fill the rest.'],
        ]
          .map(
            ([k, a, d]) =>
              `<button data-a="lmode" data-v="${k}" aria-pressed="${n.set.mode === k}"><b>${a}</b><span>${d}</span></button>`,
          )
          .join(
            '',
          )}</div><div class="opt" style="grid-template-columns:1fr"><div><div class="lab">Clock</div><div class="seg">${['Relaxed', 'Normal', 'Blitz'].map((x, i) => `<button data-a="lpace" data-v="${i}" aria-pressed="${n.set.pace === i}">${x}</button>`).join('')}</div></div></div><button class="go" style="width:100%" data-a="lstart">Start with ${n.pl.filter((p) => p.t != null).length} player${n.pl.filter((p) => p.t != null).length === 1 ? '' : 's'} and ${10 - n.pl.filter((p) => p.t != null).length} computer teams</button>`
      : `<p style="margin-top:14px">${n.pend ? 'A game is under way. Pick a free team and you take it over from the computer.' : `<b>${esc((n.pl.find((p) => p.id === n.host) || { n: 'The host' }).n)}</b> starts the game when everyone is in.`}</p>`
  }</div></div></main>`;
}
function roomSheet() {
  const h = host();
  sheet(
    `<div class="row"><h2 class="sp">Room ${esc(NET.code)}</h2><button data-a="close">Close</button></div><p class="dim" style="margin:6px 0">${linked() ? 'Connected' : 'Reconnecting…'}. ${h ? 'Your device runs this room. Keep it open while the others play.' : `${esc((NET.pl.find((p) => p.id === NET.host) || { n: 'The host' }).n)} runs this room${hostHere() ? '' : ' but is away right now'}.`}</p><div class="list">${NET.pl.map((p) => `<div>${dot(isOn(p))}${p.t != null ? code(p.t) : ''}<b class="sp">${esc(p.n)}${p.id === PID ? ' (you)' : ''}</b>${h && p.id !== PID ? `<button class="ghost" data-a="kick" data-v="${esc(p.id)}">Remove</button>` : ''}</div>`).join('')}</div><div class="phb"><button data-a="cprm">Copy invite link</button><button class="ghost" data-a="leave">Leave room</button></div>${!h && !hostHere() ? `<button class="go" style="width:100%;margin-top:10px" data-a="take">Run the room from this device</button>` : ''}`,
  );
}
function botSheet() {
  const on = NET.bot[NET.me];
  sheet(
    `<div class="row"><h2 class="sp">Skip this set</h2><button data-a="close">Close</button></div><div id="skv" style="margin-top:10px">${voteHtml()}</div><h2 style="margin-top:22px">${on ? 'Your scout is bidding' : 'Need a break?'}</h2><p style="margin:10px 0 14px">${on ? 'He is filling your squad within your purse. Bid yourself at any time to take over again.' : 'Your scout can bid for you while the others carry on. The auction only speeds to the end when every player has handed over.'}</p><button ${on ? 'class="go" ' : ''}style="width:100%" data-a="bot">${on ? 'Take back the paddle' : 'Let my scout bid for me'}</button>`,
  );
}
const waitBtn = (t) => `<button class="go" disabled>${t}</button>`;
function netBtns() {
  // the matchday buttons and list
  const e = $('.cap .btns');
  if (!e || !NET || S.screen !== 'season') return;
  const b = myBat(),
    f = b && S.sea.fx[b.i],
    r = b ? duelOf(b) : null,
    w = b && NET.pr[b.i],
    o = r != null && NET.want[r] && NET.want[r].i === b.i ? NET.want[r].v : null,
    aw = r != null && !here(r);
  e.innerHTML =
    (b
      ? r == null || aw
        ? `<button class="go" data-a="live">Play this match</button><button data-a="sim" data-v="one">Quick result</button>`
        : `<button class="go" data-a="live" aria-pressed="${w === 'p'}">${w === 'p' ? `Waiting for ${esc(who(r))}. Tap to cancel` : o === 'p' ? `${esc(who(r))} is ready. Play now` : `Play ${esc(who(r))} live`}</button><button data-a="sim" aria-pressed="${w === 'q'}">${w === 'q' ? 'Quick result: waiting for ' + esc(who(r)) : o === 'q' ? esc(who(r)) + ' wants a quick result' : 'Quick result, if both agree'}</button>`
      : waitBtn('Your match is done. Waiting for the others')) +
    `<button data-a="autop" aria-pressed="${!!NET.auto[NET.me]}">${NET.auto[NET.me] ? 'Computer is playing my games' : 'Let the computer play my games'}</button>`;
  const l = $('#mday');
  if (l) l.innerHTML = mday();
}
const mday = () =>
  `<h3>This matchday</h3><div class="list">${
    NET.bat
      .map((b) => {
        const f = S.sea.fx[b.i],
          v = NET.view[b.i],
          lv = !b.done && v && NOW() - v.at < 15000;
        if (!f) return '';
        return `<div>${code(f.h)}${code(f.a)}<span class="sp sm">${b.t.map((t) => `<b>${esc(who(t) === 'you' ? 'You' : who(t))}</b>`).join(' v ')}<br><span class="dim">${b.done || f.c ? (f.c ? (f.c.w < 0 ? f.c.txt : TEAMS[f.c.w].city + ' ' + f.c.txt) : 'Finished') : lv ? 'Live: ' + v.s : b.t.every(here) ? 'Not started' : 'Player away'}</span></span>${lv && !b.t.includes(NET.me) ? `<button data-a="watchm" data-v="${b.i}">Watch</button>` : ''}${host() && !b.done && !lv && !b.t.includes(NET.me) ? `<button class="ghost" data-a="force" data-v="${b.i}">Quick result</button>` : ''}</div>`;
      })
      .join('') || '<p class="dim">Setting up the next matches…</p>'
  }</div>`;
function dress() {
  // after every screen is drawn: room button, and only the host's buttons where the host decides
  if (!NET || !S) return;
  const s = S.screen,
    hn = esc((NET.pl.find((p) => p.id === NET.host) || { n: 'the host' }).n),
    rm = `<button data-a="room" class="rm">${dot(linked() && hostHere())}${esc(NET.code)}</button>`;
  if (s === 'auction') {
    const q = $('.bar [data-a=skip]');
    if (q && !$('.bar .rm')) {
      q.insertAdjacentHTML('beforebegin', rm);
      skipBtn();
    }
  } else if (s === 'season') {
    const q = $('.cap .row [data-a=quit]');
    if (q && !$('.cap .row .rm')) q.insertAdjacentHTML('beforebegin', rm);
    netBtns();
  } else if (s === 'retain') {
    const n = NET.all.filter((t) => !NET.rd[t] && t !== NET.me),
      on = NET.rd[NET.me];
    $('.dock .in').innerHTML =
      `<p class="sm">${NET.all.map((t) => `${dot(NET.rd[t])}${esc(who(t) === 'you' ? 'You' : who(t))}`).join(' &nbsp; ')}</p><button class="go" data-a="lock" ${on ? 'style="background:var(--turf2)"' : ''}>${on ? (n.length ? 'Ready. Tap to change your list' : 'Starting…') : 'I am ready'}</button>${host() && on && n.length ? '<button class="ghost" data-a="lockall">Start without waiting</button>' : ''}${host() && S.year === 2027 && S.mode === 'real' ? '<button class="ghost" data-a="noauc">Skip it. Use the real 2027 squads</button>' : ''}`;
  } else {
    document.querySelectorAll('#app [data-a=again],#app [data-a=home]').forEach((b) => b.remove());
    if (guest())
      document
        .querySelectorAll('#app [data-a=begin],#app [data-a=career],#app [data-a=toretain]')
        .forEach((b) => {
          b.disabled = true;
          b.textContent = `${hn} moves the room on`;
        });
    if (!$('#app .rm')) {
      const d = $('.dock .in') || $('#app .sec');
      if (d) d.insertAdjacentHTML('beforeend', rm);
    }
  }
  netBadge();
}
function netBadge() {
  const e = $('#nstat');
  if (e && NET && !S && !linked()) e.textContent = 'Connecting…';
  document.querySelectorAll('.rm .dot').forEach((d) => d.classList.toggle('on', linked() && hostHere()));
}
function netDraw() {
  // something about the room changed: refresh without disturbing what the player is doing
  if (!NET || NET.hold) return;
  if (!S) {
    if (NET.pend && NET.all.includes(NET.me)) return takeS(NET.pend);
    return keepY(drawLobby);
  }
  if (L || NET.cardUp) return;
  if (S.screen === 'retain') return dress();
  if (S.screen === 'season') return netBtns();
  if (S.screen === 'auction') {
    skipBtn();
    return drawDock();
  }
  dress();
}
// a phone or laptop tab in the background still has to run the room
setInterval(() => {
  if (document.hidden && host() && S && S.screen === 'auction') loop.step(performance.now());
}, 300);
addEventListener('online', () => NET && NET.pipes && NET.pipes.forEach((p) => p.kick()));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && NET && NET.pipes) {
    NET.pipes.forEach((p) => p.kick());
    if (guest()) hello();
  }
});
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
{
  const m = /^#room-([A-Za-z0-9]{6})$/.exec(location.hash);
  if (m && CAN)
    setTimeout(() => {
      if (!NET) {
        S = null;
        syncP();
        draw();
        onlineSheet(m[1].toUpperCase());
      }
    }, 60);
}
