// Handy-Verbindung, Seite des Fernsehers. Handys verbinden sich per WebRTC (PeerJS) direkt mit dieser Seite.
// Übernommen aus Schätzpoker (duellumdiegeld). Protokoll: siehe README.
var HANDY = null;
if (typeof Peer !== 'undefined') HANDY = (() => {
  const PREFIX = 'rosis-letzte-runde-v1-', ORT = 'rosis-letzte-runde-raum';
  const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const merk = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const Z = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let raum = lies(ORT, null);
  if (!raum) { raum = Array.from({ length: 6 }, () => Z[Math.floor(Math.random() * Z.length)]).join(''); merk(ORT, raum); }
  const marken = lies(ORT + '-handys', {}); // Token des Handys -> Spieler-ID, damit es nach einem Abriss seinen Platz wiederfindet
  let peer = null, status = 'verbinde', warOffen = false, wieder = 0, takt = 0;
  const conns = new Map(); // connectionId -> { conn, pid, token, zuletzt }

  function peerOpts() { // ?peer=host:port für einen eigenen Vermittlungsserver oder Tests
    const q = new URLSearchParams(location.search).get('peer');
    if (!q) return { debug: 0 };
    const [host, port] = q.split(':');
    return { host, port: Number(port) || 443, path: '/', secure: location.protocol === 'https:' && host !== 'localhost', debug: 0 };
  }
  function neuVerbinden() {
    clearTimeout(wieder);
    wieder = setTimeout(() => {
      if (!peer || peer.destroyed || !peer.disconnected) return;
      try { peer.reconnect(); } catch (e) {}
      neuVerbinden();
    }, 3000);
  }
  function setze(s) { if (s !== status) { status = s; K.handyWechsel(); } }
  function start() {
    if (peer) return;
    peer = new Peer(PREFIX + raum, peerOpts()); warOffen = false;
    peer.on('open', () => { warOffen = true; setze('bereit'); });
    peer.on('connection', c => {
      const e = { conn: c, pid: null, token: '', zuletzt: '' };
      conns.set(c.connectionId, e);
      c.on('open', () => sende());
      c.on('data', d => { try { empfang(e, d); } catch (x) { console.error(x); } });
      const weg = () => { if (conns.delete(c.connectionId) && e.pid) { K.handyWechsel(); sende(); } };
      c.on('close', weg); c.on('error', weg);
    });
    peer.on('disconnected', () => { setze('verbinde'); neuVerbinden(); });
    peer.on('error', e => {
      if (e.type === 'unavailable-id') { setze('verbinde'); weg(4000); } // nach Neuladen ist der Raum kurz noch belegt
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
        if (warOffen && peer && !peer.destroyed) { setze('verbinde'); neuVerbinden(); } else { setze('fehler'); weg(5000); }
      }
    });
  }
  function weg(ms) { try { peer.destroy(); } catch (e) {} peer = null; conns.clear(); setTimeout(start, ms); }

  const da = id => { for (const e of conns.values()) if (e.pid === id && e.conn.open) return true; return false; };
  const schick = (e, m) => { try { if (e.conn.open) e.conn.send(m); } catch (x) {} };
  function jetzt() {
    takt = 0;
    for (const e of conns.values()) {
      if (!e.conn.open) continue;
      const s = K.sicht(e.pid); s.raum = raum;
      const j = JSON.stringify(s); if (j === e.zuletzt) continue;
      e.zuletzt = j; schick(e, s);
    }
  }
  function sende() { if (!takt) takt = setTimeout(jetzt, 60); }

  function platz(e, id) {
    for (const o of conns.values()) if (o !== e && o.pid === id) {
      if (o.conn.open && o.token !== e.token) { schick(e, { t: 'fehler', msg: 'Der Platz ist schon mit einem anderen Handy verbunden.' }); return false; }
      o.pid = null; schick(o, { t: 'raus' });
    }
    e.pid = id;
    if (e.token) { for (const t in marken) if (marken[t] === id) delete marken[t]; marken[e.token] = id; merk(ORT + '-handys', marken); }
    K.handyWechsel(); return true;
  }
  function empfang(e, d) {
    if (!d || typeof d !== 'object') return;
    if (d.token) e.token = String(d.token).slice(0, 60);
    e.zuletzt = '';
    switch (d.t) {
      case 'hello': { const id = marken[e.token]; if (id && K.gibtEs(id)) platz(e, id); break; }
      case 'neu': {
        const n = String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 14);
        if (!n) { schick(e, { t: 'fehler', msg: 'Bitte einen Namen eintippen.' }); break; }
        const id = K.mitspieler(n, da);
        if (!id) schick(e, { t: 'fehler', msg: 'Der Tisch ist voll, 12 Leute sind das Maximum.' }); else platz(e, id);
        break;
      }
      case 'nimm': if (K.gibtEs(d.id)) platz(e, d.id); break;
      case 'weg': { const id = e.pid; e.pid = null; delete marken[e.token]; merk(ORT + '-handys', marken); if (id) K.handyRaus(id); K.handyWechsel(); break; }
      case 'wahl': case 'runter': case 'hoch': case 'karteweg': if (e.pid) K.handyEingabe(e.pid, d); break;
    }
    sende();
  }

  function adresse() { const u = new URL('handy.html', location.href); u.search = location.search; u.hash = raum; return u.toString(); }
  function qr() { const q = qrcode(0, 'M'); q.addData(adresse()); q.make(); return q.createSvgTag({ cellSize: 8, margin: 16, scalable: true }); }
  const karte = () => `<div class="qr">${qr()}</div><p class="qrtext"><b>Mit dem Handy mitspielen</b>${status === 'bereit' ? 'Kamera draufhalten, Namen eintippen, fertig.' : status === 'fehler' ? 'Keine Verbindung ins Internet. Neuer Versuch läuft.' : 'Verbindung wird aufgebaut …'}</p>`;
  return { start, da, sende, karte, get raum() { return raum; }, get status() { return status; } };
})();
