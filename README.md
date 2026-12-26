# Flappy Bird Multiplayer

Alle mit demselben Link fliegen gleichzeitig durch dieselben Röhren. Der letzte Vogel in der Luft gewinnt.

- **Steuerung:** Tippen, Klick oder Leertaste
- **Mitspielen:** „Freunde einladen“ teilt den Link mit dem Raumcode (`#abc123`), bis zu 16 Spieler
- **Technik:** statische Seite ohne Build im Ordner `docs` (GitHub Pages). `index.html` ist das Spiel, `net.js` die Verbindung über WebRTC. Den Kontakt vermittelt der öffentliche PeerJS-Server, die Spieldaten laufen danach direkt zwischen den Browsern.

Lokal starten: `python3 -m http.server -d docs` und http://localhost:8000 öffnen.

`peerjs.min.js` ist PeerJS 1.5.4 (MIT, siehe `docs/peerjs.LICENSE.txt`).
