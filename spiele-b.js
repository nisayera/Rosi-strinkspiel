/* Rosis Rad, Höher oder tiefer, Der letzte Bus */
{
  const RUHIG = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const FARBEN = ['herz', 'karo', 'pik', 'kreuz'];
  const FNAME = { herz: 'Herz', karo: 'Karo', pik: 'Pik', kreuz: 'Kreuz' };
  const WNAME = { 11: 'Bube', 12: 'Dame', 13: 'König', 14: 'Ass' };
  const kname = k => FNAME[k.f] + ' ' + (WNAME[k.w] || k.w);
  const rotK = k => k.f === 'herz' || k.f === 'karo';
  const stapel = () => {
    const d = [];
    for (const f of FARBEN) for (let w = 2; w <= 14; w++) d.push({ f, w });
    return K.mischen(d);
  };
  const schlucke = n => n + (n === 1 ? ' Schluck' : ' Schlucke');
  const knopf = (v, t, neben) => `<button class="kn${neben ? ' neben' : ''}" data-v="${v}">${t}</button>`;
  const fokus = el => { const b = el.querySelector('button:not([disabled])'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} } };
  // Karte mit Vorder- und Rückseite; .offen dreht sie um
  const drehkarte = (k, offen, kl = '') =>
    `<div class="b-karte ${kl}${offen ? ' offen' : ''}"><div class="b-innen"><div class="b-seite b-hinten">${KUNST.spielkarte(null)}</div><div class="b-seite b-vorn">${k ? KUNST.spielkarte(k) : ''}</div></div></div>`;

  // Knöpfe in eine Leiste setzen, auf Antwort warten, danach leeren
  async function waehle(leiste, knoepfe) {
    leiste.innerHTML = knoepfe.map(b => knopf(b.v, b.t, b.neben)).join('');
    fokus(leiste);
    const v = await K.klick(leiste);
    leiste.querySelectorAll('button').forEach(b => { b.disabled = true; });
    return v;
  }

  /* ------------------------------------------------ Rosis Rad */
  const FELDER = [
    { id: 'du', z: ['Du', 'trinkst 2'] },
    { id: 'verteil', z: ['Verteile', '3 Schlucke'] },
    { id: 'alle', z: ['Alle', 'trinken 1'] },
    { id: 'links', z: ['Nachbar links', 'trinkt 2'] },
    { id: 'korken', z: ['Kronkorken', 'geschenkt'] },
    { id: 'opfer', z: ['Zufallsopfer', 'trinkt 3'] },
    { id: 'frei', z: ['Freirunde'] },
    { id: 'rechts', z: ['Nachbar rechts', 'trinkt 2'] },
    { id: 'doppelt', z: ['Doppelt', 'drehen'] },
    { id: 'ausser', z: ['Alle außer dir', 'trinken 1'] },
    { id: 'weg', z: ['Zwei Striche', 'weg'] },
    { id: 'wasser', z: ['Wasser', 'für alle'] }
  ];
  const FF = [['#f4e8cb', '#2a0d12'], ['#d8232f', '#fff8e7'], ['#ffc531', '#2a0d12'], ['#14523f', '#fff8e7']];

  function radSvg() {
    const r = 262, pt = (rad, g) => [rad * Math.cos(g * Math.PI / 180), rad * Math.sin(g * Math.PI / 180)].map(x => x.toFixed(1)).join(' ');
    let s = '';
    FELDER.forEach((f, i) => {
      const [bg, fg] = FF[i % 4], m = i * 30;
      s += `<path d="M0 0L${pt(r, m - 15)}A${r} ${r} 0 0 1 ${pt(r, m + 15)}Z" fill="${bg}" stroke="#2a0d12" stroke-width="5"/>`;
      const y = f.z.length === 1 ? [10] : [-6, 25];
      s += `<g transform="rotate(${m})" fill="${fg}">` + f.z.map((t, j) => `<text x="250" y="${y[j]}" text-anchor="end"${t.length > 12 ? ' textLength="160" lengthAdjust="spacingAndGlyphs"' : ''}>${t}</text>`).join('') + '</g>';
    });
    let ring = '', naegel = '';
    for (let i = 0; i < 24; i++) ring += `<path d="M${pt(268, i * 15 + 3)}A268 268 0 0 1 ${pt(268, i * 15 + 11)}M${pt(281, i * 15 - 2)}A281 281 0 0 1 ${pt(281, i * 15 + 7)}" stroke="#4d2a17" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 12; i++) { const [x, y] = pt(276, i * 30 + 15).split(' '); naegel += `<circle cx="${x}" cy="${y}" r="9" fill="#ffc531" stroke="#2a0d12" stroke-width="4"/>`; }
    let zack = '';
    for (let i = 0; i < 42; i++) zack += (i ? 'L' : 'M') + pt(i % 2 ? 50 : 58, i * 360 / 42);
    return `<svg class="rad-svg" viewBox="-300 -300 640 600" role="img" aria-label="Glücksrad mit zwölf Feldern">
      <ellipse cx="6" cy="14" rx="292" ry="290" fill="#2a0d12" opacity=".45"/>
      <g class="rad-dreh"><circle r="290" fill="#7a4524" stroke="#2a0d12" stroke-width="7"/>${ring}<circle r="262" fill="#2a0d12"/>${s}${naegel}
        <path d="${zack}Z" fill="#d8232f" stroke="#2a0d12" stroke-width="5" stroke-linejoin="round"/><circle r="38" fill="#fff8e7" stroke="#2a0d12" stroke-width="4"/>
        <path d="M0 22C-30 -2 -20 -24 0 -9C20 -24 30 -2 0 22Z" fill="#d8232f"/></g>
      <g transform="translate(318 0)"><g class="rad-zeiger"><path d="M-64 0L-6 -21A21 21 0 1 1 -6 21Z" fill="#fff8e7" stroke="#2a0d12" stroke-width="6" stroke-linejoin="round"/><circle r="8" fill="#2a0d12"/></g></g>
    </svg>`;
  }

  async function dreheRad(el, vonWinkel, ziel) {
    const rad = el.querySelector('.rad-dreh'), zeiger = el.querySelector('.rad-zeiger');
    const ruhig = RUHIG(), dauer = ruhig ? 1200 : K.ri(4300, 5700);
    const rest = ((-ziel * 30 + K.ri(-10, 10) - vonWinkel) % 360 + 360) % 360;
    const weg = 360 * (ruhig ? 1 : K.ri(4, 5)) + rest, ende = vonWinkel + weg;
    const setz = w => rad.setAttribute('transform', `rotate(${w.toFixed(2)})`);
    const m = K.marke(), t0 = performance.now();
    let feld = Math.floor((vonWinkel + 15) / 30), letzter = 0, kick = 0, vorher = t0, fertig = false;
    const lauf = t => {
      if (!K.lebt(m)) return;
      const u = Math.min(1, Math.max(0, (t - t0) / dauer));
      if (!fertig) {
        const w = vonWinkel + weg * (1 - Math.pow(1 - u, 3.1));
        setz(w);
        const f = Math.floor((w + 15) / 30);
        if (f !== feld) {
          feld = f; kick = 1;
          if (t - letzter > 48) { TON.play('rad'); letzter = t; }
        }
      }
      kick *= Math.exp(-(t - vorher) / 95); vorher = t;
      zeiger.setAttribute('transform', `rotate(${(-24 * kick).toFixed(2)})`);
      if (!fertig || kick > 0.02) requestAnimationFrame(lauf);
    };
    requestAnimationFrame(lauf);
    await K.warte(dauer + 60);
    fertig = true; setz(ende);
    return ende % 360;
  }

  SPIELE.push({
    id: 'rad', name: 'Rosis Rad', info: 'Einmal drehen, dann gilt, was dasteht.', min: 2,
    async fn(p) {
      const el = K.zeige(`<div class="b-rad"><div class="rad-links">${radSvg()}</div><div class="rad-rechts">
        <h2 class="titel">Rosis Rad</h2>
        <p class="gross rad-text"><b>${K.esc(p.name)}</b>, dreh einmal. Was dasteht, gilt.</p>
        <div class="b-leiste"></div></div></div>`);
      const text = el.querySelector('.rad-text'), leiste = el.querySelector('.b-leiste');
      let winkel = K.ri(0, 11) * 30, faktor = 1, feld;
      el.querySelector('.rad-dreh').setAttribute('transform', `rotate(${winkel})`);
      for (;;) {
        await waehle(leiste, [{ v: 'dreh', t: faktor > 1 ? 'Nochmal drehen' : 'Rad drehen' }]);
        text.classList.remove('knall');
        text.innerHTML = K.zufall(['Rosi schubst mit an.', 'Bloß nicht hinschauen.', 'Es klackert.', 'Jetzt hilft kein Betteln.']);
        leiste.innerHTML = '';
        let ziel = K.ri(0, FELDER.length - 1);
        if (faktor > 1) while (FELDER[ziel].id === 'doppelt') ziel = K.ri(0, FELDER.length - 1);
        winkel = await dreheRad(el, winkel, ziel);
        feld = FELDER[ziel];
        text.innerHTML = `<b class="rad-erg">${feld.z.join(' ')}</b>`;
        text.classList.add('knall');
        if (feld.id !== 'doppelt') break;
        TON.play('trommel'); K.laune('frech');
        faktor = 2;
        text.innerHTML = '<b class="rad-erg">Doppelt drehen</b><br>Der nächste Dreh zählt zweifach.';
        await K.warte(700);
      }
      const n = x => Math.min(5, x * faktor), dop = faktor > 1 ? ' Und zwar doppelt!' : '';
      const reihe = K.spieler, ich = Math.max(0, reihe.findIndex(s => s.id === p.id)), len = reihe.length;
      const gut = ['verteil', 'korken', 'weg', 'frei', 'ausser'].includes(feld.id);
      TON.play(gut ? 'richtig' : feld.id === 'wasser' ? 'plopp' : 'glocke');
      K.laune(gut ? 'froh' : 'frech');
      await K.warte(1500);
      const name = p.name; // Gründe maskiert der Kern selbst
      switch (feld.id) {
        case 'du': return void await K.trinken([{ p, n: n(2) }], 'Das Rad zeigt auf dich.' + dop);
        case 'verteil': return void await K.verteilen(p, n(3), faktor > 1 ? 'Das Rad meint es doppelt gut' : 'Das Rad meint es gut');
        case 'alle': return void await K.trinken(reihe.map(s => ({ p: s, n: n(1) })), 'Alle trinken.' + dop);
        case 'links': return void await K.trinken([{ p: reihe[(ich + 1) % len], n: n(2) }], `Sitzt links von ${name}. Pech.` + dop);
        case 'rechts': return void await K.trinken([{ p: reihe[(ich - 1 + len) % len], n: n(2) }], `Sitzt rechts von ${name}. Pech.` + dop);
        case 'opfer': return void await K.trinken([{ p: K.zufall(reihe), n: n(3) }], 'Das Rad hat blind ausgesucht.' + dop);
        case 'ausser': return void await K.trinken(K.andere(p).map(s => ({ p: s, n: n(1) })), `Alle außer ${name}.` + dop);
        case 'korken':
          p.joker = (p.joker || 0) + 1; TON.play('muenze');
          return void await K.trinken([], `${name} bekommt einen Kronkorken geschenkt.`);
        case 'weg': {
          const alt = p.strich || 0;
          p.strich = Math.max(0, alt - 2);
          const w = alt - p.strich;
          return void await K.trinken([], w ? `Rosi radiert: ${w === 1 ? 'ein Strich' : 'zwei Striche'} weniger für ${name}.` : `Bei ${name} gibt es nichts zu radieren. Der Deckel ist sauber.`);
        }
        case 'wasser': return void await K.trinken([], 'Wasser für alle. Jeder trinkt ein paar Schlucke, das zählt keinen Strich.');
        default: return void await K.trinken([], `Freirunde. ${name} kommt trocken davon.`);
      }
    }
  });

  /* ------------------------------------------------ Höher oder tiefer */
  const glas = voll => `<svg class="hf-glas${voll ? ' voll' : ''}" viewBox="0 0 40 48"><path d="M5 4H35L30 44H10Z" fill="#fff8e7" fill-opacity=".18"/><path class="hf-bier" d="M7.5 15H32.5L29 41H11Z" fill="#ffc531"/><path class="hf-bier" d="M7 15Q9 7 15 11Q20 5 25 11Q31 7 33 15Z" fill="#fff8e7"/><path d="M5 4H35L30 44H10Z" fill="none" stroke="#fff8e7" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
  const topfHtml = n => `<span class="hf-glaeser" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => glas(i <= n)).join('')}</span><span class="hf-zahl">Im Topf: <b>${schlucke(n)}</b></span>`;

  SPIELE.push({
    id: 'hoeher', name: 'Höher oder tiefer', info: 'Karten raten und den Topf hochzocken.', min: 2,
    async fn(p) {
      const name = K.esc(p.name), deck = stapel();
      await K.frage(`<h2 class="titel">Höher oder tiefer</h2>
        <div class="hf-deko">${[{ f: 'pik', w: 7 }, null, { f: 'herz', w: 12 }].map(k => KUNST.spielkarte(k)).join('')}</div>
        <p class="gross"><b>${name}</b>, rate die nächste Karte. Mit jedem Treffer wächst der Topf, bei einem Fehler oder gleichem Wert trinkst du ihn selbst.</p>`,
        [{ v: 'los', t: 'Karten her' }]);
      let topf = 1, akt = deck.pop();
      const alte = [];
      const el = K.zeige(`<div class="b-hoeher">
        <div class="hf-tisch"><div class="hf-faecher"></div><div class="hf-akt"></div><div class="hf-neu"></div></div>
        <div class="hf-topf"></div><p class="gross hf-text"></p><div class="b-leiste"></div></div>`);
      const q = s => el.querySelector(s), text = q('.hf-text'), leiste = q('.b-leiste');
      const auslegen = next => {
        const z = alte.slice(-4), m = z.length;
        q('.hf-faecher').innerHTML = z.map((k, i) => `<div class="hf-alt" style="transform:translateX(${(i - (m - 1) / 2) * 1.5}em) rotate(${(i - (m - 1) / 2) * 9}deg)">${KUNST.spielkarte(k)}</div>`).join('');
        q('.hf-akt').innerHTML = KUNST.spielkarte(akt);
        q('.hf-neu').innerHTML = drehkarte(next, false);
        q('.hf-topf').innerHTML = topfHtml(topf);
      };
      TON.play('karte');
      for (;;) {
        const neu = deck.pop();
        auslegen(neu);
        text.innerHTML = `Ist die nächste Karte höher oder tiefer als <b>${kname(akt)}</b>?`;
        const tipp = await waehle(leiste, [{ v: 'hoch', t: 'Höher' }, { v: 'tief', t: 'Tiefer' }]);
        text.innerHTML = 'Und die Karte ist &hellip;';
        TON.play('trommel');
        await K.warte(650);
        q('.b-karte').classList.add('offen'); TON.play('karte');
        await K.warte(750);
        const ok = tipp === 'hoch' ? neu.w > akt.w : neu.w < akt.w;
        if (!ok) {
          TON.play('falsch'); K.laune('schock');
          text.innerHTML = `<b>${kname(neu)}.</b> ${neu.w === akt.w ? 'Gleicher Wert zählt als falsch.' : 'Daneben!'}`;
          el.querySelector('.hf-tisch').classList.add('wackel');
          leiste.innerHTML = '';
          await K.warte(1500);
          return void await K.trinken([{ p, n: topf }], neu.w === akt.w ? 'Gleicher Wert. Der Topf gehört dir.' : 'Verzockt. Der Topf gehört dir.');
        }
        TON.play('richtig'); K.laune('froh');
        topf = Math.min(5, topf + 1);
        q('.hf-topf').innerHTML = topfHtml(topf);
        if (topf >= 5) {
          text.innerHTML = `<b>${kname(neu)}.</b> Der Topf ist randvoll!`;
          leiste.innerHTML = ''; TON.play('fanfare');
          await K.warte(1600);
          return void await K.verteilen(p, 5, 'Voller Topf, volle Rache');
        }
        text.innerHTML = `<b>${kname(neu)}.</b> Richtig! Aufhören oder weiter zocken?`;
        const was = await waehle(leiste, [{ v: 'weiter', t: 'Weiter zocken' }, { v: 'stopp', t: `Aufhören und ${topf} verteilen`, neben: true }]);
        if (was === 'stopp') return void await K.verteilen(p, topf, 'Rechtzeitig aufgehört');
        alte.push(akt); akt = neu; TON.play('karte');
      }
    }
  });

  /* ------------------------------------------------ Finale: Der letzte Bus */
  const HALT = [70, 355, 640, 925];
  const BUSX = i => (i > 3 ? 1330 : HALT[i] + 28);

  function regen(n, h) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = Math.random() * 1300 - 20, y = Math.random() * h, l = 16 + Math.random() * 20;
      for (const d of [0, h]) s += `M${x.toFixed(0)} ${(y + d).toFixed(0)}l${(-l * .22).toFixed(1)} ${l.toFixed(0)}`;
    }
    return s;
  }
  function haeuser() {
    let s = '', x = -10, i = 0;
    const bn = [118, 92, 134, 104, 126, 96, 140, 110, 122, 100, 130, 108], hh = [150, 188, 134, 172, 200, 142, 166, 194, 138, 180, 152, 190];
    while (x < 1210) {
      const b = bn[i % 12], y = 262 - hh[i % 12], c = i % 2 ? '#12292b' : '#0d1f22', st = b / 7;
      s += `<path fill="${c}" d="M${x} 262V${y + 36}h${st}v-14h${st}v-14h${st}v-14h${st}v14h${st}v14h${st}v14h${st}V262Z"/>`;
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
        const an = (i * 7 + r * 5 + k * 3) % 8 === 0;
        s += `<rect x="${(x + b * (.17 + k * .25)).toFixed(0)}" y="${y + 50 + r * 34}" width="${(b * .15).toFixed(0)}" height="19" fill="${an ? '#ffc531' : '#1d3a3b'}"/>`;
      }
      x += b; i++;
    }
    return s;
  }
  const schild = (x, i, stand) => `<g transform="translate(${x} 0)"><path d="M-4 104L-70 282H66L4 104Z" fill="#ffc531" opacity="${i === stand ? .2 : .06}"/>
    <rect x="-4" y="96" width="8" height="186" fill="#f4e8cb" stroke="#2a0d12" stroke-width="2"/>
    <circle cy="70" r="37" fill="#ffc531" stroke="#14523f" stroke-width="9"/><text y="87" text-anchor="middle" font-size="50" font-weight="700" fill="#14523f">${i + 1}</text></g>`;
  function busSvg() {
    const fen = [22, 68, 114].map(x => `<rect x="${x}" y="24" width="39" height="40" rx="4" fill="#ffe08a" stroke="#2a0d12" stroke-width="4"/>`).join('');
    const rd = x => `<g transform="translate(${x} 118)"><circle r="21" fill="#2a0d12"/><g class="bus-rad"><circle r="10" fill="#f4e8cb"/><path d="M-10 0H10M0 -10V10" stroke="#2a0d12" stroke-width="3"/></g></g>`;
    return `<g class="bus-wipp"><path d="M238 92L330 128H238Z" fill="#ffe08a" opacity=".35"/>
      <path d="M8 14Q8 4 20 4H222Q238 4 240 22L246 70V108Q246 116 236 116H16Q8 116 8 108Z" fill="#d8232f" stroke="#2a0d12" stroke-width="6" stroke-linejoin="round"/>
      <rect x="11" y="76" width="232" height="12" fill="#fff8e7"/>${fen}
      <circle cx="86" cy="46" r="8" fill="#2a0d12"/><path d="M71 64Q72 53 86 53Q100 53 101 64Z" fill="#2a0d12"/>
      <rect x="160" y="24" width="30" height="86" rx="3" fill="#ffe08a" stroke="#2a0d12" stroke-width="4"/><path d="M175 24V110" stroke="#2a0d12" stroke-width="4"/>
      <path d="M199 26H226L234 66H199Z" fill="#fff8e7" stroke="#2a0d12" stroke-width="4" stroke-linejoin="round"/>
      <rect x="236" y="92" width="12" height="13" rx="3" fill="#ffc531" stroke="#2a0d12" stroke-width="3"/>
      <rect x="44" y="-20" width="122" height="27" rx="4" fill="#2a0d12"/><text x="105" y="1" text-anchor="middle" font-size="22" font-weight="700" fill="#ffc531">N8 Heimweg</text></g>${rd(58)}${rd(208)}`;
  }
  function szene(stand) {
    return `<svg class="bus-szene" viewBox="0 0 1200 340" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Nachtbus an Haltestelle ${Math.min(4, stand + 1)} von 4">
      <rect width="1200" height="340" fill="#081517"/><circle cx="1090" cy="46" r="26" fill="#f4e8cb"/><circle cx="1079" cy="40" r="24" fill="#081517"/>
      ${haeuser()}<rect y="258" width="1200" height="26" fill="#3b4a48"/><rect y="282" width="1200" height="58" fill="#10191a"/>
      <path d="M0 316H1200" stroke="#f4e8cb" stroke-width="5" stroke-dasharray="54 40" opacity=".55"/>
      ${HALT.map((x, i) => schild(x, i, stand)).join('')}
      <path d="M40 298h70M330 304h60M615 299h72M900 303h66" stroke="#ffc531" stroke-width="5" stroke-linecap="round" opacity=".35"/>
      <g class="bus" style="transform:translate(${BUSX(stand)}px,166px)">${busSvg()}</g>
      <path class="regen r1" d="${regen(60, 340)}" transform-origin="0 0" stroke="#b9d4d0" stroke-width="2.5" opacity=".4"/>
      <path class="regen r2" d="${regen(34, 340)}" stroke="#e6f2ee" stroke-width="4" opacity=".4"/>
      <rect class="blitz" width="1200" height="340" fill="#fff8e7" opacity="0"/></svg>`;
  }
  const fahrkarten = (versuch) => `<div class="bus-karten" aria-label="Versuch ${versuch} von 5">${[1, 2, 3, 4, 5].map(i =>
    `<svg class="${i < versuch ? 'weg' : i === versuch ? 'jetzt' : ''}" viewBox="0 0 60 36"><path d="M3 3H57V12A6 6 0 0 0 57 24V33H3V24A6 6 0 0 0 3 12Z" fill="#f4e8cb" stroke="#2a0d12" stroke-width="3" stroke-linejoin="round"/><text x="30" y="26" text-anchor="middle" font-size="23" font-weight="700" fill="#2a0d12">${i}</text>${i < versuch ? '<path d="M8 32L52 4" stroke="#d8232f" stroke-width="6" stroke-linecap="round"/>' : ''}</svg>`).join('')}<span>Versuch ${versuch} von 5</span></div>`;

  const FRAGEN = [
    { frage: () => 'Rot oder schwarz?', k: [{ v: 'rot', t: 'Rot' }, { v: 'schwarz', t: 'Schwarz' }],
      ok: (v, k) => (v === 'rot') === rotK(k[0]) },
    { frage: k => `Höher oder tiefer als <b>${kname(k[0])}</b>?`, k: [{ v: 'hoch', t: 'Höher' }, { v: 'tief', t: 'Tiefer' }],
      ok: (v, k) => (v === 'hoch' ? k[1].w > k[0].w : k[1].w < k[0].w) },
    { frage: k => `Zwischen <b>${kname(k[0])}</b> und <b>${kname(k[1])}</b> oder außerhalb?`, k: [{ v: 'zw', t: 'Dazwischen' }, { v: 'aus', t: 'Außerhalb' }],
      ok: (v, k) => { const a = Math.min(k[0].w, k[1].w), b = Math.max(k[0].w, k[1].w), w = k[2].w; return v === 'zw' ? w > a && w < b : w < a || w > b; } },
    { frage: () => 'Letzte Haltestelle: Zahl oder Bild? <span class="bus-klein">Bube bis Ass sind Bilder.</span>', k: [{ v: 'zahl', t: 'Zahl' }, { v: 'bild', t: 'Bild' }],
      ok: (v, k) => (v === 'bild') === (k[3].w >= 11) }
  ];

  SPIELE_FINALE = {
    id: 'bus', name: 'Der letzte Bus',
    async fn(p) {
      const name = K.esc(p.name);
      TON.play('glocke');
      await K.frage(`<div class="b-bus start">${szene(0)}<h2 class="titel">Der letzte Bus</h2>
        <p class="gross"><b>${name}</b>, vier Tipps bringen dich nach Hause. Wer danebenliegt, trinkt einen Schluck und fängt vorne an.</p></div>`,
        [{ v: 'los', t: 'Einsteigen' }]);
      TON.play('trommel');
      for (let versuch = 1; versuch <= 5; versuch++) {
        const deck = stapel();
        const k = [deck.pop(), deck.pop()];
        k.push(deck.pop(), deck.pop());
        const el = K.zeige(`<div class="b-bus">${szene(0)}
          <div class="bus-unten"><div class="bus-blatt">${k.map(x => drehkarte(x, false)).join('')}</div>
          <div class="bus-rede">${fahrkarten(versuch)}<p class="gross bus-text"></p><div class="b-leiste"></div></div></div></div>`);
        const text = el.querySelector('.bus-text'), leiste = el.querySelector('.b-leiste'), bus = el.querySelector('.bus');
        const karten = el.querySelectorAll('.b-karte');
        const fahr = async i => {
          bus.classList.add('faehrt'); bus.style.transform = `translate(${BUSX(i)}px,166px)`;
          await K.warte(1150); bus.classList.remove('faehrt');
        };
        let raus = false;
        for (let i = 0; i < 4 && !raus; i++) {
          const f = FRAGEN[i];
          karten.forEach((c, j) => c.classList.toggle('dran', j === i));
          text.innerHTML = f.frage(k);
          const v = await waehle(leiste, f.k);
          TON.play('trommel');
          await K.warte(i === 3 ? 1300 : 600);
          karten[i].classList.add('offen'); TON.play('karte');
          await K.warte(750);
          if (f.ok(v, k)) {
            TON.play('richtig'); K.laune('froh');
            text.innerHTML = `<b>${kname(k[i])}.</b> ` + (i === 3 ? 'Der Bus fährt durch!' : K.zufall(['Weiter geht’s!', 'Der Bus rollt.', 'Tür zu, Abfahrt!']));
            leiste.innerHTML = '';
            await fahr(i + 1);
          } else {
            raus = true;
            TON.play('falsch'); K.laune('schock');
            el.querySelector('.bus-szene').classList.add('blitzt');
            text.innerHTML = `<b>${kname(k[i])}.</b> ${versuch < 5 ? 'Alles aussteigen, zurück auf Anfang!' : 'Das war die letzte Fahrkarte.'}`;
            leiste.innerHTML = '';
            if (i > 0) await fahr(0);
            await K.warte(i > 0 ? 700 : 1500);
          }
        }
        if (!raus) {
          TON.play('fanfare'); K.laune('froh');
          text.innerHTML = `<b>${name} sitzt im Bus!</b> Ab nach Hause.`;
          await K.warte(2200);
          return true;
        }
        await K.trinken([{ p, n: 1 }], versuch < 5 ? `Falsch getippt. Noch ${5 - versuch} ${5 - versuch === 1 ? 'Fahrkarte' : 'Fahrkarten'}.` : 'Falsch getippt, und die Fahrkarten sind alle.');
      }
      TON.play('schock'); K.laune('frech');
      await K.frage(`<div class="b-bus start">${szene(4)}<h2 class="titel">Der Bus ist weg</h2>
        <p class="gross"><b>${name}</b> steht im Regen. Rosi hat zum Glück noch ein Sofa.</p></div>`, [{ v: 'ok', t: 'Zurück in die Kneipe' }]);
      return false;
    }
  };
}
