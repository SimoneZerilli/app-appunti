# MyLife Hub

Spazio personale all-in-one per organizzare **attività giornaliere, allenamenti in palestra, media & letture, idee, promemoria e progetti** con database locale SQLite e interfaccia moderna (tema **Notte** e **Giorno**).

---

## Funzionalità principali

- **Dashboard**: panoramica reale con KPI settimanali, attività di oggi (o suggerite dal backlog), scheda palestra attiva, media/letture in corso, promemoria attivi e cattura rapida (*Task, Reminder, Idea*).
- **To-Do & Attività**: vista doppia (**Oggi** / **Backlog**) e tab **Completate**, drag & drop per riordinare, stati (*Da fare*, *In corso*, *Completata*), priorità, tag, link esterni, filtri e ordinamento per scadenza/priorità.
- **Palestra**: gestione schede personalizzate con aggiunta/riordino esercizi, supporto durata in secondi per isometrie/plank, immagini esercizi compresse automaticamente, sessione live con salvataggio bozza automatico, **timer Recupero / Plank** flottante, storico sessioni ed eliminazione schede/sessioni.
- **Media & Letture**: tracciamento unificato di **Film, Serie TV, Anime, Libri e Manga** con avanzamento pagine, valutazioni (`1–10`), note e caricamento copertine compresse lato client.
- **Idee & Spunti**: cattura rapida, categorie, tag, stati e link collegati.
- **Reminder**: promemoria con data, ora, ricorrenze (*Mai, Giornaliera, Settimanale, Mensile*), menu notifiche nella barra superiore e notifiche browser globali.
- **Progetti**: gestione progetti con stato, scadenza, note, link e task collegate.
- **Ricerca Globale (`Ctrl+K` / `Esc`)**: ricerca istantanea su tutte le entità dell'app.
- **Cestino**: eliminazione soft con ripristino o eliminazione definitiva / svuotamento completo.
- **Impostazioni & Backup**: esportazione e ripristino completo in formato `.json` e sezione **Accesso Rapido da Cellulare (Wi-Fi)** con QR code e link diretto.

---

## Stack Tecnologico

- **Frontend**: React 18, TypeScript, Vite 6, Tailwind CSS v4, Zustand, React Router DOM, `@dnd-kit`, `qrcode`
- **Backend**: Node.js, Express 4, `tsx`
- **Database**: SQLite con Prisma ORM (`prisma/dev.db`)
- **Test**: Vitest, Testing Library, jsdom

---

## Requisiti e Avvio Locale

### 1. Installazione dipendenze
```bash
npm install
```

### 2. Configurazione Database (prima volta)
```bash
npx prisma generate
npx prisma migrate dev
```

### 3. Avvio in sviluppo (Frontend + Backend)
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:3001`

---

## Uso da Smartphone (stessa rete Wi-Fi)

Vite è configurato con `host: true`, quindi esponendo il server sulla rete locale puoi aprire l'app dal telefono:
1. Avvia `npm run dev` sul computer.
2. Apri **Impostazioni & Backup** (`/impostazioni`) sull'app desktop.
3. Inquadra il **QR Code** con la fotocamera del telefono (oppure copia il link Wi-Fi mostrato, es. `http://192.168.1.104:5173/`).
4. *(Opzionale)* Su iOS/Android usa **"Aggiungi alla schermata Home"** per usarla come web app a schermo intero.

---

## Script disponibili

| Comando | Descrizione |
| --- | --- |
| `npm run dev` | Avvia contemporaneamente backend (`:3001`) e frontend (`:5173`) |
| `npm run dev:server` | Avvia solo il server Express con `tsx watch` |
| `npm run dev:client` | Avvia solo il client Vite |
| `npm run build` | Esegue controllo TypeScript (`tsc -b`) e build di produzione Vite |
| `npm run preview` | Anteprima della build di produzione |
| `npm run test` | Avvia Vitest in modalità watch |
| `npm run test:run` | Esegue tutti i test Vitest una volta |
| `npm run db:generate` | Rigenera il client Prisma |
| `npm run db:migrate` | Applica le migrazioni Prisma |
| `npm run db:seed` | Popola il database con i dati seed |

---

## Struttura del progetto

```text
app-appunti/
├── prisma/
│   ├── schema.prisma        # Modelli SQLite (Task, Project, Idea, Media, Reading, Reminder, WorkoutPlan, ...)
│   └── dev.db               # Database SQLite locale
├── public/
│   └── favicon.svg          # Icona MyLife Hub per il tab del browser
├── server/
│   └── index.ts             # API Express, CRUD, ricerca, backup export/import, network-info
├── src/
│   ├── components/          # Layout (AppLayout, Sidebar, MobileNav), UI e modali
│   ├── lib/                 # Client API, tipi TypeScript, notifiche e compressione immagini
│   ├── pages/               # Pagine dell'applicazione (Dashboard, To-Do, Palestra, Media, ecc.)
│   ├── store/               # Store Zustand (dataStore, uiStore)
│   └── styles/              # Configurazione Tailwind CSS v4 e regole tema Chiaro/Scuro
└── vite.config.ts           # Proxy /api -> :3001 e configurazione Vitest
```

---

## Note per Deploy Online (futuro)

L'applicazione utilizza attualmente **SQLite su file locale** (`prisma/dev.db`). Per renderla accessibile ovunque anche fuori casa (es. in 4G/5G), la soluzione più rapida è il deploy su **Render** (collegando il repository GitHub) o la migrazione di Prisma a **PostgreSQL** (es. Neon / Supabase).
