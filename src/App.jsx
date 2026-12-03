import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Calendar as CalendarIcon,
  Users,
  Dumbbell,
  TrendingUp,
  Plus,
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogOut,
  Copy,
  Check,
  Trash2,
  Award,
  Settings,
  UserCheck,
  ShieldCheck,
  ClipboardPaste
} from 'lucide-react';
import { firebaseConfig } from './firebaseConfig';

const isFirebaseConfigured =
  firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('INSERISCI_QUI');

let db = null;
let auth = null;
if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
}

const APP_ID = 'body-room-lab-v1';

const getTodayStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const formatDateIt = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

const getDayNameIt = (dateStr) => {
  const days = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  const d = new Date(dateStr + 'T12:00:00');
  return days[d.getDay()];
};

const DEFAULT_SLOTS = ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

const SEED_CLIENTS = [
  {
    id: 'c1',
    name: 'Giulia Bianchi',
    password: 'giulia123',
    goal: 'Ipertrofia Glutei & Tonificazione',
    notes: 'Focus su connessione mente-muscolo nello squat',
    workouts: [
      {
        id: 'w1',
        dayName: 'Giorno A — Glutei & Femorali',
        exercises: [
          { id: 'e1', name: 'Hip Thrust Bilanciere', sets: '4', reps: '10-12', weight: 75, rest: '90s', note: 'Pausa 2s in alto' },
          { id: 'e2', name: 'Romanian Deadlift (RDL)', sets: '4', reps: '10', weight: 52.5, rest: '90s', note: 'Schiena neutra' },
          { id: 'e3', name: 'Bulgarian Split Squat', sets: '3', reps: '10/lato', weight: 14, rest: '60s', note: 'Manubri' },
          { id: 'e4', name: 'Abductor Machine', sets: '3', reps: '15', weight: 45, rest: '45s', note: 'Busto leggermente avanti' }
        ]
      },
      {
        id: 'w2',
        dayName: 'Giorno B — Upper & Core',
        exercises: [
          { id: 'e5', name: 'Lat Machine Avanti', sets: '4', reps: '12', weight: 40, rest: '60s', note: '' },
          { id: 'e6', name: 'Spinte Manubri Panca 30°', sets: '3', reps: '10', weight: 10, rest: '60s', note: '' },
          { id: 'e7', name: 'Plank Sovraccarico', sets: '3', reps: '45s', weight: 10, rest: '45s', note: '' }
        ]
      }
    ]
  },
  {
    id: 'c2',
    name: 'Martina Rossi',
    password: 'martina123',
    goal: 'Ricomposizione Corporea',
    notes: 'Preferisce allenamenti ad alta densità',
    workouts: [
      {
        id: 'w3',
        dayName: 'Giorno A — Full Body Lower Focus',
        exercises: [
          { id: 'e8', name: 'Goblet Squat', sets: '4', reps: '12', weight: 20, rest: '60s', note: 'Discesa controllata' },
          { id: 'e9', name: 'Leg Press 45°', sets: '3', reps: '12', weight: 90, rest: '75s', note: 'Piedi alti' },
          { id: 'e10', name: 'Pulley Basso', sets: '3', reps: '12', weight: 35, rest: '60s', note: '' }
        ]
      }
    ]
  },
  {
    id: 'c3',
    name: 'Elena Conti',
    password: 'elena123',
    goal: 'Forza & Postura',
    notes: 'Lavora molte ore al PC, rinforzo dorso',
    workouts: [
      {
        id: 'w4',
        dayName: 'Giorno A — Catena Posteriore',
        exercises: [
          { id: 'e11', name: 'Stacco da Terra', sets: '4', reps: '6', weight: 65, rest: '120s', note: '' },
          { id: 'e12', name: 'Rematore Manubrio', sets: '3', reps: '10', weight: 16, rest: '60s', note: '' }
        ]
      }
    ]
  }
];

const SEED_APPOINTMENTS = [
  { id: 'a1', clientId: 'c1', clientName: 'Giulia Bianchi', date: getTodayStr(0), time: '10:00', status: 'scheduled', workoutDay: 'Giorno A — Glutei & Femorali' },
  { id: 'a2', clientId: 'c2', clientName: 'Martina Rossi', date: getTodayStr(0), time: '17:00', status: 'scheduled', workoutDay: 'Giorno A — Full Body Lower Focus' },
  { id: 'a3', clientId: 'c3', clientName: 'Elena Conti', date: getTodayStr(1), time: '18:00', status: 'scheduled', workoutDay: 'Giorno A — Catena Posteriore' }
];

const SEED_HISTORY = [
  { id: 'h1', clientId: 'c1', exerciseName: 'Hip Thrust Bilanciere', weight: 60, reps: '12', date: getTodayStr(-28) },
  { id: 'h2', clientId: 'c1', exerciseName: 'Hip Thrust Bilanciere', weight: 67.5, reps: '12', date: getTodayStr(-14) },
  { id: 'h3', clientId: 'c1', exerciseName: 'Hip Thrust Bilanciere', weight: 75, reps: '10', date: getTodayStr(-3) },
  { id: 'h4', clientId: 'c1', exerciseName: 'Romanian Deadlift (RDL)', weight: 45, reps: '10', date: getTodayStr(-21) },
  { id: 'h5', clientId: 'c1', exerciseName: 'Romanian Deadlift (RDL)', weight: 52.5, reps: '10', date: getTodayStr(-3) },
  { id: 'h6', clientId: 'c2', exerciseName: 'Goblet Squat', weight: 16, reps: '12', date: getTodayStr(-15) },
  { id: 'h7', clientId: 'c2', exerciseName: 'Goblet Squat', weight: 20, reps: '12', date: getTodayStr(-2) }
];

