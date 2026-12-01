# Attivare il cloud di Tabi
Il frontend è su GitHub Pages; Supabase è un progetto privato separato. Non è necessario caricare il JSON su GitHub.

1. Accedi a https://supabase.com/dashboard e crea un progetto personale (scegli la regione UE e il piano Free se disponibile).
2. In Authentication > Users crea due utenti email/password e confermali. Disabilita le nuove registrazioni pubbliche nelle impostazioni Auth. Usa password distinte e robuste; non inviarle via chat.
3. In SQL Editor esegui il contenuto di setup.sql. Poi esegui **separatamente** il seguente SQL, sostituendo le due email con quelle reali (non committare lo script compilato):
```sql
insert into public.tabi_members(user_id)
select id from auth.users
where lower(email) in (lower('EMAIL_1'), lower('EMAIL_2'))
on conflict do nothing;
select m.user_id, u.email from public.tabi_members m join auth.users u on u.id=m.user_id;
```
Verifica che ci siano esattamente due membri. Non concedere accessi pubblici.
4. Dal Connect dialog o Settings > API Keys copia Project URL e **Publishable key** (sb_publishable_...). Non usare sb_secret, service_role o password Postgres. Configura queste due informazioni pubbliche in cloud-config.js (oppure in Altro > Account e sincronizzazione > Configurazione Supabase, su ciascun browser). L'URL e la chiave pubblicabile possono essere inseriti nel codice pubblico; la sicurezza è affidata alle policy RLS e agli account.
5. Sul telefono dove il viaggio è già importato, esporta prima un backup da Altro. Accedi al cloud e scegli Carica viaggio locale (solo la prima volta, quando il cloud è vuoto).
6. Sul secondo dispositivo accedi con il secondo account: se non esiste un viaggio locale viene scaricato automaticamente. Se è già presente un viaggio locale, scegli Scarica viaggio dal cloud dopo aver salvato un backup.

## Sincronizzazione
Le modifiche vengono salvate prima in locale, poi inviate quando online. L'app controlla il cloud all'apertura, al ritorno online e ogni minuto mentre è visibile. La revisione del database impedisce al client di sovrascrivere automaticamente una versione concorrente. In caso di conflitto esportare i backup, confrontare le modifiche e scegliere esplicitamente la versione da conservare. Non c'è ancora merge per singola attività. Evitare due schede simultanee dello stesso browser. La sessione Auth usa sessionStorage; può richiedere un nuovo accesso quando si chiude il browser. La copia locale non è cifrata e resta anche dopo l'uscita.

## Test prima dell'uso reale
- Accedi con entrambi gli utenti e verifica che entrambi leggano lo stesso viaggio.
- Prova un terzo account non presente in tabi_members: nessuna lettura o scrittura deve essere consentita.
- Modifica un trasporto, verifica il secondo dispositivo, poi prova modifiche concorrenti offline.
- Esegui backup JSON periodici. Non salvare passaporti, QR dei biglietti o documenti sensibili in questa versione.
- Il piano Free può sospendere i progetti inattivi: controlla lo stato prima del viaggio.
