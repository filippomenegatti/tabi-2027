# Istruzioni per Claude su questa repository

## Progetto
Tabi: PWA vanilla JS (senza build) per un viaggio in Giappone, più l'app Android in `android/` (WebView + lettore Suica FeliCa). Il sito è pubblicato da GitHub Pages dal branch `main`; l'APK sta nella release `suica-latest`, aggiornata a ogni build di `main`. Non committare mai il JSON privato del viaggio, chiavi segrete o password. Rispondi e scrivi in italiano.

Test prima di ogni PR: `node tests/features.test.cjs`, `node tests/merge.test.cjs`, Playwright (`npm test`; vedi `tests/README.md`) e, se tocchi `android/core`, `gradle -PcoreOnly :core:test` (senza Android SDK, vedi `android/README.md`). Quando cambia un file in cache, aumenta `CACHE` in `sw.js`.

## Pull request e merge: autorizzazione permanente del proprietario
Il proprietario ha autorizzato, su questa repository, quanto segue senza dover chiedere ogni volta:
1. **Aprire una pull request verso `main`** a lavoro finito, dal branch di sviluppo, con descrizione che spiega cosa cambia, come è stato verificato e i limiti noti.
2. **Unire la PR** (merge commit) **solo dopo** che i controlli CI (`Tabi browser tests`, e `Tabi Suica Android` se toccato `android/`) sono verdi. Se falliscono, correggere e ripubblicare: mai saltare, disattivare o indebolire un test per ottenere il verde, mai forzare il merge.
3. "Approvare" una PR su GitHub non è possibile per il proprio autore: il merge, fatto dopo la CI verde, è l'approvazione data dal proprietario.

**Chiedere comunque conferma prima di unire** quando la PR:
- modifica `supabase/` (schema, policy RLS), `cloud-config.js`, o i permessi dei workflow (`permissions:`);
- cambia chiavi di firma, aggiunge segreti o dati personali, o pubblica file nuovi in modo pubblico (release);
- cambia questo file o altre regole di autorizzazione (non si autoapprova una modifica ai propri permessi).

Mai: force push su `main`, riscrivere la storia di branch altrui, eliminare branch o release senza richiesta, aggirare un blocco di permessi.
L'autorizzazione vale solo per **questa** repository. Per altre repository del proprietario va richiesta di nuovo (e ogni repository va collegata alla sessione).
