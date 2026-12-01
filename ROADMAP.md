# Roadmap Tabi
- v0.1: base, itinerario, trasporti, spese semplici e test browser.
- v0.2: cloud condiviso; avvio reale confermato dall'utente.
- v0.3: guida culturale ricercabile, schede locali, Wikipedia e foto con attribuzione.
- v0.4: mappa interattiva, filtri per giornata, posizione solo su richiesta.
- v0.5: attività e giornate flessibili, gestione delle prenotazioni associate.
- v0.6: meteo avanzato, confronto Fuji e alternative Kamikochi.
- v0.7: goshuin, wishlist shopping, food passport.
- v0.8: promemoria essenziali, verifiche pratiche e polish; opzionale.
- v1.0: test reali, backup, accessibilità e offline.
Dashboard finanziaria avanzata esclusa. Mantenere il registro spese attuale.

## v0.8 implementation
Map with optional online tiles and local list; safe final-Tokyo swaps and activity editing; Fuji forecast comparison; three passports; in-app booking reminders. Financial dashboard remains excluded. Browser CI and real-device validation are still required before v1.0.

## v1.0 RC1
Feature-complete release candidate. Calendar-anchored activities and birthday titles survive swaps, the Alpine monitor shows weather and plan B, and hotel pins use private trip data rather than hardcoded hotel details. Automated unit and browser regression tests are included. Real device, deployment and real external API checks remain open.

## v1.1
Merge a tre vie delle modifiche cloud con id stabili, sessione cloud opzionalmente persistente, copie automatiche ripristinabili, validazione import più rigorosa, service worker con timeout di rete, CI Playwright funzionante. Ancora aperti: validazione su dispositivo reale e API esterne reali.

## Suica
- Fase A (fatta): registro manuale nella PWA, dati nel JSON del viaggio (sync e backup inclusi).
- Fase B: lettore FeliCa nativo Android (NfcF, servizio storico 0x090F) che esporta le ultime transazioni nel formato di import. Verificato che la Suica fisica viene riconosciuta dal Galaxy S25.
- Ricarica con carta o Google Pay: non fattibile per una Suica fisica in un'app terza (scrittura con chiavi JR East); resta stazione/macchine.
