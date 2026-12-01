# Test automatici

Prerequisiti: Node.js 22, Python 3 e npm.

```sh
npm install
npx playwright install --with-deps chromium webkit
npm test
npm run test:report
```

Tre profili: desktop Chromium, Android emulato (Chromium), iPhone emulato (WebKit).
I test usano esclusivamente un viaggio dimostrativo e risposte API simulate.
Le schermate home, giornata, trasporti e meteo sono salvate in test-results.
L'emulazione non sostituisce un dispositivo reale. Il test offline è limitato a Chromium.
La suite verifica l'app servita localmente, non la raggiungibilità del deployment pubblico.
Non aggiungere mai il JSON privato del viaggio ai test o alla repository.
