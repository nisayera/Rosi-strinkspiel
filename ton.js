/* Rosis letzte Runde - Ton. Alles live synthetisiert, keine Dateien. Global: TON */
var TON = (() => {
  'use strict';
  const LS = 'rosi-ton';
  let ctx = null, kette = null, tot = false;
  const R = (a, b) => a + Math.random() * (b - a);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- Rauschen, Raum, Ausgangskette ---------- */
  const rauschCache = new WeakMap();
  function rauschen(c) {
    let b = rauschCache.get(c);
    if (!b) {
      b = c.createBuffer(1, Math.floor(c.sampleRate * 2), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      rauschCache.set(c, b);
    }
    return b;
  }
  function baueKette(c) {
    const fx = c.createGain(), mus = c.createGain(), summe = c.createGain();
    const comp = c.createDynamicsCompressor(), nach = c.createGain(), clip = c.createWaveShaper();
    fx.gain.value = 0.85; mus.gain.value = 0.075;
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 12;
    comp.attack.value = 0.003; comp.release.value = 0.18;
    nach.gain.value = 0.95;
    const k = new Float32Array(2049);
    for (let i = 0; i < k.length; i++) {           // bis 0.7 linear, darueber weich bis max. 0.95
      const x = i / 1024 - 1, a = Math.abs(x);
      k[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
    }
    clip.curve = k;
    // kleiner Kneipenraum
    const n = Math.floor(c.sampleRate * 0.55), ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.4 * x);
        d[i] = lp * Math.pow(1 - x, 3.2);
      }
    }
    const raum = c.createConvolver(), send = c.createGain(), sendM = c.createGain();
    raum.buffer = ir; send.gain.value = 0.32; sendM.gain.value = 0.18;
    fx.connect(summe); mus.connect(summe);
    fx.connect(send); mus.connect(sendM); send.connect(raum); sendM.connect(raum); raum.connect(summe);
    summe.connect(comp); comp.connect(nach); nach.connect(clip); clip.connect(c.destination);
    return { fx, mus, summe };
  }

  /* ---------- Bausteine ---------- */
  function huelle(c, t, a, dauer, spitze, halt) {
    const g = c.createGain(), p = g.gain;
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(spitze, t + a);
    if (halt) p.setValueAtTime(spitze, t + Math.max(a, dauer * halt));
    p.exponentialRampToValueAtTime(0.0001, t + dauer);
    return g;
  }
  // Ton mit Tonhoehenfahrt
  function ton(c, z, t, o) {
    const os = c.createOscillator(), d = o.d || 0.2;
    os.type = o.w || 'sine';
    os.frequency.setValueAtTime(o.f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + (o.df || d));
    if (o.det) os.detune.value = o.det;
    const g = huelle(c, t, o.a || 0.002, d, o.g || 0.3, o.halt);
    os.connect(g); g.connect(z);
    os.start(t); os.stop(t + d + 0.02);
  }
  // gefiltertes Rauschen
  function rausch(c, z, t, o) {
    const q = c.createBufferSource(), f = c.createBiquadFilter(), d = o.d || 0.2;
    q.buffer = rauschen(c); q.loop = true;
    f.type = o.w || 'bandpass'; f.Q.value = o.q || 0.8;
    f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.df || d));
    const g = huelle(c, t, o.a || 0.002, d, o.g || 0.3, o.halt);
    q.connect(f); f.connect(g); g.connect(z);
    q.start(t, Math.random() * 1.5); q.stop(t + d + 0.02);
  }
  // Glas/Metall: unharmonische Teiltoene
  function klang(c, z, t, f, teile, d, g) {
    teile.forEach((p, i) => ton(c, z, t, {
      f: f * p * R(0.997, 1.003), d: d / (1 + i * 0.55), g: g / (1 + i * 0.7), a: 0.001
    }));
  }
  const GLAS = [1, 2.32, 4.25, 6.63];
  const GLOCKE = [0.5, 1, 1.19, 1.5, 2, 2.74, 3.76];
  // Blech: Saegezahn-Paar mit aufgehendem Filter
  function blech(c, z, t, m, d, g, o) {
    o = o || {};
    const f = hz(m), lp = c.createBiquadFilter(), h = c.createGain(), p = h.gain;
    lp.type = 'lowpass'; lp.Q.value = o.q || 1.2;
    const auf = Math.min(9000, f * (o.hell || 6));
    lp.frequency.setValueAtTime(f * 1.2, t);
    lp.frequency.linearRampToValueAtTime(auf, t + 0.05);
    lp.frequency.exponentialRampToValueAtTime(Math.max(120, auf * 0.45), t + d);
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(g, t + 0.025);
    p.linearRampToValueAtTime(g * 0.75, t + Math.max(0.05, d * 0.7));
    p.linearRampToValueAtTime(0.0001, t + d);
    lp.connect(h); h.connect(z);
    [-6, 7].forEach(det => {
      const os = c.createOscillator();
      os.type = 'sawtooth'; os.detune.value = det + R(-2, 2);
      os.frequency.setValueAtTime(f * (o.von || 0.97), t);
      os.frequency.exponentialRampToValueAtTime(f, t + 0.04);
      if (o.nach) os.frequency.exponentialRampToValueAtTime(f * o.nach, t + d);
      if (o.vib) {
        const l = c.createOscillator(), lg = c.createGain();
        l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * o.vib, t + d * 0.6);
        l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + d);
      }
      os.connect(lp); os.start(t); os.stop(t + d + 0.02);
    });
  }
  function snare(c, z, t, g) {
    rausch(c, z, t, { w: 'highpass', f: 1500, d: 0.13, g: g });
    ton(c, z, t, { w: 'triangle', f: 230, f2: 150, d: 0.09, g: g * 0.7 });
  }
  function becken(c, z, t, d, g) {
    rausch(c, z, t, { w: 'highpass', f: 5200, d: d, g: g });
    rausch(c, z, t, { f: 3400, q: 2, d: d * 0.6, g: g * 0.6 });
  }
  function pauke(c, z, t, f, g) {
    ton(c, z, t, { f: f * 1.6, f2: f, df: 0.07, d: 0.55, g: g });
    ton(c, z, t, { w: 'triangle', f: f * 1.5, d: 0.2, g: g * 0.3 });
    rausch(c, z, t, { w: 'lowpass', f: 700, d: 0.06, g: g * 0.6 });
  }
  function holz(c, z, t, f, g) {
    ton(c, z, t, { w: 'triangle', f: f * 1.25, f2: f, df: 0.02, d: 0.075, g: g });
    ton(c, z, t, { f: f * 2.71, d: 0.03, g: g * 0.4 });
    rausch(c, z, t, { f: f * 2.2, q: 1.6, d: 0.025, g: g * 0.8 });
  }
  function blase(c, z, t, f, g) {
    ton(c, z, t, { f: f, f2: f * R(1.7, 2.4), d: R(0.05, 0.1), g: g, a: 0.006 });
  }

  /* ---------- Die Geraeusche: (Kontext, Ziel, Startzeit) ---------- */
  const BAU = {
    klick(c, z, t) { holz(c, z, t, 330, 0.85); ton(c, z, t, { f: 150, f2: 90, d: 0.07, g: 0.6 }); },
    karte(c, z, t) {
      rausch(c, z, t, { f: 900, f2: 4800, q: 0.9, d: 0.13, a: 0.05, g: 0.75 });
      rausch(c, z, t + 0.11, { w: 'lowpass', f: 1500, d: 0.05, g: 0.9 });
      ton(c, z, t + 0.11, { f: 190, f2: 100, d: 0.07, g: 0.4 });
    },
    klirr(c, z, t) {
      const f = R(1450, 1700);
      rausch(c, z, t, { w: 'highpass', f: 4500, d: 0.03, g: 0.5 });
      ton(c, z, t, { f: 260, f2: 170, d: 0.08, g: 0.35 });
      klang(c, z, t, f, GLAS, 0.95, 0.42);
      klang(c, z, t + 0.012, f * 1.273, GLAS, 0.75, 0.34);
      klang(c, z, t + 0.085, f * 1.09, GLAS, 0.5, 0.12);
      for (let i = 0; i < 4; i++) blase(c, z, t + 0.12 + i * R(0.04, 0.07), R(350, 700), 0.09);
    },
    strich(c, z, t) {                              // Kreide auf Pappe
      for (let i = 0; i < 7; i++) rausch(c, z, t + i * 0.021, { f: 2300 + i * 260, q: 2.2, d: 0.034, a: 0.006, g: R(0.55, 0.9) });
      rausch(c, z, t, { w: 'lowpass', f: 600, d: 0.17, a: 0.02, g: 0.5 });
      ton(c, z, t, { f: 170, f2: 110, d: 0.05, g: 0.35 });
    },
    tick(c, z, t) { holz(c, z, t, 1150, 0.9); },
    tack(c, z, t) { holz(c, z, t, 760, 0.95); },
    piep(c, z, t) {                                // kurzer Troeten-Stoss
      blech(c, z, t, 69, 0.17, 0.26, { hell: 5, von: 0.9 });
      blech(c, z, t, 57, 0.17, 0.2, { hell: 5, von: 0.9 });
    },
    los(c, z, t) {
      [58, 65, 70, 74, 77].forEach(m => blech(c, z, t, m, 0.6, 0.15, { hell: 7, von: 0.84, vib: 0.008 }));
      pauke(c, z, t, 58, 0.6); becken(c, z, t, 0.8, 0.22);
      for (let i = 0; i < 2; i++) ton(c, z, t + 0.02, { w: 'triangle', f: [2350, 2480][i], f2: [2600, 2750][i], d: 0.32, a: 0.02, g: 0.07, halt: 0.6 });
    },
    bumm(c, z, t) {
      rausch(c, z, t, { w: 'highpass', f: 1800, d: 0.05, g: 1 });
      ton(c, z, t, { f: 130, f2: 27, df: 0.6, d: 1.5, g: 1.1, a: 0.004 });
      ton(c, z, t, { w: 'triangle', f: 210, f2: 38, df: 0.3, d: 0.6, g: 0.6 });
      rausch(c, z, t, { w: 'lowpass', f: 5200, f2: 70, df: 1.3, d: 1.7, g: 1.1, a: 0.004 });
      rausch(c, z, t + 0.06, { f: 420, f2: 90, q: 0.7, d: 1.1, g: 0.8, a: 0.02 });
      for (let i = 0; i < 9; i++) klang(c, z, t + 0.28 + i * R(0.05, 0.13), R(1300, 3200), [1, 2.32, 4.25], R(0.12, 0.35), R(0.04, 0.1));
      for (let i = 0; i < 4; i++) holz(c, z, t + 0.45 + i * R(0.1, 0.17), R(180, 420), R(0.12, 0.25));
    },
    falsch(c, z, t) {                              // Posaune hat keine Lust mehr
      blech(c, z, t, 53, 0.24, 0.32, { hell: 5 });
      blech(c, z, t + 0.26, 52, 0.24, 0.32, { hell: 5 });
      blech(c, z, t + 0.52, 51, 0.75, 0.36, { hell: 4.5, vib: 0.028, nach: 0.86 });
      blech(c, z, t + 0.52, 39, 0.75, 0.24, { hell: 5, nach: 0.86 });
    },
    richtig(c, z, t) {
      [65, 69].forEach(m => blech(c, z, t, m, 0.13, 0.2));
      [70, 74, 77].forEach(m => blech(c, z, t + 0.14, m, 0.42, 0.18, { hell: 6.5 }));
      blech(c, z, t + 0.14, 46, 0.36, 0.26);
      klang(c, z, t + 0.15, 2090, GLAS, 0.7, 0.16);
    },
    fanfare(c, z, t) {
      const s = 0.135;                             // eigenes Motiv, B-Dur
      [[0, 1, [65, 70]], [1, 1, [65, 70]], [2, 2, [70, 74]], [4, 1, [67, 72]], [5, 1, [70, 74]], [6, 2, [75, 79]],
       [8, 1, [74, 77]], [9, 1, [72, 75]], [10, 7, [70, 74, 77, 82]]].forEach(([b, l, ms]) =>
        ms.forEach(m => blech(c, z, t + b * s, m, l * s * 0.94, ms.length > 2 ? 0.15 : 0.2, { hell: 7, vib: l > 4 ? 0.007 : 0 })));
      [[0, 46], [2, 41], [4, 48], [6, 39], [8, 41], [10, 46]].forEach(([b, m]) => blech(c, z, t + b * s, m, b === 10 ? 0.9 : 0.24, 0.3, { hell: 5 }));
      [0, 1, 2, 4, 5, 6, 8, 8.5, 9, 9.5].forEach(b => snare(c, z, t + b * s, 0.2));
      pauke(c, z, t, 58, 0.5); pauke(c, z, t + 10 * s, 58, 0.75); becken(c, z, t + 10 * s, 1.3, 0.28);
    },
    trommel(c, z, t) {
      const n = 46, d = 1.6;
      for (let i = 0; i < n; i++) snare(c, z, t + i / n * d + R(-0.004, 0.004) + 0.005, (0.1 + 0.36 * Math.pow(i / n, 1.5)) * (i % 2 ? 0.8 : 1));
      snare(c, z, t + d + 0.04, 0.6); pauke(c, z, t + d + 0.04, 62, 0.8); becken(c, z, t + d + 0.04, 0.9, 0.26);
    },
    galopp(c, z, t) {                              // Kruege auf Holzdielen: da-da-damm
      for (let k = 0; k < 4; k++) [[0, 300, 0.4], [0.075, 350, 0.45], [0.15, 215, 0.75]].forEach(([o, f, g]) => {
        const tt = t + k * 0.29 + o + R(0, 0.006);
        holz(c, z, tt, f * R(0.96, 1.04), g);
        ton(c, z, tt, { f: f * 0.45, f2: f * 0.28, d: 0.09, g: g * 0.8 });
        if (o > 0.1) klang(c, z, tt, R(2100, 2500), [1, 2.32], 0.12, 0.05);
      });
    },
    rad(c, z, t) {                                 // Gluecksrad, wird langsamer
      let x = 0, s = 0.045;
      while (x < 3.1) { holz(c, z, t + x, R(560, 610), 0.5); ton(c, z, t + x, { f: 190, f2: 130, d: 0.04, g: 0.25 }); x += s; s *= 1.085; }
    },
    plopp(c, z, t) {                               // Buegelflasche
      ton(c, z, t, { f: 190, f2: 720, df: 0.055, d: 0.1, g: 1.3, a: 0.004 });
      rausch(c, z, t + 0.03, { f: 900, q: 1.2, d: 0.07, g: 0.8 });
      klang(c, z, t + 0.05, 1240, [1, 2.7], 0.16, 0.12);
      rausch(c, z, t + 0.06, { w: 'highpass', f: 5000, d: 0.55, a: 0.03, g: 0.16 });
    },
    zapfen(c, z, t) {
      const d = 1.9;
      ton(c, z, t, { f: 240, f2: 130, d: 0.08, g: 0.45 }); holz(c, z, t, 420, 0.3);
      rausch(c, z, t + 0.05, { f: 380, f2: 1250, q: 2.4, d: d, a: 0.12, g: 0.85, halt: 0.85 });
      rausch(c, z, t + 0.05, { w: 'lowpass', f: 320, f2: 520, d: d, a: 0.1, g: 0.7, halt: 0.85 });
      rausch(c, z, t + 0.3, { w: 'highpass', f: 4200, d: d + 0.25, a: 0.5, g: 0.13, halt: 0.7 });
      for (let i = 0; i < 26; i++) { const x = i / 26; blase(c, z, t + 0.12 + x * d * 0.95 + R(0, 0.05), R(230, 420) + x * 330, R(0.14, 0.32)); }
      klang(c, z, t + d + 0.08, 1500, GLAS, 0.4, 0.12);
    },
    glocke(c, z, t) {
      [0, 0.2, 0.4].forEach((o, i) => {
        rausch(c, z, t + o, { w: 'highpass', f: 3500, d: 0.02, g: 0.4 });
        klang(c, z, t + o, 1046, GLOCKE, i === 2 ? 2.1 : 1, 0.3);
      });
    },
    schock(c, z, t) {
      [41, 47, 53, 56, 62].forEach(m => blech(c, z, t, m, 1.05, 0.17, { hell: 6, von: 0.9, vib: 0.012 }));
      pauke(c, z, t, 49, 0.9); becken(c, z, t, 0.9, 0.2);
      pauke(c, z, t + 0.17, 46, 0.5);
    },
    muenze(c, z, t) {
      const f = R(2150, 2350); let x = 0, s = 0.17, g = 0.34;
      klang(c, z, t, f * 1.12, [1, 1.52, 2.76, 4.1], 0.55, 0.32);
      for (let i = 0; i < 11; i++) { x += s; s *= 0.8; g *= 0.86; klang(c, z, t + 0.12 + x, f * R(0.98, 1.02), [1, 1.52, 2.76], 0.16, g); rausch(c, z, t + 0.12 + x, { f: 1300, d: 0.02, g: g * 0.7 }); }
    }
  };
  const SOLO = { rad: 1, trommel: 1, fanfare: 1, galopp: 1, zapfen: 1, falsch: 1, los: 1, schock: 1 }; // neuer Start loest alten ab

  /* ---------- Musik: "Rosis Schunkler", 32 Takte 3/4, eigene Melodie ---------- */
  const VIERTEL = 60 / 152;
  const AKK = {
    F: [41, 48, [57, 60, 65]], Dm: [38, 45, [57, 62, 65]], Gm: [43, 38, [58, 62, 67]], C7: [36, 43, [58, 60, 64]],
    A7: [45, 40, [55, 61, 64]], G7: [43, 38, [59, 62, 65]], Bb: [46, 41, [58, 62, 65]], Cm: [36, 43, [60, 63, 67]],
    F7: [41, 48, [57, 60, 63]], D7: [38, 45, [57, 60, 66]], Eb: [39, 46, [58, 63, 67]]
  };
  // je Takt: Akkord, Melodie als [Note, Schlaege]; 0 = Pause
  const LIED = [
    ['F', [[72, 1.5], [69, .5], [65, 1]]], ['Dm', [[69, 2], [74, 1]]], ['Gm', [[70, 1], [74, .5], [72, .5], [70, 1]]], ['C7', [[67, 2], [0, 1]]],
    ['F', [[72, 1.5], [69, .5], [72, 1]]], ['A7', [[73, 1], [76, 1], [73, 1]]], ['Dm', [[77, 2], [74, 1]]], ['G7', [[71, 1], [74, 1], [71, 1]]],
    ['Bb', [[70, .5], [72, .5], [74, 2]]], ['C7', [[76, 1], [74, 1], [70, 1]]], ['F', [[69, 1], [72, 1], [77, 1]]], ['Dm', [[74, 2], [69, 1]]],
    ['Gm', [[70, 1], [67, 1], [70, 1]]], ['C7', [[72, 1], [70, .5], [67, .5], [64, 1]]], ['F', [[65, 2], [69, 1]]], ['F7', [[65, 1], [0, 2]]],
    ['Bb', [[77, 3]]], ['Gm', [[74, 1], [70, 1], [67, 1]]], ['Cm', [[72, 1], [75, 1.5], [74, .5]]], ['F7', [[72, 2], [69, 1]]],
    ['Bb', [[70, .5], [74, .5], [77, 1], [74, 1]]], ['D7', [[78, 2], [74, 1]]], ['Gm', [[79, 1], [74, 1], [70, 1]]], ['C7', [[76, 2], [72, 1]]],
    ['Eb', [[75, 1.5], [72, .5], [67, 1]]], ['F7', [[69, 1], [72, 1], [75, 1]]], ['Bb', [[74, 2], [70, 1]]], ['Gm', [[67, 1], [70, 1], [74, 1]]],
    ['Cm', [[72, 1], [67, 1], [63, 1]]], ['F7', [[65, .5], [69, .5], [72, 1], [75, 1]]], ['Bb', [[70, 2], [74, 1]]], ['C7', [[72, 1], [70, 1], [67, 1]]]
  ];
  function quetsche(c, z, t, m, d, g, hell) {      // Akkordeon-Stimme mit Schwebung
    const lp = c.createBiquadFilter(), h = c.createGain(), p = h.gain;
    lp.type = 'lowpass'; lp.frequency.value = hell; lp.Q.value = 0.7;
    p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(g, t + 0.03);
    p.setValueAtTime(g, t + Math.max(0.04, d - 0.07)); p.linearRampToValueAtTime(0.0001, t + d);
    lp.connect(h); h.connect(z);
    [['sawtooth', -7], ['square', 8]].forEach(([w, det]) => {
      const o = c.createOscillator(), og = c.createGain();
      o.type = w; o.frequency.value = hz(m); o.detune.value = det; og.gain.value = w === 'square' ? 0.55 : 0.8;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + d + 0.02);
    });
  }
  function takt(c, z, i, t) {
    const n = LIED[i % LIED.length], a = AKK[n[0]], v = VIERTEL;
    const bass = i % 2 ? a[1] : a[0];
    blech(c, z, t, bass, v * 0.85, 0.5, { hell: 4.5 });
    ton(c, z, t, { f: hz(bass), d: v, g: 0.45, a: 0.015 });
    [1, 2].forEach(b => {
      const tt = t + b * v + (b === 1 ? -0.012 : 0.01);  // leicht angeschunkelt
      a[2].forEach(m => quetsche(c, z, tt, m, v * 0.42, b === 1 ? 0.13 : 0.105, 1700));
      rausch(c, z, tt, { w: 'highpass', f: 6000, d: 0.05, g: 0.07 });
    });
    let x = 0;
    n[1].forEach(([m, l]) => {
      if (m) { quetsche(c, z, t + x * v, m, l * v * 0.93, 0.2, 2600); if (i % 32 > 15) quetsche(c, z, t + x * v, m - 12, l * v * 0.9, 0.09, 1500); }
      x += l;
    });
  }
  let musWill = false, musBus = null, musUhr = 0, musNaechst = 0, musTakt = 0;
  function musTick() {
    try {
      if (!musBus || !ctx || ctx.state !== 'running') return;
      const jetzt = ctx.currentTime;
      if (musNaechst < jetzt + 0.02) musNaechst = jetzt + 0.08;       // verpasste Takte fallen weg, nichts staut sich
      while (musNaechst < jetzt + 0.4) { takt(ctx, musBus, musTakt, musNaechst); musTakt = (musTakt + 1) % LIED.length; musNaechst += 3 * VIERTEL; }
    } catch (e) { /* Musik darf nie stoeren */ }
  }
  function musAn() {
    if (musBus || !ctx || !kette || !musWill || !TON_.an || (typeof document !== 'undefined' && document.hidden)) return;
    musBus = ctx.createGain();
    musBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    musBus.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6);
    musBus.connect(kette.mus);
    musNaechst = 0; clearInterval(musUhr); musUhr = setInterval(musTick, 90); musTick();
  }
  function musAus() {
    clearInterval(musUhr); musUhr = 0;
    const b = musBus; musBus = null;
    if (b) { weich(b, 0.3); }
  }
  function weich(g, s) {                            // ausblenden und abklemmen
    try {
      const t = ctx.currentTime;
      if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(t); else g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, s / 4);
    } catch (e) { /* egal */ }
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* egal */ } }, s * 1000 + 80);
  }

  /* ---------- Oeffentlich ---------- */
  const zuletzt = {}, laufend = {};
  function spiele(name) {
    const jetzt = ctx.currentTime;
    if (zuletzt[name] !== undefined && jetzt - zuletzt[name] < 0.03) return;
    zuletzt[name] = jetzt;
    let ziel = kette.fx;
    if (SOLO[name]) {
      if (laufend[name]) weich(laufend[name], 0.05);
      ziel = laufend[name] = ctx.createGain(); ziel.connect(kette.fx);
    }
    BAU[name](ctx, ziel, jetzt + 0.008);
  }
  const TON_ = {
    an: true,
    start() {
      try {
        if (tot) return;
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) { tot = true; return; }
          ctx = new AC({ latencyHint: 'interactive' });
          kette = baueKette(ctx);
          kette.summe.gain.value = TON_.an ? 1 : 0;
          rauschen(ctx);
        }
        if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
        musAn();
      } catch (e) { if (!kette) { tot = true; ctx = null; } }
    },
    stumm(s) {
      TON_.an = !s;
      try { localStorage.setItem(LS, s ? '0' : '1'); } catch (e) { /* egal */ }
      try {
        if (ctx && kette) kette.summe.gain.setTargetAtTime(s ? 0 : 1, ctx.currentTime, 0.02);
        if (s) musAus(); else musAn();
      } catch (e) { /* egal */ }
    },
    play(name) {
      try {
        if (!TON_.an || tot || !Object.prototype.hasOwnProperty.call(BAU, name)) return;
        if (!ctx) TON_.start();
        if (!ctx || !kette) return;
        if (ctx.state === 'running') { spiele(name); return; }
        const t0 = Date.now(), p = ctx.resume();     // gesperrt: nur nachholen, wenn es sofort klappt
        if (p && p.then) p.then(() => { try { if (Date.now() - t0 < 350 && TON_.an) spiele(name); } catch (e) { /* egal */ } }, () => {});
      } catch (e) { /* Ton darf nie das Spiel stoppen */ }
    },
    musik(an) {
      try { musWill = !!an; if (musWill) musAn(); else musAus(); } catch (e) { /* egal */ }
    },
    _test: { BAU, baueKette, takt, LIED, VIERTEL }
  };
  try { if (localStorage.getItem(LS) === '0') TON_.an = false; } catch (e) { /* egal */ }
  try {
    document.addEventListener('visibilitychange', () => { try { if (document.hidden) musAus(); else { if (ctx && ctx.state !== 'running') TON_.start(); musAn(); } } catch (e) { /* egal */ } });
  } catch (e) { /* egal */ }
  return TON_;
})();
