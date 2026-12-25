# Tabi per Android
App Android che contiene Tabi (carica la versione web da GitHub Pages in una WebView) e aggiunge ciò che il browser non può fare: **leggere una Suica fisica via FeliCa (NFC-F)**. In Tabi → Strumenti → Suica compare il pulsante "Leggi la Suica": la carta viene letta e i movimenti importati direttamente, con allineamento del saldo.

- `core/`: logica pura Kotlin (comandi FeliCa, parsing della cronologia) con test JVM.
- `app/`: la WebView, il ponte `window.TabiNative` (scansione Suica, salvataggio backup in Download) e la gestione di file, link esterni e posizione.
- L'indirizzo di Tabi è la costante `HOME` in `MainActivity.kt` (`https://filippomenegatti.github.io/tabi-2027/`): cambialo se usi un dominio diverso. Solo le pagine sotto quell'indirizzo restano nell'app e possono usare il ponte; le altre, comprese le altre app su `filippomenegatti.github.io`, si aprono nel browser.
- Build: GitHub Actions (`Tabi Suica Android`). Su `main` l'APK viene pubblicato nella release `suica-latest` (Releases → `tabi-suica.apk`); sugli altri branch resta come artifact.
- Firma: chiave di debug inclusa in `app/debug.keystore` (non segreta, solo sideload), quindi i nuovi APK si aggiornano sopra i precedenti.
- Più carte: ogni Suica letta è riconosciuta dal suo ID FeliCa (IDm, salvato nel viaggio). Una carta nuova crea una scheda con un nickname a scelta (oppure si collega a una scheda manuale esistente); una carta già vista aggiorna la sua scheda senza toccare le altre.
- Sola lettura: l'app non scrive sulla carta e non può ricaricarla.
- Dati: la WebView ha il suo archivio, separato da quello di Chrome/PWA. Per portare il viaggio nell'app usa il cloud (Impostazioni → Account) oppure esporta il backup dal browser e importalo nell'app.
- Limiti: la cronologia ha al massimo 20 voci; il movimento più vecchio non ha importo. Le stazioni sono codici linea-stazione, non nomi.

Test locale del solo parser senza Android SDK: copia la cartella, rimuovi la riga `com.android.application` da `build.gradle.kts` e lancia `gradle -PcoreOnly :core:test`.
