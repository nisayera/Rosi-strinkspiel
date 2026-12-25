# Rosis letzte Runde

Trinkspiel für den Fernseher, 2 bis 12 Leute, ab 18. Wirtin Rosi führt durch den Abend, jeder steuert seinen Spieler am eigenen Handy.

**Spielen:** https://nisayera.github.io/Rosi-strinkspiel/

## So geht's
1. Die Seite auf dem Fernseher öffnen (Browser, Laptop per HDMI oder AirPlay) und einmal klicken, damit der Ton an ist.
2. Alle scannen den QR-Code und tippen ihren Namen ein. Wer kein Handy nutzt, wird am Fernseher eingetragen.
3. Das erste Handy startet mit „Zapfhahn auf!“.

Wer dran ist, sucht sich einen von drei Bierdeckeln aus. Getrunkene Schlucke landen als Striche auf dem Deckel. Zum Schluss muss die Person mit den wenigsten Strichen den letzten Bus erwischen.

## Spiele
| Spiel | Am Handy |
|---|---|
| Krugrennen | jeder setzt geheim auf einen Krug |
| Bierbombe | Begriff nennen, „Weiter“ drücken, bevor das Fass hochgeht |
| Zapfduell | zwei Handys, wer drückt bei ZAPF! zuerst |
| Zapfmeister | Taste halten und am Eichstrich loslassen |
| Hütchenspiel | Becher wählen |
| Deckelwurf | Richtung und Kraft per Tastendruck |
| Rosis Rad, Höher oder tiefer | drehen, tippen, zocken |
| Zeig drauf | alle stimmen geheim ab |
| Ich hab noch nie | jeder beichtet am eigenen Handy |
| Ein Herz, eine Kehle | zwei antworten geheim, dann wird verglichen |
| Wahrheit, Auftrag, Drei in sieben, Hausordnung | Karten mit rund 500 Texten |
| Der letzte Bus | Finale |

- Schärfe: Gemütlich, Angeheizt, Scharf. Länge: 15, 30 oder 50 Züge.
- Jeder hat einen Kronkorken: einmal einsetzen, und jemand anderes trinkt.
- Jede Karte darf ohne Strafe weggelegt werden. Alle acht Züge gibt es eine Wasserrunde.
- Der Spielstand bleibt beim Neuladen erhalten, Handys verbinden sich von allein wieder.
- Ohne Handys geht alles auch am Fernseher: Maus, Touch, Pfeiltasten und Enter.

## Technik
Reines HTML, CSS und JavaScript, kein Build. Die Handys verbinden sich per WebRTC direkt mit der Fernseher-Seite, vermittelt über den kostenlosen PeerJS-Server (wie bei [duellumdiegeld](https://github.com/nisayera/duellumdiegeld)). Alle Geräte brauchen Internet. Mit `?peer=host:port` geht ein eigener PeerServer.

| Datei | Inhalt |
|---|---|
| `karten.js` | alle Texte, hier lassen sich eigene Karten ergänzen |
| `kern.js` | Ablauf, Spieler, Bühne, Rechte der Handys |
| `spiele-a.js`, `spiele-b.js`, `spiele-c.js`, `los.js` | Minispiele |
| `tisch.js` | Handy-Verbindung am Fernseher |
| `handy.html`, `handy.js`, `handy.css` | Seite für die Handys |
| `kunst.js`, `ton.js` | gezeichnete Figuren, Sound und Musik |

Lokal starten: `python3 -m http.server` im Ordner und `http://localhost:8000` öffnen. Handys kommen nur dazu, wenn sie die Adresse erreichen.
