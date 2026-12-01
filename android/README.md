# Tabi Suica (Android)
Piccola app che legge saldo e ultimi movimenti di una Suica fisica via FeliCa (NFC-F) e li salva in un JSON da importare in Tabi (Strumenti → Suica → Importa movimenti).

- `core/`: logica pura Kotlin (comandi FeliCa, parsing della cronologia) con test JVM: `gradle -PcoreOnly :core:test`.
- `app/`: app Android (una sola schermata, nessuna dipendenza AndroidX).
- Build: GitHub Actions (`Tabi Suica Android`) produce l'artifact `tabi-suica-apk` (APK debug).
- Installazione: scarica `tabi-suica.apk` dalla release `suica-latest` (pagina Releases del repository; aggiornata a ogni build di `main`) oppure dall'artifact, consenti "installa da fonti sconosciute". L'APK debug è firmato con la chiave di debug inclusa in `app/debug.keystore` (non segreta, solo per sideload): i nuovi APK si installano sopra i precedenti. Se hai installato la prima versione (firmata con un'altra chiave), disinstallala una volta.
- Sola lettura: l'app non scrive sulla carta e non può ricaricarla.
- Limiti: la cronologia ha al massimo 20 voci; il movimento più vecchio non ha importo (serve il saldo precedente). Le stazioni sono mostrate come codici linea-stazione, non come nomi.
- Non provata su dispositivo reale: il formato dei blocchi segue la struttura nota della cronologia Suica e va verificato con la tua carta.

Test locale del solo parser senza Android SDK: copia la cartella, rimuovi la riga `com.android.application` da `build.gradle.kts` e lancia `gradle -PcoreOnly :core:test`.
