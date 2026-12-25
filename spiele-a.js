/* Krugrennen, Bierbombe, Zapfduell */
{
  const FARBEN = ['herz', 'karo', 'pik', 'kreuz'];
  const NAME = { herz: 'Herz', karo: 'Karo', pik: 'Pik', kreuz: 'Kreuz' };
  const ZIEL = 7;
  const SPERRE = 420; // ms, in denen Tastendrücke vom vorherigen Bild ignoriert werden

  // Schluckt kurz alle Eingaben, damit hektisches Drücken nicht das nächste Bild wegklickt.
  function sperre(ms = SPERRE) {
    const b = document.getElementById('buehne');
    const aus = K.taste(e => { e.preventDefault(); return true; });
    if (b) b.style.pointerEvents = 'none';
    setTimeout(() => { aus(); if (b) b.style.pointerEvents = ''; }, ms);
  }
  function frage(html, knoepfe) {
    const antwort = K.frage(html, knoepfe);
    sperre();
    return antwort;
  }
  const namen = liste => {
    const n = liste.map(s => K.esc(s.name));
    return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1];
  };
  // Lange Namen kleiner setzen, damit nichts umbricht
  const laenge = name => name.length > 14 ? ' a-lang2' : name.length > 8 ? ' a-lang' : '';

  /* ---------- Krugrennen ---------- */
  async function wetten(dran) {
    const wahl = new Map();
    const start = K.mischen(FARBEN);
    K.spieler.forEach((s, i) => wahl.set(s, start[i % 4]));
    const spieler = K.spieler.slice();
    const zeilen = spieler.map((s, i) => `
      <div class="ra-wette" data-i="${i}">
        <span class="ra-name">${K.esc(s.name)}</span>
        <span class="ra-farben">${FARBEN.map(f => `<button type="button" class="ra-f ra-${f}${wahl.get(s) === f ? ' an' : ''}" data-f="${f}" aria-pressed="${wahl.get(s) === f}" aria-label="${K.esc(s.name)} setzt auf ${NAME[f]}">${KUNST.farbe(f)}</button>`).join('')}</span>
      </div>`).join('');
    const el = K.zeige(`
      <div class="ra-wettbild">
        <h2 class="titel">Krugrennen</h2>
        <p class="klein">Jeder setzt 2 Schlucke auf einen Krug. Wer richtig liegt, verteilt sie, alle anderen trinken sie.</p>
        <div class="ra-wetten${spieler.length > 8 ? ' viele' : ''}${spieler.length < 5 ? ' wenige' : ''}">${zeilen}</div>
        <button type="button" class="kn" data-v="los">Wetten stehen, los!</button>
      </div>`);
    sperre();
    el.querySelectorAll('.ra-f').forEach(k => k.addEventListener('click', () => {
      const z = k.closest('.ra-wette');
      wahl.set(spieler[+z.dataset.i], k.dataset.f);
      z.querySelectorAll('.ra-f').forEach(x => {
        x.classList.toggle('an', x === k);
        x.setAttribute('aria-pressed', x === k);
      });
      TON.play('muenze');
    }));
    // Jeder setzt am eigenen Handy, wer dran ist, startet das Rennen
    K.pult(spieler.map((s, i) => ({
      p: s, laut: true, art: 'wahl', titel: 'Krugrennen', text: 'Auf welchen Krug setzt du 2 Schlucke?', klein: `Du setzt auf ${NAME[wahl.get(s)]}.`,
      knoepfe: () => [...FARBEN.map(f => ({ v: f, t: NAME[f], f, neben: true, an: wahl.get(s) === f })), ...(s === dran || !K.handyDa(dran) ? [{ v: 'los', t: 'Rennen starten' }] : [])],
      wahl(v) { if (v === 'los') K.druecke('los'); else el.querySelector(`.ra-wette[data-i="${i}"] [data-f="${v}"]`).click(); }
    })));
    const startknopf = el.querySelector('[data-v="los"]');
    if (startknopf) startknopf.focus({ preventScroll: true });
    await K.klick(el);
    return wahl;
  }

  async function rennen(p) {
    const wahl = await wetten(p);
    const setzer = f => [...wahl].filter(([, w]) => w === f).map(([s]) => s);

    const neuerStapel = () => {
      const s = [];
      for (const f of FARBEN) for (let w = 2; w <= 13; w++) s.push({ f, w });
      return K.mischen(s);
    };
    let stapel = neuerStapel();
    const stolper = stapel.splice(0, ZIEL - 1);
    const pos = { herz: 0, karo: 0, pik: 0, kreuz: 0 };

    const el = K.zeige(`
      <div class="ra-rennen">
        <div class="ra-brett">
          <div class="ra-stolper"><span class="ra-start">Start</span>${stolper.map((_, i) => `<span class="ra-sk" data-k="${i + 1}">${KUNST.spielkarte(null)}</span>`).join('')}<span class="ra-zieltext">Ziel</span></div>
          <div class="ra-bahnen">
            ${FARBEN.map(f => `
              <div class="ra-bahn ra-${f}" data-f="${f}">
                <span class="ra-fans">${setzer(f).map(s => K.esc(s.name)).join(', ')}</span>
                <span class="ra-laeufer"><span class="ra-krug">${KUNST.krug(f)}</span></span>
              </div>`).join('')}
            <div class="ra-ruf" aria-live="polite"></div>
          </div>
        </div>
        <div class="ra-seite">
          <div class="ra-karte">${KUNST.spielkarte(null)}</div>
          <p class="ra-stand">Auf die Plätze</p>
        </div>
      </div>`);
    const q = s => el.querySelector(s);
    const karte = q('.ra-karte'), stand = q('.ra-stand'), ruf = q('.ra-ruf');
    const bahn = {}, laeufer = {}, svg = {};
    FARBEN.forEach(f => {
      bahn[f] = q(`.ra-bahn[data-f="${f}"]`);
      laeufer[f] = bahn[f].querySelector('.ra-laeufer');
      svg[f] = bahn[f].querySelector('svg');
    });
    const stelle = f => { laeufer[f].style.transform = `translateX(${pos[f] * 100}%)`; };
    const rufe = (text, art) => {
      ruf.textContent = text;
      ruf.className = 'ra-ruf' + (text ? ' da ' + (art || '') : '');
    };

    K.laune('froh');
    TON.play('trommel');
    rufe('Auf die Plätze');
    await K.warte(900);
    rufe('Fertig');
    await K.warte(700);
    rufe('Prost!');
    TON.play('los');
    TON.play('galopp');
    await K.warte(500);
    rufe('');

    let naechste = 1, sieger = null, zug = 0, eng = false;
    while (!sieger) {
      if (!stapel.length) stapel = neuerStapel();
      const k = stapel.pop();
      zug++;
      karte.innerHTML = KUNST.spielkarte(k);
      karte.firstElementChild.classList.add('ra-auf');
      TON.play('karte');
      if (zug % 4 === 0) TON.play('galopp');
      pos[k.f]++;
      stelle(k.f);
      svg[k.f].classList.add('laeuft');
      bahn[k.f].classList.add('zieht');
      stand.textContent = `${NAME[k.f]} zieht vor`;
      if (pos[k.f] >= ZIEL) { sieger = k.f; await K.warte(650); break; }
      if (!eng && pos[k.f] === ZIEL - 1) {
        eng = true;
        TON.play('trommel');
        K.rosi(`${NAME[k.f]} riecht schon den Zapfhahn!`);
      }
      await K.warte(eng ? 780 : 650);
      svg[k.f].classList.remove('laeuft');
      bahn[k.f].classList.remove('zieht');

      while (naechste < ZIEL && FARBEN.every(f => pos[f] >= naechste)) {
        const s = stolper[naechste - 1];
        const feld = q(`.ra-sk[data-k="${naechste}"]`);
        naechste++;
        stand.textContent = 'Stolperkarte!';
        feld.classList.add('dran');
        TON.play('trommel');
        await K.warte(650);
        feld.innerHTML = KUNST.spielkarte(s);
        TON.play('schock');
        K.laune('schock');
        rufe(`${NAME[s.f]} stolpert!`, 'boese');
        laeufer[s.f].classList.add('faellt');
        await K.warte(450);
        pos[s.f] = Math.max(0, pos[s.f] - 1);
        stelle(s.f);
        TON.play('falsch');
        await K.warte(850);
        laeufer[s.f].classList.remove('faellt');
        feld.classList.remove('dran');
        feld.classList.add('weg');
        rufe('');
        K.laune('frech');
      }
    }

    // Zieleinlauf
    const gewinner = setzer(sieger);
    const verlierer = [...wahl].filter(([, w]) => w !== sieger).map(([s]) => s);
    TON.play('fanfare');
    K.laune(gewinner.length ? 'froh' : 'frech');
    K.rosi(gewinner.length ? 'gut' : 'Keiner auf den Sieger gesetzt? Ihr seid mir ja Experten.', gewinner[0]);
    const text = !gewinner.length ? 'Niemand hat drauf gesetzt. Alle trinken 1.'
      : `${namen(gewinner)} ${gewinner.length > 1 ? 'lagen' : 'lag'} richtig.`;
    await frage(`
      <div class="ra-sieg ra-${sieger}">
        <div class="ra-treppe"><span class="ra-siegkrug">${KUNST.krug(sieger).replace('class="', 'class="laeuft ')}</span></div>
        <h2 class="titel ra-siegtext">${NAME[sieger]} gewinnt!</h2>
        <p class="gross ra-siegnamen${gewinner.length > 5 ? ' eng' : ''}">${text}</p>
      </div>`, [{ v: 'ok', t: 'Abrechnen' }]);

    if (!gewinner.length) {
      await K.trinken([...wahl.keys()].map(p => ({ p, n: 1 })), `Niemand hatte ${NAME[sieger]}`);
      return;
    }
    const geber = gewinner.length > 3 ? [K.zufall(gewinner)] : gewinner;
    for (const g of geber) {
      await K.verteilen(g, 2, gewinner.length > 3
        ? `${NAME[sieger]} hat gewonnen, das Los fällt auf dich`
        : `Richtig auf ${NAME[sieger]} gesetzt`);
    }
    if (verlierer.length) {
      await K.trinken(verlierer.map(p => ({ p, n: 2 })), 'Aufs falsche Bier gesetzt');
    }
  }

  /* ---------- Bierbombe ---------- */
  function blitz() {
    const b = document.createElement('div');
    b.className = 'bo-blitz';
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 900);
  }

  async function bombe(p) {
    await frage(`
      <div class="bo-start">
        <h2 class="titel">Bierbombe</h2>
        <div class="bo-klein">${KUNST.bombe()}</div>
        <p class="gross">Reihum nennt jeder einen Begriff zum Thema und drückt Weiter.</p>
        <p class="klein">Bei wem das Fass hochgeht, der trinkt 3. ${K.esc(p.name)} fängt an.</p>
      </div>`, [{ v: 'los', t: 'Lunte anzünden' }]);

    const m = K.marke();
    const kart = K.karte('bombe', p), thema = kart.text;
    const reihe = K.spieler.slice();
    let i = Math.max(0, reihe.indexOf(p));
    const el = K.zeige(`
      <div class="bo-spiel">
        <p class="bo-thema${thema.length > 34 ? ' lang' : ''}">${thema}</p>
        <div class="bo-bild">${KUNST.bombe()}</div>
        <p class="bo-name" aria-live="polite"></p>
        <button type="button" class="kn bo-weiter">Weiter</button>
      </div>`);
    const name = el.querySelector('.bo-name');
    const bild = el.querySelector('.bo-bild');
    const knopf = el.querySelector('.bo-weiter');
    const zeigeName = () => {
      name.textContent = reihe[i].name;
      name.className = 'bo-name' + laenge(reihe[i].name);
      void name.offsetWidth;
      name.classList.add('neu');
      K.pult([{ p: reihe[i], laut: true, art: 'druck', titel: 'Du hast die Bombe!', text: kart.roh, klein: 'Begriff nennen, dann drücken.', t: 'Weiter', farbe: 'rot', runter: () => weiter() }]);
    };

    let vorbei = false, letzter = performance.now() + SPERRE - 220;
    const weiter = () => {
      const t = performance.now();
      if (vorbei || t - letzter < 220) return;
      letzter = t;
      i = (i + 1) % reihe.length;
      TON.play('klick');
      zeigeName();
    };
    zeigeName();
    knopf.addEventListener('click', weiter);
    const aus = K.taste(e => {
      if (e.key !== 'Enter' && e.key !== ' ') return false;
      e.preventDefault();
      if (!e.repeat) weiter();
      return true;
    });

    const beginn = performance.now();
    const dauer = K.ri(14000, 32000);
    let tick = 0;
    while (K.lebt(m)) {
      const f = Math.min(1, (performance.now() - beginn) / dauer);
      const rest = dauer - (performance.now() - beginn);
      if (rest <= 0) break;
      TON.play(tick++ % 2 ? 'tack' : 'tick');
      bild.style.transform = `scale(${1.05 + f * 0.13}) rotate(${(tick % 2 ? 1 : -1) * (1 + f * 3)}deg)`;
      setTimeout(() => { bild.style.transform = ''; }, 95);
      // Unregelmäßig schneller, ab und zu eine gemeine Verschnaufpause
      let pause = (880 - 700 * Math.pow(f, 1.2)) * (0.65 + Math.random() * 0.7);
      if (Math.random() < 0.1) pause *= 1.8;
      await K.warte(Math.max(110, Math.min(pause, rest)));
    }
    vorbei = true;
    aus();

    const opfer = reihe[i];
    TON.play('bumm');
    blitz();
    K.laune('schock');
    K.zeige(`<div class="bo-knall"><p class="titel bo-bumm">Bumm!</p></div>`);
    sperre(1300);
    await K.warte(1300);
    K.rosi('fies', opfer);
    const v = await frage(`
      <div class="bo-ende">
        <p class="gross">Erwischt</p>
        <p class="bo-name${laenge(opfer.name)}">${K.esc(opfer.name)}</p>
        <p class="klein">Das Fass ist hoch, das macht 3 Schlucke.</p>
      </div>`, [{ v: 'ja', t: 'Stimmt, 3 trinken' }, { v: 'nein', t: 'War jemand anderes', neben: true }]);
    let wer = [opfer];
    if (v === 'nein') {
      const w = await K.werWars('Bei wem ist das Fass hochgegangen?', { min: 1, max: 1 });
      if (w && w.length) wer = w;
    }
    await K.trinken(wer.map(s => ({ p: s, n: 3 })), 'Vom Bierfass erwischt');
  }

  /* ---------- Zapfduell ---------- */
  const TAEUSCHER = ['ZOPF!', 'NAPF!', 'TOPF!', 'ZAHN!', 'ZACK!', 'ZAPFEN!'];

  async function duell(p) {
    const gegner = K.zufall(K.andere(p));
    const wer = [p, gegner];
    await frage(`
      <div class="du-start">
        <h2 class="titel">Zapfduell</h2>
        <p class="du-paar"><span>${K.esc(p.name)}</span><i>gegen</i><span>${K.esc(gegner.name)}</span></p>
        <p class="gross">Erst bei ZAPF! auf die eigene Seite drücken. Zu früh ist verloren, zwei Siege reichen.</p>
        <p class="klein">Links: Taste A oder Pfeil links. Rechts: Taste L oder Pfeil rechts. Oder antippen.</p>
      </div>`, [{ v: 'los', t: 'Hand an den Hahn' }]);

    const el = K.zeige(`
      <div class="du-feld">
        ${wer.map((s, i) => `
          <div class="du-seite du-${i ? 'rechts' : 'links'}" data-s="${i}">
            <span class="du-name${laenge(s.name)}">${K.esc(s.name)}</span>
            <span class="du-punkte"><b></b><b></b></span>
            <span class="du-zeit" aria-live="polite"></span>
            <span class="du-taste">${i ? 'L' : 'A'}</span>
          </div>`).join('')}
        <div class="du-deckel"><span class="du-wort"></span></div>
      </div>`);
    const seiten = [...el.querySelectorAll('.du-seite')];
    const zeit = seiten.map(s => s.querySelector('.du-zeit'));
    const wort = el.querySelector('.du-wort');
    const deckel = el.querySelector('.du-deckel');
    const setze = (t, art) => {
      wort.textContent = t;
      deckel.className = 'du-deckel' + (art ? ' ' + art : '') + (t.length > 7 ? ' lang' : '');
    };

    // Ein Druck pro Seite und Runde zählt; "melde" weckt die laufende Runde sofort auf.
    let phase = 'zu', t0 = 0, melde = null, frueh = -1, ms = [null, null];
    const druck = s => {
      if (phase === 'lauern') {
        if (frueh < 0) { frueh = s; melde(); }
      } else if (phase === 'zapf' && ms[s] === null) {
        ms[s] = Math.max(1, Math.round(performance.now() - t0));
        melde();
      }
    };
    seiten.forEach((s, i) => s.addEventListener('pointerdown', e => { e.preventDefault(); druck(i); }));
    K.pult(wer.map((s, i) => ({ p: s, laut: true, ersatz: false, art: 'druck', titel: 'Zapfduell', text: `Gegen ${wer[1 - i].name}. Schau auf den Fernseher!`, klein: 'Erst bei ZAPF! drücken.', t: 'Drücken', farbe: i ? 'holz' : 'flasche', runter: () => druck(i) })));
    const aus = K.taste(e => {
      const t = e.key.toLowerCase();
      const s = t === 'a' || t === 'arrowleft' ? 0 : t === 'l' || t === 'arrowright' ? 1 : -1;
      if (s < 0) return false;
      e.preventDefault();
      if (!e.repeat) druck(s);
      return true;
    });
    const bis = n => {
      let wecker;
      const signal = new Promise(r => { wecker = r; });
      melde = () => wecker();
      return Promise.race([K.warte(n), signal]);
    };

    const punkte = [0, 0];
    let runde = 1;
    while (punkte[0] < 2 && punkte[1] < 2) {
      phase = 'zu'; frueh = -1; ms = [null, null];
      seiten.forEach((s, i) => { s.classList.remove('sieg', 'pleite'); zeit[i].textContent = ''; });
      setze(punkte[0] + punkte[1] === 2 ? 'Finale' : `Runde ${runde}`, 'ansage');
      TON.play('glocke');
      await K.warte(1100);
      setze('Achtung', 'ansage');
      await K.warte(700);
      setze('');
      phase = 'lauern';
      await bis(K.ri(500, 1300));

      let vorher = '';
      for (let n = K.ri(1, 6); n > 0 && frueh < 0; n--) {
        const w = K.zufall(TAEUSCHER.filter(x => x !== vorher));
        vorher = w;
        setze(w, 'wort');
        TON.play('tick'); // gleicher Ton wie beim echten Wort, Hören hilft also nicht
        await bis(K.ri(420, 950));
        if (frueh >= 0) break;
        setze('');
        await bis(K.ri(180, 900));
      }

      let sieger;
      if (frueh < 0) {
        setze('ZAPF!', 'wort');
        t0 = performance.now();
        phase = 'zapf';
        TON.play('tick');
        await bis(4500);
        if (ms[0] === null && ms[1] === null) {
          phase = 'zu';
          setze('Schlaft ihr?', 'ansage');
          TON.play('falsch');
          await K.warte(1300);
          continue;
        }
        sieger = ms[1] === null || (ms[0] !== null && ms[0] <= ms[1]) ? 0 : 1;
        TON.play('zapfen');
        seiten[sieger].classList.add('sieg');
        zeit[sieger].textContent = `${ms[sieger]} ms`;
        await K.warte(700); // der Zweite darf noch drücken, damit man den Abstand sieht
        phase = 'zu';
        const v = 1 - sieger;
        zeit[v].textContent = ms[v] === null ? 'Zu langsam' : `${ms[v]} ms`;
        seiten[v].classList.add('pleite');
      } else {
        phase = 'zu';
        sieger = 1 - frueh;
        TON.play('falsch');
        K.laune('schock');
        zeit[frueh].textContent = 'Zu früh!';
        seiten[frueh].classList.add('pleite');
        seiten[sieger].classList.add('sieg');
      }
      punkte[sieger]++;
      seiten[sieger].querySelectorAll('.du-punkte b')[punkte[sieger] - 1].classList.add('voll');
      setze(`${punkte[0]} : ${punkte[1]}`, 'ansage');
      runde++;
      await K.warte(1900);
    }
    aus();

    const s = punkte[0] === 2 ? 0 : 1;
    const zuNull = punkte[1 - s] === 0;
    TON.play('fanfare');
    K.laune('froh');
    K.rosi(zuNull ? 'fies' : 'gut', wer[zuNull ? 1 - s : s]);
    sperre();
    await K.trinken([{ p: wer[1 - s], n: zuNull ? 3 : 2 }],
      zuNull ? 'Zapfduell 2:0 verloren' : 'Zapfduell 2:1 verloren');
  }

  SPIELE.push(
    { id: 'rennen', name: 'Krugrennen', info: 'Vier Bierkrüge rennen um die Wette, jeder setzt auf einen.', min: 2, fn: rennen },
    { id: 'bombe', name: 'Bierbombe', info: 'Begriffe nennen und weitergeben, bevor das Fass hochgeht.', min: 2, fn: bombe },
    { id: 'duell', name: 'Zapfduell', info: 'Zwei gegen den Zapfhahn: Wer reagiert schneller?', min: 2, fn: duell },
  );
}
