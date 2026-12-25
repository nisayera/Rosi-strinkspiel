/* Rosis letzte Runde: Zapfmeister, Hütchenspiel, Deckelwurf */
{
  const SPERRE = 400;
  const jetzt = () => performance.now();
  const ton = (n) => { try { TON.play(n); } catch (e) { /* ohne Ton weiter */ } };
  const icon = (id) => { try { return KUNST.icon(id) || ''; } catch (e) { return ''; } };
  const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
  const sanft = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  /* Bildschleife, endet mit false aus fn oder still, wenn das Spiel abgebrochen wurde */
  const schleife = (m, fn) => new Promise((ok) => {
    const t0 = jetzt();
    let vor = t0;
    const bild = () => {
      if (!K.lebt(m)) return;
      const n = jetzt();
      const dt = Math.min(60, n - vor);
      vor = n;
      if (fn(n - t0, dt) === false) { ok(); return; }
      requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
  });

  /* Ein-Knopf-Eingabe: Maus, Touch, Enter, Leertaste. Kommt mit Fernbedienungen ohne keyup klar. */
  const druck = (m, el, ab, auf, fern) => {
    const frei = jetzt() + SPERRE;
    let unten = false;
    let letzte = 0;
    let aus = null;
    const runter = () => { if (jetzt() < frei) return; unten = true; ab(); };
    const hoch = () => {
      if (!K.lebt(m)) { ende(); return; }
      if (!unten) return;
      unten = false;
      if (auf) auf();
    };
    const zeiger = (e) => { if (e.button) return; e.preventDefault(); runter(); };
    const hochTaste = (e) => { if (e.key === 'Enter' || e.key === ' ') hoch(); };
    const keinMenue = (e) => e.preventDefault();
    const ende = () => {
      el.removeEventListener('pointerdown', zeiger);
      el.removeEventListener('contextmenu', keinMenue);
      ['pointerup', 'pointercancel', 'blur'].forEach((n) => window.removeEventListener(n, hoch));
      window.removeEventListener('keyup', hochTaste, true);
      if (aus) { aus(); if (fern) K.pult(null); }
      aus = null;
    };
    if (fern) K.pult([{ laut: true, art: auf ? 'halten' : 'druck', runter, hoch, ...fern }]);
    el.addEventListener('pointerdown', zeiger);
    el.addEventListener('contextmenu', keinMenue);
    ['pointerup', 'pointercancel', 'blur'].forEach((n) => window.addEventListener(n, hoch));
    window.addEventListener('keyup', hochTaste, true);
    aus = K.taste((e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return false;
      e.preventDefault();
      const t = jetzt();
      const wieder = e.repeat || (unten && t - letzte < 700);
      letzte = t;
      if (!wieder) runter();
      return true;
    });
    return ende;
  };

  const vorspann = (id, name, text, knopf) => K.frage(
    `<div class="c-vor"><div class="c-icon">${icon(id)}</div><h2 class="titel">${name}</h2><p class="gross lang">${text}</p></div>`,
    [{ v: 'los', t: knopf }]);

  /* ------------------------------------------------------------ Zapfmeister */
  const GLAS_U = 462, GLAS_O = 172, GLAS_H = GLAS_U - GLAS_O;
  const yBei = (proz) => GLAS_U - GLAS_H * proz / 100;

  const zapfBild = (ziel) => {
    const y = yBei(ziel);
    const blasen = [[176, 0], [204, 1.1], [231, .5], [258, 1.7], [284, .9], [217, 2.1], [270, 2.5]]
      .map(([x, d]) => `<circle class="c-blase" style="animation-delay:-${d}s" cx="${x}" cy="455" r="${3 + (x % 3)}"/>`).join('');
    return `<svg class="c-zapfbild" viewBox="0 0 460 540" aria-hidden="true">
      <defs><clipPath id="c-glasinnen"><path d="M118 60H342V172L322 462H138L118 172Z"/></clipPath></defs>
      <rect x="0" y="474" width="460" height="66" fill="var(--holz)"/><rect x="0" y="474" width="460" height="10" fill="#9a5c33"/>
      <path d="M20 506H190M250 520H440" stroke="var(--holz2)" stroke-width="4" stroke-linecap="round"/>
      <g class="c-pfuetze"><ellipse cx="230" cy="496" rx="212" ry="26" fill="var(--bier)" stroke="var(--tinte)" stroke-width="5"/><ellipse cx="150" cy="490" rx="52" ry="8" fill="var(--schaum)"/><ellipse cx="318" cy="499" rx="34" ry="6" fill="var(--schaum)"/></g>
      <rect x="104" y="466" width="252" height="16" rx="8" fill="#6d6a66" stroke="var(--tinte)" stroke-width="5"/>
      <g stroke="var(--tinte)" stroke-width="6" stroke-linejoin="round">
        <path d="M400 474V92Q400 44 352 44H230V78H344Q362 78 362 96V474Z" fill="#d99a2b"/>
        <path d="M374 474V104" stroke="#f5cf72" stroke-width="7" stroke-linecap="round"/>
        <path d="M206 40H262V96L250 128H218L206 96Z" fill="#d99a2b"/>
        <rect x="198" y="30" width="72" height="22" rx="8" fill="#f0bb4c"/>
        <g class="c-hebel"><rect x="224" y="6" width="20" height="30" fill="#f0bb4c"/><path d="M212 8Q206 -62 234 -66Q262 -62 256 8Z" fill="var(--rot)"/><path d="M226 -6Q222 -44 232 -50" fill="none" stroke="#ff8a80" stroke-width="6" stroke-linecap="round"/></g>
      </g>
      <path d="M118 172L138 462H322L342 172Z" fill="#fff8e7" fill-opacity=".16"/>
      <g class="c-strahl"><rect x="222" y="0" width="20" height="100" fill="var(--bier)"/><rect x="226" y="0" width="5" height="100" fill="#ffe59a"/></g>
      <g clip-path="url(#c-glasinnen)">
        <g class="c-bier"><rect x="100" y="0" width="260" height="420" fill="var(--bier)"/><rect x="300" y="0" width="60" height="420" fill="#e89f16"/><rect x="146" y="0" width="16" height="420" fill="#ffe08a"/></g>
        <g class="c-blasen" fill="#fff1c2">${blasen}</g>
        <g class="c-schaum"><rect x="100" y="-34" width="260" height="36" fill="var(--schaum)"/>
          <g fill="var(--schaum)"><circle cx="130" cy="-32" r="20"/><circle cx="164" cy="-38" r="23"/><circle cx="204" cy="-34" r="25"/><circle cx="244" cy="-40" r="24"/><circle cx="284" cy="-34" r="25"/><circle cx="324" cy="-36" r="22"/></g>
          <g fill="#ead9b5"><circle cx="150" cy="-18" r="5"/><circle cx="196" cy="-10" r="4"/><circle cx="238" cy="-22" r="6"/><circle cx="290" cy="-14" r="5"/><circle cx="318" cy="-24" r="4"/></g></g>
      </g>
      <g class="c-ueber" fill="var(--schaum)" stroke="var(--tinte)" stroke-width="5" stroke-linejoin="round"><path d="M108 158Q80 162 88 210Q94 262 100 318Q104 342 116 320Q122 260 116 172Z"/><path d="M352 158Q380 164 372 230Q364 300 356 372Q350 396 340 372Q336 280 344 172Z"/><path d="M104 176Q92 132 138 138Q160 104 200 128Q234 98 268 128Q312 106 326 138Q368 132 356 176Q230 196 104 176Z"/></g>
      <path d="M118 172L138 462Q138 470 146 470H314Q322 470 322 462L342 172" fill="none" stroke="var(--tinte)" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M306 206L294 420" stroke="#fff" stroke-opacity=".55" stroke-width="9" stroke-linecap="round"/>
      <g transform="translate(0 ${y.toFixed(1)})"><path d="M102 0H346" stroke="var(--schaum)" stroke-width="13" stroke-linecap="round"/><path d="M102 0H346" stroke="var(--rot)" stroke-width="7" stroke-linecap="round"/><path d="M104 0L90 -22H6V22H90Z" fill="var(--rot)" stroke="var(--tinte)" stroke-width="5" stroke-linejoin="round"/><text x="49" y="10" text-anchor="middle" class="c-marke">${ziel}</text></g>
    </svg>`;
  };

  SPIELE.push({
    id: 'zapfen', name: 'Zapfmeister', info: 'Zapf das Glas genau bis zum Eichstrich.', min: 2,
    async fn(p) {
      await vorspann('zapfen', 'Zapfmeister',
        `${K.esc(p.name)}, halt den Knopf gedrückt und zapf genau bis zum roten Strich. Vorsicht, der Hahn läuft kurz nach!`, 'An den Hahn');
      const m = K.marke();
      const ziel = K.ri(56, 88);
      const tempo = K.ri(27, 43);
      const b = K.zeige(`<div class="c-spiel c-zapf">${zapfBild(ziel)}
        <div class="c-tafel"><p class="klein c-ziel">Strich bei <b>${ziel} %</b></p><p class="c-stand">0 %</p>
        <p class="gross c-urteil" aria-live="polite">${tempo > 38 ? 'Ordentlich Druck drauf!' : tempo < 32 ? 'Der Hahn ist heute lahm.' : 'Ruhige Hand!'}</p>
        <button type="button" class="c-knopf">Halten</button><p class="klein c-hilfe">Loslassen stoppt. Kurz tippen geht auch: an, aus.</p></div></div>`);
      const q = (s) => b.querySelector(s);
      const wurzel = q('.c-zapf'), bier = q('.c-bier'), schaum = q('.c-schaum'), strahl = q('.c-strahl');
      const blasen = q('.c-blasen'), hebel = q('.c-hebel'), anzeige = q('.c-stand'), knopf = q('.c-knopf');
      let offen = false, gestartet = false, zu = false, abT = 0, stand = 0, fluss = 0, krone = 0, hahnY = 0, ueber = false, naechsterTon = 0, text = '';

      const stopp = () => { if (!offen) return; offen = false; zu = true; knopf.textContent = 'Zu!'; wurzel.classList.remove('offen'); ton('plopp'); };
      const aus = druck(m, wurzel, () => {
        if (zu) return;
        if (offen) { stopp(); return; }
        offen = gestartet = true; abT = jetzt();
        knopf.textContent = 'Läuft'; wurzel.classList.add('offen');
      }, () => { if (offen && jetzt() - abT > 250) stopp(); },
      { p, titel: 'Zapfmeister', text: `Zapf bis zum Strich bei ${ziel} %.`, klein: 'Gedrückt halten, rechtzeitig loslassen. Der Hahn läuft nach.', t: 'Zapfen', farbe: 'bier' });

      const male = () => {
        const y = yBei(stand);
        bier.style.transform = `translateY(${y}px)`;
        schaum.style.transform = `translateY(${y}px) scaleY(${krone})`;
        blasen.style.opacity = stand > 12 ? 1 : 0;
        blasen.style.transform = `scaleY(${klemm(stand / 100, .05, 1)})`;
        const l = klemm(fluss / tempo, 0, 1);
        strahl.style.opacity = l > .03 ? 1 : 0;
        strahl.style.transform = `translate(232px,126px) scale(${.25 + .75 * l},${Math.max(.01, (y - 126) / 100)}) translateX(-232px)`;
        hahnY += ((offen ? 1 : 0) - hahnY) * .3;
        hebel.style.transform = `rotate(${-34 * hahnY}deg)`;
        const t = Math.round(stand) + ' %';
        if (t !== text) { text = t; anzeige.textContent = t; }
      };
      male();
      await schleife(m, (t, dt) => {
        const s = dt / 1000;
        fluss += ((offen ? tempo : 0) - fluss) * (1 - Math.exp(-s / (offen ? .09 : .15)));
        if (zu && fluss < .5) fluss = 0;
        stand += fluss * s;
        krone = klemm(krone + (fluss > 1 ? s * .75 : -s * .06), stand > 1 ? .25 : 0, 1);
        if (offen && t > naechsterTon) { naechsterTon = t + 420; ton('zapfen'); }
        if (stand >= 100) { stand = 100; krone = 1; ueber = true; offen = false; zu = true; fluss = 0; male(); return false; }
        male();
        return !(gestartet && zu && fluss === 0);
      });
      aus();
      wurzel.classList.remove('offen');
      wurzel.classList.add('fertig');
      hebel.style.transform = 'rotate(0deg)';
      const ist = Math.round(stand), ab = Math.abs(ist - ziel);
      const urteil = q('.c-urteil');
      if (ueber) {
        wurzel.classList.add('ueber'); urteil.textContent = 'Übergelaufen!';
        ton('falsch'); K.rosi('Das wischst du auf, Freundchen!', p); K.laune('schock');
        await K.warte(1900);
        await K.trinken([{ p, n: 3 }], 'Glas übergelaufen, Tresen geflutet.');
      } else if (ab <= 2) {
        wurzel.classList.add('super'); urteil.textContent = ab === 0 ? 'Auf den Punkt!' : 'Perfekt gezapft!';
        ton('fanfare'); K.rosi('gut', p);
        await K.warte(1700);
        await K.verteilen(p, 4, `Perfekt gezapft: ${ist} % bei Strich ${ziel} %.`);
      } else if (ab <= 6) {
        urteil.textContent = `Gut! Nur ${ab} daneben.`;
        ton('richtig'); K.laune('froh');
        await K.warte(1700);
        await K.verteilen(p, 2, `Gut gezapft: ${ist} % bei Strich ${ziel} %.`);
      } else {
        urteil.textContent = ist < ziel ? `${ab} zu wenig!` : `${ab} zu viel!`;
        ton('falsch'); K.rosi(ist < ziel ? 'Soll das ein Bier sein oder eine Probe?' : 'Eichstrich, Schätzchen. Nicht Hochwassermarke.', p); K.laune('frech');
        await K.warte(1800);
        await K.trinken([{ p, n: 2 }], `${ist} % gezapft, der Strich war bei ${ziel} %.`);
      }
    }
  });

  /* ------------------------------------------------------------ Hütchenspiel */
  const becherBild = `<svg viewBox="0 0 120 130" aria-hidden="true"><path d="M30 10Q60 2 90 10L110 112Q60 132 10 112Z" fill="#c9cdd0" stroke="var(--tinte)" stroke-width="6" stroke-linejoin="round"/><path d="M76 12L90 10L110 112Q100 119 86 121Z" fill="#8d9499"/><path d="M38 18L26 104" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M19 66Q60 82 101 66L104 82Q60 100 16 82Z" fill="var(--rot)"/><path d="M30 10Q60 2 90 10Q60 20 30 10Z" fill="#eef1f2" stroke="var(--tinte)" stroke-width="4" stroke-linejoin="round"/><path d="M10 112Q60 132 110 112" fill="none" stroke="var(--tinte)" stroke-width="9" stroke-linecap="round"/></svg>`;
  const korkZacken = Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8, c = a + Math.PI / 16;
    return `${(50 + 46 * Math.cos(a)).toFixed(1)} ${(50 + 46 * Math.sin(a)).toFixed(1)}L${(50 + 38 * Math.cos(c)).toFixed(1)} ${(50 + 38 * Math.sin(c)).toFixed(1)}`;
  }).join('L');
  const korkBild = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M${korkZacken}Z" fill="var(--bier)" stroke="var(--tinte)" stroke-width="6" stroke-linejoin="round"/><circle cx="50" cy="50" r="28" fill="var(--rot)" stroke="var(--tinte)" stroke-width="4"/><path d="M50 66L35 50Q32 38 42 38Q48 38 50 44Q52 38 58 38Q68 38 65 50Z" fill="var(--schaum)"/></svg>`;

  SPIELE.push({
    id: 'huetchen', name: 'Hütchenspiel', info: 'Behalte den Kronkorken im Auge.', min: 2,
    async fn(p) {
      await vorspann('huetchen', 'Hütchenspiel',
        `${K.esc(p.name)}, unter einem Becher liegt ein Kronkorken. Rosi schiebt, du guckst. Wo ist er am Ende?`, 'Ich guck ganz genau');
      const m = K.marke();
      const b = K.zeige(`<div class="c-spiel c-huet"><p class="gross c-ansage" aria-live="polite">Gut hinsehen!</p>
        <div class="c-feld"><div class="c-tresen"></div><div class="c-kork">${korkBild}</div>
        ${[0, 1, 2].map(() => `<button type="button" class="c-becher" disabled><i class="c-schatten"></i><span>${becherBild}</span><b></b></button>`).join('')}</div>
        <p class="klein c-hilfe">&nbsp;</p></div>`);
      const feld = b.querySelector('.c-feld'), kork = b.querySelector('.c-kork'), ansage = b.querySelector('.c-ansage');
      const becher = [...b.querySelectorAll('.c-becher')].map((el, i) => ({ el, huelle: el.querySelector('span'), platz: i, x: i - 1, y: 0, hub: 0 }));
      const ziel = becher[K.ri(0, 2)]; /* der Korken gehört fest zu diesem Becher */
      let masse = 0;
      const messen = () => { masse = feld.clientWidth * .31; };
      const male = () => {
        becher.forEach((c) => {
          const g = 1 + c.y * .16;
          c.el.style.transform = `translate(${(c.x * masse).toFixed(1)}px,${(c.y * masse * .27).toFixed(1)}px) scale(${g.toFixed(3)})`;
          c.el.style.zIndex = 10 + Math.round(c.y * 5);
          c.huelle.style.transform = `translateY(${(-c.hub * 56).toFixed(1)}%) rotate(${(c.hub * 9).toFixed(1)}deg)`;
        });
        kork.style.transform = `translate(${(ziel.x * masse).toFixed(1)}px,${(ziel.y * masse * .27).toFixed(1)}px)`;
        kork.style.opacity = ziel.hub > .02 ? 1 : 0;
      };
      const heben = (wer, auf, ms) => {
        const von = wer.map((c) => c.hub);
        return schleife(m, (t) => {
          const f = Math.min(1, t / ms);
          wer.forEach((c, i) => { c.hub = von[i] + ((auf ? 1 : 0) - von[i]) * sanft(f); });
          messen(); male();
          return f < 1;
        });
      };
      const tauschen = (a, c, ms) => {
        const xa = a.x, xc = c.x, vorn = Math.random() < .5 ? 1 : -1;
        const hoch = Math.abs(xa - xc) > 1.5 ? 1 : .72;
        return schleife(m, (t) => {
          const f = Math.min(1, t / ms), s = sanft(f), bogen = Math.sin(Math.PI * s) * hoch;
          a.x = xa + (xc - xa) * s; c.x = xc + (xa - xc) * s;
          a.y = bogen * vorn; c.y = -bogen * vorn;
          if (f >= 1) { a.x = xc; c.x = xa; a.y = c.y = 0; [a.platz, c.platz] = [c.platz, a.platz]; }
          male();
          return f < 1;
        });
      };
      messen(); male();
      await K.warte(350);
      ton('plopp');
      await heben([ziel], true, 380);
      await K.warte(1100);
      await heben([ziel], false, 300);
      ton('klirr');
      ansage.textContent = 'Und los!';
      await K.warte(450);
      const runden = K.ri(8, 12);
      let vorher = '';
      for (let i = 0; i < runden; i++) {
        let paar;
        do { paar = K.mischen([0, 1, 2]).slice(0, 2); } while (i % 3 && vorher === paar.slice().sort().join(''));
        vorher = paar.slice().sort().join('');
        const [a, c] = paar.map((pl) => becher.find((x) => x.platz === pl));
        if (i === Math.floor(runden / 2)) ansage.textContent = 'Schneller!';
        ton(i % 2 ? 'tack' : 'tick');
        messen();
        await tauschen(a, c, 600 - 360 * (i / (runden - 1)));
        await K.warte(Math.max(20, 110 - i * 12));
      }
      ansage.textContent = `${p.name}, wo ist der Kronkorken?`;
      b.querySelector('.c-hilfe').textContent = 'Becher antippen oder 1, 2, 3 drücken.';
      const reihe = becher.slice().sort((x, y) => x.platz - y.platz);
      reihe.forEach((c, i) => {
        feld.appendChild(c.el); /* Reihenfolge im DOM wie auf dem Tresen, für Pfeiltasten */
        c.el.dataset.v = String(i + 1);
        c.el.disabled = false;
        c.el.setAttribute('aria-label', `Becher ${i + 1}`);
        c.el.querySelector('b').textContent = i + 1;
        c.el.onpointerenter = () => { if (!c.el.disabled) c.el.focus({ preventScroll: true }); };
      });
      feld.classList.add('waehlen');
      let fokus = 1;
      try { reihe[1].el.focus({ preventScroll: true }); } catch (e) { /* egal */ }
      const aus = K.taste((e) => {
        if (/^[1-3]$/.test(e.key)) { e.preventDefault(); reihe[e.key - 1].el.click(); return true; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const da = reihe.findIndex((c) => c.el === document.activeElement);
          fokus = klemm((da < 0 ? fokus : da) + (e.key === 'ArrowLeft' ? -1 : 1), 0, 2);
          reihe[fokus].el.focus({ preventScroll: true });
          return true;
        }
        return false;
      });
      const v = await K.klick(feld);
      aus();
      const wahl = reihe[Number(v) - 1] || reihe[1];
      const treffer = wahl === ziel;
      feld.classList.remove('waehlen');
      wahl.el.classList.add('gewaehlt');
      b.querySelector('.c-hilfe').innerHTML = '&nbsp;';
      reihe.forEach((c) => { c.el.disabled = true; });
      ton('trommel');
      ansage.textContent = 'Mal sehen …';
      await K.warte(650);
      await heben([wahl], true, 330);
      ansage.textContent = treffer ? 'Da ist er!' : 'Leer!';
      ton(treffer ? 'richtig' : 'falsch');
      K.laune(treffer ? 'schock' : 'frech');
      await K.warte(treffer ? 700 : 850);
      await heben(reihe.filter((c) => c !== wahl), true, 330);
      if (!treffer) ansage.textContent = `Er lag unter Becher ${ziel.platz + 1}.`;
      await K.warte(1300);
      if (treffer) await K.verteilen(p, 3, 'Adlerauge! Der Kronkorken war genau da.');
      else {
        K.rosi('Da war ich wohl schneller, Schätzchen.', p); K.laune('frech');
        await K.trinken([{ p, n: 2 }], 'Falscher Becher.');
      }
    }
  });

  /* ------------------------------------------------------------ Deckelwurf */
  const MX = 500, MY = 220, AX = 500, AY = 532, FLACH = .5;
  const RINGE = [[66, 5], [142, 3], [222, 1]];
  const deckelInnen = (farbe) => `<circle r="42" fill="var(--deckel)" stroke="var(--tinte)" stroke-width="5"/><circle r="32" fill="none" stroke="${farbe}" stroke-width="6"/><path d="M0 19L-17 1Q-21 -14 -9 -15Q-2 -15 0 -7Q2 -15 9 -15Q21 -14 17 1Z" fill="${farbe}"/>`;
  const FARBEN = ['var(--rot)', '#1c8a63'];

  const wurfBild = (hoch) => `<svg class="c-wurfbild" viewBox="${hoch ? '215 0 570 560' : '0 0 1000 560'}" aria-hidden="true">
    <path d="M-60 566L120 44H880L1060 566Z" fill="var(--holz)" stroke="var(--tinte)" stroke-width="7"/>
    <path d="M120 44H880L888 66H112Z" fill="#9a5c33"/>
    <path d="M270 66L160 560M424 66L388 560M576 66L612 560M730 66L840 560" stroke="var(--holz2)" stroke-width="4"/>
    <g stroke="var(--tinte)" stroke-width="5">
      <ellipse cx="${MX}" cy="${MY}" rx="222" ry="111" fill="var(--flasche)"/>
      <ellipse cx="${MX}" cy="${MY}" rx="142" ry="71" fill="var(--deckel)"/>
      <ellipse cx="${MX}" cy="${MY}" rx="66" ry="33" fill="var(--bier)"/></g>
    <g class="c-punkte" text-anchor="middle"><text x="${MX - 182}" y="${MY + 13}" fill="var(--schaum)">1</text><text x="${MX + 182}" y="${MY + 13}" fill="var(--schaum)">1</text><text x="${MX - 104}" y="${MY + 13}" fill="var(--tinte)">3</text><text x="${MX + 104}" y="${MY + 13}" fill="var(--tinte)">3</text></g>
    <g class="c-hinten"></g>
    <g stroke="var(--tinte)" stroke-width="5" stroke-linejoin="round"><path d="M478 132H522L516 222Q500 230 484 222Z" fill="#fff8e7" fill-opacity=".35"/><path d="M480 160H520L516 220Q500 227 484 220Z" fill="var(--bier)"/><path d="M476 160Q472 142 486 144Q492 130 502 140Q514 130 518 144Q530 144 524 160Z" fill="var(--schaum)"/><path d="M478 132L484 222Q500 230 516 222L522 132" fill="none"/></g>
    <g class="c-vorn"></g>
    <g class="c-pfeil"><path d="M-9 -58V-196H-26L0 -238L26 -196H9V-58Z" fill="var(--bier)" stroke="var(--tinte)" stroke-width="6" stroke-linejoin="round"/></g>
    <g class="c-flug"></g>
  </svg>`;

  SPIELE.push({
    id: 'wurf', name: 'Deckelwurf', info: 'Bierdeckel aufs Ziel: erst Richtung, dann Kraft.', min: 2,
    async fn(p) {
      const g = K.zufall(K.andere(p));
      const leute = [p, g], punkte = [0, 0];
      await vorspann('wurf', 'Deckelwurf',
        `${K.esc(p.name)} gegen ${K.esc(g.name)}, je zwei Bierdeckel. Erster Druck hält die Richtung fest, zweiter Druck die Kraft.`, 'Deckel raus');
      const m = K.marke();
      const hochkant = window.innerHeight > window.innerWidth;
      const b = K.zeige(`<div class="c-spiel c-wurf"><div class="c-staende">
          ${leute.map((s, i) => `<div class="c-werfer w${i}"><span>${K.esc(s.name)}</span><b>0</b></div>`).join('')}</div>
        <div class="c-wurffeld">${wurfBild(hochkant)}<div class="c-kraft"><i class="c-gut"></i><i class="c-zeiger"></i></div><p class="c-ruf" aria-live="polite"></p></div>
        <p class="gross c-ansage"></p></div>`);
      const q = (s) => b.querySelector(s);
      const wurzel = q('.c-wurf'), pfeil = q('.c-pfeil'), kraftZ = q('.c-zeiger'), kraft = q('.c-kraft');
      const flug = q('.c-flug'), hinten = q('.c-hinten'), vorn = q('.c-vorn'), ruf = q('.c-ruf'), ansage = q('.c-ansage');
      const tafeln = [...b.querySelectorAll('.c-werfer')];

      for (let w = 0; w < 4; w++) {
        const i = w % 2;
        tafeln.forEach((t, n) => t.classList.toggle('dran', n === i));
        flug.innerHTML = `<ellipse class="c-dschatten" rx="42" ry="21" fill="#1d0709" opacity=".45"/><g class="c-deckel">${deckelInnen(FARBEN[i])}</g>`;
        const deckel = flug.querySelector('.c-deckel'), schatten = flug.querySelector('.c-dschatten');
        const setze = (el, x, y, gr, dreh) => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${gr.toFixed(3)} ${(gr * FLACH).toFixed(3)}) rotate(${dreh.toFixed(1)})`);
        const setzeS = (x, y, gr) => schatten.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + 5).toFixed(1)}) scale(${gr.toFixed(3)})`);
        setze(deckel, AX, AY - 14, 1.45, 0); setzeS(AX, AY - 8, 1.45);
        ansage.textContent = `${leute[i].name}: Richtung!`;
        pfeil.style.opacity = 1;
        kraft.classList.remove('an');

        let phase = 0, winkel = 0, k = 0, start = 0;
        const v1 = 1.75 + w * .12, v2 = 2.5 + w * .15, seite = Math.random() < .5 ? 1 : -1;
        const aus = druck(m, wurzel, () => {
          if (phase === 0) { phase = 1; start = jetzt(); ton('tick'); kraft.classList.add('an'); ansage.textContent = `${leute[i].name}: Kraft!`; }
          else if (phase === 1 && jetzt() - start > 180) { phase = 2; ton('tack'); }
        }, null, { p: leute[i], titel: 'Deckelwurf', text: 'Erster Druck: Richtung. Zweiter Druck: Kraft.', klein: 'Schau auf den Fernseher.', t: 'Jetzt!', farbe: i ? 'flasche' : 'rot' });
        await schleife(m, (t) => {
          if (phase === 0) { winkel = seite * Math.sin(t / 1000 * v1) * .72; pfeil.setAttribute('transform', `translate(${AX} ${AY}) rotate(${(winkel * 57.3).toFixed(1)})`); }
          else if (phase === 1) { k = (1 - Math.cos((jetzt() - start) / 1000 * v2)) / 2; kraftZ.style.transform = `translateY(${(-k * 100).toFixed(1)}%)`; }
          return phase < 2;
        });
        aus();
        pfeil.style.opacity = 0;
        ansage.textContent = 'Fliegt …';
        const zy = klemm(422 - k * 350 + (Math.random() - .5) * 10, 74, 430);
        const zx = klemm(AX + Math.tan(winkel) * (AY - zy) + (Math.random() - .5) * 10, hochkant ? 235 : 130, hochkant ? 765 : 870);
        const dreh = 700 + K.ri(0, 180);
        const groesse = (y) => .82 + (y - MY) / (AY - MY) * .6;
        await schleife(m, (t) => {
          const f = Math.min(1, t / 760), lang = 1 - Math.pow(1 - f, 1.5);
          const x = AX + (zx - AX) * lang, y = AY - 14 + (zy - AY + 14) * lang;
          const h = Math.sin(Math.PI * f) * 95, huepf = f > .9 ? 0 : 1;
          setze(deckel, x, y - h * huepf - (f > .9 ? Math.sin((f - .9) * 10 * Math.PI) * 8 : 0), groesse(y) * (1 + h / 420), dreh * lang);
          setzeS(x, y, groesse(y) * (1 - h / 260));
          return f < 1;
        });
        ton('karte');
        (zy < MY + 4 ? hinten : vorn).append(...flug.childNodes);
        const weit = Math.hypot(zx - MX, (zy - MY) / FLACH);
        const pkt = (RINGE.find(([r]) => weit <= r) || [0, 0])[1];
        punkte[i] += pkt;
        tafeln[i].querySelector('b').textContent = punkte[i];
        ruf.textContent = pkt === 5 ? 'Volle 5!' : pkt ? `${pkt} ${pkt === 1 ? 'Punkt' : 'Punkte'}` : 'Daneben!';
        ruf.className = `c-ruf an p${pkt}`;
        ansage.textContent = pkt === 5 ? 'Direkt ans Glas!' : pkt ? 'Liegt.' : 'Der ging ins Leere.';
        ton(pkt === 5 ? 'klirr' : pkt ? 'richtig' : 'falsch');
        await K.warte(1150);
        ruf.className = 'c-ruf';
      }
      const [a, c] = punkte, stand = `${a} zu ${c}`;
      ansage.textContent = a === c ? `${stand}, Gleichstand!` : `${stand} für ${leute[a > c ? 0 : 1].name}!`;
      tafeln.forEach((t, n) => t.classList.toggle('dran', a !== c && n === (a > c ? 0 : 1)));
      ton(a === c ? 'glocke' : 'fanfare');
      await K.warte(1300);
      if (a === c) await K.trinken([{ p, n: 1 }, { p: g, n: 1 }], `${stand}. Gleichstand, beide trinken.`);
      else await K.trinken([{ p: leute[a > c ? 1 : 0], n: klemm(Math.abs(a - c), 1, 4) }], `Deckelwurf ${stand}.`);
    }
  });
}
