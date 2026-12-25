// Kartenspiele mit Text und Start des Ganzen.
{
  const andere = K.andere, art = t => t.length > 80 ? 'gross lang' : 'gross';

  // "Ich hab noch nie": jeder beichtet am eigenen Handy, Leute ohne Handy werden am Fernseher angetippt.
  async function gestehen(k, p) {
    const alle = K.spieler, ja = new Set(), fertig = new Set(), mit = alle.filter(K.handyDa), ohne = alle.filter(x => !K.handyDa(x));
    const w = K.frage(`<p class="titel">Ich hab noch nie</p><p class="${art(k.roh)}">${k.text}</p><p class="klein">Beichtet am Handy.${ohne.length ? ' Wer keins hat, wird hier angetippt.' : ''}</p><div class="leute">${mit.map(x => `<span class="strafe" data-w="${x.id}">${K.esc(x.name)}</span>`).join('')}${ohne.map(x => `<button class="kn neben" data-o="${x.id}" aria-pressed="false">${K.esc(x.name)}</button>`).join('')}</div>`, [{ v: 'ok', t: 'Auflösen', neben: mit.length === alle.length }]);
    const el = document.getElementById('buehne');
    const um = id => { const x = alle.find(y => y.id === id), an = !ja.has(x); an ? ja.add(x) : ja.delete(x); el.querySelector(`[data-o="${id}"]`).setAttribute('aria-pressed', an); K.funk(); };
    el.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => { um(b.dataset.o); TON.play('klick'); }));
    const leiter = K.handyDa(p) ? p : mit[0];
    K.pult(mit.map(x => ({
      p: x, laut: true, art: 'wahl', titel: 'Ich hab noch nie', text: k.roh, klein: fertig.has(x) ? '' : 'Ehrlich sein. Rosi merkt alles.',
      knoepfe: () => !fertig.has(x) ? [{ v: 'ja', t: 'Doch, hab ich' }, { v: 'nein', t: 'Noch nie', neben: true }] : x === leiter && ohne.length ? [...ohne.map(o => ({ v: o.id, t: `${o.name} hat`, neben: true, an: ja.has(o) })), { v: 'ok', t: 'Auflösen' }] : [],
      wahl(v) {
        if (v === 'ok') return K.druecke('ok');
        if (v !== 'ja' && v !== 'nein') return um(v);
        fertig.add(x); if (v === 'ja') ja.add(x); TON.play('muenze'); const c = el.querySelector(`[data-w="${x.id}"]`); if (c) c.classList.add('ok');
        if (!ohne.length && fertig.size === mit.length) setTimeout(() => K.druecke('ok'), 350);
      }
    })));
    await w; return alle.filter(x => ja.has(x));
  }

  // Geheime Abstimmung an den Handys. Liefert Map Spieler -> Antwort.
  async function geheim(titel, text, wer, knoepfe, hinweis) {
    const ab = new Map(), mit = wer.filter(K.handyDa);
    const w = K.frage(`<p class="titel">${titel}</p><p class="gross">${text}</p><p class="klein">${hinweis}</p><div class="strafen">${mit.map(x => `<span class="strafe" data-w="${x.id}">${K.esc(x.name)}</span>`).join('')}</div>`, [{ v: 'ok', t: 'Nicht länger warten', neben: true }]);
    const el = document.getElementById('buehne'), klar = el.querySelector('.gross').textContent;
    K.pult(mit.map(x => ({
      p: x, laut: true, art: 'wahl', titel, text: klar, klein: 'Sieht niemand, bis alle fertig sind.', knoepfe: () => ab.has(x) ? [] : knoepfe(x),
      wahl(v) { ab.set(x, v); TON.play('muenze'); const c = el.querySelector(`[data-w="${x.id}"]`); if (c) c.classList.add('ok'); if (ab.size === mit.length) setTimeout(() => K.druecke('ok'), 350); }
    })));
    await w; return ab;
  }

  SPIELE.push({
    id: 'zeig', name: 'Zeig drauf', info: 'Alle zeigen auf die Person, die es am ehesten wäre.', min: 3,
    async fn(p) {
      const k = K.karte('zeig', p); K.rosi('frech');
      if (K.spieler.filter(K.handyDa).length > 1) {
        const ab = await geheim('Zeig drauf', k.text, K.spieler, () => K.spieler.map(x => ({ v: x.id, t: x.name, neben: true })), 'Stimmt geheim am Handy ab.');
        const st = K.spieler.map(x => [x, [...ab.values()].filter(v => v === x.id).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
        if (!st.length) return K.trinken([], 'Keiner hat abgestimmt. Feiglinge.');
        TON.play('trommel'); K.zeige(`<p class="titel">Und gezeigt wird auf …</p>`); await K.warte(1500); TON.play('fanfare');
        await K.frage(`<p class="${art(k.roh)}">${k.text}</p><div class="saeulen">${st.map(([x, n]) => `<div><span>${K.esc(x.name)}</span><i style="width:${n / st[0][1] * 60}%"></i><b>${n}</b></div>`).join('')}</div>`, [{ v: 'w', t: 'Weiter' }]);
        return K.trinken(st.filter(x => x[1] === st[0][1]).map(([x]) => ({ p: x, n: 2 })), 'Die Mehrheit hat gesprochen');
      }
      await K.frage(`<p class="titel">Zeig drauf</p><p class="${art(k.roh)}">${k.text}</p><p class="klein">Auf Kommando zeigen alle gleichzeitig mit dem Finger.</p>`, [{ v: 'l', t: 'Bereit' }]);
      await K.zaehler(['3', '2', '1', 'Zeigt!'], 700);
      const w = await K.werWars('Auf wen zeigen die meisten Finger?', { min: 1 });
      await K.trinken(w.map(x => ({ p: x, n: 2 })), 'Die Mehrheit hat gesprochen');
    }
  }, {
    id: 'nie', name: 'Ich hab noch nie', info: 'Wer es doch schon hat, trinkt.', min: 2,
    async fn(p) {
      const k = K.karte('nie', p); K.rosi('frech');
      if (K.spieler.some(K.handyDa)) {
        const w = await gestehen(k, p);
        if (w.length) return K.trinken(w.map(x => ({ p: x, n: 1 })), w.length === 1 ? 'Ganz allein. Die Geschichte dazu wollen alle hören.' : 'Erwischt');
        return K.trinken([{ p, n: 1 }], `Lauter Engel hier. ${p.name} trinkt fürs Vorlesen`);
      }
      const v = await K.frage(`<p class="titel">Ich hab noch nie</p><p class="${art(k.roh)}">${k.text}</p><p class="klein">Ehrlich sein. Rosi merkt alles.</p>`, [{ v: 'l', t: 'Wer hat doch?' }]);
      const w = await K.werWars('Wer hat es schon getan?');
      if (w.length) await K.trinken(w.map(x => ({ p: x, n: 1 })), w.length === 1 ? 'Ganz allein. Die Geschichte dazu wollen alle hören.' : 'Erwischt');
      else await K.trinken([{ p, n: 1 }], `Lauter Engel hier. ${p.name} trinkt fürs Vorlesen`);
    }
  }, {
    id: 'wahrheit', name: 'Wahrheit', info: 'Ehrlich antworten oder trinken.', min: 2,
    async fn(p) {
      const k = K.karte('wahrheit', p); K.rosi('frech');
      const v = await K.frage(`<p class="titel">Wahrheit für ${K.esc(p.name)}</p><p class="${art(k.roh)}">${k.text}</p>`, [{ v: 'j', t: 'Beantwortet, 1 verteilen' }, { v: 'n', t: 'Lieber 2 trinken', neben: true }]);
      if (v === 'j') await K.verteilen(p, 1, 'Ehrlich währt am längsten'); else await K.trinken([{ p, n: 2 }], 'Schweigen ist Bier');
    }
  }, {
    id: 'auftrag', name: 'Auftrag', info: 'Mach dich zum Affen und verteile dafür.', min: 2,
    async fn(p) {
      const k = K.karte('auftrag', p); K.rosi('fies');
      const v = await K.frage(`<p class="titel">Auftrag für ${K.esc(p.name)}</p><p class="${art(k.roh)}">${k.text}</p>`, [{ v: 'j', t: 'Geschafft, 3 verteilen' }, { v: 'n', t: 'Gescheitert, 2 trinken', neben: true }]);
      if (v === 'j') { TON.play('fanfare'); await K.verteilen(p, 3, 'Auftrag erledigt'); } else await K.trinken([{ p, n: 2 }], 'Auftrag vergeigt');
    }
  }, {
    id: 'blitz', name: 'Drei in sieben', info: 'Drei Begriffe in sieben Sekunden.', min: 2,
    async fn(p) {
      const k = K.karte('blitz', p);
      await K.frage(`<p class="titel">Drei in sieben</p><p class="gross">${K.esc(p.name)}, nenn drei Dinge zum Thema. Du siehst es erst nach dem Start.</p><p class="klein">Sieben Sekunden. Der Rest zählt laut mit.</p>`, [{ v: 'l', t: 'Start' }]);
      const b = K.zeige(`<p class="titel">Nenn drei</p><p class="riesig" style="font-size:3.6rem">${k.text}</p><div class="balken"><i></i></div>`), i = b.querySelector('i'), m = K.marke();
      TON.play('los'); const t0 = performance.now();
      const zieh = () => { if (!K.lebt(m) || !i.isConnected) return; const r = Math.max(0, 1 - (performance.now() - t0) / 7000); i.style.transform = `scaleX(${r})`; i.style.background = r < .3 ? 'var(--rot)' : ''; if (r) requestAnimationFrame(zieh); }; zieh();
      for (let s = 0; s < 7; s++) { await K.warte(1000); TON.play(s > 3 ? 'piep' : 'tick'); }
      TON.play('glocke');
      const v = await K.frage(`<p class="riesig">Stopp!</p><p class="gross">Hat ${K.esc(p.name)} drei geschafft?</p><p class="klein">Im Zweifel entscheidet der Tisch.</p>`, [{ v: 'j', t: 'Ja, 3 verteilen' }, { v: 'n', t: 'Nein, 2 trinken', neben: true }]);
      if (v === 'j') await K.verteilen(p, 3, 'Schneller Kopf'); else await K.trinken([{ p, n: 2 }], 'Zu langsam');
    }
  }, {
    id: 'duo', name: 'Ein Herz, eine Kehle', info: 'Zwei antworten gleichzeitig. Einig oder durstig.', min: 2,
    async fn(p) {
      const o = K.zufall(andere(p)), k = K.karte('duo', p, o);
      const rest = K.spieler.filter(x => x !== p && x !== o);
      if (K.handyDa(p) && K.handyDa(o)) {
        const m = /^Wer von euch/.test(k.roh) ? null : k.roh.split('?')[0].replace(/^Lieber /, '').match(/^(.+?) oder (.+)$/);
        const gross = s => s[0].toUpperCase() + s.slice(1), opt = m ? [gross(m[1]), gross(m[2])] : [p.name, o.name];
        const ab = await geheim('Ein Herz, eine Kehle', `${K.esc(p.name)} und ${K.esc(o.name)}: ${k.text}`, [p, o], () => opt.map((t, i) => ({ v: String(i), t, neben: true })), 'Beide antworten geheim am Handy. Nicht absprechen!');
        if (ab.size < 2) return K.trinken([{ p, n: 1 }, { p: o, n: 1 }], 'Keine Antwort ist auch eine Antwort');
        const einig = ab.get(p) === ab.get(o); TON.play('trommel'); K.zeige('<p class="titel">Trommelwirbel …</p>'); await K.warte(1500); TON.play(einig ? 'fanfare' : 'falsch');
        await K.frage(`<p class="${art(k.roh)}">${k.text}</p><div class="strafen">${[p, o].map(x => `<span class="strafe">${K.esc(x.name)}: ${K.esc(opt[+ab.get(x)])}</span>`).join('')}</div><p class="riesig">${einig ? 'Einig!' : 'Uneinig!'}</p>`, [{ v: 'w', t: 'Weiter' }]);
        return einig ? K.trinken(rest.map(x => ({ p: x, n: 1 })), rest.length ? 'Ein Herz, eine Kehle. Alle anderen trinken' : 'Einig. Niemand trinkt, ihr seid mir unheimlich.') : K.trinken([{ p, n: 2 }, { p: o, n: 2 }], 'Das üben wir noch');
      }
      await K.frage(`<p class="titel">Ein Herz, eine Kehle</p><p class="gross">${K.esc(p.name)} und ${K.esc(o.name)}, schaut euch an.</p><p class="klein">Gleich kommt eine Frage. Auf Kommando antwortet ihr gleichzeitig.</p>`, [{ v: 'l', t: 'Frage zeigen' }]);
      await K.frage(`<p class="titel">${K.esc(p.name)} und ${K.esc(o.name)}</p><p class="${art(k.roh)}">${k.text}</p><p class="klein">Nicht absprechen!</p>`, [{ v: 'l', t: 'Bereit' }]);
      await K.zaehler(['3', '2', '1', 'Raus damit!'], 700);
      const v = await K.frage(`<p class="gross">Waren sich ${K.esc(p.name)} und ${K.esc(o.name)} einig?</p>`, [{ v: 'j', t: 'Einig' }, { v: 'n', t: 'Uneinig', neben: true }]);
      if (v === 'n') await K.trinken([{ p, n: 2 }, { p: o, n: 2 }], 'Das üben wir noch');
      else { K.rosi('gut'); TON.play('richtig'); await K.trinken(rest.map(x => ({ p: x, n: 1 })), rest.length ? 'Ein Herz, eine Kehle. Alle anderen trinken' : 'Einig. Niemand trinkt, ihr seid mir unheimlich.'); }
    }
  }, {
    id: 'regel', name: 'Hausordnung', info: 'Eine neue Regel gilt für eine ganze Runde.', min: 2,
    async fn(p) {
      const k = K.karte('regel', p); TON.play('glocke'); K.rosi(`Ab jetzt gilt das. Bis ${p.name} wieder dran ist.`);
      await K.frage(`<p class="titel">Neue Hausordnung</p><p class="${art(k.roh)}">${k.text}</p><p class="klein">Gilt, bis ${K.esc(p.name)} wieder dran ist. Wer dagegen verstößt, trinkt 1. Dafür oben die Regel antippen.</p>`, [{ v: 'l', t: 'Verstanden' }]);
      K.regelDazu(k.roh, p);
    }
  });

  K.boot();
}
