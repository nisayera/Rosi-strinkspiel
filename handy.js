'use strict';
/* Rosis letzte Runde – Handy-Seite. Verbindet sich per WebRTC mit dem Fernseher (index.html). */
(() => {
  const PREFIX = 'rosis-letzte-runde-v1-';
  const room = (location.hash.slice(1).split('.')[0] || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const LS_TOKEN = 'rosi_tok_' + room, LS_NAME = 'rosi_name';

  let halt = null;                                 // gerade gehaltene Riesentaste {el, id, zeiger}
  const demo = ["127.0.0.1", "localhost"].includes(location.hostname) ? new URLSearchParams(location.search).get("demo") : null;
  let peer = null, conn = null, retryTimer = null, wakeLock = null;
  let status = room ? 'connecting' : 'noroom';   // connecting | online | nohost | noroom | error
  let st = null;                                  // letzter Zustand vom Fernseher
  let token = ls(LS_TOKEN);
  if (!token) { token = Math.random().toString(36).slice(2) + Date.now().toString(36); if (room) lsSet(LS_TOKEN, token); }

  const $ = s => document.querySelector(s);
  const app = $('#app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const K = typeof KUNST === 'undefined' ? null : KUNST;
  const zahl = n => Math.max(0, Math.round(Number(n) || 0));
  function ls(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* egal */ } }

  /* ---------- Verbindung ---------- */
  function peerOpts() {
    const q = new URLSearchParams(location.search).get('peer');
    if (!q) return { debug: 0 };
    const [host, port] = q.split(':');
    return { host, port: Number(port) || 443, path: '/', secure: location.protocol === 'https:' && host !== 'localhost', debug: 0 };
  }
  function boot() {
    if (!room) return render();
    if (typeof Peer === 'undefined') { status = 'error'; return render(); }
    const p = peer = new Peer(undefined, peerOpts());
    p.on('open', () => { if (p === peer && !(conn && conn.open)) connect(); });
    p.on('disconnected', () => { setTimeout(() => { try { if (!p.destroyed) p.reconnect(); } catch { /* egal */ } }, 1000); });
    p.on('error', e => {
      if (p !== peer) return;
      if (e.type === 'peer-unavailable') { status = 'nohost'; render(); retry(3000); }
      else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed') {
        if (conn && conn.open) return retry(4000);   // Direktverbindung steht noch, Vermittlung kommt im Hintergrund zurueck
        status = 'error'; render(); retry(4000);
      }
    });
  }
  function retry(ms) {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (!room || demo) return;
      if (!peer || peer.destroyed) { peer = null; return boot(); }
      if (peer.disconnected) { try { peer.reconnect(); } catch { /* egal */ } return retry(2000); }
      if (conn && conn.open) return;
      connect();
    }, ms);
  }
  function connect() {
    const old = conn;
    conn = null;
    if (old) { try { old.removeAllListeners(); old.close(); } catch { /* egal */ } }
    const c = peer.connect(PREFIX + room, { reliable: true });
    if (!c) return retry(2000);
    conn = c;
    // Meldungen alter Verbindungen ignorieren, sonst schaukelt sich das Neuverbinden auf
    c.on('open', () => { if (c !== conn) return; status = 'online'; send({ t: 'hello', token }); render(); });
    c.on('data', d => { if (c === conn) onData(d); });
    c.on('close', () => { if (c !== conn) return; status = 'nohost'; render(); retry(1500); });
    c.on('error', () => { if (c !== conn) return; status = 'nohost'; render(); retry(2000); });
  }
  function send(m) {
    if (demo) { (window.__gesendet = window.__gesendet || []).push(m); return; }
    try { if (conn && conn.open) conn.send(m); } catch { /* egal */ }
  }

  let lautId = null;
  function onData(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'fehler' || d.t === 'info') { formFrei(); return meldung(d.msg); }
    if (d.t === 'raus') { if (st) { st = { ...st, ich: null, pult: null }; } meldung('Dein Platz ist wieder frei.'); return render(); }
    if (d.t !== 'state') return;
    st = d;
    const p = d.pult;
    if (!p) lautId = null;
    else if (p.id !== lautId) { lautId = p.id; if (p.laut) anstupsen(); }
    render();
  }

  /* ---------- Vibrieren, Ton, Blitz, Wachbleiben ---------- */
  let ac = null;
  function tonAn() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* egal */ } }
  function anstupsen() {
    try { if (navigator.vibrate) navigator.vibrate([160, 80, 160]); } catch { /* egal */ }
    const b = $('#blitz'); b.classList.remove('an'); void b.offsetWidth; b.classList.add('an');
    if (!ac || ac.state !== 'running') return;
    try {
      [660, 880].forEach((f, i) => {
        const t = ac.currentTime + i * .11, o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
        o.start(t); o.stop(t + .22);
      });
    } catch { /* egal */ }
  }
  async function wach() {
    try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch { /* egal */ }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { wach(); if (status !== 'online') retry(200); } else loslassen();
  });
  let mt = null;
  function meldung(msg) {
    const m = $('#meldung'); m.textContent = String(msg ?? ''); m.classList.add('an');
    clearTimeout(mt); mt = setTimeout(() => m.classList.remove('an'), 2800);
  }

  /* ---------- Ansicht bestimmen ---------- */
  function ansicht() {
    if (status === 'noroom') return { art: 'code' };
    if (status !== 'online') return { art: 'verbinden', status };
    if (!st) return { art: 'verbinden', status: 'connecting' };
    const alle = Array.isArray(st.spieler) ? st.spieler : [];
    const ich = st.ich == null ? null : alle.find(p => p.id === st.ich);
    if (!ich) return { art: 'wer', frei: alle.filter(p => !p.verbunden).map(p => ({ id: p.id, name: p.name })) };
    if (st.pult) return { art: 'pult', pult: st.pult, weg: !!st.weg };
    return { art: 'warten', ich, alle, phase: st.phase, zug: st.zug, dran: st.dran, regeln: st.regeln || [], bild: st.bild || {}, weg: !!st.weg };
  }

  /* ---------- Zeichnen ---------- */
  const kopf = () => `<div class="kopf" aria-hidden="true">${K ? K.rosi() : ''}</div><h1 class="logo">Rosis letzte Runde</h1>`;
  const tuer = innen => `<div class="tuer">${kopf()}<div class="tafel">${innen}</div></div>`;
  const punkte = '<div class="punkte" aria-hidden="true"><i></i><i></i><i></i></div>';
  const wegLink = '<button class="link" data-tu="karteweg">Karte weglegen</button>';

  const STRICH = ['M4 3.500L3.500 17', 'M9 3L9.400 17.400', 'M14 3.600L13.500 17', 'M19 3L19.300 17.200', 'M1 14.500L23.500 5.500'];
  function striche(n) {
    const zeig = Math.min(n, 120); let h = '';
    for (let i = 0; i < zeig; i += 5) h += `<svg viewBox="0 0 25 20" aria-hidden="true">${STRICH.slice(0, Math.min(5, zeig - i)).map(d => `<path d="${d}"/>`).join('')}</svg>`;
    return `<div class="striche ${n > 45 ? 's' : n > 15 ? 'm' : ''}">${h}</div>`;
  }
  const freiHtml = l => l.length ? `<p>Du stehst schon auf dem Fernseher? Dann tipp deinen Namen an.</p><div>${l.map(p => `<button class="kn neben" data-nimm="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div>` : '';

  const MALE = {
    code: () => tuer(`<p class="gross">Gib den Code ein, der auf dem Fernseher steht.</p><form id="fcode"><input id="code" aria-label="Raumcode" placeholder="6 Zeichen" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"><button class="kn">Zum Tresen</button></form><p class="klein">Oder scann den QR-Code auf dem Fernseher mit der Kamera.</p>`),
    verbinden: a => a.status === 'connecting'
      ? tuer(`<p class="gross">Ich such den Fernseher.</p>${punkte}<p class="klein">Raum ${esc(room)}</p>`)
      : a.status === 'nohost'
        ? tuer(`<p class="gross">Der Fernseher antwortet nicht.</p><p>Läuft das Spiel dort noch, und steht da der Code ${esc(room)}? Ich versuch es weiter.</p>${punkte}<button class="kn" data-tu="neuladen">Nochmal versuchen</button><button class="link" data-tu="andererraum">Anderen Code eingeben</button>`)
        : tuer(`<p class="gross">Keine Verbindung zum Internet.</p><p>Schau nach WLAN oder mobilen Daten. Ich versuch es weiter.</p>${punkte}<button class="kn" data-tu="neuladen">Nochmal versuchen</button>`),
    wer: a => tuer(`<h2 class="titel">Wer bist du?</h2><form id="fname"><input id="name" aria-label="Dein Name" placeholder="Dein Name" maxlength="14" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="go" value="${esc((ls(LS_NAME) || '').slice(0, 14))}"><button class="kn">Mitspielen</button></form><div id="frei">${freiHtml(a.frei)}</div>`),
    warten: a => {
      const n = zahl(a.ich.strich), j = zahl(a.ich.joker), lobby = a.phase === 'lobby', name = String(a.ich.name ?? '');
      const folge = [...a.alle].sort((x, y) => zahl(x.strich) - zahl(y.strich));
      const du = a.ich.dran;
      const platz = p => 1 + folge.filter(q => zahl(q.strich) < zahl(p.strich)).length;
      return `<div class="warten"><div class="leiste"><b>Rosis letzte Runde</b><span>${esc(a.zug)}</span></div>
<section class="bd" aria-label="Dein Bierdeckel"><h1 class="${name.length > 9 ? 'lang' : ''}">${esc(name)}</h1>${n ? striche(n) : ''}<p>${n === 0 ? 'Noch kein Strich' : n === 1 ? '1 Strich' : n + ' Striche'}</p>${j ? `<div class="kk" role="img" aria-label="${j} Kronkorken">${j > 4 ? `${K ? K.icon('kronkorken') : ''}<b>${j}</b>` : (K ? K.icon('kronkorken') : '').repeat(j)}</div>` : ''}</section>
<section class="tafel">${lobby ? `<h2 class="titel">Du bist drin</h2><p class="gross">Schau auf den Fernseher. Dein Handy meldet sich, wenn du drankommst.</p>`
        : `${a.bild.titel ? `<h2 class="titel">${esc(a.bild.titel)}</h2>` : ''}${a.bild.text ? `<p class="gross">${esc(a.bild.text)}</p>` : ''}${a.bild.klein ? `<p class="klein">${esc(a.bild.klein)}</p>` : ''}${a.dran && a.phase !== 'ende' ? `<p class="dran">${du ? 'Du bist dran' : esc(a.dran) + ' ist dran'}</p>` : ''}${!a.bild.titel && !a.bild.text ? '<p class="gross">Schau auf den Fernseher.</p>' : ''}`}${a.weg ? wegLink : ''}</section>
${a.regeln.length ? `<section class="hregeln"><h2>Hausregeln</h2>${a.regeln.map(r => `<p>${esc(r)}</p>`).join('')}</section>` : ''}
${a.alle.length > 1 ? `<section class="rang${lobby ? ' lobby' : ''}"><h2>${lobby ? 'Am Tresen' : 'Die wenigsten Striche'}</h2><ol>${folge.map(p => `<li class="${p.id === a.ich.id ? 'ich' : ''}"><span>${lobby ? '' : platz(p)}</span><span>${esc(p.name)}</span><span>${lobby ? '' : zahl(p.strich)}</span></li>`).join('')}</ol></section>` : ''}
<button class="link" data-tu="weg">Platz wechseln</button></div>`;
    },
    pult: (a, neu) => {
      const p = a.pult, wahl = p.art === 'wahl';
      const oben = `<div class="tafel"><h1 class="titel" data-f="titel">${esc(p.titel)}</h1><p class="gross" data-f="text">${esc(p.text)}</p><p class="klein" data-f="klein">${esc(p.klein)}</p></div>`;
      let unten;
      if (wahl) {
        const l = Array.isArray(p.knoepfe) ? p.knoepfe : [];
        const farben = l.length === 4 && l.every(k => k.f);
        // Ein einzelner Hauptknopf hinter lauter Pappknoepfen (z. B. "Fertig") bleibt immer sichtbar
        const fest = l.length > 2 && !l[l.length - 1].neben && l.slice(0, -1).every(k => k.neben) ? l.length - 1 : -1;
        const rest = l.filter((k, i) => i !== fest);
        const drei = p.spalten === 3;
        const zwei = !drei && (farben || (rest.length > 2 && rest.every(k => !k.u && String(k.t ?? '').length <= 14)));
        const knopf = (k, i, voll) => `<button class="kn${k.neben ? ' neben' : ''}${k.an ? ' an' : ''}${voll ? ' voll' : ''}" data-i="${i}"${k.an ? ' aria-pressed="true"' : ''}${k.zu ? ' disabled' : ''}>${K && ['herz', 'karo', 'pik', 'kreuz'].includes(k.f) ? K.farbe(k.f) : ''}<span>${esc(k.t)}</span>${k.u ? `<small>${esc(k.u)}</small>` : ''}${k.zahl ? `<i class="zahl" style="font-style:normal">${esc(k.zahl)}</i>` : ''}</button>`;
        unten = `<div class="knoepfe${drei ? ' drei' : zwei ? ' zwei' : ''}${farben ? ' farben' : l.length < 5 ? ' wenig' : ''}">${rest.map((k, i) => knopf(k, i, zwei && i === rest.length - 1 && rest.length % 2)).join('')}</div>${fest >= 0 ? `<div class="fuss">${knopf(l[fest], fest)}</div>` : ''}`;
      } else unten = `<button class="taste" aria-label="${esc(p.t)}"><span class="scheibe ${['bier', 'flasche', 'holz', 'rot'].includes(p.farbe) ? p.farbe : 'bier'}"><b class="${gr(p.t)}">${esc(p.t)}</b></span></button>`;
      return `<div class="pult${wahl ? '' : ' knopf'}${wahl && (p.knoepfe || []).length < 5 && String(p.text ?? '').length < 110 ? ' luft' : ''}${neu ? ' neu' : ''}">${oben}<div class="rechts">${unten}${a.weg ? wegLink : ''}</div></div>`;
    }
  };
  const gr = t => { t = String(t ?? ''); const w = Math.max(0, ...t.split(/\s+/).map(x => x.length)); return w > 11 || t.length > 20 ? 'lang' : w > 7 || t.length > 11 ? 'mittel' : ''; };

  let gezeigt = null, gezeigtJson = '', finger = null, offen = false, sperre = 0;
  function render() {
    // Gedrueckte Taste oder Finger auf einem Knopf: erst nach dem Loslassen neu zeichnen
    if (halt || finger != null) { offen = true; return; }
    offen = false;
    const a = ansicht(), j = JSON.stringify(a);
    if (j === gezeigtJson) return;
    const v = gezeigt;
    gezeigt = a; gezeigtJson = j;
    if (v && v.art === 'wer' && a.art === 'wer') { $('#frei').innerHTML = freiHtml(a.frei); return; }
    const gleich = v && v.art === a.art && (a.art !== 'pult' || (v.pult.id === a.pult.id && v.pult.art === a.pult.art));
    if (gleich && a.art === 'pult' && a.pult.art !== 'wahl' && v.weg === a.weg && v.pult.farbe === a.pult.farbe) {
      for (const f of ['titel', 'text', 'klein']) { const e = app.querySelector(`[data-f=${f}]`); if (e.textContent !== String(a.pult[f] ?? '')) e.textContent = a.pult[f] ?? ''; }
      const b = $('.scheibe b'); if (v.pult.t !== a.pult.t) { b.textContent = a.pult.t ?? ''; b.className = gr(a.pult.t); $('.taste').setAttribute('aria-label', a.pult.t ?? ''); }
      return;
    }
    const roll = gleich ? [app.scrollTop, $('.knoepfe') ? $('.knoepfe').scrollTop : 0] : [0, 0];
    const fok = gleich && document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.i : null;
    const maler = a.art === 'pult' ? MALE.pult(a, !gleich) : MALE[a.art](a);
    app.innerHTML = maler;
    app.scrollTop = roll[0]; if ($('.knoepfe')) $('.knoepfe').scrollTop = roll[1];
    if (fok != null) { const e = app.querySelector(`[data-i="${Number(fok)}"]`); if (e) e.focus({ preventScroll: true }); }
    // Doppeltipper vom vorigen Bildschirm sollen nicht gleich den neuen ausloesen
    if (!gleich) sperre = a.art === 'pult' && v && v.art === 'pult' ? performance.now() + 250 : 0;
  }
  const nachholen = () => { if (offen) render(); };

  /* ---------- Riesentaste ---------- */
  function druecken(el, zeiger) {
    const p = gezeigt && gezeigt.pult; if (!p || halt) return;
    send({ t: 'runter', id: p.id });
    el.classList.add('unten');
    if (p.art === 'halten') halt = { el, id: p.id, zeiger };
    else { clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('unten'), 110); }
    try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* egal */ }
  }
  function loslassen() {
    if (!halt) return;
    const h = halt; halt = null;
    send({ t: 'hoch', id: h.id });
    h.el.classList.remove('unten');
    nachholen();
  }
  let fingerUhr = null;
  function fingerWeg() { if (finger == null) return; finger = null; clearTimeout(fingerUhr); nachholen(); }

  app.addEventListener('pointerdown', e => {
    const t = e.target.closest('.taste');
    if (t) {
      if (e.pointerType === 'mouse' && e.button) return;
      e.preventDefault();
      druecken(t, e.pointerId);
      try { t.setPointerCapture(e.pointerId); } catch { /* egal */ }
    } else if (e.target.closest('button')) { finger = e.pointerId; clearTimeout(fingerUhr); fingerUhr = setTimeout(fingerWeg, 1500); }
  });
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, e => {
    if (halt && e.pointerId === halt.zeiger) loslassen();
    if (e.pointerId === finger) setTimeout(fingerWeg, 30);   // der Klick kommt erst nach pointerup
  });
  window.addEventListener('blur', loslassen);
  window.addEventListener('pagehide', loslassen);
  app.addEventListener('keydown', e => { const t = e.target.closest('.taste'); if (t && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) druecken(t, 'taste'); } });
  app.addEventListener('keyup', e => { if (halt && halt.zeiger === 'taste' && (e.key === ' ' || e.key === 'Enter')) loslassen(); });
  // Kein Kontextmenue, keine Lupe, kein Zoom
  document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
  document.addEventListener('selectstart', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('.taste')) e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerup', () => { tonAn(); wach(); });

  /* ---------- Tippen ---------- */
  let wegSicher = 0, formUhr = null;
  function formFrei() { clearTimeout(formUhr); app.querySelectorAll('#fname button,#frei button').forEach(b => { b.disabled = false; }); }
  function formZu() { app.querySelectorAll('#fname button,#frei button').forEach(b => { b.disabled = true; }); clearTimeout(formUhr); formUhr = setTimeout(formFrei, 1800); }

  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.i != null) {
      const jetzt = performance.now(), p = gezeigt && gezeigt.pult, k = p && p.knoepfe && p.knoepfe[Number(b.dataset.i)];
      if (!k || k.zu || jetzt < sperre) return;
      sperre = jetzt + 400;
      b.classList.add('tipp'); setTimeout(() => b.classList.remove('tipp'), 160);
      try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* egal */ }
      return send({ t: 'wahl', id: p.id, v: k.v });
    }
    if (b.dataset.nimm != null) {
      const p = gezeigt.frei && gezeigt.frei.find(x => String(x.id) === b.dataset.nimm); if (!p) return;
      lsSet(LS_NAME, p.name); formZu(); return send({ t: 'nimm', id: p.id, token });
    }
    switch (b.dataset.tu) {
      case 'karteweg': b.disabled = true; setTimeout(() => { b.disabled = false; }, 1200); return send({ t: 'karteweg' });
      case 'neuladen': return location.reload();
      case 'andererraum': history.replaceState(null, '', location.pathname + location.search); return location.reload();
      case 'weg':
        if (Date.now() - wegSicher < 4000) { wegSicher = 0; return send({ t: 'weg' }); }
        wegSicher = Date.now(); b.textContent = 'Wirklich? Dann nochmal tippen';
        setTimeout(() => { if (b.isConnected) b.textContent = 'Platz wechseln'; }, 4000);
    }
  });
  app.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'fcode') {
      const c = $('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (c.length !== 6) return meldung('Der Code hat 6 Zeichen.');
      location.hash = c;                           // hashchange laedt neu
    } else if (e.target.id === 'fname') {
      const n = $('#name').value.trim().replace(/\s+/g, ' ').slice(0, 14);
      if (!n) { $('#name').focus(); return meldung('Schreib erst deinen Namen rein.'); }
      if ($('#fname button').disabled) return;
      lsSet(LS_NAME, n); $('#name').blur(); formZu(); send({ t: 'neu', name: n, token });
    }
  });
  window.addEventListener('hashchange', () => location.reload());

  /* ---------- Beispielzustaende, nur lokal ---------- */
  if (demo) {
    const leute = [['a', 'Mia', 12, 1], ['b', 'Kevin-Pascal', 23, 0], ['c', 'Jule', 4, 2], ['d', 'Bjarne', 8, 1], ['e', 'Tante Hiltrud', 17, 0]].map(([id, name, strich, joker]) => ({ id, name, strich, joker, verbunden: id < 'd', dran: id === 'c' }));
    const s = { t: 'state', raum: 'KRUG42', phase: 'spiel', spieler: leute, ich: 'a', zug: 'Zug 7 von 30', dran: 'Jule', weg: false, regeln: ['Wer "trinken" sagt, trinkt.', 'Getrunken wird nur mit links.'], bild: { titel: 'Krugrennen', text: 'Setzt auf einen Krug. Wer falsch liegt, trinkt.', klein: 'Noch 2 Leute müssen tippen' }, pult: null };
    const pult = p => ({ ...s, pult: { id: 1, laut: false, art: 'wahl', titel: 'Du bist dran', text: '', klein: '', ...p } });
    const D = {
      wer: { ...s, ich: null }, lobby: { ...s, phase: 'lobby', zug: '', bild: {}, regeln: [], spieler: leute.map(p => ({ ...p, strich: 0 })) }, warten: s, viel: { ...s, ich: 'b', weg: true, spieler: leute.map(p => ({ ...p, strich: p.strich * 4, joker: 6 })) },
      'pult-wahl': pult({ text: 'Such dir einen Deckel aus.', knoepfe: [{ v: 1, t: 'Zapfduell', u: 'Du gegen Bjarne' }, { v: 2, t: 'Ich hab noch nie', u: 'Alle machen mit', neben: true }, { v: 3, t: 'Glücksrad', u: 'Reine Glückssache', neben: true }] }),
      'pult-karten': pult({ titel: 'Krugrennen', text: 'Auf wen setzt du?', knoepfe: ['herz', 'karo', 'pik', 'kreuz'].map(f => ({ v: f, f, t: f[0].toUpperCase() + f.slice(1), neben: true, an: f === 'pik' })) }),
      'pult-leute': { ...pult({ titel: 'Verteil 5 Schlucke', text: 'Noch 2 übrig.', knoepfe: ['Mia', 'Kevin-Pascal', 'Jule', 'Bjarne', 'Tante Hiltrud', 'Ole', 'Svenja', 'Onkel Günther', 'Fiete', 'Lasse', 'Merle'].map((t, i) => ({ v: i, t, neben: true, an: i === 1, zahl: i === 1 ? 2 : i === 3 ? 1 : 0 })).concat({ v: 'ok', t: 'Fertig', zu: true }) }), weg: true },
      'pult-druck': pult({ art: 'druck', titel: 'Blitzduell', text: 'Drück, sobald das Licht angeht.', klein: 'Zu früh heißt: du trinkst.', t: 'Jetzt!', farbe: 'rot' }),
      'pult-weiter': { ...pult({ art: 'druck', text: 'Erzähl die peinlichste Geschichte, die dir je in einer Kneipe passiert ist. Oder trink drei Schlucke.', t: 'Weiter', farbe: 'bier' }), weg: true },
      'pult-halten': pult({ art: 'halten', titel: 'Zapfduell', text: 'Halten zum Zapfen, loslassen am Strich.', t: 'Zapfen', farbe: 'flasche' })
    };
    if (demo === 'code') status = 'noroom';
    else if (demo === 'verbinden') status = 'connecting';
    else if (demo === 'nohost' || demo === 'error') status = demo;
    else status = 'online';
    window.__stand = onData; window.__demo = D;
    if (D[demo]) onData(D[demo]); else render();
    return;
  }
  wach(); render(); boot();
})();
