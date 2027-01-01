// Accounts and saved progress. Works only when settings.js holds a Supabase address and key; otherwise the game saves on this device alone.
(() => {
  const CLD =
    window.CLOUD && !window.claude && /^https?:\/\/[^\s/]+/.test(window.CLOUD.url || '') && window.CLOUD.key
      ? {
          url: window.CLOUD.url
            .trim()
            .replace(/\/(rest|auth)\/v1.*$/, '')
            .replace(/\/+$/, ''),
          key: window.CLOUD.key.trim(),
        }
      : null;
  let ME = null,
    CS = { st: '', at: 0, err: '' }; // ME: who is signed in. CS: how saving is going
  const MKEY = 'go-me',
    GUEST = 'go-guest-',
    KINDS = { solo: KEY, room: NKEY },
    MAIL = '@going-once.saquib-rizwan.github.io';
  const MADE = ['going-once-v1', 'going-once-online', 'go-name', 'go-pid'];
  try {
    ME = CLD && JSON.parse(store(MKEY));
  } catch (e) {}
  const keepMe = () => {
    if (ME)
      try {
        const m = JSON.parse(store(MKEY));
        if (m && m.id === ME.id && m.ex > ME.ex) Object.assign(ME, { tk: m.tk, rf: m.rf, ex: m.ex });
      } catch (e) {}
    store(MKEY, ME ? JSON.stringify(ME) : null);
  };
  const reMe = () => {
    try {
      const m = JSON.parse(store(MKEY));
      if (m && ME && m.id === ME.id) {
        ME.tk = m.tk;
        ME.rf = m.rf;
        ME.ex = m.ex;
      }
    } catch (e) {}
  };
  class Oops extends Error {
    constructor(c, m) {
      super(m);
      this.c = c;
    }
  }
  async function ask(path, body, tk, o = {}) {
    const c = new AbortController(),
      t = setTimeout(() => c.abort(), 15000);
    let r;
    try {
      r = await fetch(CLD.url + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          apikey: CLD.key,
          'content-type': 'application/json',
          ...(tk ? { authorization: 'Bearer ' + tk } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: c.signal,
        ...o,
      });
    } catch (e) {
      throw new Oops('net', 'No connection');
    } finally {
      clearTimeout(t);
    }
    let j = null;
    try {
      j = await r.json();
    } catch (e) {}
    if (!r.ok)
      throw new Oops(
        r.status === 401 ? '401' : (j && (j.error_code || j.code)) || String(r.status),
        (j && (j.msg || j.message || j.error_description)) || 'Error ' + r.status,
      );
    return j;
  }
  const took = (j) => ({
    tk: j.access_token,
    rf: j.refresh_token,
    ex: Date.now() + (j.expires_in || 3600) * 1000,
  });
  // one tab at a time renews the sign-in, because each renewal code works once
  const lock = (f) => (navigator.locks ? navigator.locks.request('go-renew', f) : f());
  async function token(force) {
    reMe();
    if (!ME || !ME.rf) throw new Oops('out', 'Signed out');
    if (!force && ME.ex - Date.now() > 60000) return ME.tk;
    const old = ME.tk;
    return lock(async () => {
      reMe();
      if (ME.tk !== old && ME.ex - Date.now() > 60000) return ME.tk;
      try {
        Object.assign(
          ME,
          took(await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: ME.rf })),
        );
        keepMe();
        return ME.tk;
      } catch (e) {
        if (e.c !== 'net' && !/^5|429|rate/.test(e.c)) {
          ME.rf = '';
          keepMe();
          throw new Oops('out', 'Signed out');
        }
        throw e;
      }
    });
  }
  async function data(path, body, o) {
    try {
      return await ask('/rest/v1/' + path, body, await token(), o);
    } catch (e) {
      if (e.c === '401' || e.c === 'PGRST301' || e.c === 'PGRST303')
        return ask('/rest/v1/' + path, body, await token(1), o);
      throw e;
    }
  }
  const pack = async (s) => {
    const b = new Uint8Array(
      await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(),
    );
    let o = '';
    for (let i = 0; i < b.length; i += 8192) o += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(o);
  };
  const unpack = (s) =>
    new Response(
      new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))])
        .stream()
        .pipeThrough(new DecompressionStream('gzip')),
    ).text();

  // ---- saving. Each save carries the number of the copy it was built on, so an old device can never write over a newer game
  let cT = null,
    cBusy = false,
    cFirst = 0;
  function touched(kind) {
    // the game calls this after every save on the device
    if (!ME) return;
    (ME.dirty = ME.dirty || {})[kind] = 1;
    const n = Date.now(),
      max = kind === 'room' ? 45000 : 15000;
    if (!cFirst) cFirst = n;
    if (CS.st !== 'two') CS.st = 'wait';
    clearTimeout(cT);
    cT = setTimeout(push, Math.max(0, Math.min(4000, cFirst + max - n)));
    clearTimeout(touched.k);
    touched.k = setTimeout(keepMe, 300);
  }
  async function push() {
    if (!ME || cBusy || CS.st === 'two') return;
    clearTimeout(cT);
    cBusy = true;
    cFirst = 0;
    let ok = true;
    try {
      for (const k of Object.keys(KINDS)) {
        if (!ME.dirty[k]) continue;
        const raw = store(KINDS[k]);
        if (!raw || raw.length < 30) {
          delete ME.dirty[k];
          continue;
        }
        ME.dirty[k] = 0;
        const v = await put(k, raw, ME.rev[k] || 0);
        if (v == null) {
          ME.dirty[k] = 1;
          ok = false;
          if (k === 'room') {
            ME.rev.room = await revOf('room');
            ok = true;
            touched('room');
          } else {
            await clash();
            break;
          }
        } else ME.rev[k] = v;
      }
      if (ok) {
        CS.st = Object.values(ME.dirty).some(Boolean) ? 'wait' : 'ok';
        CS.at = Date.now();
        CS.err = '';
      }
    } catch (e) {
      Object.keys(KINDS).forEach((k) => {
        if (ME && ME.dirty[k] === 0) ME.dirty[k] = 1;
      });
      CS.st = e.c === 'out' ? 'out' : 'bad';
      CS.err = e.message;
      if (e.c !== 'out') cT = setTimeout(push, 30000);
    }
    cBusy = false;
    if (ME) {
      keepMe();
      if (CS.st === 'wait') {
        clearTimeout(cT);
        cT = setTimeout(push, 4000);
      }
    }
    chip();
  }
  const put = async (k, raw, base) => data('rpc/put_save', { k, d: await pack(raw), b: base, t: label(raw) });
  const revOf = async (k) => ((await data(`saves?select=rev&kind=eq.${k}`))[0] || { rev: 0 }).rev;
  const label = (raw) => {
    try {
      let o = JSON.parse(raw);
      if ('role' in o) o = o.S ? { ...o.S, humans: [o.me] } : o;
      return o.humans ? `${TEAMS[o.humans[0]].city}, ${o.year || 2027}` : 'Room ' + (o.code || '');
    } catch (e) {
      return '';
    }
  };
  const fetchOne = async (k) => {
    const r = (await data(`saves?select=data,rev,title,at&kind=eq.${k}`))[0];
    return r && { ...r, raw: await unpack(r.data) };
  };
  const idle = () => !S && !NET;
  function takeIn(k, r) {
    store(KINDS[k], r.raw);
    ME.rev[k] = r.rev;
    delete ME.dirty[k];
    keepMe();
  }
  async function pull() {
    // on opening the game, or coming back to it
    if (!ME || !ME.rf || cBusy) return;
    cBusy = true;
    let need = false;
    try {
      const l = await data('saves?select=kind,rev,at,title');
      for (const k of Object.keys(KINDS)) {
        const r = l.find((x) => x.kind === k);
        if (!r || r.rev === (ME.rev[k] || 0)) {
          if ((!r && store(KINDS[k])) || ME.dirty[k]) {
            ME.dirty[k] = 1;
            need = true;
          }
          continue;
        }
        if (k === 'room') {
          if (!NET && !ME.dirty.room) takeIn(k, await fetchOne(k));
          else {
            ME.rev.room = r.rev;
            ME.dirty.room = 1;
            need = true;
          }
          continue;
        }
        if ((idle() && !ME.dirty.solo) || !store(KEY)) {
          takeIn(k, await fetchOne(k));
          if (idle()) keepY(drawHome);
        } else {
          cBusy = false;
          return clash(r);
        }
      }
      CS.st = need ? 'wait' : 'ok';
      CS.at = Date.now();
      CS.err = '';
    } catch (e) {
      CS.st = e.c === 'out' ? 'out' : 'bad';
      CS.err = e.message;
    }
    cBusy = false;
    chip();
    if (need) push();
  }
  async function clash(r) {
    // the same career moved on in two places
    CS.st = 'two';
    chip();
    let c = r;
    try {
      c = c || (await data('saves?select=rev,at,title&kind=eq.solo'))[0];
    } catch (e) {}
    CS.two = c;
    if (!(S && S.screen === 'live') && !NET && $('#sheet').hidden) twoSheet();
  }
  const ago = (t) => {
    const s = (Date.now() - t) / 1000;
    return s < 50
      ? 'just now'
      : s < 3000
        ? `${Math.max(1, Math.round(s / 60))} min ago`
        : s < 80000
          ? `${Math.round(s / 3600)} h ago`
          : `${Math.round(s / 86400)} days ago`;
  };
  function twoSheet() {
    const c = CS.two || {};
    sheet(
      `<h2>Two different saves</h2><p style="margin:10px 0 16px">You also played this career on another device. Pick the one to keep. The other is replaced.</p><div class="starts"><button data-a="ctake"><b>${esc(c.title || 'The other device')}</b><span>From your account${c.at ? ', saved ' + ago(+new Date(c.at)) : ''}</span></button><button data-a="cmine"><b>${esc(label(store(KEY) || '{}') || 'This device')}</b><span>The game on this device</span></button></div>`,
      1,
    );
  }

  // ---- signing in and out
  const chipTx = () =>
    ({
      ok: 'Saved to your account',
      wait: 'Saving…',
      bad: 'Not saved online yet. It is safe on this device',
      out: 'Sign in again to keep saving online',
      two: 'Two different saves. Tap to choose',
    })[CS.st] || 'Checking your saves…';
  function chip() {
    document.querySelectorAll('[data-chip]').forEach((e) => {
      e.textContent = chipTx();
      e.dataset.s = CS.st;
    });
  }
  const meBtn = () =>
    CLD ? `<button class="mebtn" data-a="acct">${ME ? esc(ME.n) : 'Sign in'}</button>` : '';
  const meLine = () =>
    !CLD
      ? ''
      : ME
        ? `<button class="mel" data-a="acct"><b>${esc(ME.n)}</b><span data-chip data-s="${CS.st}">${chipTx()}</span></button>`
        : `<button class="mel" data-a="acct"><b>Sign in or create an account</b><span>Keep your career on any phone or laptop</span></button>`;
  let cNew = false;
  function acct(msg) {
    if (ME && CS.st !== 'out')
      return sheet(
        `<div class="row"><h2 class="sp">${esc(ME.n)}</h2><button data-a="close">Close</button></div><p style="margin:10px 0 4px" data-chip>${chipTx()}</p><p class="dim sm">${CS.st === 'bad' ? esc(CS.err) + '. It tries again by itself.' : 'Your career and your online room save as you play. Sign in with the same name on any device to carry on.'}</p><p class="dim sm" style="margin-top:8px">Player photos stay on each device and are not part of the account.</p><div class="acts" style="grid-template-columns:1fr 1fr;margin-top:16px">${CS.st === 'two' ? '<button data-a="ctwo">Choose a save</button>' : '<button data-a="csave">Save now</button>'}<button class="ghost" data-a="cout">Sign out</button></div>`,
      );
    const again = !!ME,
      mk = cNew && !again;
    sheet(
      `<div class="row"><h2 class="sp">${again ? 'Sign in again' : mk ? 'Create an account' : 'Sign in'}</h2><button data-a="close">Close</button></div><form id="cform" autocomplete="on"><label class="lab" for="cn">Player name</label><input id="cn" name="username" maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(again ? ME.n : '')}" ${again ? 'readonly' : ''} placeholder="3 to 16 letters or numbers"><label class="lab" for="cp" style="margin-top:12px">Password</label><input id="cp" name="password" type="password" maxlength="72" autocomplete="${mk ? 'new-password' : 'current-password'}" placeholder="At least 6 characters"><p class="cerr" role="alert">${msg ? esc(msg) : ''}</p><button class="go" style="width:100%">${mk ? 'Create account' : 'Sign in'}</button></form>${mk ? '<p class="dim sm" style="margin-top:10px">No email needed. That also means there is no reset link, so pick a password you will remember and do not use elsewhere.</p>' : ''}${again ? '<button class="ghost" style="width:100%;margin-top:10px" data-a="cout">Sign out of this account</button>' : `<button class="ghost" style="width:100%;margin-top:10px" data-a="cflip">${mk ? 'I already have an account' : 'I am new here'}</button>`}`,
    );
  }
  const says = (e, mk) =>
    ({
      net: 'No connection. Try again in a moment.',
      user_already_exists: 'That name is taken. Sign in instead, or pick another.',
      email_exists: 'That name is taken. Sign in instead, or pick another.',
      invalid_credentials: 'That name and password do not match.',
      weak_password: 'Pick a longer password.',
      signup_disabled: 'New accounts are closed. Ask whoever runs this site.',
      email_provider_disabled: 'Sign-in is switched off for this site.',
      over_request_rate_limit: 'Too many tries. Wait a few minutes.',
      email_not_confirmed:
        'This site still asks for email confirmation. Whoever runs it should turn off Confirm email in Supabase.',
      over_email_send_rate_limit:
        'This site still asks for email confirmation. Whoever runs it should turn off Confirm email in Supabase.',
    })[e.c] || (e.c === '401' ? 'The key in settings.js was not accepted.' : e.message);
  async function signIn(form) {
    const n = $('#cn').value.trim(),
      p = $('#cp').value,
      er = form.querySelector('.cerr'),
      b = form.querySelector('.go');
    er.textContent = '';
    if (!/^[a-z0-9_]{3,16}$/i.test(n))
      return (er.textContent = 'Use 3 to 16 letters, numbers or underscores for the name.');
    if (p.length < 6) return (er.textContent = 'The password needs at least 6 characters.');
    b.disabled = true;
    b.textContent = 'One moment…';
    const again = !!ME,
      mk = cNew && !again;
    let j;
    try {
      j = await ask(mk ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', {
        email: n.toLowerCase() + MAIL,
        password: p,
        ...(mk ? { data: { name: n } } : {}),
      });
      if (!j.access_token) throw new Oops('email_not_confirmed', '');
    } catch (e) {
      b.disabled = false;
      b.textContent = mk ? 'Create account' : 'Sign in';
      return (er.textContent = says(e, mk));
    }
    if (again && ME.id === j.user.id) {
      Object.assign(ME, took(j));
      CS.st = '';
      keepMe();
      closeSheet();
      toast('Signed in');
      return pull();
    }
    const hello = {
      id: j.user.id,
      n: (j.user.user_metadata || {}).name || n,
      ...took(j),
      rev: {},
      dirty: {},
    };
    // a career begun before signing in: ask whose it is
    const had = store(KEY),
      t = had && had.length > 30 ? label(had) : '';
    let l = [];
    ME = hello;
    try {
      l = await data('saves?select=kind,title,at');
    } catch (e) {
      ME = null;
      b.disabled = false;
      b.textContent = 'Sign in';
      return (er.textContent =
        e.c === 'PGRST205' || e.c === '42P01'
          ? 'The saves table is missing. Run the setup script in Supabase first.'
          : says(e));
    }
    const mine = l.find((x) => x.kind === 'solo');
    ME = null;
    NEW = { hello, mine };
    if (t)
      return sheet(
        `<h2>There is a career on this device</h2><p style="margin:10px 0 16px"><b>${esc(t)}</b>, played before you signed in. ${mine ? `Your account already has <b>${esc(mine.title || 'a career')}</b>.` : ''}</p><div class="acts" style="grid-template-columns:1fr">${mine ? '<button class="go" data-a="cjoin" data-v="out">Continue the one in my account</button><button data-a="cjoin" data-v="in">Replace it with the one on this device</button>' : '<button class="go" data-a="cjoin" data-v="in">It is mine. Add it to my account</button><button data-a="cjoin" data-v="out">Not mine. Start fresh</button>'}</div><p class="dim sm" style="margin-top:12px">${mine ? 'If you continue the account one, the' : 'If it is not yours, the'} career on this device comes back when you sign out.</p>`,
        1,
      );
    join('out');
  }
  let NEW = null;
  async function join(v) {
    // v 'in': the game on this device becomes the account's
    const { hello, mine } = NEW,
      pid = hello.id.replace(/-/g, '').slice(0, 10);
    NEW = null;
    if (v === 'in') {
      const r = store(NKEY);
      if (r) store(NKEY, r.split(`"${PID}"`).join(`"${pid}"`));
      hello.dirty = { solo: 1, ...(r ? { room: 1 } : {}) };
    } else
      MADE.forEach((k) => {
        store(GUEST + k, store(k));
        store(k, null);
      });
    store('go-pid', pid);
    store('go-name', hello.n.slice(0, 16));
    ME = hello;
    keepMe();
    sheet('<h2>Signing you in</h2><p style="margin:10px 0">Fetching your saves…</p>', 1);
    try {
      if (v === 'in') {
        if (mine) ME.rev.solo = await revOf('solo');
        ME.rev.room = await revOf('room');
        keepMe();
        await push();
      } else await pull();
    } catch (e) {}
    keepMe();
    store('go-hi', '1');
    location.reload();
  }
  async function signOut(sure) {
    if (NET) return toast('Leave the room first');
    if (S) ACT.home();
    if (ME && ME.rf && !sure) {
      sheet('<h2>Saving first</h2><p style="margin:10px 0">One moment…</p>', 1);
      for (let i = 0; cBusy && i < 60; i++) await new Promise((r) => setTimeout(r, 250));
      if (store(KEY) && CS.st !== 'two') ME.dirty.solo = ME.dirty.solo || 0;
      await push();
    }
    if (!sure && (CS.st !== 'ok' || Object.values(ME.dirty).some(Boolean)))
      return sheet(
        `<h2>Your last moves are not online yet</h2><p style="margin:10px 0 16px">${CS.st === 'two' ? 'You have two different saves and have not picked one.' : 'The game could not reach your account.'} If you sign out now, whatever is only on this device is lost.</p><div class="acts" style="grid-template-columns:1fr 1fr"><button class="go" data-a="close">Stay signed in</button><button data-a="cout2">Sign out anyway</button></div>`,
      );
    const tk = ME.tk;
    ME = null;
    keepMe();
    MADE.forEach((k) => {
      store(k, store(GUEST + k));
      store(GUEST + k, null);
    });
    try {
      await ask('/auth/v1/logout?scope=local', {}, tk);
    } catch (e) {}
    location.reload();
  }
  Object.assign(ACT, {
    acct() {
      cNew = !ME && !store('go-was');
      acct();
    },
    cflip() {
      const n = $('#cn').value;
      cNew = !cNew;
      acct();
      $('#cn').value = n;
    },
    csave() {
      touched('solo');
      if (store(NKEY)) touched('room');
      push().then(() => acct());
    },
    cout() {
      signOut();
    },
    cout2() {
      signOut(1);
    },
    ctwo() {
      twoSheet();
    },
    cjoin(v) {
      join(v);
    },
    async ctake() {
      try {
        sheet('<h2>Getting your save</h2>', 1);
        const r = await fetchOne('solo');
        clearTimeout(tmr);
        takeIn('solo', r);
        S = null;
        L = null;
        CS.st = 'ok';
        location.reload();
      } catch (e) {
        toast('No connection. Try again');
        twoSheet();
      }
    },
    async cmine() {
      try {
        ME.rev.solo = await revOf('solo');
        ME.dirty.solo = 1;
        CS.st = 'wait';
        closeSheet();
        push();
      } catch (e) {
        toast('No connection. Try again');
      }
    },
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'cform') {
      e.preventDefault();
      signIn(e.target);
    }
  });
  window.Cloud = {
    on: !!CLD,
    touched,
    btn: meBtn,
    line: meLine,
    get me() {
      return ME;
    },
    get st() {
      return CS.st;
    },
  };
  if (CLD) {
    document.addEventListener('visibilitychange', () => {
      if (!ME) return;
      if (document.hidden) {
        clearTimeout(cT);
        push();
      } else if (CS.st === 'two') {
        if (!(S && S.screen === 'live') && !NET && $('#sheet').hidden) twoSheet();
      } else if (Object.values(ME.dirty).some(Boolean)) push();
      else if (idle()) pull();
    });
    addEventListener('online', () => ME && push());
    if (ME) store('go-was', '1');
    if (store('go-hi')) {
      store('go-hi', null);
      setTimeout(() => toast('Signed in as ' + ME.n), 300);
    }
    if (idle()) keepY(drawHome);
    if (ME) pull();
  }
})();
