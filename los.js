// Kartenspiele mit Text und Start des Ganzen.
{
  const andere = K.andere, art = t => t.length > 80 ? 'gross lang' : 'gross';

  SPIELE.push({
    id: 'zeig', name: 'Zeig drauf', info: 'Alle zeigen auf die Person, die es am ehesten wäre.', min: 3,
    async fn(p) {
      const k = K.karte('zeig', p); K.rosi('frech');
      await K.frage(`<p class="titel">Zeig drauf</p><p class="${art(k.roh)}">${k.text}</p><p class="klein">Auf Kommando zeigen alle gleichzeitig mit dem Finger.</p>`, [{ v: 'l', t: 'Bereit' }]);
      await K.zaehler(['3', '2', '1', 'Zeigt!'], 700);
      const w = await K.werWars('Auf wen zeigen die meisten Finger?', { min: 1 });
      await K.trinken(w.map(x => ({ p: x, n: 2 })), 'Die Mehrheit hat gesprochen');
    }
  }, {
    id: 'nie', name: 'Ich hab noch nie', info: 'Wer es doch schon hat, trinkt.', min: 2,
    async fn(p) {
      const k = K.karte('nie', p); K.rosi('frech');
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
      await K.frage(`<p class="titel">Ein Herz, eine Kehle</p><p class="gross">${K.esc(p.name)} und ${K.esc(o.name)}, schaut euch an.</p><p class="klein">Gleich kommt eine Frage. Auf Kommando antwortet ihr gleichzeitig.</p>`, [{ v: 'l', t: 'Frage zeigen' }]);
      await K.frage(`<p class="titel">${K.esc(p.name)} und ${K.esc(o.name)}</p><p class="${art(k.roh)}">${k.text}</p><p class="klein">Nicht absprechen!</p>`, [{ v: 'l', t: 'Bereit' }]);
      await K.zaehler(['3', '2', '1', 'Raus damit!'], 700);
      const v = await K.frage(`<p class="gross">Waren sich ${K.esc(p.name)} und ${K.esc(o.name)} einig?</p>`, [{ v: 'j', t: 'Einig' }, { v: 'n', t: 'Uneinig', neben: true }]);
      const rest = K.spieler.filter(x => x !== p && x !== o);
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
