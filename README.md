# FitCoach Pro — Guida Rapida alla Pubblicazione

1. **Configura Firebase (Database gratuito)**:
   - Vai su https://console.firebase.google.com/ e crea un nuovo progetto (es. `fitcoach-pro`).
   - Nel menu a sinistra clicca su **Build > Firestore Database** -> **Crea database** -> Avvia in **modalità test**.
   - Vai su **Build > Authentication** -> **Inizia** -> Attiva l'accesso **Anonimo**.
   - Vai nelle **Impostazioni progetto** (icona ingranaggio in alto a sinistra) -> scorri fino a "Le tue app" -> clicca sull'icona Web `</>` -> registra l'app e copia i valori di `firebaseConfig` dentro il file `src/firebaseConfig.js`.

2. **Pubblica online gratuitamente su Vercel**:
   - Crea un account gratuito su https://vercel.com e uno su https://github.com.
   - Carica questa cartella su un repository GitHub (anche trascinando i file nella pagina web del repository).
   - Su Vercel clicca su **Add New > Project**, seleziona il repository e premi **Deploy**.

3. **Installa sul telefono come App autonoma**:
   - Apri il link generato da Vercel su iPhone (Safari -> Condividi -> *Aggiungi alla schermata Home*) o Android (Chrome -> Menu 3 puntini -> *Installa app*).
