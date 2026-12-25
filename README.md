# Tabi 旅

Travel planner mobile-first. I dati personali non sono inclusi nella repository pubblica: importare un file viaggio JSON nell'app. Le modifiche sono salvate sul dispositivo, con esportazione di backup.

GitHub Pages: Settings → Pages → Deploy from a branch → main / (root).

Funzioni: itinerario, trasporti, checklist, meteo, budget, guida, mappa, passaporti, Fuji Monitor, registro Suica, aspetto personalizzabile.

Sincronizzazione cloud opzionale (Supabase, vedi `supabase/README.md`): le modifiche di dispositivi diversi vengono unite per elemento (merge a tre vie, ogni attività/voce ha un `id`); il conflitto viene segnalato solo se lo stesso dato cambia su entrambi i lati. Prima di importazioni, ripristini e aggiornamenti dal cloud l'app conserva le ultime 3 copie locali (Impostazioni → Copie automatiche). Il login può essere ricordato sul dispositivo (opzionale).

Test: `npm test` (Playwright), `node tests/features.test.cjs`, `node tests/merge.test.cjs`.

Suica (Strumenti → Suica): registro manuale di saldo, corse e ricariche in yen, con allineamento al saldo reale, avviso di saldo basso, import JSON `[{date,type,amount,text}]` e ricariche collegabili al budget. La PWA non legge la carta (Web NFC non supporta FeliCa) e non può ricaricarla.

## Licenza
[MIT](LICENSE)
