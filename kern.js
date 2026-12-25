// Kern: Ablauf, Bühne, Spieler, Tastatur. Minispiele melden sich über SPIELE.push an.
var SPIELE = [], SPIELE_FINALE = null, K = {};
{
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const zufall = a => a[Math.floor(Math.random() * a.length)];
  const mischen = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ton = n => { try { TON.play(n); } catch (e) {} };
  const schluck = n => n === 1 ? '1 Schluck' : n + ' Schlucke';

  // ---------- Zustand ----------
  const leer = () => ({ spieler: [], zug: 0, ziel: 30, schaerfe: 2, regeln: [], gespielt: {}, beutel: [], dran: null, laeuft: false });
  let S = leer(), marke = 0, tasten = [], unterbrich = () => {}, imSpiel = false;
  const ORT = 'rosis-letzte-runde';
  const sichern = () => { try { localStorage.setItem(ORT, JSON.stringify(S)); } catch (e) {} };
  const laden = () => { try { return JSON.parse(localStorage.getItem(ORT)); } catch (e) { return null; } };

  // ---------- Bühne ----------
  const B = () => $('#buehne');
  const fokus = wo => { const b = wo.querySelector('.kn:not(.neben):not(:disabled),[data-v]:not(:disabled),button:not(:disabled)'); if (b) b.focus({ preventScroll: true }); };
  // wer = Spieler, die den aktuellen Bildschirm vom Handy aus bedienen dürfen (null: wer dran ist)
  let wer = null, pulte = null, bildNr = 0;
  const funk = () => { if (window.HANDY) HANDY.sende(); };
  const handyDa = p => !!(p && window.HANDY && HANDY.da(p.id));
  function pult(l) { pulte = l; bildNr++; funk(); }
  function zeige(html, darf = null) { const b = B(); wer = darf; pulte = null; bildNr++; funk(); b.innerHTML = html; b.scrollTop = 0; b.onclick = null; return b; }
  function klick(wo) {
    const seit = performance.now(), m = marke;
    return new Promise(gut => {
      const h = e => {
        const k = e.target.closest('[data-v]');
        if (!k || k.disabled || !wo.contains(k) || performance.now() - seit < 220) return;
        wo.removeEventListener('click', h);
        if (m !== marke) return;
        ton('klick'); gut(k.dataset.v);
      };
      wo.addEventListener('click', h);
    });
  }
  // Jede Frage bekommt eine eigene Hülle, damit alte Listener nicht nachwirken.
  function frage(html, kn = [], darf = null) {
    const b = zeige(`<div class="huelle" style="display:contents">${html}${kn.length ? `<div class="reihe">${kn.map(k => `<button class="kn${k.neben ? ' neben' : ''}" data-v="${esc(k.v)}">${esc(k.t)}</button>`).join('')}</div>` : ''}</div>`, darf);
    fokus(b);
    return klick(b.firstElementChild);
  }
  // Knopf auf der Bühne auslösen, als hätte jemand am Fernseher gedrückt
  function druecke(v) { const k = [...B().querySelectorAll('[data-v]')].find(x => x.dataset.v === String(v) && !x.disabled); if (k) k.click(); return !!k; }
  const warte = ms => { const m = marke; return new Promise(r => setTimeout(() => m === marke && r(), ms)); };

  // ---------- Rosi ----------
  let launeT = 0;
  function laune(l) { const s = $('#wirtin svg'); if (s) s.dataset.laune = l; }
  function rosi(was, p) {
    let t = ROSI[was] ? zufall(ROSI[was]) : was;
    t = t.replaceAll('{n}', p ? p.name : 'Schätzchen');
    const s = $('#spruch'); s.textContent = t; s.classList.remove('neu'); void s.offsetWidth; s.classList.add('neu');
    laune({ gut: 'froh', viele: 'froh', wasser: 'froh', start: 'froh', frech: 'frech', trink: 'frech', fies: 'schock' }[was] || 'normal');
    clearTimeout(launeT); launeT = setTimeout(() => laune('normal'), 6000);
  }

  // ---------- Striche ----------
  const zug5 = (n, d = 0) => `<svg viewBox="0 0 26 22" aria-hidden="true">${[0, 1, 2, 3].slice(0, n).map(i => `<path style="animation-delay:${(d + i) * 90}ms" d="M${4 + i * 5} 3 L${3.4 + i * 5} 19"/>`).join('')}${n > 4 ? `<path style="animation-delay:${(d + 4) * 90}ms" d="M1 16 L23 6"/>` : ''}</svg>`;
  const striche = n => { let h = ''; for (let i = 0; i < n; i += 5) h += zug5(Math.min(5, n - i), i); return h; };
  const aktive = () => S.spieler.filter(p => !p.raus);
  function tresen(zack = []) {
    $('#tresen').innerHTML = aktive().map(p => `<button class="sp${S.dran === p.id ? ' dran' : ''}${zack.includes(p.id) ? ' zack' : ''}" data-id="${p.id}" aria-label="${esc(p.name)}, ${p.strich} Striche. Deckel bearbeiten"><span class="n"><span>${esc(p.name)}</span><span>${handyDa(p) ? '<i class="hd" title="Handy verbunden"></i>' : ''}${p.strich}</span></span><span class="s">${striche(Math.min(p.strich, 25))}</span>${p.joker ? `<span class="kk" title="Kronkorken">${KUNST.icon('kronkorken').repeat(Math.min(2, p.joker))}</span>` : ''}</button>`).join('');
    const d = $('#tresen .dran'), t = $('#tresen'); t.classList.toggle('eng', aktive().length > 8);
    if (d && t.scrollWidth > t.clientWidth) t.scrollLeft = d.offsetLeft - t.clientWidth / 2 + d.offsetWidth / 2;
    $('#zugz').textContent = S.zug > S.ziel ? 'Finale' : `Zug ${S.zug} von ${S.ziel}`;
    $('#regeln').innerHTML = S.regeln.map((r, i) => `<button data-regel="${i}">${esc(r.text)}</button>`).join('');
    $('#weg').hidden = !imSpiel; funk();
  }
  function buche(l) { for (const { p, n } of l) p.strich = Math.max(0, p.strich + n); tresen(l.map(x => x.p.id)); ton('strich'); sichern(); }

  async function trinken(l, grund = '') {
    const je = new Map(); for (const { p, n } of l) if (n > 0) je.set(p, Math.min(5, (je.get(p) || 0) + n));
    l = [...je].map(([p, n]) => ({ p, n }));
    const g = grund ? `<p class="klein" style="font-size:1.5rem">${esc(grund)}</p>` : '';
    if (!l.length) { await frage(`<p class="gross">${esc(grund || 'Niemand trinkt.')}</p>`, [{ v: 'w', t: 'Weiter' }]); return; }
    ton('klirr');
    if (l.length === 1) {
      const { p, n } = l[0], a = aktive().filter(x => x !== p);
      rosi('trink', p);
      const kn = [{ v: 'prost', t: 'Prost' }];
      if (p.joker > 0 && n > 1 && a.length > 1) kn.push({ v: 'joker', t: `Kronkorken einsetzen (${p.joker}): ein anderer trinkt`, neben: true });
      const w = await frage(`${g}<p class="riesig">${esc(p.name)}</p><p class="gross">trinkt ${schluck(n)}</p><div class="mstriche">${striche(n)}</div>`, kn, [p]);
      if (w === 'joker') {
        p.joker--; const o = zufall(a); ton('trommel');
        const b = zeige(`<p class="titel">Kronkorken fliegt</p><p class="riesig" id="los">…</p>`);
        for (let i = 0; i < 14; i++) { b.querySelector('#los').textContent = a[i % a.length].name; ton('tick'); await warte(60 + i * 12); }
        b.querySelector('#los').textContent = o.name; ton('falsch'); await warte(700);
        return trinken([{ p: o, n }], `Mit schönen Grüßen von ${p.name}`);
      }
    } else {
      rosi('viele');
      const alle = l.length === aktive().length && l.every(x => x.n === l[0].n);
      const w = frage(`${g}${alle ? `<p class="riesig">Alle trinken</p><p class="gross">${schluck(l[0].n)}</p><div class="mstriche">${striche(l[0].n)}</div>` : `<p class="gross">Es trinken</p><div class="strafen">${l.map(x => `<span class="strafe" data-w="${x.p.id}">${esc(x.p.name)} <i>${x.n}</i></span>`).join('')}</div>`}`, [{ v: 'prost', t: 'Prost' }], l.map(x => x.p));
      // Jeder prostet am eigenen Handy. Sind alle durch, geht es von allein weiter.
      const mit = l.filter(x => handyDa(x.p)), fertig = new Set();
      if (mit.length > 1) pult(mit.map(x => ({
        p: x.p, laut: true, art: 'wahl', titel: `Du trinkst ${schluck(x.n)}`, text: grund, knoepfe: () => fertig.has(x.p.id) ? [] : [{ v: 'prost', t: 'Prost' }],
        wahl() { fertig.add(x.p.id); ton('klirr'); const c = B().querySelector(`[data-w="${x.p.id}"]`); if (c) c.classList.add('ok'); if (fertig.size === mit.length) druecke('prost'); }
      })));
      await w;
    }
    buche(l); await warte(450);
  }

  async function verteilen(p, n, grund = '') {
    const a = aktive().filter(x => x !== p), je = a.map(() => 0); let rest = n;
    p.gegeben = (p.gegeben || 0) + n; ton('richtig'); rosi('gut', p);
    if (a.length === 1) return trinken([{ p: a[0], n }], `${grund ? grund + '. ' : ''}${p.name} verteilt ${schluck(n)}`);
    const b = zeige(`<div style="display:contents" class="huelle">${grund ? `<p class="klein">${esc(grund)}</p>` : ''}<p class="gross">${esc(p.name)} verteilt ${schluck(n)}</p><div class="leute">${a.map((x, i) => `<button class="kn neben" data-v="${i}">${esc(x.name)}<span class="zahl">0</span></button>`).join('')}</div><p class="klein" id="rest"></p><div class="reihe"><button class="kn" data-v="ok" disabled>Fertig</button><button class="kn neben" data-v="null">Zurücksetzen</button></div></div>`, [p]);
    const h = b.firstElementChild, male = () => { a.forEach((x, i) => { h.querySelector(`[data-v="${i}"]`).setAttribute('aria-pressed', je[i] > 0); h.querySelector(`[data-v="${i}"] .zahl`).textContent = je[i]; }); h.querySelector('#rest').textContent = rest ? `Noch ${schluck(rest)} zu vergeben. Antippen, gern mehrfach.` : 'Alles verteilt.'; h.querySelector('[data-v=ok]').disabled = rest > 0; };
    male(); h.querySelector('[data-v="0"]').focus({ preventScroll: true });
    for (;;) {
      const v = await klick2(h);
      if (v === 'ok') break;
      if (v === 'null') { je.fill(0); rest = n; } else if (rest) { je[+v]++; rest--; }
      male(); if (!rest) h.querySelector('[data-v=ok]').focus({ preventScroll: true });
    }
    await trinken(a.map((x, i) => ({ p: x, n: je[i] })).filter(x => x.n), `${p.name} hat verteilt`);
  }
  // Wie klick, aber ohne Sperrzeit: für schnelles Mehrfachtippen.
  function klick2(wo) { const m = marke; return new Promise(gut => { const h = e => { const k = e.target.closest('[data-v]'); if (!k || k.disabled) return; wo.removeEventListener('click', h); if (m === marke) { ton('klick'); gut(k.dataset.v); } }; wo.addEventListener('click', h); }); }

  async function werWars(text, { min = 0, max = 99, titel = '' } = {}) {
    const a = aktive(), an = new Set();
    const b = zeige(`<div style="display:contents" class="huelle">${titel ? `<p class="titel">${esc(titel)}</p>` : ''}<p class="gross">${esc(text)}</p><div class="leute">${a.map((x, i) => `<button class="kn neben" data-v="${i}" aria-pressed="false">${esc(x.name)}</button>`).join('')}</div>${max > 1 ? '<div class="reihe"><button class="kn" data-v="ok">Fertig</button></div>' : ''}</div>`);
    const h = b.firstElementChild; h.querySelector('[data-v="0"]').focus({ preventScroll: true });
    const male = () => { const k = h.querySelector('[data-v=ok]'); if (k) { k.disabled = an.size < min; k.textContent = an.size ? 'Fertig' : 'Niemand'; } };
    male(); await warte(250);
    for (;;) {
      const v = await klick2(h);
      if (v === 'ok') return [...an].map(i => a[i]);
      if (max === 1) return [a[+v]];
      an.has(+v) ? an.delete(+v) : an.size < max && an.add(+v);
      h.querySelector(`[data-v="${v}"]`).setAttribute('aria-pressed', an.has(+v)); male();
    }
  }

  async function zaehler(worte, ms = 800) {
    for (const [i, w] of worte.entries()) { zeige(`<p class="zaehl${w.length > 3 ? ' wort' : ''}">${esc(w)}</p>`); ton(i === worte.length - 1 ? 'los' : 'piep'); await warte(i === worte.length - 1 ? 1300 : ms); }
  }

  // ---------- Karten ziehen ----------
  function karte(deck, p, o) {
    const D = KARTEN[deck], st = S.schaerfe;
    const stufe = st === 1 ? 1 : st === 2 ? (Math.random() < .35 ? 1 : 2) : (Math.random() < .3 ? 2 : 3);
    const weg = S.gespielt[deck] ||= [];
    let topf = D[stufe].filter(t => !weg.includes(t));
    if (!topf.length) { S.gespielt[deck] = weg.filter(t => !D[stufe].includes(t)); topf = D[stufe]; }
    const t = zufall(topf); S.gespielt[deck].push(t);
    const r = o || zufall(aktive().filter(x => x !== p)) || p;
    return { text: esc(t).replaceAll('{r}', `<b>${esc(r.name)}</b>`).replaceAll('{n}', `<b>${esc(p.name)}</b>`), roh: t.replaceAll('{r}', r.name).replaceAll('{n}', p.name), r };
  }

  // Getter, damit Minispiele immer den aktuellen Stand sehen (Object.assign würde ihn einfrieren).
  Object.defineProperties(K, { spieler: { get: aktive }, schaerfe: { get: () => S.schaerfe } });
  Object.assign(K, {
    frage, zeige, klick, warte, marke: () => marke, lebt: m => m === marke,
    taste(fn) { tasten.push(fn); return () => { tasten = tasten.filter(x => x !== fn); }; },
    trinken, verteilen, werWars, zaehler, pult, handyDa, druecke, funk, rosi, laune, zufall, ri, mischen, esc, karte, schluck,
    andere: p => aktive().filter(x => x !== p)
  });

  // ---------- Tastatur und Fernbedienung ----------
  addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.repeat) return e.preventDefault();
    const zu = !$('#decke').classList.contains('auf');
    if (zu) for (const f of [...tasten]) if (f(e) === true) { e.preventDefault(); return; }
    if (!zu && e.key === 'Escape') return dialogZu();
    const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!r) return;
    const a = document.activeElement;
    if (a && a.tagName === 'INPUT' && r[0] && a.value) return;
    const alle = [...(zu ? document : $('#decke')).querySelectorAll('button:not(:disabled),input')].filter(x => x.offsetParent && (zu ? !x.closest('#decke') : true));
    if (!alle.length) return;
    e.preventDefault();
    if (!alle.includes(a)) return fokus(zu ? B() : $('#decke'));
    const q = a.getBoundingClientRect(), qx = q.left + q.width / 2, qy = q.top + q.height / 2;
    let best = null, bw = 1e9;
    for (const x of alle) {
      if (x === a) continue;
      const c = x.getBoundingClientRect(), dx = c.left + c.width / 2 - qx, dy = c.top + c.height / 2 - qy;
      const vor = dx * r[0] + dy * r[1], quer = Math.abs(dx * r[1]) + Math.abs(dy * r[0]);
      if (vor < 6) continue;
      const w = vor + quer * 2.2; if (w < bw) { bw = w; best = x; }
    }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  });

  // ---------- Dialoge ----------
  let vorher = null;
  function dialog(html, wenn) {
    vorher ||= document.activeElement;
    const d = $('#decke'); d.innerHTML = `<div role="dialog" aria-modal="true">${html}<button class="kn" data-d="zu">Schließen</button></div>`; d.classList.add('auf');
    d.onclick = e => { const k = e.target.closest('[data-d]'); if (e.target === d || (k && k.dataset.d === 'zu')) return dialogZu(); if (k) { ton('klick'); wenn(k.dataset.d); } };
    const f = d.querySelector('[data-d]'); f && f.focus();
  }
  function dialogZu() { $('#decke').classList.remove('auf'); $('#decke').innerHTML = ''; if (vorher && vorher.isConnected) vorher.focus({ preventScroll: true }); vorher = null; }
  const kn = (d, t, neben = true) => `<button class="kn${neben ? ' neben' : ''}" data-d="${d}">${esc(t)}</button>`;

  function deckelDialog(p) {
    dialog(`<h2>${esc(p.name)}</h2><p class="klein">${p.strich} Striche, ${p.joker} Kronkorken</p><div class="reihe">${kn('+', 'Strich dazu')}${kn('-', 'Strich weg')}${aktive().length > 2 ? kn('raus', 'Macht Pause') : ''}</div>`, v => {
      if (v === '+') p.strich++; if (v === '-') p.strich = Math.max(0, p.strich - 1);
      if (v === 'raus') { p.raus = true; dialogZu(); if (imSpiel || S.dran === p.id) ueberspringen(); }
      tresen(); sichern(); if (v !== 'raus') deckelDialog(p);
    });
  }
  function regelDialog(i) {
    const r = S.regeln[i]; if (!r) return;
    dialog(`<h2>Regel gebrochen?</h2><p class="klein">${esc(r.text)}</p><div class="reihe">${aktive().map(p => kn('p' + p.id, p.name)).join('')}</div><div class="reihe">${kn('weg', 'Regel abschaffen')}</div>`, v => {
      if (v === 'weg') { S.regeln.splice(i, 1); tresen(); } else { const p = S.spieler.find(x => 'p' + x.id === v); buche([{ p, n: 1 }]); ton('klirr'); rosi(`Erwischt, ${p.name}. Regel ist Regel. Ein Schluck.`); }
      sichern(); dialogZu();
    });
  }
  const musikAn = () => { try { return localStorage.getItem(ORT + '-musik') !== 'aus'; } catch (e) { return true; } };
  let musik = musikAn(), laut = true;
  const setzeMusik = a => { musik = a; try { localStorage.setItem(ORT + '-musik', a ? 'an' : 'aus'); } catch (e) {} try { TON.musik(a); } catch (e) {} };
  function vollbild() { try { const d = document; const p = d.fullscreenElement ? d.exitFullscreen() : (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen).call(d.documentElement); p && p.catch && p.catch(() => {}); } catch (e) {} }
  function menue() {
    const pause = S.spieler.filter(p => p.raus);
    dialog(`<h2>Menü</h2><form class="neu" id="nach"><input id="nachname" maxlength="14" placeholder="Nachzügler dazu" aria-label="Name" autocomplete="off"><button class="kn" type="submit">Dazu</button></form>${pause.length ? `<p class="klein">Wieder dabei:</p><div class="reihe">${pause.map(p => kn('rein' + p.id, p.name)).join('')}</div>` : ''}<p class="klein">Schärfe der Karten</p><div class="reihe">${['Gemütlich', 'Angeheizt', 'Scharf'].map((t, i) => `<button class="kn neben" data-d="s${i + 1}" aria-pressed="${S.schaerfe === i + 1}">${t}</button>`).join('')}</div><div class="reihe">${kn('ton', laut ? 'Ton aus' : 'Ton an')}${kn('musik', musik ? 'Musik aus' : 'Musik an')}${kn('voll', 'Vollbild')}${window.HANDY ? kn('handy', 'Handys verbinden') : ''}</div><div class="reihe">${S.zug <= S.ziel ? kn('finale', 'Gleich zum Finale') : ''}${kn('ende', 'Partie abbrechen')}</div>`, v => {
      if (v === 'ton') { laut = !laut; try { TON.stumm(!laut); } catch (e) {} menue(); }
      else if (v === 'musik') { setzeMusik(!musik); menue(); }
      else if (v === 'voll') { vollbild(); dialogZu(); }
      else if (v === 'handy') return dialog(`<div class="qrkarte">${HANDY.karte()}</div>`, () => {});
      else if (/^s\d/.test(v)) { S.schaerfe = +v[1]; menue(); }
      else if (v.startsWith('rein')) { S.spieler.find(x => 'rein' + x.id === v).raus = false; tresen(); menue(); }
      else if (v === 'finale') { dialogZu(); S.zug = S.ziel; ueberspringen(); }
      else if (v === 'ende') { dialogZu(); S.laeuft = false; sichern(); marke++; unterbrich('ende'); }
      sichern();
    });
    $('#nach').onsubmit = e => { e.preventDefault(); const n = $('#nachname').value.trim(); if (!n || aktive().length >= 12) return; nachzuegler(n); menue(); };
  }
  function nachzuegler(n) {
    const mittel = Math.round(aktive().reduce((s, p) => s + p.strich, 0) / aktive().length), p = neuer(n, mittel);
    S.spieler.push(p); tresen(); sichern(); rosi(mittel ? `Spät dran, ${n}. Ich schreib dir ${mittel} an, damit es fair bleibt.` : `Moin ${n}. Hast noch nix verpasst.`);
    return p;
  }
  const nid = () => Math.random().toString(36).slice(2, 8);
  const neuer = (name, strich = 0, id = nid()) => ({ id, name: name.slice(0, 14), strich, joker: 1, raus: false, gegeben: 0 });

  // ---------- Ablauf ----------
  function ueberspringen() { marke++; tasten = []; unterbrich('weg'); }
  function lauf(fn) {
    marke++; tasten = [];
    return Promise.race([
      Promise.resolve().then(fn).catch(e => { console.error('Spielfehler', e); (window.FEHLER ||= []).push(String(e && e.stack || e)); return 'fehler'; }),
      new Promise(r => { unterbrich = r; })
    ]);
  }
  function dreiDeckel() {
    const n = aktive().length, geht = SPIELE.filter(s => n >= (s.min || 2)).map(s => s.id);
    S.beutel = S.beutel.filter(id => geht.includes(id));
    if (S.beutel.length < 3) S.beutel.push(...mischen(geht.filter(id => !S.beutel.includes(id))));
    return S.beutel.splice(0, 3).map(id => SPIELE.find(s => s.id === id));
  }
  async function wasserrunde() {
    rosi('wasser'); ton('glocke');
    await frage(`<div style="width:7rem">${KUNST.icon('wasser')}</div><p class="riesig">Wasserrunde</p><p class="gross">Alle ein Glas Wasser. Geht aufs Haus.</p><p class="klein">Danach geht es weiter, und morgen dankt ihr mir.</p>`, [{ v: 'w', t: 'Ausgetrunken' }]);
  }
  async function partie() {
    document.body.classList.remove('start'); S.laeuft = true; imSpiel = false; tresen(); sichern(); K.wecken();
    try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {}
    while (S.zug < S.ziel) {
      const a = aktive(), i = a.findIndex(p => p.id === S.dran);
      let p; // nach Pause des Aktiven: weiter in der ursprünglichen Reihenfolge
      if (i >= 0) p = a[(i + 1) % a.length];
      else { const j = S.spieler.findIndex(x => x.id === S.dran), n = S.spieler.length; p = a[0]; for (let k = 1; j >= 0 && k <= n; k++) if (!S.spieler[(j + k) % n].raus) { p = S.spieler[(j + k) % n]; break; } }
      S.zug++; S.dran = p.id; S.regeln = S.regeln.filter(r => r.von !== p.id); imSpiel = false; tresen(); sichern();
      if (S.zug > 1 && S.zug % 8 === 1) { if (await lauf(wasserrunde) === 'ende') return start(); }
      const wahl = dreiDeckel(); let spiel = null;
      const w = await lauf(async () => {
        rosi('zug', p); ton('karte');
        return 'x' + await frage(`<p class="gross">${esc(p.name)} ist dran</p>${handyDa(p) ? '<p class="klein">Such dir auf deinem Handy einen Deckel aus.</p>' : ''}<div class="deckelwahl">${wahl.map((s, i) => `<button class="pappe" data-v="${i}">${KUNST.icon(s.id)}<b>${esc(s.name)}</b><span>${esc(s.info)}</span></button>`).join('')}</div>`);
      });
      if (w === 'ende') return start();
      if (w[0] === 'x') spiel = wahl[+w[1]];
      S.beutel.push(...wahl.filter(s => s !== spiel).map(s => s.id));
      if (!spiel) continue;
      imSpiel = true; tresen();
      const e = await lauf(async () => { await spiel.fn(p); return 'fertig'; });
      imSpiel = false;
      if (e === 'ende') return start();
      if (e === 'weg') rosi('Kneifen ist erlaubt. Nächster Deckel.');
    }
    await finale();
  }
  async function finale() {
    S.zug = S.ziel + 1; imSpiel = false; let krone = null, bus = null;
    if (S.busP == null && SPIELE_FINALE) {
      const min = Math.min(...aktive().map(p => p.strich)), p = zufall(aktive().filter(x => x.strich === min));
      S.dran = p.id; imSpiel = true; tresen(); sichern(); let geschafft = false;
      const e = await lauf(async () => {
        rosi('ende'); ton('glocke');
        await frage(`<div style="width:6rem">${KUNST.icon('bus')}</div><p class="riesig">${esc(p.name)}</p><p class="gross lang">hat die wenigsten Striche und muss den letzten Bus erwischen.</p><p class="klein">Bus erwischt heißt Krone. Bus verpasst heißt: Die Krone geht an den Nächstbesten.</p>`, [{ v: 'l', t: 'Zur Haltestelle' }]);
        geschafft = await SPIELE_FINALE.fn(p); return 'fertig';
      });
      if (e === 'ende') return start();
      S.busP = p.id; S.busOk = !!geschafft; imSpiel = false;
    }
    S.dran = null; tresen();
    bus = S.spieler.find(p => p.id === S.busP);
    const folge = [...aktive()].sort((a, b) => a.strich - b.strich || (b.gegeben || 0) - (a.gegeben || 0));
    if (bus && !bus.raus) { folge.splice(folge.indexOf(bus), 1); folge.splice(S.busOk ? 0 : 1, 0, bus); }
    krone = folge[0]; const viel = [...aktive()].sort((a, b) => b.strich - a.strich)[0], spend = [...aktive()].sort((a, b) => (b.gegeben || 0) - (a.gegeben || 0))[0];
    const titel = p => [p === krone && 'Krone des Stammtischs', p === viel && p !== krone && 'Rosis bester Kunde', p === spend && p.gegeben > 0 && `Spendierhosen: ${p.gegeben} verteilt`, p === bus && !S.busOk && 'Bus verpasst'].filter(Boolean).join(', ');
    S.laeuft = false; sichern(); ton('fanfare');
    const v = await lauf(async () => {
      rosi(`Prost auf ${krone.name}! Trinkt noch ein Wasser, und gefahren wird heute von niemandem mehr.`); laune('froh');
      return frage(`<p class="titel">Feierabend</p><p class="gross">${esc(krone.name)} trägt die Krone</p><div class="stand${folge.length > 7 ? ' viele sehr' : folge.length > 5 ? ' viele' : ''}">${folge.map((p, i) => `<div><span>${i + 1}.</span><span>${esc(p.name)}<small>${esc(titel(p))}</small></span><span>${p.strich}</span></div>`).join('')}</div>`, [{ v: 'noch', t: 'Noch eine Partie' }, { v: 'neu', t: 'Zum Anfang', neben: true }]);
    });
    if (v === 'noch') { const alt = S; S = leer(); Object.assign(S, { ziel: alt.ziel, schaerfe: alt.schaerfe, gespielt: alt.gespielt, spieler: alt.spieler.filter(p => !p.raus).map(p => neuer(p.name, 0, p.id)) }); return partie(); }
    start();
  }

  // ---------- Startbild ----------
  let lobby = [], lobbyMalen = null; // Leute am Tisch, bevor die Partie läuft: {id, name}
  const inLobby = () => document.body.classList.contains('start');
  function lobbyDazu(name) {
    if (lobby.length >= 12) return null;
    let m = name.slice(0, 14), k = 2; while (lobby.some(x => x.name === m)) m = name.slice(0, 11) + ' ' + k++;
    const p = { id: nid(), name: m }; lobby.push(p); return p;
  }
  function start() {
    marke++; tasten = []; imSpiel = false;
    const alt = laden(); if (alt && !lobby.length) lobby = alt.spieler.filter(p => !p.raus).map(p => ({ id: p.id, name: p.name }));
    let sch = alt ? alt.schaerfe : 2, ziel = alt ? alt.ziel : 30;
    const weiter = alt && alt.laeuft && alt.zug > 0 && alt.spieler.length > 1;
    document.body.classList.add('start'); rosi('start');
    const b = zeige(`<h1 class="logo">Rosis letzte Runde</h1><div class="lob${window.HANDY ? '' : ' ohne'}">${window.HANDY ? `<div class="qrkarte" id="qr">${HANDY.karte()}</div>` : ''}<div class="lobr">
    ${weiter ? `<button class="kn" id="weiter">Partie fortsetzen, Zug ${alt.zug} von ${alt.ziel}</button>` : ''}
    <div class="namen" id="namen"></div>
    <form class="neu" id="dazu"><input id="name" maxlength="160" placeholder="${window.HANDY ? 'Ohne Handy: Name' : 'Name eintippen'}" aria-label="Name eintippen" autocomplete="off" enterkeyhint="done"><button class="kn neben" type="submit">Dazu</button></form>
    <div class="wahl" id="sch" role="group" aria-label="Schärfe">${[['Gemütlich', 'für alle'], ['Angeheizt', 'peinlich'], ['Scharf', 'flirty']].map(([t, u], i) => `<button data-s="${i + 1}"><b>${t}</b>${u}</button>`).join('')}</div>
    <div class="wahl" id="len" role="group" aria-label="Länge">${[['Kurz', 15, 'halbe Stunde'], ['Normal', 30, 'gute Stunde'], ['Lang', 50, 'ganzer Abend']].map(([t, z, u]) => `<button data-z="${z}"><b>${t}</b>${u}</button>`).join('')}</div>
    <div class="reihe"><button class="kn" id="los" style="font-size:1.8rem">Zapfhahn auf!</button><button class="still" id="mus"></button><button class="still" id="voll">Vollbild</button></div></div></div>
    <p class="klein" style="font-size:1.05rem">Ab 18. Ein Schluck ist, was im Glas ist, auch Cola. Jede Karte darf ohne Strafe weggelegt werden.</p>`);
    const q = s => b.querySelector(s);
    const male = () => {
      if (!q('#namen')) return;
      q('#namen').innerHTML = lobby.length ? lobby.map((p, i) => `<button data-weg="${i}" aria-label="${esc(p.name)} entfernen">${handyDa(p) ? '<i class="hd"></i>' : ''}${esc(p.name)}</button>`).join('') : '<span class="klein" style="align-self:center">Noch keiner da. 2 bis 12 Leute.</span>';
      b.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.s === sch));
      b.querySelectorAll('[data-z]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.z === ziel));
      q('#los').disabled = lobby.length < 2; q('#mus').textContent = musik ? 'Musik: an' : 'Musik: aus';
      if (q('#qr')) { const h = HANDY.karte(); if (q('#qr').dataset.s !== HANDY.status) { q('#qr').innerHTML = h; q('#qr').dataset.s = HANDY.status; } }
      funk();
    };
    lobbyMalen = male;
    const dazu = () => { const e = q('#name'); for (const n of e.value.split(',').map(x => x.trim()).filter(Boolean)) lobbyDazu(n); e.value = ''; male(); };
    q('#dazu').onsubmit = e => { e.preventDefault(); if (q('#name').value.trim()) { dazu(); ton('plopp'); } q('#name').focus(); };
    b.onclick = e => {
      const k = e.target.closest('button'); if (!k) return;
      try { TON.start(); } catch (x) {}
      if (k.dataset.weg) { lobby.splice(+k.dataset.weg, 1); male(); ton('klick'); }
      if (k.dataset.s) { sch = +k.dataset.s; male(); ton('klick'); }
      if (k.dataset.z) { ziel = +k.dataset.z; male(); ton('klick'); }
      if (k.id === 'mus') { setzeMusik(!musik); male(); }
      if (k.id === 'voll') vollbild();
      if (k.id === 'weiter') {
        S = Object.assign(leer(), alt); S.zug = Math.max(0, S.zug - 1);
        for (const l of lobby) if (!S.spieler.some(p => p.id === l.id)) nachzuegler(l.name).id = l.id; // wer inzwischen per Handy dazukam
        const o = S.spieler.findIndex(p => p.id === S.dran); // denselben Spieler nochmal drannehmen
        if (o >= 0) { let j = o; do { j = (j - 1 + S.spieler.length) % S.spieler.length; } while (S.spieler[j].raus && j !== o); S.dran = S.spieler[j].id; }
        ton('zapfen'); setzeMusik(musik); lobby = []; partie();
      }
      if (k.id === 'los') { dazu(); if (lobby.length < 2) return; S = leer(); S.schaerfe = sch; S.ziel = ziel; S.spieler = lobby.map(p => neuer(p.name, 0, p.id)); if (alt) S.gespielt = alt.gespielt || {}; lobby = []; ton('zapfen'); setzeMusik(musik); partie(); }
    };
    male(); if (weiter) q('#weiter').focus(); else if (!window.HANDY && !('ontouchstart' in window)) q('#name').focus();
  }

  // ---------- Handys: was sie sehen und was sie dürfen ----------
  const leute = () => inLobby() ? lobby : aktive();
  const chef = () => leute().find(handyDa); // bedient für alle, die ohne Handy am Tisch sitzen
  const txt = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  function bild() {
    const b = B(), t = b.querySelector('.titel'), g = [...b.querySelectorAll('.riesig,.gross')].map(txt).filter(Boolean).slice(0, 3).join(' '), k = b.querySelector('.klein');
    return { titel: txt(t), text: g, klein: txt(k) };
  }
  // Knöpfe der Bühne aufs Handy spiegeln
  function spiegel() {
    return [...B().querySelectorAll('[data-v]')].map(k => {
      const pappe = k.classList.contains('pappe'), z = k.querySelector('.zahl');
      let t = pappe ? txt(k.querySelector('b')) : txt(k); if (z) t = t.slice(0, t.length - txt(z).length).trim();
      if (k.hasAttribute('aria-label') && t.length < 2) t = k.getAttribute('aria-label');
      const o = { v: k.dataset.v, t };
      if (pappe) o.u = txt(k.querySelector('span'));
      if (k.classList.contains('neben')) o.neben = true;
      if (k.getAttribute('aria-pressed') === 'true') o.an = true;
      if (k.disabled) o.zu = true;
      if (z) o.zahl = +txt(z);
      return o;
    });
  }
  function meinPult(p) {
    if (inLobby()) {
      if (p !== chef()) return null;
      const an = s => { const x = B().querySelector(s); return !!x && x.getAttribute('aria-pressed') === 'true'; };
      const k = [];
      if (B().querySelector('#weiter')) return { id: 2, art: 'wahl', titel: 'Da läuft noch eine Partie', text: 'Weiterspielen oder am Fernseher neu starten.', knoepfe: [{ v: '#weiter', t: txt(B().querySelector('#weiter')) }, { v: '#los', t: 'Neue Partie', neben: true, zu: lobby.length < 2 }] };
      ['Gemütlich', 'Angeheizt', 'Scharf'].forEach((t, i) => k.push({ v: `[data-s="${i + 1}"]`, t, neben: true, an: an(`[data-s="${i + 1}"]`) }));
      [['Kurz', 15], ['Normal', 30], ['Lang', 50]].forEach(([t, z]) => k.push({ v: `[data-z="${z}"]`, t, neben: true, an: an(`[data-z="${z}"]`) }));
      k.push({ v: '#los', t: 'Zapfhahn auf!', zu: lobby.length < 2 });
      return { id: 1, art: 'wahl', spalten: 3, titel: 'Du machst den Wirt', text: lobby.length < 2 ? 'Warte noch, bis mindestens zwei Leute da sind.' : `${lobby.length} Leute sind da. Starte, wenn alle drin sind.`, knoepfe: k };
    }
    if (pulte) {
      let e = pulte.find(x => x.p.id === p.id), fuer = '';
      if (!e && p === chef()) { e = pulte.find(x => x.ersatz !== false && !handyDa(x.p)); if (e) fuer = e.p.name; }
      if (!e) return null;
      const kn = e.knoepfe ? e.knoepfe() : undefined;
      if (e.art === 'wahl' && !kn.length) return null;
      return { id: bildNr, laut: !!e.laut, art: e.art, titel: fuer ? `Für ${fuer}` : e.titel || '', text: e.text || '', klein: e.klein || '', t: e.t, farbe: e.farbe, knoepfe: kn };
    }
    let darf = (wer || aktive().filter(x => x.id === S.dran)).filter(handyDa), fuer = false;
    if (!darf.length) { darf = [chef()]; fuer = true; }
    if (!darf.includes(p)) return null;
    const kn = spiegel(); if (!kn.some(k => !k.zu)) return null;
    const b = bild(), d = wer && wer.length === 1 ? wer[0] : S.spieler.find(x => x.id === S.dran);
    return { id: bildNr, laut: !!wer || kn.length === 3 && !!B().querySelector('.deckelwahl'), art: 'wahl', titel: fuer && d && d !== p ? `Für ${d.name}` : b.titel, text: b.text, klein: b.klein, knoepfe: kn };
  }
  K.sicht = id => {
    const l = leute(), p = l.find(x => x.id === id) || null, lob = inLobby();
    return {
      t: 'state', phase: lob ? 'lobby' : B().querySelector('.stand') ? 'ende' : 'spiel', ich: p ? p.id : null,
      spieler: l.map(x => ({ id: x.id, name: x.name, strich: x.strich || 0, joker: x.joker || 0, verbunden: handyDa(x), dran: !lob && x.id === S.dran })),
      zug: lob ? '' : txt($('#zugz')), dran: lob ? '' : (l.find(x => x.id === S.dran) || {}).name || '', regeln: lob ? [] : S.regeln.map(r => r.text),
      weg: !lob && imSpiel && !!p && (p.id === S.dran || (p === chef() && !handyDa(l.find(x => x.id === S.dran)))), bild: lob ? { titel: '', text: '', klein: '' } : bild(), pult: p ? meinPult(p) : null
    };
  };
  K.gibtEs = id => leute().some(p => p.id === id);
  K.mitspieler = (name, belegt) => {
    const da = leute().find(p => p.name.toLowerCase() === name.toLowerCase() && !belegt(p.id)); if (da) return da.id;
    if (leute().length >= 12) return null;
    const p = inLobby() ? lobbyDazu(name) : nachzuegler(name); ton('plopp'); return p && p.id;
  };
  K.handyRaus = id => { if (inLobby()) lobby = lobby.filter(p => p.id !== id); };
  K.handyWechsel = () => { if (inLobby()) lobbyMalen && lobbyMalen(); else tresen(); };
  K.handyEingabe = (id, d) => {
    const p = leute().find(x => x.id === id); if (!p) return;
    if (d.t === 'karteweg') { if (K.sicht(id).weg) ueberspringen(); return; }
    const m = meinPult(p); if (!m || m.id !== d.id) return;
    if (inLobby()) { if (m.knoepfe.some(k => k.v === d.v && !k.zu)) B().querySelector(d.v).click(); return; }
    if (pulte) {
      const e = pulte.find(x => x.p.id === id) || pulte.find(x => x.ersatz !== false && !handyDa(x.p));
      if (d.t === 'wahl' && e.wahl && m.knoepfe.some(k => k.v === d.v && !k.zu)) e.wahl(d.v);
      if (d.t === 'runter' && e.runter) e.runter();
      if (d.t === 'hoch' && e.hoch) e.hoch();
    } else if (d.t === 'wahl') druecke(d.v);
    funk();
  };

  K.boot = () => {
    try { laut = TON.an !== false; } catch (e) {}
    $('#hinten').innerHTML = KUNST.kneipe(); $('#wirtin').insertAdjacentHTML('beforeend', KUNST.rosi());
    $('#tresen').onclick = e => { const k = e.target.closest('[data-id]'); if (k) deckelDialog(S.spieler.find(p => p.id === k.dataset.id)); };
    $('#regeln').onclick = e => { const k = e.target.closest('[data-regel]'); if (k) regelDialog(+k.dataset.regel); };
    $('#menue').onclick = menue; $('#weg').onclick = ueberspringen;
    // Browser geben Ton erst nach einem Klick oder Tastendruck am Fernseher frei
    let istWach = false;
    K.wecken = () => { $('#wecker').hidden = istWach; };
    const wach = () => { istWach = true; try { TON.start(); } catch (e) {} if (S.laeuft && musik) setzeMusik(true); $('#wecker').hidden = true; removeEventListener('pointerdown', wach); removeEventListener('keydown', wach); };
    addEventListener('pointerdown', wach); addEventListener('keydown', wach);
    new MutationObserver(funk).observe(B(), { childList: true, subtree: true, attributes: true, characterData: true, attributeFilter: ['disabled', 'aria-pressed', 'data-v'] });
    start(); if (window.HANDY) HANDY.start();
  };
  K.regelDazu = (text, p) => { S.regeln.push({ text, von: p.id }); if (S.regeln.length > 2) S.regeln.shift(); tresen(); sichern(); };
}