const parseExerciseLine = (rawLine, idx) => {
  let line = rawLine.replace(/^[-•*▪◦\d.)]+\s*/, '').trim();

  const setsRepsMatch = line.match(/(\d+)\s*[xX×]\s*([\d\-–\/a-zA-Z"]+)/);
  const restMatch = line.match(/(?:rec\.?|recupero|pausa)?\s*(\d+\s*(?:''|"|'|sec|s|min|m))\b/i);
  const weightMatch = line.match(/(\d+(?:[.,]\d+)?)\s*kg\b/i);

  let working = line;
  if (setsRepsMatch) working = working.replace(setsRepsMatch[0], ' ');
  if (restMatch) working = working.replace(restMatch[0], ' ');
  if (weightMatch) working = working.replace(weightMatch[0], ' ');

  const segments = working
    .split(/\s*[-–:|]\s*/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return {
    id: `ex_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    name: segments[0] || line,
    sets: setsRepsMatch ? setsRepsMatch[1] : '3',
    reps: setsRepsMatch ? setsRepsMatch[2] : '12',
    weight: weightMatch ? parseFloat(weightMatch[1].replace(',', '.')) : 0,
    rest: restMatch ? restMatch[1].replace(/\s+/g, '') : '60s',
    note: segments.slice(1).join(' - ')
  };
};

export default function App() {
  const [userReady, setUserReady] = useState(!isFirebaseConfigured);
  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem('fitcoach_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [clients, setClients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [history, setHistory] = useState([]);
  const [coachSettings, setCoachSettings] = useState({
    coachPassword: 'coach123',
    availableSlots: {
      1: ['09:00', '10:00', '11:00', '16:00', '17:00', '18:00', '19:00'],
      2: ['09:00', '10:00', '15:00', '16:00', '17:00', '18:00'],
      3: ['09:00', '10:00', '11:00', '16:00', '17:00', '18:00', '19:00'],
      4: ['09:00', '10:00', '15:00', '16:00', '17:00', '18:00'],
      5: ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00'],
      6: ['09:00', '10:00', '11:00'],
      0: []
    }
  });

  const [loginRole, setLoginRole] = useState('client');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  const [coachTab, setCoachTab] = useState('agenda');
  const [clientTab, setClientTab] = useState('workout');
  const [selectedDate, setSelectedDate] = useState(getTodayStr(0));
  const [activeClientId, setActiveClientId] = useState('c1');
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [newClientForm, setNewClientForm] = useState({ name: '', password: '', goal: '', notes: '' });
  const [showNewApptModal, setShowNewApptModal] = useState(false);
  const [newApptForm, setNewApptForm] = useState({ clientId: '', date: getTodayStr(0), time: '10:00', workoutDay: '' });
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(null);
  const [newExForm, setNewExForm] = useState({ name: '', sets: '3', reps: '12', weight: 10, rest: '60s', note: '' });

  // Nuovi stati per Incolla Scheda e Aggiungi Giorno
  const [pasteModalWorkoutId, setPasteModalWorkoutId] = useState(null);
  const [pastedText, setPastedText] = useState('');
  const [replaceExistingOnPaste, setReplaceExistingOnPaste] = useState(true);
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [newDayName, setNewDayName] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    signInAnonymously(auth).catch(console.error);
    return onAuthStateChanged(auth, (u) => {
      if (u) setUserReady(true);
    });
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const localClients = JSON.parse(localStorage.getItem('fc_clients') || 'null');
      const localAppts = JSON.parse(localStorage.getItem('fc_appts') || 'null');
      const localHist = JSON.parse(localStorage.getItem('fc_hist') || 'null');
      const localSettings = JSON.parse(localStorage.getItem('fc_settings') || 'null');

      if (!localClients) {
        localStorage.setItem('fc_clients', JSON.stringify(SEED_CLIENTS));
        localStorage.setItem('fc_appts', JSON.stringify(SEED_APPOINTMENTS));
        localStorage.setItem('fc_hist', JSON.stringify(SEED_HISTORY));
        setClients(SEED_CLIENTS);
        setAppointments(SEED_APPOINTMENTS);
        setHistory(SEED_HISTORY);
      } else {
        setClients(localClients);
        setAppointments(localAppts || []);
        setHistory(localHist || []);
      }
      if (localSettings) setCoachSettings(localSettings);
      return;
    }

    if (!userReady || !db) return;

    const unsubClients = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'clients'), async (snap) => {
      if (snap.empty) {
        for (const c of SEED_CLIENTS) {
          await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', c.id), c);
        }
      } else {
        setClients(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubAppts = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'appointments'), async (snap) => {
      if (snap.empty) {
        for (const a of SEED_APPOINTMENTS) {
          await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', a.id), a);
        }
      } else {
        setAppointments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubHist = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'history'), async (snap) => {
      if (snap.empty) {
        for (const h of SEED_HISTORY) {
          await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'history', h.id), h);
        }
      } else {
        setHistory(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubSettings = onSnapshot(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), async (snap) => {
      if (snap.exists()) {
        setCoachSettings(snap.data());
      } else {
        await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), coachSettings);
      }
    });

    return () => {
      unsubClients();
      unsubAppts();
      unsubHist();
      unsubSettings();
    };
  }, [userReady]);

  useEffect(() => {
    if (clients.length > 0 && !selectedClientId) {
      setSelectedClientId(clients[0].id);
    }
    if (clients.length > 0 && !clients.find((c) => c.id === activeClientId)) {
      setActiveClientId(clients[0].id);
    }
  }, [clients]);

  const saveClientData = async (updatedClient) => {
    if (!isFirebaseConfigured) {
      const next = clients.map((c) => (c.id === updatedClient.id ? updatedClient : c));
      setClients(next);
      localStorage.setItem('fc_clients', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', updatedClient.id), updatedClient);
    }
  };

  const handleDeleteClient = async (client) => {
    if (clients.length <= 1) {
      showToast('Crea prima almeno un’altra atleta per non svuotare la lista.');
      return;
    }
    if (!window.confirm(`Vuoi eliminare definitivamente ${client.name} e la sua scheda?`)) return;
    if (!isFirebaseConfigured) {
      const next = clients.filter((c) => c.id !== client.id);
      setClients(next);
      localStorage.setItem('fc_clients', JSON.stringify(next));
    } else {
      await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', client.id));
    }
    showToast(`${client.name} eliminata.`);
  };

  const addAppointment = async (appt) => {
    const id = 'a_' + Date.now();
    const newObj = { id, ...appt };
    if (!isFirebaseConfigured) {
      const next = [...appointments, newObj];
      setAppointments(next);
      localStorage.setItem('fc_appts', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', id), newObj);
    }
  };

  const updateAppointmentStatus = async (id, status) => {
    if (!isFirebaseConfigured) {
      const next = appointments.map((a) => (a.id === id ? { ...a, status } : a));
      setAppointments(next);
      localStorage.setItem('fc_appts', JSON.stringify(next));
    } else {
      await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', id), { status });
    }
  };

  const deleteAppointment = async (id) => {
    if (!isFirebaseConfigured) {
      const next = appointments.filter((a) => a.id !== id);
      setAppointments(next);
      localStorage.setItem('fc_appts', JSON.stringify(next));
    } else {
      await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', id));
    }
  };

  const logHistoryEntry = async (entry) => {
    const id = 'h_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const newObj = { id, ...entry };
    if (!isFirebaseConfigured) {
      const next = [...history, newObj];
      setHistory(next);
      localStorage.setItem('fc_hist', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'history', id), newObj);
    }
  };

  const saveSettings = async (nextSettings) => {
    setCoachSettings(nextSettings);
    if (!isFirebaseConfigured) {
      localStorage.setItem('fc_settings', JSON.stringify(nextSettings));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), nextSettings);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    if (loginRole === 'coach') {
      if (passwordInput === coachSettings.coachPassword) {
        const s = { role: 'coach' };
        setSession(s);
        localStorage.setItem('fitcoach_session', JSON.stringify(s));
        setPasswordInput('');
      } else {
        setLoginError('Password Coach non corretta.');
      }
    } else {
      const client = clients.find((c) => c.id === selectedClientId);
      if (!client) {
        setLoginError('Seleziona il tuo profilo.');
        return;
      }
      if (passwordInput.trim().toLowerCase() === client.password.trim().toLowerCase()) {
        const s = { role: 'client', clientId: client.id };
        setSession(s);
        localStorage.setItem('fitcoach_session', JSON.stringify(s));
        setPasswordInput('');
      } else {
        setLoginError('Password errata. Chiedi al tuo Coach se l’hai dimenticata.');
      }
    }
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem('fitcoach_session');
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-5">
        <div className="max-w-md w-full mx-auto pt-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-rose-500 flex items-center justify-center shadow-lg shadow-rose-500/30">
              <Dumbbell className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Body Room Lab</h1>
              <p className="text-xs text-slate-400">Personal Training & Booking App</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => { setLoginRole('client'); setLoginError(''); }}
                className={`py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 ${
                  loginRole === 'client' ? 'bg-rose-500 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-4 h-4" /> Sono un'Atleta
              </button>
              <button
                type="button"
                onClick={() => { setLoginRole('coach'); setLoginError(''); }}
                className={`py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 ${
                  loginRole === 'coach' ? 'bg-rose-500 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" /> Area Coach
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {loginRole === 'client' && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Seleziona il tuo nome</label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-rose-500"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  {loginRole === 'coach' ? 'Password Amministratore' : 'La tua Password Personale'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={loginRole === 'coach' ? 'Es. coach123' : 'Es. giulia123'}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              {loginError && <p className="text-rose-400 text-xs font-medium">{loginError}</p>}

              <button
                type="submit"
                className="w-full bg-rose-500 hover:bg-rose-600 active:scale-[0.99] text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-rose-500/25 transition"
              >
                Entra nell'App
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500 py-4">
          Aggiungi questa pagina alla schermata Home per usarla come App
        </p>
      </div>
    );
  }

  if (session.role === 'client') {
    const me = clients.find((c) => c.id === session.clientId) || clients[0];
    if (!me) return null;

    const myAppointments = appointments
      .filter((a) => a.clientId === me.id && a.status !== 'cancelled')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const myHistory = history.filter((h) => h.clientId === me.id);

    const prs = {};
    myHistory.forEach((h) => {
      if (!prs[h.exerciseName] || h.weight > prs[h.exerciseName]) {
        prs[h.exerciseName] = h.weight;
      }
    });

    const next7Days = Array.from({ length: 7 }, (_, i) => getTodayStr(i));
    const dayOfWeek = new Date(selectedDate + 'T12:00:00').getDay();
    const availableForDay = coachSettings.availableSlots?.[dayOfWeek] || [];
    const bookedOnSelectedDate = appointments
      .filter((a) => a.date === selectedDate && a.status !== 'cancelled')
      .map((a) => a.time);

    const handleBookSlot = async (time) => {
      const alreadyBookedByMe = myAppointments.find((a) => a.date === selectedDate && a.time === time);
      if (alreadyBookedByMe) return;
      await addAppointment({
        clientId: me.id,
        clientName: me.name,
        date: selectedDate,
        time,
        status: 'scheduled',
        workoutDay: me.workouts?.[0]?.dayName || 'Seduta Personalizzata'
      });
      showToast(`Prenotato per ${formatDateIt(selectedDate)} alle ${time}!`);
    };

    const handleCompleteSelfWorkout = async (workout) => {
      const today = getTodayStr(0);
      for (const ex of workout.exercises) {
        await logHistoryEntry({
          clientId: me.id,
          exerciseName: ex.name,
          weight: Number(ex.weight),
          reps: ex.reps,
          date: today
        });
      }
      showToast('Allenamento registrato nei tuoi progressi!');
    };

    return (
      <div className="min-h-screen bg-slate-50 pb-24">
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        )}

        <header className="bg-slate-950 text-white px-5 pt-6 pb-5 rounded-b-3xl shadow-lg">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <div>
              <p className="text-xs text-rose-400 font-semibold uppercase tracking-wider">Body Room Lab</p>
              <h1 className="text-xl font-bold">Ciao, {me.name.split(' ')[0]}!</h1>
              <p className="text-xs text-slate-400 mt-0.5">{me.goal}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2.5 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
              title="Esci"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 pt-5 space-y-5">
          {clientTab === 'workout' && (
            <div className="space-y-4">
              {me.notes && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs text-rose-900">
                  <span className="font-bold">Nota del Coach:</span> {me.notes}
                </div>
              )}

              {(me.workouts || []).map((w) => (
                <div key={w.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
                    <h2 className="font-bold text-sm">{w.dayName}</h2>
                    <button
                      onClick={() => handleCompleteSelfWorkout(w)}
                      className="text-xs bg-rose-500 hover:bg-rose-600 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ho Finito
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {w.exercises.map((ex) => (
                      <div key={ex.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900 text-sm">{ex.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {ex.sets} serie × {ex.reps} rip • Rec. {ex.rest}
                          </p>
                          {ex.note && <p className="text-[11px] text-rose-600 mt-1">{ex.note}</p>}
                        </div>
                        <div className="text-right shrink-0 bg-slate-100 px-3 py-2 rounded-xl">
                          <span className="text-base font-extrabold text-slate-900">{ex.weight}</span>
                          <span className="text-xs text-slate-500 ml-0.5">kg</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {clientTab === 'book' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-rose-500" /> I tuoi prossimi appuntamenti
                </h2>
                {myAppointments.length === 0 ? (
                  <p className="text-xs text-slate-500">Nessun appuntamento in programma. Prenota qui sotto!</p>
                ) : (
                  <div className="space-y-2">
                    {myAppointments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {getDayNameIt(a.date)} {formatDateIt(a.date)} — {a.time}
                          </p>
                          <p className="text-xs text-slate-500">{a.workoutDay}</p>
                        </div>
                        <button
                          onClick={() => {
                            deleteAppointment(a.id);
                            showToast('Prenotazione annullata.');
                          }}
                          className="text-xs text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg font-medium"
                        >
                          Disdici
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">1. Scegli il giorno</h3>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {next7Days.map((d) => {
                    const active = d === selectedDate;
                    return (
                      <button
                        key={d}
                        onClick={() => setSelectedDate(d)}
                        className={`shrink-0 px-3.5 py-2.5 rounded-2xl border text-center transition ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 shadow'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="text-[11px] opacity-75">{getDayNameIt(d).slice(0, 3)}</div>
                        <div className="text-sm font-bold">{d.slice(8, 10)}/{d.slice(5, 7)}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">2. Scegli l'orario libero</h3>
                {availableForDay.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                    Nessun orario disponibile in questa giornata.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {availableForDay.map((slot) => {
                      const isMine = myAppointments.some((a) => a.date === selectedDate && a.time === slot);
                      const isOccupied = bookedOnSelectedDate.includes(slot);
                      return (
                        <button
                          key={slot}
                          disabled={isOccupied}
                          onClick={() => handleBookSlot(slot)}
                          className={`py-3 rounded-xl text-sm font-bold border transition ${
                            isMine
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                              : isOccupied
                              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed line-through'
                              : 'bg-white border-slate-200 text-slate-900 hover:border-rose-500 hover:text-rose-600 shadow-sm'
                          }`}
                        >
                          {slot}
                          <span className="block text-[10px] font-normal">
                            {isMine ? 'Tuo' : isOccupied ? 'Occupato' : 'Libero'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {clientTab === 'progress' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" /> I tuoi Record Personali (PR)
                </h2>
                {Object.keys(prs).length === 0 ? (
                  <p className="text-xs text-slate-500">Completa il tuo primo allenamento per vedere i record!</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {Object.entries(prs).map(([name, weight]) => (
                      <div key={name} className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                        <p className="text-xs font-medium text-slate-600 line-clamp-1">{name}</p>
                        <p className="text-lg font-extrabold text-slate-900 mt-0.5">{weight} kg</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-bold text-sm text-slate-900 mb-3">Storico Ultime Sedute</h2>
                <div className="space-y-2">
                  {[...myHistory]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 15)
                    .map((h) => (
                      <div key={h.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-100 last:border-0">
                        <div>
                          <p className="font-semibold text-slate-800">{h.exerciseName}</p>
                          <p className="text-slate-400">{formatDateIt(h.date)} • {h.reps} rip</p>
                        </div>
                        <span className="font-bold bg-rose-50 text-rose-600 px-2.5 py-1 rounded-lg">
                          {h.weight} kg
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </main>

        <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-6 py-2.5 flex justify-around items-center z-40">
          <button
            onClick={() => setClientTab('workout')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'workout' ? 'text-rose-600' : 'text-slate-400'
            }`}
          >
            <Dumbbell className="w-5 h-5" />
            Scheda
          </button>
          <button
            onClick={() => setClientTab('book')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'book' ? 'text-rose-600' : 'text-slate-400'
            }`}
          >
            <CalendarIcon className="w-5 h-5" />
            Prenota
          </button>
          <button
            onClick={() => setClientTab('progress')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'progress' ? 'text-rose-600' : 'text-slate-400'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            Progressi
          </button>
        </nav>
      </div>
    );
  }

  const activeClient = clients.find((c) => c.id === activeClientId) || clients[0];
  const dayAppointments = appointments
    .filter((a) => a.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const handleUpdateWeight = async (workoutId, exerciseId, delta) => {
    if (!activeClient) return;
    const updatedWorkouts = activeClient.workouts.map((w) => {
      if (w.id !== workoutId) return w;
      return {
        ...w,
        exercises: w.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const nextW = Math.max(0, Number(ex.weight) + delta);
          return { ...ex, weight: nextW };
        })
      };
    });
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
  };

  const handleDeleteExercise = async (workoutId, exerciseId) => {
    if (!activeClient) return;
    const updatedWorkouts = activeClient.workouts.map((w) => {
      if (w.id !== workoutId) return w;
      return {
        ...w,
        exercises: w.exercises.filter((ex) => ex.id !== exerciseId)
      };
    });
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
    showToast('Esercizio rimosso.');
  };

  const handleDeleteWorkoutDay = async (workoutId) => {
    if (!activeClient) return;
    if ((activeClient.workouts || []).length <= 1) {
      showToast('Deve rimanere almeno un giorno di scheda.');
      return;
    }
    const updatedWorkouts = activeClient.workouts.filter((w) => w.id !== workoutId);
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
    showToast('Giorno rimosso.');
  };

  const handleAddWorkoutDay = async (e) => {
    e.preventDefault();
    if (!activeClient || !newDayName.trim()) return;
    const nextDay = {
      id: 'w_' + Date.now(),
      dayName: newDayName.trim(),
      exercises: []
    };
    await saveClientData({
      ...activeClient,
      workouts: [...(activeClient.workouts || []), nextDay]
    });
    setNewDayName('');
    setShowAddDayModal(false);
    showToast('Nuovo giorno aggiunto!');
  };

  const handlePasteWorkoutSubmit = async (e) => {
    e.prevent
import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  Calendar as CalendarIcon,
  Users,
  Dumbbell,
  TrendingUp,
  Plus,
  Clock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogOut,
  Copy,
  Check,
  Trash2,
  Award,
  Settings,
  UserCheck,
  ShieldCheck,
  ClipboardPaste
} from 'lucide-react';
import { firebaseConfig } from './firebaseConfig';

const isFirebaseConfigured =
  firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('INSERISCI_QUI');

let db = null;
let auth = null;
if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
}

const APP_ID = 'body-room-lab-v1';

const getTodayStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const formatDateIt = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

const getDayNameIt = (dateStr) => {
  const days = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  const d = new Date(dateStr + 'T12:00:00');
  return days[d.getDay()];
};

const DEFAULT_SLOTS = ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

const SEED_CLIENTS = [
  {
    id: 'c1',
    name: 'Giulia Bianchi',
    password: 'giulia123',
    goal: 'Ipertrofia Glutei & Tonificazione',
    notes: 'Focus su connessione mente-muscolo nello squat',
    workouts: [
      {
        id: 'w1',
        dayName: 'Giorno A — Glutei & Femorali',
        exercises: [
          { id: 'e1', name: 'Hip Thrust Bilanciere', sets: '4', reps: '10-12', weight: 75, rest: '90s', note: 'Pausa 2s in alto' },
          { id: 'e2', name: 'Romanian Deadlift (RDL)', sets: '4', reps: '10', weight: 52.5, rest: '90s', note: 'Schiena neutra' },
          { id: 'e3', name: 'Bulgarian Split Squat', sets: '3', reps: '10/lato', weight: 14, rest: '60s', note: 'Manubri' },
          { id: 'e4', name: 'Abductor Machine', sets: '3', reps: '15', weight: 45, rest: '45s', note: 'Busto leggermente avanti' }
        ]
      },
      {
        id: 'w2',
        dayName: 'Giorno B — Upper & Core',
        exercises: [
          { id: 'e5', name: 'Lat Machine Avanti', sets: '4', reps: '12', weight: 40, rest: '60s', note: '' },
          { id: 'e6', name: 'Spinte Manubri Panca 30°', sets: '3', reps: '10', weight: 10, rest: '60s', note: '' },
          { id: 'e7', name: 'Plank Sovraccarico', sets: '3', reps: '45s', weight: 10, rest: '45s', note: '' }
        ]
      }
    ]
  },
  {
    id: 'c2',
    name: 'Martina Rossi',
    password: 'martina123',
    goal: 'Ricomposizione Corporea',
    notes: 'Preferisce allenamenti ad alta densità',
    workouts: [
      {
        id: 'w3',
        dayName: 'Giorno A — Full Body Lower Focus',
        exercises: [
          { id: 'e8', name: 'Goblet Squat', sets: '4', reps: '12', weight: 20, rest: '60s', note: 'Discesa controllata' },
          { id: 'e9', name: 'Leg Press 45°', sets: '3', reps: '12', weight: 90, rest: '75s', note: 'Piedi alti' },
          { id: 'e10', name: 'Pulley Basso', sets: '3', reps: '12', weight: 35, rest: '60s', note: '' }
        ]
      }
    ]
  },
  {
    id: 'c3',
    name: 'Elena Conti',
    password: 'elena123',
    goal: 'Forza & Postura',
    notes: 'Lavora molte ore al PC, rinforzo dorso',
    workouts: [
      {
        id: 'w4',
        dayName: 'Giorno A — Catena Posteriore',
        exercises: [
          { id: 'e11', name: 'Stacco da Terra', sets: '4', reps: '6', weight: 65, rest: '120s', note: '' },
          { id: 'e12', name: 'Rematore Manubrio', sets: '3', reps: '10', weight: 16, rest: '60s', note: '' }
        ]
      }
    ]
  }
];

const SEED_APPOINTMENTS = [
  { id: 'a1', clientId: 'c1', clientName: 'Giulia Bianchi', date: getTodayStr(0), time: '10:00', status: 'scheduled', workoutDay: 'Giorno A — Glutei & Femorali' },
  { id: 'a2', clientId: 'c2', clientName: 'Martina Rossi', date: getTodayStr(0), time: '17:00', status: 'scheduled', workoutDay: 'Giorno A — Full Body Lower Focus' },
  { id: 'a3', clientId: 'c3', clientName: 'Elena Conti', date: getTodayStr(1), time: '18:00', status: 'scheduled', workoutDay: 'Giorno A — Catena Posteriore' }
];

const SEED_HISTORY = [
  { id: 'h1', clientId: 'c1', exerciseName: 'Hip Thrust Bilanciere', weight: 60, reps: '12', date: getTodayStr(-28) },
  { id: 'h2', clientId: 'c1', exerciseName: 'Hip Thrust Bilanciere', weight: 67.5, reps: '12', date: getTodayStr(-14) },
  { id: 'h3', clientId: 'c1', exerciseName: 'Hip Thrust Bilanciere', weight: 75, reps: '10', date: getTodayStr(-3) },
  { id: 'h4', clientId: 'c1', exerciseName: 'Romanian Deadlift (RDL)', weight: 45, reps: '10', date: getTodayStr(-21) },
  { id: 'h5', clientId: 'c1', exerciseName: 'Romanian Deadlift (RDL)', weight: 52.5, reps: '10', date: getTodayStr(-3) },
  { id: 'h6', clientId: 'c2', exerciseName: 'Goblet Squat', weight: 16, reps: '12', date: getTodayStr(-15) },
  { id: 'h7', clientId: 'c2', exerciseName: 'Goblet Squat', weight: 20, reps: '12', date: getTodayStr(-2) }
];

const parseExerciseLine = (rawLine, idx) => {
  let line = rawLine.replace(/^[-•*▪◦\d.)]+\s*/, '').trim();

  const setsRepsMatch = line.match(/(\d+)\s*[xX×]\s*([\d\-–\/a-zA-Z"]+)/);
  const restMatch = line.match(/(?:rec\.?|recupero|pausa)?\s*(\d+\s*(?:''|"|'|sec|s|min|m))\b/i);
  const weightMatch = line.match(/(\d+(?:[.,]\d+)?)\s*kg\b/i);

  let working = line;
  if (setsRepsMatch) working = working.replace(setsRepsMatch[0], ' ');
  if (restMatch) working = working.replace(restMatch[0], ' ');
  if (weightMatch) working = working.replace(weightMatch[0], ' ');

  const segments = working
    .split(/\s*[-–:|]\s*/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return {
    id: `ex_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    name: segments[0] || line,
    sets: setsRepsMatch ? setsRepsMatch[1] : '3',
    reps: setsRepsMatch ? setsRepsMatch[2] : '12',
    weight: weightMatch ? parseFloat(weightMatch[1].replace(',', '.')) : 0,
    rest: restMatch ? restMatch[1].replace(/\s+/g, '') : '60s',
    note: segments.slice(1).join(' - ')
  };
};

export default function App() {
  const [userReady, setUserReady] = useState(!isFirebaseConfigured);
  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem('fitcoach_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [clients, setClients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [history, setHistory] = useState([]);
  const [coachSettings, setCoachSettings] = useState({
    coachPassword: 'coach123',
    availableSlots: {
      1: ['09:00', '10:00', '11:00', '16:00', '17:00', '18:00', '19:00'],
      2: ['09:00', '10:00', '15:00', '16:00', '17:00', '18:00'],
      3: ['09:00', '10:00', '11:00', '16:00', '17:00', '18:00', '19:00'],
      4: ['09:00', '10:00', '15:00', '16:00', '17:00', '18:00'],
      5: ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00'],
      6: ['09:00', '10:00', '11:00'],
      0: []
    }
  });

  const [loginRole, setLoginRole] = useState('client');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  const [coachTab, setCoachTab] = useState('agenda');
  const [clientTab, setClientTab] = useState('workout');
  const [selectedDate, setSelectedDate] = useState(getTodayStr(0));
  const [activeClientId, setActiveClientId] = useState('c1');
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [newClientForm, setNewClientForm] = useState({ name: '', password: '', goal: '', notes: '' });
  const [showNewApptModal, setShowNewApptModal] = useState(false);
  const [newApptForm, setNewApptForm] = useState({ clientId: '', date: getTodayStr(0), time: '10:00', workoutDay: '' });
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(null);
  const [newExForm, setNewExForm] = useState({ name: '', sets: '3', reps: '12', weight: 10, rest: '60s', note: '' });

  // Nuovi stati per Incolla Scheda e Aggiungi Giorno
  const [pasteModalWorkoutId, setPasteModalWorkoutId] = useState(null);
  const [pastedText, setPastedText] = useState('');
  const [replaceExistingOnPaste, setReplaceExistingOnPaste] = useState(true);
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [newDayName, setNewDayName] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    signInAnonymously(auth).catch(console.error);
    return onAuthStateChanged(auth, (u) => {
      if (u) setUserReady(true);
    });
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      const localClients = JSON.parse(localStorage.getItem('fc_clients') || 'null');
      const localAppts = JSON.parse(localStorage.getItem('fc_appts') || 'null');
      const localHist = JSON.parse(localStorage.getItem('fc_hist') || 'null');
      const localSettings = JSON.parse(localStorage.getItem('fc_settings') || 'null');

      if (!localClients) {
        localStorage.setItem('fc_clients', JSON.stringify(SEED_CLIENTS));
        localStorage.setItem('fc_appts', JSON.stringify(SEED_APPOINTMENTS));
        localStorage.setItem('fc_hist', JSON.stringify(SEED_HISTORY));
        setClients(SEED_CLIENTS);
        setAppointments(SEED_APPOINTMENTS);
        setHistory(SEED_HISTORY);
      } else {
        setClients(localClients);
        setAppointments(localAppts || []);
        setHistory(localHist || []);
      }
      if (localSettings) setCoachSettings(localSettings);
      return;
    }

    if (!userReady || !db) return;

    const unsubClients = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'clients'), async (snap) => {
      if (snap.empty) {
        for (const c of SEED_CLIENTS) {
          await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', c.id), c);
        }
      } else {
        setClients(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubAppts = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'appointments'), async (snap) => {
      if (snap.empty) {
        for (const a of SEED_APPOINTMENTS) {
          await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', a.id), a);
        }
      } else {
        setAppointments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubHist = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'history'), async (snap) => {
      if (snap.empty) {
        for (const h of SEED_HISTORY) {
          await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'history', h.id), h);
        }
      } else {
        setHistory(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    });

    const unsubSettings = onSnapshot(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), async (snap) => {
      if (snap.exists()) {
        setCoachSettings(snap.data());
      } else {
        await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), coachSettings);
      }
    });

    return () => {
      unsubClients();
      unsubAppts();
      unsubHist();
      unsubSettings();
    };
  }, [userReady]);

  useEffect(() => {
    if (clients.length > 0 && !selectedClientId) {
      setSelectedClientId(clients[0].id);
    }
    if (clients.length > 0 && !clients.find((c) => c.id === activeClientId)) {
      setActiveClientId(clients[0].id);
    }
  }, [clients]);

  const saveClientData = async (updatedClient) => {
    if (!isFirebaseConfigured) {
      const next = clients.map((c) => (c.id === updatedClient.id ? updatedClient : c));
      setClients(next);
      localStorage.setItem('fc_clients', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', updatedClient.id), updatedClient);
    }
  };

  const handleDeleteClient = async (client) => {
    if (clients.length <= 1) {
      showToast('Crea prima almeno un’altra atleta per non svuotare la lista.');
      return;
    }
    if (!window.confirm(`Vuoi eliminare definitivamente ${client.name} e la sua scheda?`)) return;
    if (!isFirebaseConfigured) {
      const next = clients.filter((c) => c.id !== client.id);
      setClients(next);
      localStorage.setItem('fc_clients', JSON.stringify(next));
    } else {
      await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', client.id));
    }
    showToast(`${client.name} eliminata.`);
  };

  const addAppointment = async (appt) => {
    const id = 'a_' + Date.now();
    const newObj = { id, ...appt };
    if (!isFirebaseConfigured) {
      const next = [...appointments, newObj];
      setAppointments(next);
      localStorage.setItem('fc_appts', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', id), newObj);
    }
  };

  const updateAppointmentStatus = async (id, status) => {
    if (!isFirebaseConfigured) {
      const next = appointments.map((a) => (a.id === id ? { ...a, status } : a));
      setAppointments(next);
      localStorage.setItem('fc_appts', JSON.stringify(next));
    } else {
      await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', id), { status });
    }
  };

  const deleteAppointment = async (id) => {
    if (!isFirebaseConfigured) {
      const next = appointments.filter((a) => a.id !== id);
      setAppointments(next);
      localStorage.setItem('fc_appts', JSON.stringify(next));
    } else {
      await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', id));
    }
  };

  const logHistoryEntry = async (entry) => {
    const id = 'h_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const newObj = { id, ...entry };
    if (!isFirebaseConfigured) {
      const next = [...history, newObj];
      setHistory(next);
      localStorage.setItem('fc_hist', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'history', id), newObj);
    }
  };

  const saveSettings = async (nextSettings) => {
    setCoachSettings(nextSettings);
    if (!isFirebaseConfigured) {
      localStorage.setItem('fc_settings', JSON.stringify(nextSettings));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), nextSettings);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError('');
    if (loginRole === 'coach') {
      if (passwordInput === coachSettings.coachPassword) {
        const s = { role: 'coach' };
        setSession(s);
        localStorage.setItem('fitcoach_session', JSON.stringify(s));
        setPasswordInput('');
      } else {
        setLoginError('Password Coach non corretta.');
      }
    } else {
      const client = clients.find((c) => c.id === selectedClientId);
      if (!client) {
        setLoginError('Seleziona il tuo profilo.');
        return;
      }
      if (passwordInput.trim().toLowerCase() === client.password.trim().toLowerCase()) {
        const s = { role: 'client', clientId: client.id };
        setSession(s);
        localStorage.setItem('fitcoach_session', JSON.stringify(s));
        setPasswordInput('');
      } else {
        setLoginError('Password errata. Chiedi al tuo Coach se l’hai dimenticata.');
      }
    }
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem('fitcoach_session');
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-5">
        <div className="max-w-md w-full mx-auto pt-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-rose-500 flex items-center justify-center shadow-lg shadow-rose-500/30">
              <Dumbbell className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Body Room Lab</h1>
              <p className="text-xs text-slate-400">Personal Training & Booking App</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => { setLoginRole('client'); setLoginError(''); }}
                className={`py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 ${
                  loginRole === 'client' ? 'bg-rose-500 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-4 h-4" /> Sono un'Atleta
              </button>
              <button
                type="button"
                onClick={() => { setLoginRole('coach'); setLoginError(''); }}
                className={`py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 ${
                  loginRole === 'coach' ? 'bg-rose-500 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" /> Area Coach
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {loginRole === 'client' && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Seleziona il tuo nome</label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-rose-500"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  {loginRole === 'coach' ? 'Password Amministratore' : 'La tua Password Personale'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={loginRole === 'coach' ? 'Es. coach123' : 'Es. giulia123'}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              {loginError && <p className="text-rose-400 text-xs font-medium">{loginError}</p>}

              <button
                type="submit"
                className="w-full bg-rose-500 hover:bg-rose-600 active:scale-[0.99] text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-rose-500/25 transition"
              >
                Entra nell'App
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500 py-4">
          Aggiungi questa pagina alla schermata Home per usarla come App
        </p>
      </div>
    );
  }

  if (session.role === 'client') {
    const me = clients.find((c) => c.id === session.clientId) || clients[0];
    if (!me) return null;

    const myAppointments = appointments
      .filter((a) => a.clientId === me.id && a.status !== 'cancelled')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const myHistory = history.filter((h) => h.clientId === me.id);

    const prs = {};
    myHistory.forEach((h) => {
      if (!prs[h.exerciseName] || h.weight > prs[h.exerciseName]) {
        prs[h.exerciseName] = h.weight;
      }
    });

    const next7Days = Array.from({ length: 7 }, (_, i) => getTodayStr(i));
    const dayOfWeek = new Date(selectedDate + 'T12:00:00').getDay();
    const availableForDay = coachSettings.availableSlots?.[dayOfWeek] || [];
    const bookedOnSelectedDate = appointments
      .filter((a) => a.date === selectedDate && a.status !== 'cancelled')
      .map((a) => a.time);

    const handleBookSlot = async (time) => {
      const alreadyBookedByMe = myAppointments.find((a) => a.date === selectedDate && a.time === time);
      if (alreadyBookedByMe) return;
      await addAppointment({
        clientId: me.id,
        clientName: me.name,
        date: selectedDate,
        time,
        status: 'scheduled',
        workoutDay: me.workouts?.[0]?.dayName || 'Seduta Personalizzata'
      });
      showToast(`Prenotato per ${formatDateIt(selectedDate)} alle ${time}!`);
    };

    const handleCompleteSelfWorkout = async (workout) => {
      const today = getTodayStr(0);
      for (const ex of workout.exercises) {
        await logHistoryEntry({
          clientId: me.id,
          exerciseName: ex.name,
          weight: Number(ex.weight),
          reps: ex.reps,
          date: today
        });
      }
      showToast('Allenamento registrato nei tuoi progressi!');
    };

    return (
      <div className="min-h-screen bg-slate-50 pb-24">
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        )}

        <header className="bg-slate-950 text-white px-5 pt-6 pb-5 rounded-b-3xl shadow-lg">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <div>
              <p className="text-xs text-rose-400 font-semibold uppercase tracking-wider">Body Room Lab</p>
              <h1 className="text-xl font-bold">Ciao, {me.name.split(' ')[0]}!</h1>
              <p className="text-xs text-slate-400 mt-0.5">{me.goal}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2.5 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
              title="Esci"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 pt-5 space-y-5">
          {clientTab === 'workout' && (
            <div className="space-y-4">
              {me.notes && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs text-rose-900">
                  <span className="font-bold">Nota del Coach:</span> {me.notes}
                </div>
              )}

              {(me.workouts || []).map((w) => (
                <div key={w.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
                    <h2 className="font-bold text-sm">{w.dayName}</h2>
                    <button
                      onClick={() => handleCompleteSelfWorkout(w)}
                      className="text-xs bg-rose-500 hover:bg-rose-600 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ho Finito
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {w.exercises.map((ex) => (
                      <div key={ex.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900 text-sm">{ex.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {ex.sets} serie × {ex.reps} rip • Rec. {ex.rest}
                          </p>
                          {ex.note && <p className="text-[11px] text-rose-600 mt-1">{ex.note}</p>}
                        </div>
                        <div className="text-right shrink-0 bg-slate-100 px-3 py-2 rounded-xl">
                          <span className="text-base font-extrabold text-slate-900">{ex.weight}</span>
                          <span className="text-xs text-slate-500 ml-0.5">kg</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {clientTab === 'book' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-rose-500" /> I tuoi prossimi appuntamenti
                </h2>
                {myAppointments.length === 0 ? (
                  <p className="text-xs text-slate-500">Nessun appuntamento in programma. Prenota qui sotto!</p>
                ) : (
                  <div className="space-y-2">
                    {myAppointments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {getDayNameIt(a.date)} {formatDateIt(a.date)} — {a.time}
                          </p>
                          <p className="text-xs text-slate-500">{a.workoutDay}</p>
                        </div>
                        <button
                          onClick={() => {
                            deleteAppointment(a.id);
                            showToast('Prenotazione annullata.');
                          }}
                          className="text-xs text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg font-medium"
                        >
                          Disdici
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">1. Scegli il giorno</h3>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {next7Days.map((d) => {
                    const active = d === selectedDate;
                    return (
                      <button
                        key={d}
                        onClick={() => setSelectedDate(d)}
                        className={`shrink-0 px-3.5 py-2.5 rounded-2xl border text-center transition ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 shadow'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="text-[11px] opacity-75">{getDayNameIt(d).slice(0, 3)}</div>
                        <div className="text-sm font-bold">{d.slice(8, 10)}/{d.slice(5, 7)}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">2. Scegli l'orario libero</h3>
                {availableForDay.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                    Nessun orario disponibile in questa giornata.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {availableForDay.map((slot) => {
                      const isMine = myAppointments.some((a) => a.date === selectedDate && a.time === slot);
                      const isOccupied = bookedOnSelectedDate.includes(slot);
                      return (
                        <button
                          key={slot}
                          disabled={isOccupied}
                          onClick={() => handleBookSlot(slot)}
                          className={`py-3 rounded-xl text-sm font-bold border transition ${
                            isMine
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                              : isOccupied
                              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed line-through'
                              : 'bg-white border-slate-200 text-slate-900 hover:border-rose-500 hover:text-rose-600 shadow-sm'
                          }`}
                        >
                          {slot}
                          <span className="block text-[10px] font-normal">
                            {isMine ? 'Tuo' : isOccupied ? 'Occupato' : 'Libero'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {clientTab === 'progress' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" /> I tuoi Record Personali (PR)
                </h2>
                {Object.keys(prs).length === 0 ? (
                  <p className="text-xs text-slate-500">Completa il tuo primo allenamento per vedere i record!</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {Object.entries(prs).map(([name, weight]) => (
                      <div key={name} className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                        <p className="text-xs font-medium text-slate-600 line-clamp-1">{name}</p>
                        <p className="text-lg font-extrabold text-slate-900 mt-0.5">{weight} kg</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <h2 className="font-bold text-sm text-slate-900 mb-3">Storico Ultime Sedute</h2>
                <div className="space-y-2">
                  {[...myHistory]
                    .sort((a, b) => b.date.localeCompare(a.date))
                    .slice(0, 15)
                    .map((h) => (
                      <div key={h.id} className="flex items-center justify-between text-xs py-2 border-b border-slate-100 last:border-0">
                        <div>
                          <p className="font-semibold text-slate-800">{h.exerciseName}</p>
                          <p className="text-slate-400">{formatDateIt(h.date)} • {h.reps} rip</p>
                        </div>
                        <span className="font-bold bg-rose-50 text-rose-600 px-2.5 py-1 rounded-lg">
                          {h.weight} kg
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </main>

        <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-6 py-2.5 flex justify-around items-center z-40">
          <button
            onClick={() => setClientTab('workout')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'workout' ? 'text-rose-600' : 'text-slate-400'
            }`}
          >
            <Dumbbell className="w-5 h-5" />
            Scheda
          </button>
          <button
            onClick={() => setClientTab('book')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'book' ? 'text-rose-600' : 'text-slate-400'
            }`}
          >
            <CalendarIcon className="w-5 h-5" />
            Prenota
          </button>
          <button
            onClick={() => setClientTab('progress')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'progress' ? 'text-rose-600' : 'text-slate-400'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            Progressi
          </button>
        </nav>
      </div>
    );
  }

  const activeClient = clients.find((c) => c.id === activeClientId) || clients[0];
  const dayAppointments = appointments
    .filter((a) => a.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const handleUpdateWeight = async (workoutId, exerciseId, delta) => {
    if (!activeClient) return;
    const updatedWorkouts = activeClient.workouts.map((w) => {
      if (w.id !== workoutId) return w;
      return {
        ...w,
        exercises: w.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const nextW = Math.max(0, Number(ex.weight) + delta);
          return { ...ex, weight: nextW };
        })
      };
    });
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
  };

  const handleDeleteExercise = async (workoutId, exerciseId) => {
    if (!activeClient) return;
    const updatedWorkouts = activeClient.workouts.map((w) => {
      if (w.id !== workoutId) return w;
      return {
        ...w,
        exercises: w.exercises.filter((ex) => ex.id !== exerciseId)
      };
    });
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
    showToast('Esercizio rimosso.');
  };

  const handleDeleteWorkoutDay = async (workoutId) => {
    if (!activeClient) return;
    if ((activeClient.workouts || []).length <= 1) {
      showToast('Deve rimanere almeno un giorno di scheda.');
      return;
    }
    const updatedWorkouts = activeClient.workouts.filter((w) => w.id !== workoutId);
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
    showToast('Giorno rimosso.');
  };

  const handleAddWorkoutDay = async (e) => {
    e.preventDefault();
    if (!activeClient || !newDayName.trim()) return;
    const nextDay = {
      id: 'w_' + Date.now(),
      dayName: newDayName.trim(),
      exercises: []
    };
    await saveClientData({
      ...activeClient,
      workouts: [...(activeClient.workouts || []), nextDay]
    });
    setNewDayName('');
    setShowAddDayModal(false);
    showToast('Nuovo giorno aggiunto!');
  };

  const handlePasteWorkoutSubmit = async (e) => {
    e.preventDefault();
    if (!activeClient || !pastedText.trim()) return;

    const lines = pastedText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    // Rileva se nel testo ci sono più giorni (es. "Giorno A...", "Allenamento B...", "Day 1...")
    const dayHeaderRegex = /^(?:giorno|allenamento|seduta|scheda|day)\s+[a-z0-9]+/i;
    const hasMultipleDays = lines.filter((l) => dayHeaderRegex.test(l)).length >= 2;

    if (hasMultipleDays) {
      const parsedDays = [];
      let currentDay = null;
      lines.forEach((line, idx) => {
        if (dayHeaderRegex.test(line)) {
          if (currentDay) parsedDays.push(currentDay);
          currentDay = {
            id: `w_${Date.now()}_${idx}`,
            dayName: line.replace(/[:]+$/, ''),
            exercises: []
          };
        } else if (currentDay) {
          currentDay.exercises.push(parseExerciseLine(line, idx));
        }
      });
      if (currentDay) parsedDays.push(currentDay);

      const finalWorkouts = replaceExistingOnPaste
        ? parsedDays
        : [...(activeClient.workouts || []), ...parsedDays];

      await saveClientData({ ...activeClient, workouts: finalWorkouts });
      showToast(`Importati ${parsedDays.length} giorni di scheda!`);
    } else {
      // Importa nel giorno selezionato ignorando un'eventuale prima riga di intestazione giorno
      const exerciseLines = lines.filter((l, idx) => !(idx === 0 && dayHeaderRegex.test(l)));
      const newExercises = exerciseLines.map((line, idx) => parseExerciseLine(line, idx));

      const updatedWorkouts = (activeClient.workouts || []).map((w) => {
        if (w.id !== pasteModalWorkoutId) return w;
        return {
          ...w,
          exercises: replaceExistingOnPaste ? newExercises : [...w.exercises, ...newExercises]
        };
      });

      await saveClientData({ ...activeClient, workouts: updatedWorkouts });
      showToast(`Importati ${newExercises.length} esercizi!`);
    }

    setPastedText('');
    setPasteModalWorkoutId(null);
  };

  const handleSaveWorkoutSession = async (workout) => {
    if (!activeClient) return;
    const today = getTodayStr(0);
    for (const ex of workout.exercises) {
      await logHistoryEntry({
        clientId: activeClient.id,
        exerciseName: ex.name,
        weight: Number(ex.weight),
        reps: ex.reps,
        date: today
      });
    }
    showToast(`Carichi salvati nello storico di ${activeClient.name}!`);
  };

  const handleCreateClient = async (e) => {
    e.preventDefault();
    if (!newClientForm.name || !newClientForm.password) return;
    const id = 'c_' + Date.now();
    const created = {
      id,
      name: newClientForm.name.trim(),
      password: newClientForm.password.trim(),
      goal: newClientForm.goal.trim() || 'Tonificazione & Forza',
      notes: newClientForm.notes.trim(),
      workouts: [
        {
          id: 'w_' + Date.now(),
          dayName: 'Giorno A — Scheda Base',
          exercises: [
            { id: 'e_' + Date.now(), name: 'Squat Bilanciere', sets: '4', reps: '10', weight: 30, rest: '90s', note: '' }
          ]
        }
      ]
    };
    if (!isFirebaseConfigured) {
      const next = [...clients, created];
      setClients(next);
      localStorage.setItem('fc_clients', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', id), created);
    }
    setActiveClientId(id);
    setNewClientForm({ name: '', password: '', goal: '', notes: '' });
    setShowNewClientModal(false);
    showToast('Nuova atleta aggiunta!');
  };

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === newApptForm.clientId) || clients[0];
    if (!client) return;
    await addAppointment({
      clientId: client.id,
      clientName: client.name,
      date: newApptForm.date,
      time: newApptForm.time,
      status: 'scheduled',
      workoutDay: newApptForm.workoutDay || client.workouts?.[0]?.dayName || 'Allenamento'
    });
    setShowNewApptModal(false);
    showToast('Appuntamento aggiunto!');
  };

  const handleAddExercise = async (e) => {
    e.preventDefault();
    if (!activeClient || !showAddExerciseModal || !newExForm.name) return;
    const updatedWorkouts = activeClient.workouts.map((w) => {
      if (w.id !== showAddExerciseModal) return w;
      return {
        ...w,
        exercises: [
          ...w.exercises,
          { id: 'ex_' + Date.now(), ...newExForm, weight: Number(newExForm.weight) }
        ]
      };
    });
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
    setNewExForm({ name: '', sets: '3', reps: '12', weight: 10, rest: '60s', note: '' });
    setShowAddExerciseModal(null);
    showToast('Esercizio aggiunto alla scheda!');
  };

  const copyInvite = (client) => {
    const appUrl = window.location.origin;
    const text = `Ciao ${client.name.split(' ')[0]}! Ecco il link per accedere alla tua scheda e prenotare gli allenamenti:
${appUrl}

Il tuo nome: ${client.name}
La tua password: ${client.password}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(client.id);
    showToast('Invito WhatsApp copiato!');
    setTimeout(() => setCopiedId(null), 2500);
  };

  const toggleSlotForDay = (dayIdx, slot) => {
    const current = coachSettings.availableSlots?.[dayIdx] || [];
    const nextSlots = current.includes(slot)
      ? current.filter((s) => s !== slot)
      : [...current, slot].sort();
    saveSettings({
      ...coachSettings,
      availableSlots: {
        ...coachSettings.availableSlots,
        [dayIdx]: nextSlots
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      <header className="bg-slate-950 text-white px-5 pt-6 pb-5 rounded-b-3xl shadow-lg">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500 flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">Body Room Lab</h1>
              <p className="text-xs text-slate-400">Console Personal Trainer</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2.5 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
            title="Esci"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-5 space-y-5">
        {coachTab === 'agenda' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
              <button
                onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00');
                  d.setDate(d.getDate() - 1);
                  setSelectedDate(d.toISOString().split('T')[0]);
                }}
                className="p-2 rounded-xl hover:bg-slate-100"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-center">
                <p className="text-xs font-semibold text-rose-500 uppercase">{getDayNameIt(selectedDate)}</p>
                <p className="font-bold text-slate-900">{formatDateIt(selectedDate)}</p>
              </div>
              <button
                onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00');
                  d.setDate(d.getDate() + 1);
                  setSelectedDate(d.toISOString().split('T')[0]);
                }}
                className="p-2 rounded-xl hover:bg-slate-100"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-800 text-sm">
                Appuntamenti ({dayAppointments.length})
              </h2>
              <button
                onClick={() => {
                  setNewApptForm({
                    clientId: clients[0]?.id || '',
                    date: selectedDate,
                    time: '10:00',
                    workoutDay: clients[0]?.workouts?.[0]?.dayName || ''
                  });
                  setShowNewApptModal(true);
                }}
                className="bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Nuovo Appuntamento
              </button>
            </div>

            {dayAppointments.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-600">Nessun appuntamento in questa data</p>
                <p className="text-xs text-slate-400 mt-1">Le ragazze possono prenotarsi autonomamente negli orari liberi.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {dayAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className={`bg-white rounded-2xl border p-4 shadow-sm transition ${
                      appt.status === 'completed'
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : appt.status === 'cancelled'
                        ? 'border-slate-200 opacity-60'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="bg-slate-900 text-white font-bold text-sm px-3 py-2 rounded-xl">
                          {appt.time}
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900">{appt.clientName}</h3>
                          <p className="text-xs text-slate-500">{appt.workoutDay}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateAppointmentStatus(appt.id, 'completed')}
                          className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          title="Segna completato"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => deleteAppointment(appt.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Elimina"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
                      <button
                        onClick={() => {
                          setActiveClientId(appt.clientId);
                          setCoachTab('clients');
                        }}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                      >
                        <Dumbbell className="w-3.5 h-3.5" /> Apri Scheda & Aggiorna Carichi →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {coachTab === 'clients' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {clients.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveClientId(c.id)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition ${
                    activeClient?.id === c.id
                      ? 'bg-slate-900 text-white shadow'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {c.name}
                </button>
              ))}
              <button
                onClick={() => setShowNewClientModal(true)}
                className="shrink-0 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200 flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Nuova
              </button>
            </div>

            {activeClient && (
              <>
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900 text-base">{activeClient.name}</h2>
                    <p className="text-xs text-slate-500">{activeClient.goal}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Password App: <strong className="text-slate-700">{activeClient.password}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyInvite(activeClient)}
                      className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5"
                    >
                      {copiedId === activeClient.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      Copia Invito WhatsApp
                    </button>
                    <button
                      onClick={() => handleDeleteClient(activeClient)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200"
                      title="Elimina Atleta"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {(activeClient.workouts || []).map((w) => (
                  <div key={w.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-sm">{w.dayName}</h3>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setPasteModalWorkoutId(w.id);
                            setPastedText('');
                          }}
                          className="text-xs bg-rose-500 hover:bg-rose-600 text-white px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" /> Incolla Testo
                        </button>
                        <button
                          onClick={() => setShowAddExerciseModal(w.id)}
                          className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Esercizio
                        </button>
                        {(activeClient.workouts || []).length > 1 && (
                          <button
                            onClick={() => handleDeleteWorkoutDay(w.id)}
                            className="p-1 text-slate-400 hover:text-rose-400"
                            title="Elimina Giorno"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {w.exercises.map((ex) => (
                        <div key={ex.id} className="p-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-sm text-slate-900">{ex.name}</p>
                              <p className="text-xs text-slate-500">
                                {ex.sets} × {ex.reps} • Rec. {ex.rest}
                              </p>
                              {ex.note && <p className="text-[11px] text-rose-600 mt-0.5">{ex.note}</p>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-lg font-extrabold text-rose-600">{ex.weight} kg</span>
                              <button
                                onClick={() => handleDeleteExercise(w.id, ex.id)}
                                className="p-1.5 text-slate-300 hover:text-rose-600 rounded-lg"
                                title="Rimuovi esercizio"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] text-slate-400">Aggiorna carico:</span>
                            <div className="flex items-center gap-1.5">
                              {[-2.5, -1, +1, +2.5].map((delta) => (
                                <button
                                  key={delta}
                                  onClick={() => handleUpdateWeight(w.id, ex.id, delta)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                                    delta > 0
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 active:bg-emerald-100'
                                      : 'bg-slate-100 border-slate-200 text-slate-700 active:bg-slate-200'
                                  }`}
                                >
                                  {delta > 0 ? `+${delta}` : delta}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-slate-50 border-t border-slate-100">
                      <button
                        onClick={() => handleSaveWorkoutSession(w)}
                        className="w-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold py-3 rounded-xl shadow-sm transition"
                      >
                        Salva Sessione & Aggiorna Storico Progressi
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => setShowAddDayModal(true)}
                  className="w-full py-3 rounded-2xl border-2 border-dashed border-slate-300 text-slate-600 hover:border-rose-400 hover:text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" /> Aggiungi Giorno di Scheda (es. Giorno B / C)
                </button>
              </>
            )}
          </div>
        )}

        {coachTab === 'settings' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h2 className="font-bold text-sm text-slate-900 mb-1">Orari Prenotabili dalle Atlete</h2>
              <p className="text-xs text-slate-500 mb-4">
                Tocca gli orari in cui vuoi permettere alle ragazze di prenotarsi dal loro telefono.
              </p>

              <div className="space-y-4">
                {[
                  { idx: 1, label: 'Lunedì' },
                  { idx: 2, label: 'Martedì' },
                  { idx: 3, label: 'Mercoledì' },
                  { idx: 4, label: 'Giovedì' },
                  { idx: 5, label: 'Venerdì' },
                  { idx: 6, label: 'Sabato' }
                ].map((day) => {
                  const activeSlots = coachSettings.availableSlots?.[day.idx] || [];
                  return (
                    <div key={day.idx} className="border-b border-slate-100 pb-3 last:border-0">
                      <p className="text-xs font-bold text-slate-700 mb-2">{day.label}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {DEFAULT_SLOTS.map((slot) => {
                          const enabled = activeSlots.includes(slot);
                          return (
                            <button
                              key={slot}
                              onClick={() => toggleSlotForDay(day.idx, slot)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                enabled
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <h2 className="font-bold text-sm text-slate-900 mb-2">Password Area Coach</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={coachSettings.coachPassword}
                  onChange={(e) => saveSettings({ ...coachSettings, coachPassword: e.target.value })}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
                <button
                  onClick={() => showToast('Password aggiornata!')}
                  className="bg-slate-900 text-white text-xs font-semibold px-4 rounded-xl"
                >
                  Salva
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-6 py-2.5 flex justify-around items-center z-40">
        <button
          onClick={() => setCoachTab('agenda')}
          className={`flex flex-col items-center gap-1 text-xs font-semibold ${
            coachTab === 'agenda' ? 'text-rose-600' : 'text-slate-400'
          }`}
        >
          <CalendarIcon className="w-5 h-5" />
          Agenda
        </button>
        <button
          onClick={() => setCoachTab('clients')}
          className={`flex flex-col items-center gap-1 text-xs font-semibold ${
            coachTab === 'clients' ? 'text-rose-600' : 'text-slate-400'
          }`}
        >
          <Users className="w-5 h-5" />
          Atlete & Schede
        </button>
        <button
          onClick={() => setCoachTab('settings')}
          className={`flex flex-col items-center gap-1 text-xs font-semibold ${
            coachTab === 'settings' ? 'text-rose-600' : 'text-slate-400'
          }`}
        >
          <Settings className="w-5 h-5" />
          Orari & Setup
        </button>
      </nav>

      {pasteModalWorkoutId && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handlePasteWorkoutSubmit} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <div>
              <h3 className="font-bold text-lg text-slate-900">Incolla Scheda da Testo</h3>
              <p className="text-xs text-slate-500 mt-1">
                Incolla gli esercizi (uno per riga) da WhatsApp, Note o Word. Se incolli più giorni insieme (es. "Giorno A..." e "Giorno B..."), li crea tutti in automatico!
              </p>
            </div>

            <textarea
              required
              rows={8}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={`Esempio:\nHip Thrust Bilanciere 4x10 60kg rec 90s - pausa 2s\nSquat 4x8 50kg rec 90s\nLeg Curl 3x12 30kg rec 60s`}
              className="w-full border border-slate-200 rounded-2xl p-3.5 text-xs font-mono focus:outline-none focus:border-rose-500"
            />

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceExistingOnPaste}
                onChange={(e) => setReplaceExistingOnPaste(e.target.checked)}
                className="rounded text-rose-500"
              />
              Sostituisci gli esercizi attuali (deseleziona per aggiungerli in coda)
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPasteModalWorkoutId(null)}
                className="px-4 py-2 text-sm text-slate-500"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold px-5 py-2 rounded-xl"
              >
                Importa Scheda
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddDayModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddWorkoutDay} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">Nuovo Giorno di Scheda</h3>
            <input
              required
              placeholder="Nome giorno (es. Giorno B — Upper & Core)"
              value={newDayName}
              onChange={(e) => setNewDayName(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddDayModal(false)} className="px-4 py-2 text-sm text-slate-500">
                Annulla
              </button>
              <button type="submit" className="bg-rose-500 text-white text-sm font-semibold px-5 py-2 rounded-xl">
                Aggiungi Giorno
              </button>
            </div>
          </form>
        </div>
      )}

      {showNewClientModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateClient} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">Aggiungi Nuova Atleta</h3>
            <input
              required
              placeholder="Nome e Cognome (es. Chiara Verdi)"
              value={newClientForm.name}
              onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <input
              required
              placeholder="Password personale (es. chiara123)"
              value={newClientForm.password}
              onChange={(e) => setNewClientForm({ ...newClientForm, password: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Obiettivo (es. Glutei & Tonificazione)"
              value={newClientForm.goal}
              onChange={(e) => setNewClientForm({ ...newClientForm, goal: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewClientModal(false)}
                className="px-4 py-2 text-sm text-slate-500"
              >
                Annulla
              </button>
              <button type="submit" className="bg-rose-500 text-white text-sm font-semibold px-5 py-2 rounded-xl">
                Crea Profilo
              </button>
            </div>
          </form>
        </div>
      )}

      {showNewApptModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateAppointment} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-lg text-slate-900">Nuovo Appuntamento</h3>
            <select
              value={newApptForm.clientId}
              onChange={(e) => setNewApptForm({ ...newApptForm, clientId: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={newApptForm.date}
                onChange={(e) => setNewApptForm({ ...newApptForm, date: e.target.value })}
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="time"
                value={newApptForm.time}
                onChange={(e) => setNewApptForm({ ...newApptForm, time: e.target.value })}
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewApptModal(false)} className="px-4 py-2 text-sm text-slate-500">
                Annulla
              </button>
              <button type="submit" className="bg-rose-500 text-white text-sm font-semibold px-5 py-2 rounded-xl">
                Prenota
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddExerciseModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddExercise} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3">
            <h3 className="font-bold text-lg text-slate-900">Nuovo Esercizio</h3>
            <input
              required
              placeholder="Nome esercizio (es. Hip Thrust)"
              value={newExForm.name}
              onChange={(e) => setNewExForm({ ...newExForm, name: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                placeholder="Serie (4)"
                value={newExForm.sets}
                onChange={(e) => setNewExForm({ ...newExForm, sets: e.target.value })}
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
              <input
                placeholder="Rip (10-12)"
                value={newExForm.reps}
                onChange={(e) => setNewExForm({ ...newExForm, reps: e.target.value })}
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.5"
                placeholder="Kg"
                value={newExForm.weight}
                onChange={(e) => setNewExForm({ ...newExForm, weight: e.target.value })}
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <input
              placeholder="Note tecniche (opzionale)"
              value={newExForm.note}
              onChange={(e) => setNewExForm({ ...newExForm, note: e.target.value })}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddExerciseModal(null)} className="px-4 py-2 text-sm text-slate-500">
                Annulla
              </button>
              <button type="submit" className="bg-rose-500 text-white text-sm font-semibold px-5 py-2 rounded-xl">
                Aggiungi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
