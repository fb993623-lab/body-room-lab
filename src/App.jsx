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
  ShieldCheck,
  ClipboardPaste,
  Archive,
  History,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Video,
  Camera,
  Wallet,
  Play,
  Ruler,
  Sparkles,
  Download,
  Share,
  Activity,
  BarChart3,
  Eye,
  LogIn,
  StickyNote,
  CalendarOff,
  Scale,
  Gift,
  Cake,
  Megaphone,
  Columns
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

const GYM_BG_STYLE = {
  backgroundColor: '#09090b',
  backgroundImage:
    'radial-gradient(circle at 85% 0%, rgba(245, 158, 11, 0.14), transparent 42%), radial-gradient(circle at 10% 95%, rgba(217, 119, 6, 0.10), transparent 45%), linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px)',
  backgroundSize: '100% 100%, 100% 100%, 28px 28px, 28px 28px'
};

const getTodayStr = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
};

const addOneMonthStr = (dateStr) => {
  const base = dateStr ? new Date(dateStr + 'T12:00:00') : new Date();
  base.setMonth(base.getMonth() + 1);
  return base.toISOString().split('T')[0];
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

const getHoursUntilAppointment = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return 999;
  const target = new Date(`${dateStr}T${timeStr}:00`);
  return (target.getTime() - Date.now()) / (1000 * 60 * 60);
};

const getClientReferralCode = (client) => {
  if (!client || !client.name) return 'STUDIO-BRL';
  const cleanFirst = client.name
    .trim()
    .split(/\s+/)[0]
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return `${cleanFirst || 'ATLETA'}-BRL`;
};

const getUpcomingBirthdayInfo = (birthDateStr) => {
  if (!birthDateStr || !birthDateStr.includes('-')) return null;
  const parts = birthDateStr.split('-');
  if (parts.length < 3) return null;
  const birthYear = Number(parts[0]);
  const bMonth = Number(parts[1]);
  const bDay = Number(parts[2]);
  if (!bMonth || !bDay) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let nextBday = new Date(today.getFullYear(), bMonth - 1, bDay);
  nextBday.setHours(0, 0, 0, 0);

  if (nextBday < today) {
    nextBday = new Date(today.getFullYear() + 1, bMonth - 1, bDay);
    nextBday.setHours(0, 0, 0, 0);
  }

  const diffDays = Math.round((nextBday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const turningAge = birthYear > 1920 ? nextBday.getFullYear() - birthYear : null;

  return {
    daysLeft: diffDays,
    isToday: diffDays === 0,
    turningAge,
    formattedDayMonth: `${String(bDay).padStart(2, '0')}/${String(bMonth).padStart(2, '0')}`
  };
};

const expandDateRange = (startStr, endStr) => {
  if (!startStr) return [];
  const end = endStr && endStr >= startStr ? endStr : startStr;
  const result = [];
  const cur = new Date(startStr + 'T12:00:00');
  const last = new Date(end + 'T12:00:00');
  let safety = 0;
  while (cur <= last && safety < 180) {
    result.push(cur.toISOString().split('T')[0]);
    cur.setDate(cur.getDate() + 1);
    safety++;
  }
  return result;
};

const calculateBarbellPlates = (targetTotalKg, barWeightKg) => {
  const total = Math.max(0, Number(targetTotalKg) || 0);
  const bar = Math.max(0, Number(barWeightKg) || 0);
  if (total <= bar) {
    return { perSideKg: 0, plates: [], remainderKg: 0, actualTotalKg: bar };
  }
  const availablePlates = [25, 20, 15, 10, 5, 2.5, 1.25];
  const perSideTarget = (total - bar) / 2;
  let remaining = Math.round(perSideTarget * 100) / 100;
  const plates = [];

  for (const plate of availablePlates) {
    while (remaining + 0.001 >= plate) {
      plates.push(plate);
      remaining = Math.round((remaining - plate) * 100) / 100;
    }
  }

  const loadedPerSide = plates.reduce((acc, p) => acc + p, 0);
  const actualTotalKg = Math.round((bar + loadedPerSide * 2) * 100) / 100;
  const remainderKg = Math.round((total - actualTotalKg) * 100) / 100;

  return {
    perSideKg: Math.round(perSideTarget * 100) / 100,
    plates,
    remainderKg,
    actualTotalKg
  };
};

const getPlateBadgeStyle = (kg) => {
  if (kg === 25) return 'bg-rose-600 text-white border-rose-400 h-16';
  if (kg === 20) return 'bg-blue-600 text-white border-blue-400 h-15';
  if (kg === 15) return 'bg-amber-400 text-zinc-950 border-amber-200 h-14';
  if (kg === 10) return 'bg-emerald-600 text-white border-emerald-400 h-12';
  if (kg === 5) return 'bg-zinc-100 text-zinc-950 border-white h-10';
  if (kg === 2.5) return 'bg-zinc-700 text-white border-zinc-500 h-9';
  return 'bg-zinc-800 text-amber-300 border-zinc-600 h-8';
};

const DEFAULT_SLOTS = [];
for (let h = 8; h <= 20; h++) {
  for (let m = 0; m < 60; m += 15) {
    DEFAULT_SLOTS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
}
DEFAULT_SLOTS.push('21:00');

const timeToMinutes = (timeStr) => {
  if (!timeStr || !timeStr.includes(':')) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const getSlotAvailability = (slotStr, bookedTimes, maxCapacity = 2, lessonDurationMin = 60) => {
  const candidateStart = timeToMinutes(slotStr);
  const candidateEnd = candidateStart + lessonDurationMin;

  let sameTimeCount = 0;
  let hasStaggeredOverlap = false;

  bookedTimes.forEach((bTime) => {
    if (bTime === slotStr) {
      sameTimeCount += 1;
    } else {
      const bookedStart = timeToMinutes(bTime);
      const bookedEnd = bookedStart + lessonDurationMin;
      if (candidateStart < bookedEnd && candidateEnd > bookedStart) {
        hasStaggeredOverlap = true;
      }
    }
  });

  if (hasStaggeredOverlap) {
    return { blocked: true, remaining: 0, bookedCount: sameTimeCount };
  }

  const remaining = Math.max(0, maxCapacity - sameTimeCount);
  return {
    blocked: remaining <= 0,
    remaining,
    bookedCount: sameTimeCount
  };
};

const getSetsCount = (setsVal) => {
  const n = parseInt(String(setsVal || '').replace(/\D/g, ''), 10);
  if (isNaN(n) || n < 4) return 4;
  return Math.min(n, 10);
};

const normalizeSetReps = (ex) => {
  const count = getSetsCount(ex.sets);
  const existing = Array.isArray(ex.setReps) ? ex.setReps : [];
  return Array.from({ length: count }, (_, i) => (existing[i] !== undefined ? existing[i] : ''));
};

// Compressione ottimizzata (400px, qualità 0.54) per consentire molti check foto nel tempo
const compressImageFile = (file, maxWidth = 400, quality = 0.54) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const SEED_CLIENTS = [
  {
    id: 'c1',
    name: 'Giulia Bianchi',
    password: 'giulia123',
    goal: 'Ipertrofia Glutei & Tonificazione',
    notes: 'Focus su connessione mente-muscolo nello squat',
    coachPrivateNote: 'Controllare retroversione bacino in chiusura Hip Thrust.',
    birthDate: '',
    referralsCount: 0,
    referralBonusSessions: 0,
    billing: {
      lessonsCount: 8,
      lessonsUsed: 0,
      amount: 160,
      dueDate: getTodayStr(15),
      paid: false
    },
    checkIns: [],
    archivedWorkouts: [],
    workouts: [
      {
        id: 'w1',
        dayName: 'Giorno A — Glutei & Femorali',
        exercises: [
          { id: 'e1', name: 'Hip Thrust Bilanciere', sets: '4', reps: '10-12', weight: 75, rest: '90s', note: 'Pausa 2s in alto', setReps: ['', '', '', ''] },
          { id: 'e2', name: 'Romanian Deadlift (RDL)', sets: '4', reps: '10', weight: 52.5, rest: '90s', note: 'Schiena neutra', setReps: ['', '', '', ''] }
        ]
      }
    ]
  }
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

  const setsStr = setsRepsMatch ? setsRepsMatch[1] : '4';
  const count = getSetsCount(setsStr);

  return {
    id: `ex_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    name: segments[0] || line,
    sets: setsStr,
    reps: setsRepsMatch ? setsRepsMatch[2] : '12',
    weight: weightMatch ? parseFloat(weightMatch[1].replace(',', '.')) : 0,
    rest: restMatch ? restMatch[1].replace(/\s+/g, '') : '60s',
    note: segments.slice(1).join(' - '),
    setReps: Array(count).fill('')
  };
};

function BRLMonogramLogo({ className = "w-16 h-16" }) {
  return (
    <svg 
      viewBox="0 0 100 100" 
      className={`${className} text-amber-400`}
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="M 12 50 L 17 50" strokeWidth="2" stroke="currentColor" opacity="0.6"/>
      <rect x="17" y="42" width="2" height="16" rx="0.5" fill="currentColor" opacity="0.8"/>
      <rect x="21" y="38" width="2" height="24" rx="0.5" fill="currentColor"/>
      <path d="M 23 50 L 32 50" strokeWidth="3" stroke="currentColor"/>
      <path d="M 33 26 L 53 26" strokeWidth="4" />
      <path d="M 33 26 L 33 74" strokeWidth="4" />
      <path d="M 33 74 L 54 74" strokeWidth="4" />
      <path d="M 33 46 L 50 46 C 58 46, 58 26, 50 26" strokeWidth="4" />
      <path d="M 46 46 L 58 74" strokeWidth="4" />
      <path d="M 42 74 C 58 74, 66 74, 62 48" strokeWidth="3.5" opacity="0.9"/>
      <path d="M 50 48 L 57 48" strokeWidth="3" />
      <path d="M 68 50 L 77 50" strokeWidth="3" stroke="currentColor"/>
      <rect x="77" y="38" width="2" height="24" rx="0.5" fill="currentColor"/>
      <rect x="81" y="42" width="2" height="16" rx="0.5" fill="currentColor" opacity="0.8"/>
      <path d="M 83 50 L 88 50" strokeWidth="2" stroke="currentColor" opacity="0.6"/>
    </svg>
  );
}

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
  const [activityLogs, setActivityLogs] = useState([]);
  const [coachSettings, setCoachSettings] = useState({
    coachPassword: 'coach123',
    maxAthletesPerSlot: 2,
    videoLibrary: [],
    blockedDates: [],
    studioAnnouncement: '',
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
  const [nameInput, setNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  const [coachTab, setCoachTab] = useState('agenda');
  const [clientTab, setClientTab] = useState('workout');
  const [selectedDate, setSelectedDate] = useState(getTodayStr(0));
  const [calendarMonth, setCalendarMonth] = useState(() => getTodayStr(0).slice(0, 7));
  const [showMonthGrid, setShowMonthGrid] = useState(true);
  const [activeClientId, setActiveClientId] = useState('c1');
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null);

  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [newClientForm, setNewClientForm] = useState({ name: '', password: '', goal: '', notes: '', referredByClientId: '' });
  const [showNewApptModal, setShowNewApptModal] = useState(false);
  const [newApptForm, setNewApptForm] = useState({ clientId: '', date: getTodayStr(0), time: '10:00', workoutDay: '' });
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(null);
  const [newExForm, setNewExForm] = useState({ name: '', sets: '4', reps: '12', weight: 10, rest: '60s', note: '', videoUrl: '' });

  const [pasteModalWorkoutId, setPasteModalWorkoutId] = useState(null);
  const [pastedText, setPastedText] = useState('');
  const [replaceExistingOnPaste, setReplaceExistingOnPaste] = useState(true);
  const [archiveBeforePaste, setArchiveBeforePaste] = useState(true);
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [newDayName, setNewDayName] = useState('');

  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveTitle, setArchiveTitle] = useState('');
  const [expandedArchiveId, setExpandedArchiveId] = useState(null);
  const [showClientArchive, setShowClientArchive] = useState(false);
  const [showCoachHistoryModal, setShowCoachHistoryModal] = useState(false);
  const [selectedExerciseFilter, setSelectedExerciseFilter] = useState('ALL');

  const [showBillingModal, setShowBillingModal] = useState(false);
  const [billingForm, setBillingForm] = useState({
    lessonsCount: 8,
    lessonsUsed: 0,
    amount: 160,
    dueDate: getTodayStr(30),
    paid: false
  });

  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInForm, setCheckInForm] = useState({
    date: getTodayStr(0),
    weightKg: '',
    waistCm: '',
    hipsCm: '',
    thighCm: '',
    note: '',
    photoFront: '',
    photoSide: '',
    photoBack: ''
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [lightboxImg, setLightboxImg] = useState(null);

  // Confronto fotografico multiplo (3-4 check affiancati)
  const [photoCompareMode, setPhotoCompareMode] = useState(true);
  const [photoCompareAngle, setPhotoCompareAngle] = useState('photoFront');

  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [isAppInstalled, setIsAppInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  });
  const [isIosDevice] = useState(() => {
    if (typeof window === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  });
  const [showIosInstallGuide, setShowIosInstallGuide] = useState(false);

  const [videoForm, setVideoForm] = useState({ title: '', category: 'Glutei & Gambe', url: '' });
  const [videoSearch, setVideoSearch] = useState('');
  const [dashFilter, setDashFilter] = useState('ALL');

  // Stati per Promemoria Privato Coach & Compleanno Riservato
  const [privateNoteDraft, setPrivateNoteDraft] = useState('');
  const [birthDateDraft, setBirthDateDraft] = useState('');

  // Bacheca Comunicazioni a comparsa
  const [announcementDraft, setAnnouncementDraft] = useState('');

  // Stati per Gestione Ferie / Chiusure
  const [holidayForm, setHolidayForm] = useState({
    startDate: getTodayStr(0),
    endDate: getTodayStr(0),
    reason: 'Ferie / Chiusura Studio'
  });

  // Stati per Calcolatore Bilanciere
  const [barWeight, setBarWeight] = useState(20);
  const [baseLoadKg, setBaseLoadKg] = useState(80);
  const [selectedPct, setSelectedPct] = useState(100);

  // Mese selezionato per Riepilogo Wrapped Atleta
  const [wrappedMonth, setWrappedMonth] = useState(() => getTodayStr(0).slice(0, 7));

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const logActivity = async (clientId, clientName, type, details) => {
    const id = 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    const logObj = {
      id,
      clientId,
      clientName,
      type,
      details,
      date: dateStr,
      time: timeStr,
      timestamp: now.getTime()
    };

    if (!isFirebaseConfigured) {
      const next = [logObj, ...activityLogs].slice(0, 150);
      setActivityLogs(next);
      localStorage.setItem('fc_logs', JSON.stringify(next));
    } else if (db) {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'activity_logs', id), logObj);
    }
  };

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setInstallPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallAppClick = async () => {
    if (installPromptEvent) {
      installPromptEvent.prompt();
      const choice = await installPromptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setIsAppInstalled(true);
        setInstallPromptEvent(null);
      }
    } else if (isIosDevice) {
      setShowIosInstallGuide(!showIosInstallGuide);
    } else {
      showToast('Apri il menu del browser (⋮) e seleziona "Installa app".');
    }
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
      const localLogs = JSON.parse(localStorage.getItem('fc_logs') || 'null');

      if (!localClients) {
        localStorage.setItem('fc_clients', JSON.stringify(SEED_CLIENTS));
        setClients(SEED_CLIENTS);
      } else {
        setClients(localClients);
        setAppointments(localAppts || []);
        setHistory(localHist || []);
        setActivityLogs(localLogs || []);
      }
      if (localSettings) {
        setCoachSettings((prev) => ({ ...prev, ...localSettings }));
        setAnnouncementDraft(localSettings.studioAnnouncement || '');
      }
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

    const unsubAppts = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'appointments'), (snap) => {
      setAppointments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubHist = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'history'), (snap) => {
      setHistory(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubLogs = onSnapshot(collection(db, 'artifacts', APP_ID, 'public', 'data', 'activity_logs'), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setActivityLogs(list);
    });

    const unsubSettings = onSnapshot(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), async (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setCoachSettings((prev) => ({ ...prev, ...data }));
        setAnnouncementDraft(data.studioAnnouncement || '');
      } else {
        await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'settings', 'main'), coachSettings);
      }
    });

    return () => {
      unsubClients();
      unsubAppts();
      unsubHist();
      unsubLogs();
      unsubSettings();
    };
  }, [userReady]);

  useEffect(() => {
    if (clients.length > 0 && !clients.find((c) => c.id === activeClientId)) {
      setActiveClientId(clients[0].id);
    }
  }, [clients]);

  useEffect(() => {
    const found = clients.find((c) => c.id === activeClientId);
    setPrivateNoteDraft(found?.coachPrivateNote || '');
    setBirthDateDraft(found?.birthDate || '');
  }, [activeClientId, clients]);

  const saveClientData = async (updatedClient) => {
    if (!isFirebaseConfigured) {
      const next = clients.map((c) => (c.id === updatedClient.id ? updatedClient : c));
      setClients(next);
      localStorage.setItem('fc_clients', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', updatedClient.id), updatedClient);
    }
  };

  const findVideoForExercise = (exercise) => {
    if (exercise.videoUrl && exercise.videoUrl.trim()) return exercise.videoUrl.trim();
    const lib = coachSettings.videoLibrary || [];
    const exName = (exercise.name || '').toLowerCase().trim();
    if (!exName) return null;
    const exact = lib.find((v) => v.title.toLowerCase().trim() === exName);
    if (exact) return exact.url;
    const partial = lib.find(
      (v) => exName.includes(v.title.toLowerCase().trim()) || v.title.toLowerCase().trim().includes(exName)
    );
    return partial ? partial.url : null;
  };

  const handleSaveBilling = async (e) => {
    e.preventDefault();
    if (!activeClient) return;
    const nextBilling = {
      lessonsCount: Number(billingForm.lessonsCount) || 0,
      lessonsUsed: Number(billingForm.lessonsUsed) || 0,
      amount: Number(billingForm.amount) || 0,
      dueDate: billingForm.dueDate || getTodayStr(30),
      paid: Boolean(billingForm.paid)
    };
    await saveClientData({ ...activeClient, billing: nextBilling });
    setShowBillingModal(false);
    showToast('Piano mensile aggiornato!');
  };

  const handleAdjustLessonsUsed = async (clientObj, delta) => {
    const current = clientObj.billing || {
      lessonsCount: 8,
      lessonsUsed: 0,
      amount: 160,
      dueDate: getTodayStr(30),
      paid: false
    };
    const nextUsed = Math.max(0, (Number(current.lessonsUsed) || 0) + delta);
    await saveClientData({
      ...clientObj,
      billing: { ...current, lessonsUsed: nextUsed }
    });
    showToast(`Lezioni usate aggiornate: ${nextUsed}/${current.lessonsCount}`);
  };

  const handleToggleBillingPaid = async (clientObj) => {
    const current = clientObj.billing || {
      lessonsCount: 8,
      lessonsUsed: 0,
      amount: 160,
      dueDate: getTodayStr(30),
      paid: false
    };
    const nextPaid = !current.paid;
    await saveClientData({
      ...clientObj,
      billing: { ...current, paid: nextPaid }
    });
    showToast(nextPaid ? 'Segnato come SALDATO!' : 'Segnato come DA SALDARE.');
  };

  const handleRenewNextMonth = async (clientObj) => {
    const current = clientObj.billing || {
      lessonsCount: 8,
      lessonsUsed: 0,
      amount: 160,
      dueDate: getTodayStr(0),
      paid: true
    };
    const nextDue = addOneMonthStr(current.dueDate);
    await saveClientData({
      ...clientObj,
      billing: {
        ...current,
        lessonsUsed: 0,
        dueDate: nextDue,
        paid: false
      }
    });
    showToast(`Rinnovato al ${formatDateIt(nextDue)} (0/${current.lessonsCount} lezioni)!`);
  };

  const handleValidateReferralBonus = async (clientObj) => {
    const current = clientObj.billing || {
      lessonsCount: 8,
      lessonsUsed: 0,
      amount: 160,
      dueDate: getTodayStr(30),
      paid: false
    };
    const nextLessonsTotal = (Number(current.lessonsCount) || 0) + 1;
    const nextReferrals = (Number(clientObj.referralsCount) || 0) + 1;
    const nextBonus = (Number(clientObj.referralBonusSessions) || 0) + 1;

    await saveClientData({
      ...clientObj,
      referralsCount: nextReferrals,
      referralBonusSessions: nextBonus,
      billing: { ...current, lessonsCount: nextLessonsTotal }
    });
    showToast(`Invito convalidato! +1 seduta omaggio accreditata a ${clientObj.name}.`);
  };

  const copyBillingReminder = (clientObj) => {
    const b = clientObj.billing;
    if (!b) return;
    const used = Number(b.lessonsUsed) || 0;
    const remaining = Math.max(0, (Number(b.lessonsCount) || 0) - used);
    const appUrl = window.location.origin;
    const text = `Ciao ${clientObj.name.split(' ')[0]}! Riepilogo del tuo piano mensile Body Room Lab:\n• Pacchetto: ${b.lessonsCount} lezioni (usate ${used}, restanti ${remaining})\n• Importo: ${b.amount} €\n• Scadenza: ${formatDateIt(b.dueDate)}\n\nAccedi all'app con il tuo nome e password:\n${appUrl}`;
    navigator.clipboard?.writeText(text);
    showToast('Promemoria copiato per WhatsApp!');
  };

  const handlePhotoUpload = async (field, file) => {
    if (!file) return;
    try {
      setUploadingPhoto(true);
      const dataUrl = await compressImageFile(file);
      setCheckInForm((prev) => ({ ...prev, [field]: dataUrl }));
    } catch {
      showToast('Errore nel caricamento foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveCheckIn = async (e) => {
    e.preventDefault();
    if (!activeClient) return;
    const entry = {
      id: 'chk_' + Date.now(),
      date: checkInForm.date || getTodayStr(0),
      weightKg: checkInForm.weightKg,
      waistCm: checkInForm.waistCm,
      hipsCm: checkInForm.hipsCm,
      thighCm: checkInForm.thighCm,
      note: checkInForm.note.trim(),
      photoFront: checkInForm.photoFront,
      photoSide: checkInForm.photoSide,
      photoBack: checkInForm.photoBack
    };
    const nextChecks = [entry, ...(activeClient.checkIns || [])];
    await saveClientData({ ...activeClient, checkIns: nextChecks });
    setCheckInForm({
      date: getTodayStr(0),
      weightKg: '',
      waistCm: '',
      hipsCm: '',
      thighCm: '',
      note: '',
      photoFront: '',
      photoSide: '',
      photoBack: ''
    });
    setShowCheckInModal(false);
    showToast('Check foto (Fronte, Profilo, Retro) e misure salvato!');
  };

  const handleDeleteCheckIn = async (clientObj, checkId) => {
    if (!window.confirm('Eliminare questo check fotografico?')) return;
    const nextChecks = (clientObj.checkIns || []).filter((c) => c.id !== checkId);
    await saveClientData({ ...clientObj, checkIns: nextChecks });
    showToast('Check eliminato.');
  };

  const buildArchiveSnapshot = (clientObj, customTitle = '') => {
    const today = getTodayStr(0);
    return {
      id: 'arch_' + Date.now(),
      title: customTitle.trim() || `Scheda del ${formatDateIt(today)}`,
      archivedDate: today,
      goal: clientObj.goal || '',
      workouts: JSON.parse(JSON.stringify(clientObj.workouts || []))
    };
  };

  const handleArchiveCurrentPlan = async (e) => {
    e.preventDefault();
    if (!activeClient) return;
    const snap = buildArchiveSnapshot(activeClient, archiveTitle);
    const nextArchives = [snap, ...(activeClient.archivedWorkouts || [])];
    await saveClientData({ ...activeClient, archivedWorkouts: nextArchives });
    setArchiveTitle('');
    setShowArchiveModal(false);
    showToast('Scheda salvata in archivio!');
  };

  const handleDeleteArchive = async (clientObj, archiveId) => {
    if (!window.confirm('Eliminare questa scheda dall’archivio storico?')) return;
    const nextArchives = (clientObj.archivedWorkouts || []).filter((a) => a.id !== archiveId);
    await saveClientData({ ...clientObj, archivedWorkouts: nextArchives });
    showToast('Scheda rimossa dall’archivio.');
  };

  const handleUpdateSetRep = async (clientObj, workoutId, exerciseId, setIndex, value) => {
    const updatedWorkouts = (clientObj.workouts || []).map((w) => {
      if (w.id !== workoutId) return w;
      return {
        ...w,
        exercises: w.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const nextReps = normalizeSetReps(ex);
          nextReps[setIndex] = value;
          return { ...ex, setReps: nextReps };
        })
      };
    });
    await saveClientData({ ...clientObj, workouts: updatedWorkouts });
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

  const handleCompleteAppointmentWithConfirm = async (appt) => {
    if (appt.status === 'completed') {
      showToast('Lezione già completata e conteggiata.');
      return;
    }
    const client = clients.find((c) => c.id === appt.clientId);
    const shouldDeduct = window.confirm(
      `Confermi che ${appt.clientName} ha svolto la lezione delle ${appt.time}?\n\nPremendo OK verrà scalata 1 lezione dal suo pacchetto mensile.`
    );
    if (!shouldDeduct) return;

    if (!isFirebaseConfigured) {
      const next = appointments.map((a) => (a.id === appt.id ? { ...a, status: 'completed' } : a));
      setAppointments(next);
      localStorage.setItem('fc_appts', JSON.stringify(next));
    } else {
      await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', appt.id), {
        status: 'completed'
      });
    }

    if (client) {
      const current = client.billing || {
        lessonsCount: 8,
        lessonsUsed: 0,
        amount: 160,
        dueDate: getTodayStr(30),
        paid: false
      };
      const nextUsed = (Number(current.lessonsUsed) || 0) + 1;
      await saveClientData({
        ...client,
        billing: { ...current, lessonsUsed: nextUsed }
      });
      showToast(`Lezione confermata! Scalata a ${client.name} (${nextUsed}/${current.lessonsCount}).`);
    } else {
      showToast('Appuntamento segnato come completato!');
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

  const handleClientCancelAppointment = async (appt, meClient) => {
    const hoursLeft = getHoursUntilAppointment(appt.date, appt.time);
    if (hoursLeft >= 24) {
      if (!window.confirm('Vuoi disdire questo appuntamento? Mancano più di 24 ore, quindi la lezione non verrà scalata.')) return;
      await deleteAppointment(appt.id);
      showToast('Appuntamento disdetto regolarmente.');
    } else {
      const okLate = window.confirm(
        'ATTENZIONE — Regola delle 24 ore:\nMancano meno di 24 ore alla seduta. Se procedi con la disdetta tardiva, la lezione verrà comunque scalata dal tuo pacchetto mensile.\n\nConfermi comunque la disdetta?'
      );
      if (!okLate) return;

      if (!isFirebaseConfigured) {
        const next = appointments.map((a) =>
          a.id === appt.id ? { ...a, status: 'late_cancelled' } : a
        );
        setAppointments(next);
        localStorage.setItem('fc_appts', JSON.stringify(next));
      } else {
        await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'appointments', appt.id), {
          status: 'late_cancelled'
        });
      }

      const current = meClient.billing || {
        lessonsCount: 8,
        lessonsUsed: 0,
        amount: 160,
        dueDate: getTodayStr(30),
        paid: false
      };
      const nextUsed = (Number(current.lessonsUsed) || 0) + 1;
      await saveClientData({
        ...meClient,
        billing: { ...current, lessonsUsed: nextUsed }
      });
      showToast('Disdetta tardiva registrata: 1 lezione scalata dal pacchetto.');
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (loginRole === 'coach') {
      if (passwordInput === coachSettings.coachPassword) {
        const s = { role: 'coach' };
        setSession(s);
        localStorage.setItem('fitcoach_session', JSON.stringify(s));
        setPasswordInput('');
      } else {
        setLoginError('Password Staff non corretta.');
      }
    } else {
      const typedName = nameInput.trim().toLowerCase();
      if (!typedName) {
        setLoginError('Inserisci il tuo nome e cognome.');
        return;
      }
      const client = clients.find((c) => c.name.trim().toLowerCase() === typedName);
      if (!client) {
        setLoginError('Nome non trovato. Controlla di aver scritto nome e cognome corretti.');
        return;
      }
      if (passwordInput.trim().toLowerCase() === client.password.trim().toLowerCase()) {
        const s = { role: 'client', clientId: client.id };
        setSession(s);
        localStorage.setItem('fitcoach_session', JSON.stringify(s));
        setPasswordInput('');
        await logActivity(client.id, client.name, 'login', 'Accesso effettuato nell’app');
      } else {
        setLoginError('Password errata. Chiedi al tuo Coach se l’hai dimenticata.');
      }
    }
  };

  const handleLogout = () => {
    setSession(null);
    setLoginRole('client');
    localStorage.removeItem('fitcoach_session');
  };

  if (!session) {
    return (
      <div style={GYM_BG_STYLE} className="min-h-screen text-zinc-100 flex flex-col justify-between p-5">
        <div className="max-w-md w-full mx-auto pt-10">
          <div className="flex flex-col items-center text-center mb-8">
            <BRLMonogramLogo className="w-24 h-24 mb-3 drop-shadow-[0_4px_12px_rgba(245,158,11,0.25)]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-400 mb-1">
              Boutique Personal Training
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Body Room Lab</h1>
            <p className="text-xs text-zinc-400 mt-1">
              {loginRole === 'coach' ? 'Console Riservata Personal Trainer' : 'Area Privata Atlete & Prenotazioni'}
            </p>
          </div>

          <div className="bg-zinc-900/90 backdrop-blur-md border border-zinc-800/90 rounded-3xl p-6 shadow-2xl">
            <form onSubmit={handleLogin} className="space-y-4">
              {loginRole === 'client' ? (
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Nome e Cognome</label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Es. Giulia Bianchi"
                    autoCapitalize="words"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3.5 text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 rounded-xl">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  Accesso Amministratore Studio
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  {loginRole === 'coach' ? 'Password Coach' : 'La tua Password Personale'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-4" />
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3.5 text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {loginError && <p className="text-rose-400 text-xs font-medium">{loginError}</p>}

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-[0.99] text-zinc-950 font-extrabold py-3.5 rounded-xl shadow-lg shadow-amber-500/20 transition"
              >
                {loginRole === 'coach' ? 'Apri Console Coach' : 'Entra nel tuo Spazio'}
              </button>
            </form>
          </div>
        </div>

        <div className="text-center py-4 space-y-2">
          <button
            type="button"
            onClick={() => {
              setLoginRole(loginRole === 'client' ? 'coach' : 'client');
              setLoginError('');
              setPasswordInput('');
            }}
            className="text-[11px] text-zinc-500 hover:text-amber-400 transition underline underline-offset-4"
          >
            {loginRole === 'client' ? 'Accesso Staff / Coach' : '← Torna ad Accesso Atlete'}
          </button>
        </div>
      </div>
    );
  }
  const maxPerSlot = Number(coachSettings.maxAthletesPerSlot) || 2;
  const blockedDatesList = coachSettings.blockedDates || [];
  const getBlockedInfo = (dateStr) => blockedDatesList.find((b) => b.date === dateStr) || null;
  const activeAnnouncement = (coachSettings.studioAnnouncement || '').trim();

  if (session.role === 'client') {
    const me = clients.find((c) => c.id === session.clientId) || clients[0];
    if (!me) return null;

    const myAppointments = appointments
      .filter((a) => a.clientId === me.id && a.status !== 'cancelled' && a.status !== 'late_cancelled')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const myHistory = history.filter((h) => h.clientId === me.id);
    const myArchives = me.archivedWorkouts || [];
    const myChecks = me.checkIns || [];
    const billing = me.billing || null;
    const isOverdue = billing && !billing.paid && billing.dueDate && billing.dueDate < getTodayStr(0);
    const lessonsTotal = Number(billing?.lessonsCount) || 0;
    const lessonsUsed = Number(billing?.lessonsUsed) || 0;
    const lessonsRemaining = Math.max(0, lessonsTotal - lessonsUsed);

    const myBirthdayInfo = getUpcomingBirthdayInfo(me.birthDate);
    const isMyBirthdayToday = Boolean(myBirthdayInfo && myBirthdayInfo.isToday);
    const myReferralCode = getClientReferralCode(me);

    const prs = {};
    const historyByExercise = {};
    [...myHistory]
      .sort((a, b) => b.date.localeCompare(a.date))
      .forEach((h) => {
        if (!prs[h.exerciseName] || h.weight > prs[h.exerciseName]) {
          prs[h.exerciseName] = h.weight;
        }
        if (!historyByExercise[h.exerciseName]) {
          historyByExercise[h.exerciseName] = [];
        }
        historyByExercise[h.exerciseName].push(h);
      });

    // Calcoli per Riepilogo Mensile ("Wrapped")
    const [wYear, wMon] = wrappedMonth.split('-').map(Number);
    const wrappedMonthLabel = new Date(wYear, wMon - 1, 1).toLocaleDateString('it-IT', {
      month: 'long',
      year: 'numeric'
    });
    const shiftWrappedMonth = (delta) => {
      const d = new Date(wYear, wMon - 1 + delta, 1);
      setWrappedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    };

    const monthApptsCount = myAppointments.filter((a) => a.date && a.date.startsWith(wrappedMonth)).length;
    const monthHistoryEntries = myHistory.filter((h) => h.date && h.date.startsWith(wrappedMonth));
    const uniqueWorkoutDaysInHistory = new Set(monthHistoryEntries.map((h) => h.date)).size;
    const wrappedSessionsCount = Math.max(monthApptsCount, uniqueWorkoutDaysInHistory);

    let wrappedTotalVolumeKg = 0;
    monthHistoryEntries.forEach((entry) => {
      const w = Number(entry.weight) || 0;
      if (w <= 0) return;
      const repsParts = String(entry.reps || '')
        .split('-')
        .map((n) => parseInt(n.replace(/\D/g, ''), 10))
        .filter((n) => !isNaN(n) && n > 0);
      const totalReps = repsParts.length > 0 ? repsParts.reduce((a, b) => a + b, 0) : 36;
      wrappedTotalVolumeKg += w * totalReps;
    });
    wrappedTotalVolumeKg = Math.round(wrappedTotalVolumeKg);

    let bestProgressEx = null;
    Object.entries(historyByExercise).forEach(([exName, entries]) => {
      const inMonth = entries.filter((e) => e.date && e.date.startsWith(wrappedMonth));
      if (inMonth.length === 0) return;
      const maxInMonth = Math.max(...inMonth.map((e) => Number(e.weight) || 0));
      const beforeMonth = entries.filter((e) => e.date && e.date < `${wrappedMonth}-01`);
      const baseline =
        beforeMonth.length > 0
          ? Math.max(...beforeMonth.map((e) => Number(e.weight) || 0))
          : Math.min(...inMonth.map((e) => Number(e.weight) || 0));
      const gain = Math.round((maxInMonth - baseline) * 10) / 10;
      if (!bestProgressEx || gain > bestProgressEx.gain || (gain === bestProgressEx.gain && maxInMonth > bestProgressEx.topWeight)) {
        bestProgressEx = { name: exName, topWeight: maxInMonth, gain };
      }
    });

    const handleShareReferralWhatsApp = () => {
      const appUrl = window.location.origin;
      const msg = `Ciao! Mi sto allenando in Body Room Lab e ho un invito riservato per te: usando il mio codice *${myReferralCode}* hai diritto al *1° Check gratuito con colloquio conoscitivo e anamnesi* in studio per valutare insieme i tuoi obiettivi (e io riceverò 1 seduta in omaggio!).\n\nScopri lo studio qui: ${appUrl}`;
      const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    };

    const handleCopyReferralCode = () => {
      navigator.clipboard?.writeText(myReferralCode);
      showToast(`Codice ${myReferralCode} copiato!`);
    };

    const next7Days = Array.from({ length: 7 }, (_, i) => getTodayStr(i));
    const dayOfWeek = new Date(selectedDate + 'T12:00:00').getDay();
    const blockedDayInfo = getBlockedInfo(selectedDate);
    const availableForDay = blockedDayInfo ? [] : (coachSettings.availableSlots?.[dayOfWeek] || []);
    const bookedOnSelectedDate = appointments
      .filter((a) => a.date === selectedDate && a.status !== 'cancelled' && a.status !== 'late_cancelled')
      .map((a) => a.time);

    const handleBookSlot = async (time) => {
      if (getBlockedInfo(selectedDate)) return;
      const alreadyMine = myAppointments.some((a) => a.date === selectedDate && a.time === time);
      if (alreadyMine) return;
      const { blocked } = getSlotAvailability(time, bookedOnSelectedDate, maxPerSlot, 60);
      if (blocked) return;
      await addAppointment({
        clientId: me.id,
        clientName: me.name,
        date: selectedDate,
        time,
        status: 'scheduled',
        workoutDay: me.workouts?.[0]?.dayName || 'Seduta Personalizzata'
      });
      await logActivity(
        me.id,
        me.name,
        'booking',
        `Prenotato ${getDayNameIt(selectedDate)} ${formatDateIt(selectedDate)} alle ${time}`
      );
      showToast(`Prenotato per ${formatDateIt(selectedDate)} alle ${time}!`);
    };

    const handleCompleteSelfWorkout = async (workout) => {
      const today = getTodayStr(0);
      for (const ex of workout.exercises) {
        const recorded = normalizeSetReps(ex).filter((r) => String(r).trim() !== '');
        const repsSummary = recorded.length > 0 ? recorded.join('-') : ex.reps;
        await logHistoryEntry({
          clientId: me.id,
          exerciseName: ex.name,
          weight: Number(ex.weight),
          reps: repsSummary,
          date: today
        });
      }
      showToast('Allenamento e colpi registrati nei tuoi progressi!');
    };

    const checksChronological = [...myChecks].slice(0, 4).reverse();

    return (
      <div style={GYM_BG_STYLE} className="min-h-screen text-zinc-100 pb-24">
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-amber-500/40 text-white text-sm px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
            {toast}
          </div>
        )}

        {lightboxImg && (
          <div
            onClick={() => setLightboxImg(null)}
            className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4"
          >
            <img src={lightboxImg} alt="Check" className="max-h-[85vh] max-w-full rounded-2xl object-contain border border-zinc-800" />
          </div>
        )}

        <header className="bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80 px-5 pt-6 pb-5">
          <div className="max-w-lg mx-auto space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <BRLMonogramLogo className="w-11 h-11 shrink-0 filter drop-shadow-[0_2px_8px_rgba(245,158,11,0.15)]" />
                <div>
                  <p className="text-[10px] text-amber-400 font-bold uppercase tracking-[0.22em]">Body Room Lab</p>
                  <h1 className="text-xl font-extrabold tracking-tight text-white">Ciao, {me.name.split(' ')[0]}</h1>
                  <p className="text-xs text-zinc-400 mt-0.5">{me.goal}</p>
                </div>
              </div>

              {!isAppInstalled && (installPromptEvent || isIosDevice) && (
                <button
                  onClick={handleInstallAppClick}
                  className="shrink-0 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 text-xs font-extrabold px-3 py-2 rounded-xl shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Carica in App
                </button>
              )}
            </div>

            {!isAppInstalled && showIosInstallGuide && (
              <div className="bg-zinc-900 border border-amber-500/40 rounded-2xl p-3 text-xs text-zinc-200 flex items-start justify-between gap-2">
                <p className="leading-relaxed">
                  Su iPhone: tocca l’icona <Share className="w-3.5 h-3.5 inline text-amber-400 mx-0.5" />{' '}
                  <strong className="text-white">Condividi</strong> in basso su Safari e poi{' '}
                  <strong className="text-amber-400">Aggiungi alla schermata Home</strong>.
                </p>
                <button
                  onClick={() => setShowIosInstallGuide(false)}
                  className="text-zinc-400 hover:text-white font-bold px-1"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 pt-5 space-y-5">
          {/* BANNER AUGURI DI COMPLEANNO (SOLO NEL GIORNO ESATTO) */}
          {isMyBirthdayToday && (
            <div className="bg-gradient-to-r from-amber-500/25 via-amber-400/15 to-zinc-900 border border-amber-400/50 rounded-2xl p-4 shadow-xl flex items-center gap-3.5">
              <div className="p-2.5 rounded-2xl bg-amber-400 text-zinc-950 shrink-0">
                <Cake className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Auguri da Body Room Lab!
                </p>
                <p className="text-sm font-bold text-white mt-0.5">
                  Buon Compleanno {me.name.split(' ')[0]}! Ti auguriamo una giornata splendida e piena di energia ✨
                </p>
              </div>
            </div>
          )}

          {/* BACHECA COMUNICAZIONI STUDIO (A COMPARSA: VISIBILE SOLO SE IL COACH SCRIVE UN AVVISO) */}
          {activeAnnouncement && (
            <div className="bg-zinc-900/95 border border-amber-500/45 rounded-2xl p-4 shadow-lg flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
                <Megaphone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                  Comunicazione Studio
                </p>
                <p className="text-xs text-zinc-100 leading-relaxed mt-0.5 whitespace-pre-line">
                  {activeAnnouncement}
                </p>
              </div>
            </div>
          )}

          {billing && (billing.amount > 0 || lessonsTotal > 0) && (
            <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 shadow-lg space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl shrink-0 bg-amber-500/15 border border-amber-500/30 text-amber-400">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-white">
                      Pacchetto Mensile • {billing.amount} €
                    </p>
                    <p className="text-[11px] text-zinc-300 mt-0.5">
                      Lezioni: <strong className="text-amber-400">{lessonsUsed} usate</strong> su {lessonsTotal} (restanti <strong>{lessonsRemaining}</strong>)
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Scadenza: <strong className="text-zinc-200">{formatDateIt(billing.dueDate)}</strong>
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-[11px] font-extrabold px-3 py-1.5 rounded-full ${
                    billing.paid
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : isOverdue
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {billing.paid ? 'Saldato' : isOverdue ? 'Scaduto' : 'Da Saldare'}
                </span>
              </div>

              {lessonsTotal > 0 && (
                <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="bg-gradient-to-r from-amber-400 to-amber-500 h-full transition-all"
                    style={{ width: `${Math.min(100, Math.round((lessonsUsed / lessonsTotal) * 100))}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {clientTab === 'workout' && (
            <div className="space-y-4">
              {me.notes && (
                <div className="bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5 text-xs text-amber-200">
                  <span className="font-bold text-amber-400">Nota del Coach:</span> {me.notes}
                </div>
              )}

              {(me.workouts || []).map((w) => (
                <div key={w.id} className="bg-zinc-900/90 rounded-2xl border border-zinc-800 shadow-xl overflow-hidden">
                  <div className="bg-zinc-950 border-b border-zinc-800 px-4 py-3.5 flex items-center justify-between">
                    <h2 className="font-bold text-sm text-white">{w.dayName}</h2>
                    <button
                      onClick={() => handleCompleteSelfWorkout(w)}
                      className="text-xs bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 px-3 py-1.5 rounded-lg font-extrabold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ho Finito
                    </button>
                  </div>
                  <div className="divide-y divide-zinc-800/80">
                    {w.exercises.map((ex) => {
                      const seriesArr = normalizeSetReps(ex);
                      const videoLink = findVideoForExercise(ex);
                      return (
                        <div key={ex.id} className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-white text-sm">{ex.name}</p>
                                {videoLink && (
                                  <a
                                    href={videoLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => logActivity(me.id, me.name, 'video', `Guardato video: ${ex.name}`)}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full hover:bg-amber-500/25"
                                  >
                                    <Play className="w-3.5 h-3.5 fill-amber-400" /> Video
                                  </a>
                                )}
                              </div>
                              <p className="text-xs text-zinc-400 mt-0.5">
                                Target: {ex.sets} serie × {ex.reps} rip • Rec. {ex.rest}
                              </p>
                              {ex.note && <p className="text-[11px] text-amber-400/90 mt-1">{ex.note}</p>}
                            </div>
                            <div className="text-right shrink-0 bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-xl">
                              <span className="text-base font-extrabold text-amber-400">{ex.weight}</span>
                              <span className="text-xs text-zinc-400 ml-0.5">kg</span>
                            </div>
                          </div>

                          <div className="bg-zinc-950/80 rounded-xl p-2.5 border border-zinc-800/80">
                            <p className="text-[11px] font-semibold text-zinc-400 mb-1.5">
                              Segna i colpi eseguiti per serie:
                            </p>
                            <div className="grid grid-cols-4 gap-2">
                              {seriesArr.map((val, sIdx) => (
                                <div key={sIdx} className="flex flex-col items-center">
                                  <span className="text-[10px] font-bold text-zinc-500 mb-0.5">
                                    Serie {sIdx + 1}
                                  </span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    placeholder={String(ex.reps).split('-')[0]}
                                    value={val}
                                    onChange={(e) =>
                                      handleUpdateSetRep(me, w.id, ex.id, sIdx, e.target.value)
                                    }
                                    className="w-full text-center bg-zinc-900 border border-zinc-700 rounded-lg py-1.5 text-xs font-bold text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {myArchives.length > 0 && (
                <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 shadow-lg overflow-hidden">
                  <button
                    onClick={() => setShowClientArchive(!showClientArchive)}
                    className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-zinc-800/50 transition"
                  >
                    <span className="text-xs font-bold text-zinc-200 flex items-center gap-2">
                      <Archive className="w-4 h-4 text-amber-400" />
                      Archivio Schede Precedenti ({myArchives.length})
                    </span>
                    {showClientArchive ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
                  </button>

                  {showClientArchive && (
                    <div className="p-4 space-y-3 divide-y divide-zinc-800">
                      {myArchives.map((arch) => {
                        const isOpen = expandedArchiveId === arch.id;
                        return (
                          <div key={arch.id} className="pt-3 first:pt-0">
                            <button
                              onClick={() => setExpandedArchiveId(isOpen ? null : arch.id)}
                              className="w-full flex items-center justify-between text-left py-1"
                            >
                              <div>
                                <p className="text-xs font-bold text-white">{arch.title}</p>
                                <p className="text-[11px] text-zinc-500">Archiviata il {formatDateIt(arch.archivedDate)}</p>
                              </div>
                              <span className="text-xs font-semibold text-amber-400">
                                {isOpen ? 'Chiudi' : 'Rileggi'}
                              </span>
                            </button>

                            {isOpen && (
                              <div className="mt-2.5 space-y-3 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                                {(arch.workouts || []).map((aw) => (
                                  <div key={aw.id}>
                                    <p className="text-xs font-bold text-amber-400 mb-1">{aw.dayName}</p>
                                    <ul className="space-y-1">
                                      {(aw.exercises || []).map((aex) => (
                                        <li key={aex.id} className="text-[11px] text-zinc-300 flex justify-between">
                                          <span>
                                            • <strong>{aex.name}</strong> ({aex.sets}×{aex.reps})
                                          </span>
                                          <span className="font-bold text-white">{aex.weight} kg</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {clientTab === 'book' && (
            <div className="space-y-5">
              <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-amber-400" /> I tuoi prossimi appuntamenti
                </h2>
                <p className="text-[11px] text-zinc-400 bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
                  Puoi disdire gratuitamente fino a <strong className="text-zinc-200">24 ore prima</strong>. Oltre tale limite la lezione verrà comunque scalata dal pacchetto.
                </p>
                {myAppointments.length === 0 ? (
                  <p className="text-xs text-zinc-400">Nessun appuntamento in programma. Prenota qui sotto!</p>
                ) : (
                  <div className="space-y-2">
                    {myAppointments.map((a) => {
                      const hoursLeft = getHoursUntilAppointment(a.date, a.time);
                      const isUnder24h = hoursLeft < 24;
                      return (
                        <div key={a.id} className="flex items-center justify-between bg-zinc-950 p-3 rounded-xl border border-zinc-800 gap-2">
                          <div>
                            <p className="text-sm font-bold text-white">
                              {getDayNameIt(a.date)} {formatDateIt(a.date)} — <span className="text-amber-400">{a.time}</span>
                            </p>
                            <p className="text-xs text-zinc-400">{a.workoutDay}</p>
                          </div>
                          <button
                            onClick={() => handleClientCancelAppointment(a, me)}
                            className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold shrink-0 ${
                              isUnder24h
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'text-rose-400 hover:bg-rose-500/10'
                            }`}
                          >
                            {isUnder24h ? 'Disdici (<24h)' : 'Disdici'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-zinc-400 mb-2">1. Scegli il giorno</h3>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {next7Days.map((d) => {
                    const active = d === selectedDate;
                    const isClosed = Boolean(getBlockedInfo(d));
                    return (
                      <button
                        key={d}
                        onClick={() => setSelectedDate(d)}
                        className={`shrink-0 px-3.5 py-2.5 rounded-2xl border text-center transition ${
                          active
                            ? isClosed
                              ? 'bg-rose-500/25 text-rose-200 border-rose-500/50'
                              : 'bg-gradient-to-b from-amber-400 to-amber-500 text-zinc-950 border-amber-400 shadow-lg shadow-amber-500/20'
                            : isClosed
                            ? 'bg-zinc-950 text-rose-400/80 border-rose-900/50'
                            : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                        }`}
                      >
                        <div className="text-[11px] opacity-80">{getDayNameIt(d).slice(0, 3)}</div>
                        <div className="text-sm font-extrabold">{d.slice(8, 10)}/{d.slice(5, 7)}</div>
                        {isClosed && <div className="text-[9px] font-bold uppercase">Chiuso</div>}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-zinc-400 mb-1">2. Scegli l'orario libero</h3>
                <p className="text-[11px] text-zinc-500 mb-2">
                  Ogni fascia oraria accoglie fino a {maxPerSlot} {maxPerSlot === 1 ? 'atleta' : 'atlete'} contemporaneamente.
                </p>
                {blockedDayInfo ? (
                  <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-6 text-center space-y-1">
                    <CalendarOff className="w-7 h-7 text-rose-400 mx-auto mb-1" />
                    <p className="text-sm font-bold text-rose-300">Studio Chiuso in questa data</p>
                    <p className="text-xs text-zinc-400">{blockedDayInfo.reason || 'Giornata non prenotabile'}</p>
                  </div>
                ) : availableForDay.length === 0 ? (
                  <div className="bg-zinc-900 rounded-2xl p-6 text-center text-xs text-zinc-400 border border-zinc-800">
                    Nessun orario disponibile in questa giornata.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    {availableForDay.map((slot) => {
                      const isMine = myAppointments.some((a) => a.date === selectedDate && a.time === slot);
                      const { blocked, remaining, bookedCount } = getSlotAvailability(
                        slot,
                        bookedOnSelectedDate,
                        maxPerSlot,
                        60
                      );
                      const disabled = isMine || blocked;
                      return (
                        <button
                          key={slot}
                          disabled={disabled}
                          onClick={() => handleBookSlot(slot)}
                          className={`py-3 rounded-xl text-sm font-bold border transition ${
                            isMine
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                              : blocked
                              ? 'bg-zinc-950/60 border-zinc-900 text-zinc-600 cursor-not-allowed line-through'
                              : 'bg-zinc-900 border-zinc-800 text-white hover:border-amber-400 hover:text-amber-400 shadow shadow-amber-400/5'
                          }`}
                        >
                          {slot}
                          <span className="block text-[10px] font-normal opacity-80">
                            {isMine
                              ? 'Tuo'
                              : blocked
                              ? 'Completo'
                              : bookedCount > 0
                              ? `${remaining} posto lib.`
                              : `${remaining} posti lib.`}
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
              {myChecks.length > 0 && (
                <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-bold text-sm text-white flex items-center gap-2">
                      <Camera className="w-4 h-4 text-amber-400" /> I tuoi Check Foto ({myChecks.length})
                    </h2>
                    {myChecks.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => setPhotoCompareMode(!photoCompareMode)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                          photoCompareMode
                            ? 'bg-amber-400 text-zinc-950 border-amber-400'
                            : 'bg-zinc-950 text-amber-300 border-zinc-800'
                        }`}
                      >
                        <Columns className="w-3.5 h-3.5" />
                        {photoCompareMode ? 'Confronto Attivo' : 'Confronta Date'}
                      </button>
                    )}
                  </div>

                  {/* VISTA CONFRONTO MULTIPLO (FINO A 4 CHECK AFFIANCATI) */}
                  {photoCompareMode && myChecks.length >= 2 && (
                    <div className="bg-zinc-950 border border-amber-500/30 rounded-2xl p-3 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-amber-400">
                          Evoluzione affiancata ({checksChronological.length} check):
                        </span>
                        <div className="flex gap-1">
                          {[
                            { id: 'photoFront', label: 'Fronte' },
                            { id: 'photoSide', label: 'Profilo' },
                            { id: 'photoBack', label: 'Retro' }
                          ].map((ang) => (
                            <button
                              key={ang.id}
                              type="button"
                              onClick={() => setPhotoCompareAngle(ang.id)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                photoCompareAngle === ang.id
                                  ? 'bg-amber-400 text-zinc-950'
                                  : 'bg-zinc-900 text-zinc-400'
                              }`}
                            >
                              {ang.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className={`grid gap-2 ${checksChronological.length >= 3 ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2'}`}>
                        {checksChronological.map((chk) => {
                          const imgSrc = chk[photoCompareAngle] || chk.photoFront || chk.photoSide || chk.photoBack;
                          return (
                            <div key={chk.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col">
                              <div className="px-2 py-1 bg-zinc-950 border-b border-zinc-800 text-center">
                                <p className="text-[10px] font-extrabold text-white">{formatDateIt(chk.date).slice(0, 5)}</p>
                                {chk.weightKg && <p className="text-[9px] text-amber-400 font-bold">{chk.weightKg} kg</p>}
                              </div>
                              {imgSrc ? (
                                <img
                                  src={imgSrc}
                                  alt={chk.date}
                                  onClick={() => setLightboxImg(imgSrc)}
                                  className="w-full h-36 object-cover cursor-pointer"
                                />
                              ) : (
                                <div className="w-full h-36 flex items-center justify-center text-[10px] text-zinc-600">
                                  Nessuna foto
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-zinc-500 text-center">
                        Tocca qualsiasi foto per ingrandirla a schermo intero.
                      </p>
                    </div>
                  )}

                  {/* ELENCO DETTAGLIATO DI TUTTI I CHECK PASSATI */}
                  <div className="space-y-3">
                    {myChecks.map((chk) => (
                      <div key={chk.id} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-white">Check del {formatDateIt(chk.date)}</span>
                          {chk.weightKg && (
                            <span className="text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                              {chk.weightKg} kg
                            </span>
                          )}
                        </div>
                        {(chk.waistCm || chk.hipsCm || chk.thighCm) && (
                          <div className="flex flex-wrap gap-2 text-[11px] text-zinc-300">
                            {chk.waistCm && <span className="bg-zinc-900 px-2 py-1 rounded-lg border border-zinc-800">Vita: <strong className="text-white">{chk.waistCm} cm</strong></span>}
                            {chk.hipsCm && <span className="bg-zinc-900 px-2 py-1 rounded-lg border border-zinc-800">Fianchi: <strong className="text-white">{chk.hipsCm} cm</strong></span>}
                            {chk.thighCm && <span className="bg-zinc-900 px-2 py-1 rounded-lg border border-zinc-800">Coscia: <strong className="text-white">{chk.thighCm} cm</strong></span>}
                          </div>
                        )}
                        {chk.note && <p className="text-xs text-zinc-400 italic">"{chk.note}"</p>}
                        {(chk.photoFront || chk.photoSide || chk.photoBack) && (
                          <div className="grid grid-cols-3 gap-2 pt-1">
                            {chk.photoFront && (
                              <div className="space-y-1">
                                <img
                                  src={chk.photoFront}
                                  alt="Frontale"
                                  onClick={() => setLightboxImg(chk.photoFront)}
                                  className="w-full h-32 object-cover rounded-xl border border-zinc-800 cursor-pointer"
                                />
                                <p className="text-[10px] text-center font-semibold text-zinc-400">Frontale</p>
                              </div>
                            )}
                            {chk.photoSide && (
                              <div className="space-y-1">
                                <img
                                  src={chk.photoSide}
                                  alt="Profilo"
                                  onClick={() => setLightboxImg(chk.photoSide)}
                                  className="w-full h-32 object-cover rounded-xl border border-zinc-800 cursor-pointer"
                                />
                                <p className="text-[10px] text-center font-semibold text-zinc-400">Profilo</p>
                              </div>
                            )}
                            {chk.photoBack && (
                              <div className="space-y-1">
                                <img
                                  src={chk.photoBack}
                                  alt="Posteriore"
                                  onClick={() => setLightboxImg(chk.photoBack)}
                                  className="w-full h-32 object-cover rounded-xl border border-zinc-800 cursor-pointer"
                                />
                                <p className="text-[10px] text-center font-semibold text-zinc-400">Posteriore</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg">
                <h2 className="font-bold text-sm text-white mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" /> I tuoi Record Personali (PR)
                </h2>
                {Object.keys(prs).length === 0 ? (
                  <p className="text-xs text-zinc-400">Completa il tuo primo allenamento per vedere i record!</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {Object.entries(prs).map(([name, weight]) => (
                      <div key={name} className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl">
                        <p className="text-xs font-medium text-zinc-400 line-clamp-1">{name}</p>
                        <p className="text-lg font-extrabold text-amber-400 mt-0.5">{weight} kg</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-amber-400" /> Storico Carichi per Esercizio
                </h2>
                {Object.keys(historyByExercise).length === 0 ? (
                  <p className="text-xs text-zinc-400">Nessun carico ancora salvato.</p>
                ) : (
                  Object.entries(historyByExercise).map(([exName, entries]) => (
                    <div key={exName} className="bg-zinc-950 rounded-xl p-3 border border-zinc-800">
                      <p className="text-xs font-bold text-white mb-1.5">{exName}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {entries.slice(0, 8).map((entry) => (
                          <span
                            key={entry.id}
                            className="text-[11px] bg-zinc-900 border border-zinc-800 px-2 py-1 rounded-lg text-zinc-300"
                          >
                            {formatDateIt(entry.date).slice(0, 5)}: <strong className="text-amber-400">{entry.weight}kg</strong> ({entry.reps})
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 flex justify-center">
                <button
                  onClick={handleLogout}
                  className="text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 px-4 py-2.5 rounded-xl flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4 text-zinc-400" /> Disconnetti Profilo
                </button>
              </div>
            </div>
          )}

          {/* NUOVA 4ª SCHEDA ATLETA: BONUS & RIEPILOGO MENSILE */}
          {clientTab === 'bonus' && (
            <div className="space-y-5">
              {/* RIEPILOGO MENSILE STILE SPOTIFY WRAPPED */}
              <div className="bg-gradient-to-br from-zinc-950 via-zinc-900 to-amber-950/35 rounded-3xl border border-amber-500/40 p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-amber-400">
                      Body Room Lab Wrapped
                    </p>
                    <h2 className="text-lg font-extrabold text-white mt-0.5">Il tuo Riepilogo del Mese</h2>
                  </div>
                  <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1">
                    <button onClick={() => shiftWrappedMonth(-1)} className="p-1 text-zinc-400 hover:text-white">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[11px] font-extrabold text-amber-300 capitalize px-1">
                      {wrappedMonthLabel}
                    </span>
                    <button onClick={() => shiftWrappedMonth(1)} className="p-1 text-zinc-400 hover:text-white">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5">
                    <p className="text-[10px] font-bold uppercase text-zinc-400">Costanza in Sala</p>
                    <p className="text-2xl font-extrabold text-amber-400 mt-1">{wrappedSessionsCount}</p>
                    <p className="text-[11px] text-zinc-300 mt-0.5">
                      {wrappedSessionsCount === 1 ? 'seduta completata' : 'sedute completate'}
                    </p>
                  </div>

                  <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5">
                    <p className="text-[10px] font-bold uppercase text-zinc-400">Tonnellaggio Sollevato</p>
                    <p className="text-2xl font-extrabold text-white mt-1">
                      {wrappedTotalVolumeKg.toLocaleString('it-IT')} <span className="text-xs text-amber-400">kg</span>
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {wrappedTotalVolumeKg > 0
                        ? `≈ ${Math.max(1, Math.round(wrappedTotalVolumeKg / 1200))} auto sollevate!`
                        : 'Registra i tuoi allenamenti'}
                    </p>
                  </div>
                </div>

                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5">
                  <p className="text-[10px] font-bold uppercase text-amber-400">Esercizio Top del Mese</p>
                  {bestProgressEx ? (
                    <div className="flex items-center justify-between mt-1">
                      <div>
                        <p className="text-sm font-extrabold text-white">{bestProgressEx.name}</p>
                        <p className="text-[11px] text-zinc-400">
                          {bestProgressEx.gain > 0
                            ? `Incremento di +${bestProgressEx.gain} kg nel periodo`
                            : 'Carico consolidato con successo'}
                        </p>
                      </div>
                      <span className="bg-amber-400 text-zinc-950 text-xs font-extrabold px-3 py-1.5 rounded-xl">
                        {bestProgressEx.topWeight} kg
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400 mt-1">
                      Completa le sedute con "Ho Finito" per sbloccare le statistiche mensili.
                    </p>
                  )}
                </div>
              </div>

              {/* PROGRAMMA PORTA UN'AMICA / UN AMICO */}
              <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 p-5 shadow-xl space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
                    <Gift className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-white">Porta un'Amica o un Amico</h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Condividi il tuo percorso in Body Room Lab: un vantaggio esclusivo per entrambi.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-zinc-950 border border-amber-500/30 rounded-2xl p-3.5 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                      Per Te (che inviti)
                    </span>
                    <p className="text-sm font-extrabold text-white">1 Seduta in Omaggio</p>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Accreditata direttamente sul tuo pacchetto appena la persona inizia il percorso.
                    </p>
                  </div>

                  <div className="bg-zinc-950 border border-emerald-500/30 rounded-2xl p-3.5 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                      Per chi viene la 1ª volta
                    </span>
                    <p className="text-sm font-extrabold text-white">1° Check Completo</p>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Colloquio conoscitivo in studio, anamnesi iniziale e valutazione degli obiettivi.
                    </p>
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase font-bold text-zinc-500">Il tuo Codice Invito</p>
                    <p className="text-base font-extrabold tracking-wider text-amber-400">{myReferralCode}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyReferralCode}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5 text-amber-400" /> Copia Codice
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleShareReferralWhatsApp}
                  className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-extrabold text-xs py-3.5 rounded-xl shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition"
                >
                  <Share className="w-4 h-4" /> Invita un'Amica su WhatsApp
                </button>

                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
                  <span>
                    Persone portate in studio: <strong className="text-white">{Number(me.referralsCount) || 0}</strong>
                  </span>
                  <span>
                    Sedute omaggio ricevute: <strong className="text-amber-400">{Number(me.referralBonusSessions) || 0}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}
        </main>

        <nav className="fixed bottom-0 inset-x-0 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 px-4 py-2.5 flex justify-around items-center z-40">
          <button
            onClick={() => setClientTab('workout')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'workout' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Dumbbell className="w-5 h-5" />
            Scheda
          </button>
          <button
            onClick={() => setClientTab('book')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'book' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <CalendarIcon className="w-5 h-5" />
            Prenota
          </button>
          <button
            onClick={() => setClientTab('progress')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'progress' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            Progressi
          </button>
          <button
            onClick={() => setClientTab('bonus')}
            className={`flex flex-col items-center gap-1 text-xs font-semibold ${
              clientTab === 'bonus' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Gift className="w-5 h-5" />
            Bonus
          </button>
        </nav>
      </div>
    );
  }

  const activeClient = clients.find((c) => c.id === activeClientId) || clients[0];
  const dayAppointments = appointments
    .filter((a) => a.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));
  const selectedDateBlocked = getBlockedInfo(selectedDate);

  const [calYear, calMon] = calendarMonth.split('-').map(Number);
  const daysInMonthCount = new Date(calYear, calMon, 0).getDate();
  const firstWeekdayOffset = (new Date(calYear, calMon - 1, 1).getDay() + 6) % 7;
  const monthLabelIt = new Date(calYear, calMon - 1, 1).toLocaleDateString('it-IT', {
    month: 'long',
    year: 'numeric'
  });
  const shiftCalendarMonth = (delta) => {
    const d = new Date(calYear, calMon - 1 + delta, 1);
    setCalendarMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  // Compleanni in arrivo entro 3 giorni per la Dashboard Coach
  const upcomingBirthdays = clients
    .map((c) => {
      const info = getUpcomingBirthdayInfo(c.birthDate);
      return info && info.daysLeft <= 3 ? { client: c, ...info } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  // STATISTICHE LIVE PER LA DASHBOARD COACH
  const activeValidAppointments = appointments.filter(
    (a) => a.status !== 'cancelled' && a.status !== 'late_cancelled'
  );
  const weekdayOrder = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  const dayCountsMap = { Lunedì: 0, Martedì: 0, Mercoledì: 0, Giovedì: 0, Venerdì: 0, Sabato: 0 };
  const timeCountsMap = {};

  activeValidAppointments.forEach((a) => {
    const dName = getDayNameIt(a.date);
    if (dayCountsMap[dName] !== undefined) {
      dayCountsMap[dName] += 1;
    }
    if (a.time) {
      timeCountsMap[a.time] = (timeCountsMap[a.time] || 0) + 1;
    }
  });

  const maxDayCount = Math.max(1, ...Object.values(dayCountsMap));
  const sortedFavoriteTimes = Object.entries(timeCountsMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const maxTimeCount = sortedFavoriteTimes.length > 0 ? sortedFavoriteTimes[0][1] : 1;

  const todayLogsCount = activityLogs.filter((l) => l.date === getTodayStr(0)).length;
  const filteredActivityLogs = activityLogs.filter(
    (l) => dashFilter === 'ALL' || l.type === dashFilter
  );

  const handleClearActivityLogs = async () => {
    if (!window.confirm('Vuoi svuotare lo storico delle attività nella Dashboard?')) return;
    if (!isFirebaseConfigured) {
      setActivityLogs([]);
      localStorage.setItem('fc_logs', JSON.stringify([]));
    } else if (db) {
      for (const item of activityLogs) {
        await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'activity_logs', item.id));
      }
    }
    showToast('Registro attività svuotato.');
  };

  // Calcolo live per la scheda Bilanciere
  const targetCalculatedKg = Math.round(((Number(baseLoadKg) || 0) * selectedPct) / 100 * 4) / 4;
  const barbellResult = calculateBarbellPlates(targetCalculatedKg, barWeight);

  const activeClientHistory = activeClient
    ? history.filter((h) => h.clientId === activeClient.id).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const activeClientExerciseNames = Array.from(new Set(activeClientHistory.map((h) => h.exerciseName)));
  const activeBilling = activeClient?.billing || null;
  const activeBillingOverdue =
    activeBilling && !activeBilling.paid && activeBilling.dueDate && activeBilling.dueDate < getTodayStr(0);

  const totalPaidAmount = clients.reduce(
    (sum, c) => (c.billing && c.billing.paid ? sum + (Number(c.billing.amount) || 0) : sum),
    0
  );
  const totalUnpaidAmount = clients.reduce(
    (sum, c) => (c.billing && !c.billing.paid && Number(c.billing.amount) > 0 ? sum + (Number(c.billing.amount) || 0) : sum),
    0
  );
  const clientsToCollect = clients.filter((c) => c.billing && !c.billing.paid && Number(c.billing.amount) > 0);

  const handleSavePrivateCoachDetails = async () => {
    if (!activeClient) return;
    await saveClientData({
      ...activeClient,
      coachPrivateNote: privateNoteDraft.trim(),
      birthDate: birthDateDraft
    });
    showToast('Promemoria privato e compleanno salvati!');
  };

  const handleSaveStudioAnnouncement = async (e) => {
    e.preventDefault();
    await saveSettings({ ...coachSettings, studioAnnouncement: announcementDraft.trim() });
    showToast(announcementDraft.trim() ? 'Comunicazione pubblicata alle atlete!' : 'Comunicazione rimossa.');
  };

  const handleClearStudioAnnouncement = async () => {
    setAnnouncementDraft('');
    await saveSettings({ ...coachSettings, studioAnnouncement: '' });
    showToast('Bacheca svuotata: ora non occupa spazio alle atlete.');
  };

  const handleAddHolidayRange = async (e) => {
    e.preventDefault();
    const datesToAdd = expandDateRange(holidayForm.startDate, holidayForm.endDate);
    if (datesToAdd.length === 0) return;

    const existingMap = new Map((coachSettings.blockedDates || []).map((b) => [b.date, b]));
    datesToAdd.forEach((d) => {
      existingMap.set(d, { date: d, reason: holidayForm.reason.trim() || 'Ferie / Studio Chiuso' });
    });

    const nextBlocked = Array.from(existingMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    await saveSettings({ ...coachSettings, blockedDates: nextBlocked });
    showToast(`Bloccati ${datesToAdd.length} ${datesToAdd.length === 1 ? 'giorno' : 'giorni'} per ferie/chiusura!`);
  };

  const handleRemoveBlockedDate = async (dateStr) => {
    const nextBlocked = (coachSettings.blockedDates || []).filter((b) => b.date !== dateStr);
    await saveSettings({ ...coachSettings, blockedDates: nextBlocked });
    showToast('Giorno riaperto alle prenotazioni.');
  };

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

    const dayHeaderRegex = /^(?:giorno|allenamento|seduta|scheda|day)\s+[a-z0-9]+/i;
    const hasMultipleDays = lines.filter((l) => dayHeaderRegex.test(l)).length >= 2;

    let nextArchives = [...(activeClient.archivedWorkouts || [])];
    if (replaceExistingOnPaste && archiveBeforePaste && (activeClient.workouts || []).length > 0) {
      nextArchives = [buildArchiveSnapshot(activeClient), ...nextArchives];
    }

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

      await saveClientData({ ...activeClient, workouts: finalWorkouts, archivedWorkouts: nextArchives });
      showToast(`Importati ${parsedDays.length} giorni${replaceExistingOnPaste && archiveBeforePaste ? ' (vecchia scheda archiviata)' : ''}!`);
    } else {
      const exerciseLines = lines.filter((l, idx) => !(idx === 0 && dayHeaderRegex.test(l)));
      const newExercises = exerciseLines.map((line, idx) => parseExerciseLine(line, idx));

      const updatedWorkouts = (activeClient.workouts || []).map((w) => {
        if (w.id !== pasteModalWorkoutId) return w;
        return {
          ...w,
          exercises: replaceExistingOnPaste ? newExercises : [...w.exercises, ...newExercises]
        };
      });

      await saveClientData({ ...activeClient, workouts: updatedWorkouts, archivedWorkouts: nextArchives });
      showToast(`Importati ${newExercises.length} esercizi${replaceExistingOnPaste && archiveBeforePaste ? ' (vecchia scheda archiviata)' : ''}!`);
    }

    setPastedText('');
    setPasteModalWorkoutId(null);
  };

  const handleSaveWorkoutSession = async (workout) => {
    if (!activeClient) return;
    const today = getTodayStr(0);
    for (const ex of workout.exercises) {
      const recorded = normalizeSetReps(ex).filter((r) => String(r).trim() !== '');
      const repsSummary = recorded.length > 0 ? recorded.join('-') : ex.reps;
      await logHistoryEntry({
        clientId: activeClient.id,
        exerciseName: ex.name,
        weight: Number(ex.weight),
        reps: repsSummary,
        date: today
      });
    }
    showToast(`Carichi e colpi salvati nello storico di ${activeClient.name}!`);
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
      coachPrivateNote: '',
      birthDate: '',
      referralsCount: 0,
      referralBonusSessions: 0,
      billing: {
        lessonsCount: 8,
        lessonsUsed: 0,
        amount: 160,
        dueDate: getTodayStr(30),
        paid: false
      },
      checkIns: [],
      archivedWorkouts: [],
      workouts: [
        {
          id: 'w_' + Date.now(),
          dayName: 'Giorno A — Scheda Base',
          exercises: [
            { id: 'e_' + Date.now(), name: 'Squat Bilanciere', sets: '4', reps: '10', weight: 30, rest: '90s', note: '', setReps: ['', '', '', ''] }
          ]
        }
      ]
    };

    if (!isFirebaseConfigured) {
      let next = [...clients, created];
      if (newClientForm.referredByClientId) {
        next = next.map((c) => {
          if (c.id !== newClientForm.referredByClientId) return c;
          const curB = c.billing || { lessonsCount: 8, lessonsUsed: 0, amount: 160, dueDate: getTodayStr(30), paid: false };
          return {
            ...c,
            referralsCount: (Number(c.referralsCount) || 0) + 1,
            referralBonusSessions: (Number(c.referralBonusSessions) || 0) + 1,
            billing: { ...curB, lessonsCount: (Number(curB.lessonsCount) || 0) + 1 }
          };
        });
      }
      setClients(next);
      localStorage.setItem('fc_clients', JSON.stringify(next));
    } else {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'clients', id), created);
      if (newClientForm.referredByClientId) {
        const refClient = clients.find((c) => c.id === newClientForm.referredByClientId);
        if (refClient) {
          await handleValidateReferralBonus(refClient);
        }
      }
    }

    setActiveClientId(id);
    setNewClientForm({ name: '', password: '', goal: '', notes: '', referredByClientId: '' });
    setShowNewClientModal(false);
    showToast(
      newClientForm.referredByClientId
        ? 'Atleta aggiunta + 1 seduta omaggio accreditata a chi l’ha invitata!'
        : 'Nuova atleta aggiunta!'
    );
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
    const count = getSetsCount(newExForm.sets);
    const updatedWorkouts = activeClient.workouts.map((w) => {
      if (w.id !== showAddExerciseModal) return w;
      return {
        ...w,
        exercises: [
          ...w.exercises,
          { id: 'ex_' + Date.now(), ...newExForm, weight: Number(newExForm.weight), setReps: Array(count).fill('') }
        ]
      };
    });
    await saveClientData({ ...activeClient, workouts: updatedWorkouts });
    setNewExForm({ name: '', sets: '4', reps: '12', weight: 10, rest: '60s', note: '', videoUrl: '' });
    setShowAddExerciseModal(null);
    showToast('Esercizio aggiunto alla scheda!');
  };

  const handleAddVideoToLibrary = async (e) => {
    e.preventDefault();
    if (!videoForm.title.trim() || !videoForm.url.trim()) return;
    const newVid = {
      id: 'vid_' + Date.now(),
      title: videoForm.title.trim(),
      category: videoForm.category,
      url: videoForm.url.trim()
    };
    const nextLib = [newVid, ...(coachSettings.videoLibrary || [])];
    await saveSettings({ ...coachSettings, videoLibrary: nextLib });
    setVideoForm({ title: '', category: videoForm.category, url: '' });
    showToast('Video aggiunto alla videoteca!');
  };

  const handleDeleteVideoFromLibrary = async (vidId) => {
    const nextLib = (coachSettings.videoLibrary || []).filter((v) => v.id !== vidId);
    await saveSettings({ ...coachSettings, videoLibrary: nextLib });
    showToast('Video rimosso dalla videoteca.');
  };

  const copyInvite = (client) => {
    const appUrl = window.location.origin;
    const text = `Ciao ${client.name.split(' ')[0]}! Ecco il link per accedere al tuo spazio Body Room Lab:\n${appUrl}\n\nNome e Cognome: ${client.name}\nPassword: ${client.password}`;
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

  const activeClientChecksChronological = activeClient
    ? [...(activeClient.checkIns || [])].slice(0, 4).reverse()
    : [];

  return (
    <div style={GYM_BG_STYLE} className="min-h-screen text-zinc-100 pb-24">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-amber-500/40 text-white text-sm px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-amber-400" />
          {toast}
        </div>
      )}

      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4"
        >
          <img src={lightboxImg} alt="Check" className="max-h-[85vh] max-w-full rounded-2xl object-contain border border-zinc-800" />
        </div>
      )}

      <header className="bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80 px-5 pt-6 pb-5">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BRLMonogramLogo className="w-11 h-11 shrink-0 filter drop-shadow-[0_2px_8px_rgba(245,158,11,0.15)]" />
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">Body Room Lab</h1>
              <p className="text-[11px] text-amber-400 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Studio Boutique Console
              </p>
            </div>
          </div>
          {todayLogsCount > 0 && (
            <button
              onClick={() => setCoachTab('dashboard')}
              className="bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {todayLogsCount} eventi oggi
            </button>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-5 space-y-5">
        {coachTab === 'agenda' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                  <Wallet className="w-4 h-4" /> Controllo Economico Mensile
                </span>
                <span className="text-[11px] text-zinc-400">{clients.length} atlete</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-emerald-300">Incassato (Saldato)</p>
                  <p className="text-xl font-extrabold text-emerald-400">{totalPaidAmount} €</p>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-amber-300">Da Incassare</p>
                  <p className="text-xl font-extrabold text-amber-400">{totalUnpaidAmount} €</p>
                </div>
              </div>

              {clientsToCollect.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-bold text-zinc-400">Da saldare / in scadenza:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {clientsToCollect.map((c) => {
                      const overdue = c.billing.dueDate && c.billing.dueDate < getTodayStr(0);
                      return (
                        <button
                          key={c.id}
                          onClick={() => {
                            setActiveClientId(c.id);
                            setCoachTab('clients');
                          }}
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                            overdue
                              ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                              : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                          }`}
                        >
                          {c.name.split(' ')[0]} ({c.billing.amount} € • {formatDateIt(c.billing.dueDate).slice(0, 5)})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                  <CalendarIcon className="w-4 h-4" /> Prospetto Mensile
                </span>
                <button
                  onClick={() => setShowMonthGrid(!showMonthGrid)}
                  className="text-[11px] font-semibold text-zinc-400 hover:text-amber-400"
                >
                  {showMonthGrid ? 'Nascondi' : 'Mostra'}
                </button>
              </div>

              {showMonthGrid && (
                <>
                  <div className="flex items-center justify-between bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-800">
                    <button onClick={() => shiftCalendarMonth(-1)} className="p-1 text-zinc-400 hover:text-white">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-extrabold uppercase text-white capitalize">{monthLabelIt}</span>
                    <button onClick={() => shiftCalendarMonth(1)} className="p-1 text-zinc-400 hover:text-white">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((d) => (
                      <div key={d} className="text-[10px] font-bold text-zinc-500 py-1">{d}</div>
                    ))}
                    {Array.from({ length: firstWeekdayOffset }).map((_, i) => (
                      <div key={`empty_${i}`} />
                    ))}
                    {Array.from({ length: daysInMonthCount }, (_, idx) => {
                      const dayNum = idx + 1;
                      const dateStr = `${calendarMonth}-${String(dayNum).padStart(2, '0')}`;
                      const count = appointments.filter(
                        (a) => a.date === dateStr && a.status !== 'cancelled' && a.status !== 'late_cancelled'
                      ).length;
                      const isSelected = selectedDate === dateStr;
                      const isBlocked = Boolean(getBlockedInfo(dateStr));
                      return (
                        <button
                          key={dateStr}
                          onClick={() => setSelectedDate(dateStr)}
                          className={`py-1.5 rounded-xl text-xs font-bold border flex flex-col items-center justify-center transition ${
                            isSelected
                              ? isBlocked
                                ? 'bg-rose-500 text-white border-rose-400 shadow'
                                : 'bg-amber-400 text-zinc-950 border-amber-400 shadow'
                              : isBlocked
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                              : 'bg-zinc-950/80 text-zinc-200 border-zinc-800 hover:border-amber-400/50'
                          }`}
                        >
                          <span>{dayNum}</span>
                          <span
                            className={`text-[9px] leading-none mt-0.5 ${
                              isSelected
                                ? isBlocked
                                  ? 'text-white font-extrabold'
                                  : 'text-zinc-900 font-extrabold'
                                : isBlocked
                                ? 'text-rose-400 font-bold'
                                : 'text-amber-400'
                            }`}
                          >
                            {isBlocked ? 'Ferie' : count > 0 ? `${count} app.` : '·'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between bg-zinc-900/90 p-3 rounded-2xl border border-zinc-800 shadow-lg">
              <button
                onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00');
                  d.setDate(d.getDate() - 1);
                  const nextStr = d.toISOString().split('T')[0];
                  setSelectedDate(nextStr);
                  setCalendarMonth(nextStr.slice(0, 7));
                }}
                className="p-2 rounded-xl hover:bg-zinc-800 text-zinc-300"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-center">
                <p className="text-xs font-bold text-amber-400 uppercase">{getDayNameIt(selectedDate)}</p>
                <p className="font-extrabold text-white">{formatDateIt(selectedDate)}</p>
              </div>
              <button
                onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00');
                  d.setDate(d.getDate() + 1);
                  const nextStr = d.toISOString().split('T')[0];
                  setSelectedDate(nextStr);
                  setCalendarMonth(nextStr.slice(0, 7));
                }}
                className="p-2 rounded-xl hover:bg-zinc-800 text-zinc-300"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {selectedDateBlocked && (
              <div className="bg-rose-500/15 border border-rose-500/40 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CalendarOff className="w-5 h-5 text-rose-400 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold text-rose-300">Giornata Bloccata (Prenotazioni Sospese)</p>
                    <p className="text-[11px] text-zinc-300">{selectedDateBlocked.reason}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveBlockedDate(selectedDate)}
                  className="text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200 px-2.5 py-1.5 rounded-xl shrink-0"
                >
                  Riapri
                </button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <h2 className="font-bold text-zinc-200 text-sm">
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
                className="bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 text-xs font-extrabold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                <Plus className="w-4 h-4 text-zinc-950" /> Nuovo Appuntamento
              </button>
            </div>

            {dayAppointments.length === 0 ? (
              <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-8 text-center">
                <Clock className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-zinc-300">Nessun appuntamento in questa data</p>
                <p className="text-xs text-zinc-500 mt-1">Le ragazze possono prenotarsi autonomamente negli orari liberi.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {dayAppointments.map((appt) => {
                  const isLate = appt.status === 'late_cancelled';
                  const isDone = appt.status === 'completed';
                  return (
                    <div
                      key={appt.id}
                      className={`bg-zinc-900/90 rounded-2xl border p-4 shadow-lg transition ${
                        isDone
                          ? 'border-emerald-500/40'
                          : isLate
                          ? 'border-rose-500/40'
                          : 'border-zinc-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="bg-zinc-950 border border-amber-500/30 text-amber-400 font-extrabold text-sm px-3 py-2 rounded-xl">
                            {appt.time}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-white">{appt.clientName}</h3>
                              {isLate && (
                                <span className="text-[10px] font-bold bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full">
                                  Disdetta &lt;24h (Scalata)
                                </span>
                              )}
                              {isDone && (
                                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                                  Svolta ✓
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-400">{appt.workoutDay}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {!isLate && (
                            <button
                              onClick={() => handleCompleteAppointmentWithConfirm(appt)}
                              className={`p-2 rounded-lg ${
                                isDone
                                  ? 'text-emerald-400 bg-emerald-500/15'
                                  : 'text-zinc-500 hover:text-emerald-400 hover:bg-emerald-500/10'
                              }`}
                              title="Conferma lezione svolta e scala 1 dal pacchetto"
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </button>
                          )}
                          <button
                            onClick={() => deleteAppointment(appt.id)}
                            className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                            title="Elimina"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-zinc-800 flex justify-end">
                        <button
                          onClick={() => {
                            setActiveClientId(appt.clientId);
                            setCoachTab('clients');
                          }}
                          className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                        >
                          <Dumbbell className="w-3.5 h-3.5" /> Apri Scheda & Aggiorna Carichi →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {coachTab === 'clients' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {clients.map((c) => {
                const unpaid = c.billing && c.billing.amount > 0 && !c.billing.paid;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveClientId(c.id)}
                    className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      activeClient?.id === c.id
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                        : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
                    }`}
                  >
                    {c.name}
                    {unpaid && <span className="w-2 h-2 rounded-full bg-rose-500" title="Pagamento da saldare" />}
                  </button>
                );
              })}
              <button
                onClick={() => setShowNewClientModal(true)}
                className="shrink-0 px-3 py-2 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Nuova
              </button>
            </div>

            {activeClient && (
              <>
                <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 overflow-hidden shadow-xl">
                  <div className="bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950/30 border-b border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 flex items-center justify-center font-extrabold text-base">
                        {activeClient.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h2 className="font-bold text-base text-white">{activeClient.name}</h2>
                        <p className="text-xs text-zinc-400">{activeClient.goal}</p>
                        <p className="text-[11px] text-amber-400 mt-0.5">
                          Password App: <strong>{activeClient.password}</strong> • Codice Invito:{' '}
                          <strong>{getClientReferralCode(activeClient)}</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyInvite(activeClient)}
                        className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5"
                      >
                        {copiedId === activeClient.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        Invito WhatsApp
                      </button>
                      <button
                        onClick={() => handleDeleteClient(activeClient)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 bg-zinc-950 border border-zinc-800"
                        title="Elimina Atleta"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* PROMEMORIA PRIVATO COACH + COMPLEANNO RISERVATO */}
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                          <StickyNote className="w-4 h-4 text-amber-400" /> Promemoria & Dati Riservati Coach
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/80 bg-zinc-950/70 px-2 py-0.5 rounded-full">
                          Invisibile all’atleta
                        </span>
                      </div>

                      <textarea
                        rows={2}
                        value={privateNoteDraft}
                        onChange={(e) => setPrivateNoteDraft(e.target.value)}
                        placeholder="Appunti tecnici, fastidi fisici o cose da controllare nella prossima seduta..."
                        className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-2">
                          <Cake className="w-4 h-4 text-amber-400 shrink-0" />
                          <span className="text-[11px] font-semibold text-zinc-300">Compleanno:</span>
                          <input
                            type="date"
                            value={birthDateDraft}
                            onChange={(e) => setBirthDateDraft(e.target.value)}
                            className="bg-zinc-950 border border-zinc-800 text-white rounded-lg px-2.5 py-1 text-xs"
                          />
                        </div>

                        {(privateNoteDraft !== (activeClient.coachPrivateNote || '') ||
                          birthDateDraft !== (activeClient.birthDate || '')) && (
                          <button
                            type="button"
                            onClick={handleSavePrivateCoachDetails}
                            className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold px-3.5 py-1.5 rounded-xl"
                          >
                            Salva Dati Coach
                          </button>
                        )}
                      </div>
                    </div>

                    {/* PROGRAMMA PORTA UN'AMICA - CONVALIDA COACH */}
                    <div className="bg-zinc-950/90 rounded-2xl p-3.5 border border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Gift className="w-4 h-4 text-amber-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-white">
                            Porta un'Amica ({Number(activeClient.referralsCount) || 0} inviti)
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            Sedute omaggio accreditate: <strong className="text-amber-400">{Number(activeClient.referralBonusSessions) || 0}</strong>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleValidateReferralBonus(activeClient)}
                        className="text-xs font-extrabold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-3 py-1.5 rounded-xl"
                      >
                        +1 Invito Convalidato
                      </button>
                    </div>

                    <div className="bg-zinc-950/90 rounded-2xl p-3.5 border border-zinc-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-amber-400" />
                          <span className="text-xs font-bold text-white">Piano Mensile & Conteggio Lezioni</span>
                        </div>
                        {activeBilling ? (
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              activeBilling.paid
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : activeBillingOverdue
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {activeBilling.paid ? 'Saldato' : activeBillingOverdue ? 'Scaduto' : 'Da Saldare'}
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-500">Non impostato</span>
                        )}
                      </div>

                      {activeBilling && (
                        <div className="space-y-1.5">
                          <p className="text-xs text-zinc-300">
                            Lezioni usate: <strong className="text-amber-400">{Number(activeBilling.lessonsUsed) || 0} / {activeBilling.lessonsCount}</strong> • Importo:{' '}
                            <strong className="text-white">{activeBilling.amount} €</strong> • Scadenza:{' '}
                            <strong className="text-white">{formatDateIt(activeBilling.dueDate)}</strong>
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleAdjustLessonsUsed(activeClient, -1)}
                              className="text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200 px-2.5 py-1 rounded-lg hover:bg-zinc-800"
                            >
                              -1 Lezione
                            </button>
                            <button
                              onClick={() => handleAdjustLessonsUsed(activeClient, +1)}
                              className="text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200 px-2.5 py-1 rounded-lg hover:bg-zinc-800"
                            >
                              +1 Lezione Usata
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() => {
                            setBillingForm(
                              activeBilling
                                ? { lessonsUsed: 0, ...activeBilling }
                                : {
                                    lessonsCount: 8,
                                    lessonsUsed: 0,
                                    amount: 160,
                                    dueDate: getTodayStr(30),
                                    paid: false
                                  }
                            );
                            setShowBillingModal(true);
                          }}
                          className="text-xs font-extrabold bg-amber-400 text-zinc-950 px-3 py-1.5 rounded-xl"
                        >
                          {activeBilling ? 'Modifica Piano' : 'Imposta Piano Mensile'}
                        </button>

                        {activeBilling && (
                          <>
                            <button
                              onClick={() => handleToggleBillingPaid(activeClient)}
                              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border ${
                                activeBilling.paid
                                  ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
                                  : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                              }`}
                            >
                              {activeBilling.paid ? 'Segna Da Saldare' : 'Segna Saldato ✓'}
                            </button>

                            <button
                              onClick={() => handleRenewNextMonth(activeClient)}
                              className="text-xs font-semibold bg-zinc-900 border border-zinc-700 text-zinc-300 px-3 py-1.5 rounded-xl"
                            >
                              +1 Mese
                            </button>

                            <button
                              onClick={() => copyBillingReminder(activeClient)}
                              className="text-xs font-semibold bg-zinc-900 border border-zinc-700 text-zinc-300 px-3 py-1.5 rounded-xl flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" /> Promemoria
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setShowCheckInModal(true)}
                        className="text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" /> Check Foto 360° & Misure ({(activeClient.checkIns || []).length})
                      </button>
                      <button
                        onClick={() => {
                          setArchiveTitle(`Scheda del ${formatDateIt(getTodayStr(0))}`);
                          setShowArchiveModal(true);
                        }}
                        className="text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                      >
                        <Archive className="w-3.5 h-3.5 text-amber-400" /> Archivia Scheda
                      </button>
                      <button
                        onClick={() => {
                          setSelectedExerciseFilter('ALL');
                          setShowCoachHistoryModal(true);
                        }}
                        className="text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                      >
                        <History className="w-3.5 h-3.5 text-amber-400" /> Storico Carichi ({activeClientHistory.length})
                      </button>
                    </div>
                  </div>
                </div>

                {(activeClient.checkIns || []).length > 0 && (
                  <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-xs uppercase text-amber-400 flex items-center gap-1.5">
                        <Ruler className="w-4 h-4" /> Check Foto & Misure Salvati ({activeClient.checkIns.length})
                      </h3>
                      {activeClient.checkIns.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => setPhotoCompareMode(!photoCompareMode)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                            photoCompareMode
                              ? 'bg-amber-400 text-zinc-950 border-amber-400'
                              : 'bg-zinc-950 text-amber-300 border-zinc-800'
                          }`}
                        >
                          <Columns className="w-3.5 h-3.5" />
                          {photoCompareMode ? 'Confronto Multiplo Attivo' : 'Confronta Date'}
                        </button>
                      )}
                    </div>

                    {photoCompareMode && activeClient.checkIns.length >= 2 && (
                      <div className="bg-zinc-950 border border-amber-500/30 rounded-2xl p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-amber-400">
                            Confronto fino a {activeClientChecksChronological.length} check:
                          </span>
                          <div className="flex gap-1">
                            {[
                              { id: 'photoFront', label: 'Fronte' },
                              { id: 'photoSide', label: 'Profilo' },
                              { id: 'photoBack', label: 'Retro' }
                            ].map((ang) => (
                              <button
                                key={ang.id}
                                type="button"
                                onClick={() => setPhotoCompareAngle(ang.id)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  photoCompareAngle === ang.id
                                    ? 'bg-amber-400 text-zinc-950'
                                    : 'bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                {ang.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className={`grid gap-2 ${activeClientChecksChronological.length >= 3 ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2'}`}>
                          {activeClientChecksChronological.map((chk) => {
                            const imgSrc = chk[photoCompareAngle] || chk.photoFront || chk.photoSide || chk.photoBack;
                            return (
                              <div key={chk.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                                <div className="px-2 py-1 bg-zinc-950 border-b border-zinc-800 text-center">
                                  <p className="text-[10px] font-extrabold text-white">{formatDateIt(chk.date).slice(0, 5)}</p>
                                  {chk.weightKg && <p className="text-[9px] text-amber-400 font-bold">{chk.weightKg} kg</p>}
                                </div>
                                {imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={chk.date}
                                    onClick={() => setLightboxImg(imgSrc)}
                                    className="w-full h-32 object-cover cursor-pointer"
                                  />
                                ) : (
                                  <div className="w-full h-32 flex items-center justify-center text-[10px] text-zinc-600">
                                    Nessuna foto
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {activeClient.checkIns.map((chk) => (
                        <div key={chk.id} className="bg-zinc-950 rounded-xl p-3 border border-zinc-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">
                              {formatDateIt(chk.date)} {chk.weightKg ? `• ${chk.weightKg} kg` : ''}
                            </span>
                            <button
                              onClick={() => handleDeleteCheckIn(activeClient, chk.id)}
                              className="text-zinc-500 hover:text-rose-400 p-1"
                              title="Elimina check"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {(chk.waistCm || chk.hipsCm || chk.thighCm) && (
                            <p className="text-[11px] text-zinc-400">
                              {chk.waistCm ? `Vita: ${chk.waistCm}cm  ` : ''}
                              {chk.hipsCm ? `Fianchi: ${chk.hipsCm}cm  ` : ''}
                              {chk.thighCm ? `Coscia: ${chk.thighCm}cm` : ''}
                            </p>
                          )}
                          {(chk.photoFront || chk.photoSide || chk.photoBack) && (
                            <div className="grid grid-cols-3 gap-2">
                              {chk.photoFront && (
                                <div className="space-y-1">
                                  <img
                                    src={chk.photoFront}
                                    alt="Frontale"
                                    onClick={() => setLightboxImg(chk.photoFront)}
                                    className="w-full h-32 object-cover rounded-lg border border-zinc-800 cursor-pointer"
                                  />
                                  <p className="text-[10px] text-center font-semibold text-zinc-400">Frontale</p>
                                </div>
                              )}
                              {chk.photoSide && (
                                <div className="space-y-1">
                                  <img
                                    src={chk.photoSide}
                                    alt="Profilo"
                                    onClick={() => setLightboxImg(chk.photoSide)}
                                    className="w-full h-32 object-cover rounded-lg border border-zinc-800 cursor-pointer"
                                  />
                                  <p className="text-[10px] text-center font-semibold text-zinc-400">Profilo</p>
                                </div>
                              )}
                              {chk.photoBack && (
                                <div className="space-y-1">
                                  <img
                                    src={chk.photoBack}
                                    alt="Posteriore"
                                    onClick={() => setLightboxImg(chk.photoBack)}
                                    className="w-full h-32 object-cover rounded-lg border border-zinc-800 cursor-pointer"
                                  />
                                  <p className="text-[10px] text-center font-semibold text-zinc-400">Posteriore</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(activeClient.workouts || []).map((w) => (
                  <div key={w.id} className="bg-zinc-900/90 rounded-2xl border border-zinc-800 shadow-xl overflow-hidden">
                    <div className="bg-zinc-950 border-b border-zinc-800 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-sm text-white">{w.dayName}</h3>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setPasteModalWorkoutId(w.id);
                            setPastedText('');
                          }}
                          className="text-xs bg-amber-400 hover:bg-amber-300 text-zinc-950 px-2.5 py-1 rounded-lg font-extrabold flex items-center gap-1"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" /> Incolla Testo
                        </button>
                        <button
                          onClick={() => setShowAddExerciseModal(w.id)}
                          className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-2.5 py-1 rounded-lg flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Esercizio
                        </button>
                        {(activeClient.workouts || []).length > 1 && (
                          <button
                            onClick={() => handleDeleteWorkoutDay(w.id)}
                            className="p-1 text-zinc-500 hover:text-rose-400"
                            title="Elimina Giorno"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-zinc-800/80">
                      {w.exercises.map((ex) => {
                        const seriesArr = normalizeSetReps(ex);
                        const videoLink = findVideoForExercise(ex);
                        return (
                          <div key={ex.id} className="p-4 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-bold text-sm text-white">{ex.name}</p>
                                  {videoLink && (
                                    <a
                                      href={videoLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full"
                                    >
                                      <Play className="w-3 h-3 fill-amber-400" /> Video
                                    </a>
                                  )}
                                </div>
                                <p className="text-xs text-zinc-400">
                                  Target: {ex.sets} × {ex.reps} • Rec. {ex.rest}
                                </p>
                                {ex.note && <p className="text-[11px] text-amber-400/90 mt-0.5">{ex.note}</p>}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-lg font-extrabold text-amber-400">{ex.weight} kg</span>
                                <button
                                  onClick={() => handleDeleteExercise(w.id, ex.id)}
                                  className="p-1.5 text-zinc-600 hover:text-rose-400 rounded-lg"
                                  title="Rimuovi esercizio"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="bg-zinc-950/80 rounded-xl p-2.5 border border-zinc-800/80">
                              <p className="text-[11px] font-semibold text-zinc-400 mb-1.5">
                                Colpi effettuati per singola serie:
                              </p>
                              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                                {seriesArr.map((val, sIdx) => (
                                  <div key={sIdx} className="flex flex-col items-center">
                                    <span className="text-[10px] font-bold text-zinc-500 mb-0.5">
                                      S{sIdx + 1}
                                    </span>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      placeholder={String(ex.reps).split('-')[0]}
                                      value={val}
                                      onChange={(e) =>
                                        handleUpdateSetRep(activeClient, w.id, ex.id, sIdx, e.target.value)
                                      }
                                      className="w-full text-center bg-zinc-900 border border-zinc-700 rounded-lg py-1 text-xs font-bold text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] text-zinc-500">Aggiorna carico:</span>
                              <div className="flex items-center gap-1.5">
                                {[-2.5, -1, +1, +2.5].map((delta) => (
                                  <button
                                    key={delta}
                                    onClick={() => handleUpdateWeight(w.id, ex.id, delta)}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                                      delta > 0
                                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 active:bg-amber-500/25'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 active:bg-zinc-800'
                                    }`}
                                  >
                                    {delta > 0 ? `+${delta}` : delta}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-3 bg-zinc-950 border-t border-zinc-800">
                      <button
                        onClick={() => handleSaveWorkoutSession(w)}
                        className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 text-xs font-extrabold py-3 rounded-xl shadow-lg shadow-amber-500/15 transition"
                      >
                        Salva Sessione & Aggiorna Storico Carichi
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => setShowAddDayModal(true)}
                  className="w-full py-3 rounded-2xl border-2 border-dashed border-zinc-700 text-zinc-400 hover:border-amber-400 hover:text-amber-400 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" /> Aggiungi Giorno di Scheda (es. Giorno B / C)
                </button>

                {(activeClient.archivedWorkouts || []).length > 0 && (
                  <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
                    <h3 className="font-bold text-xs uppercase text-amber-400 flex items-center gap-1.5">
                      <Archive className="w-4 h-4 text-amber-400" />
                      Schede Archiviate di {activeClient.name} ({activeClient.archivedWorkouts.length})
                    </h3>
                    <div className="divide-y divide-zinc-800">
                      {activeClient.archivedWorkouts.map((arch) => {
                        const isOpen = expandedArchiveId === arch.id;
                        return (
                          <div key={arch.id} className="py-2.5 first:pt-0 last:pb-0">
                            <div className="flex items-center justify-between">
                              <button
                                onClick={() => setExpandedArchiveId(isOpen ? null : arch.id)}
                                className="text-left"
                              >
                                <p className="text-xs font-bold text-white">{arch.title}</p>
                                <p className="text-[11px] text-zinc-500">
                                  Salvata il {formatDateIt(arch.archivedDate)} • {(arch.workouts || []).length} giorni
                                </p>
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => setExpandedArchiveId(isOpen ? null : arch.id)}
                                  className="text-xs font-semibold text-amber-400"
                                >
                                  {isOpen ? 'Chiudi' : 'Apri'}
                                </button>
                                <button
                                  onClick={() => handleDeleteArchive(activeClient, arch.id)}
                                  className="p-1 text-zinc-500 hover:text-rose-400"
                                  title="Elimina da archivio"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div className="mt-2.5 space-y-2.5 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                                {(arch.workouts || []).map((aw) => (
                                  <div key={aw.id}>
                                    <p className="text-xs font-bold text-amber-400 mb-1">{aw.dayName}</p>
                                    <ul className="space-y-1">
                                      {(aw.exercises || []).map((aex) => (
                                        <li key={aex.id} className="text-[11px] text-zinc-300 flex justify-between">
                                          <span>
                                            • <strong>{aex.name}</strong> ({aex.sets}×{aex.reps})
                                          </span>
                                          <span className="font-bold text-white">{aex.weight} kg</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {coachTab === 'videos' && (
          <div className="space-y-4">
            <form onSubmit={handleAddVideoToLibrary} className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-amber-400" /> Videoteca Esecuzioni (YouTube)
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Salva qui i link YouTube (es. <em>Non in elenco</em>) con il nome dell'esercizio: quando scrivi lo stesso esercizio nella scheda di un'atleta, il tasto <strong className="text-amber-400">▶ Video</strong> compare in automatico!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  placeholder="Nome esercizio (es. Hip Thrust Bilanciere)"
                  value={videoForm.title}
                  onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                  className="bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                />
                <select
                  value={videoForm.category}
                  onChange={(e) => setVideoForm({ ...videoForm, category: e.target.value })}
                  className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                >
                  <option>Glutei & Gambe</option>
                  <option>Dorso & Spalle</option>
                  <option>Petto & Braccia</option>
                  <option>Core & Addome</option>
                  <option>Mobilità & Riscaldamento</option>
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  required
                  type="url"
                  placeholder="Incolla link YouTube (https://youtu.be/...)"
                  value={videoForm.url}
                  onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })}
                  className="flex-1 bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold px-4 rounded-xl shrink-0"
                >
                  Salva Video
                </button>
              </div>
            </form>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-xs uppercase text-amber-400">
                  Video Salvati ({(coachSettings.videoLibrary || []).length})
                </h3>
                <input
                  type="text"
                  placeholder="Cerca esercizio..."
                  value={videoSearch}
                  onChange={(e) => setVideoSearch(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3 py-1.5 text-xs w-44"
                />
              </div>

              {(coachSettings.videoLibrary || []).length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">
                  Nessun video ancora salvato. Aggiungi il primo link YouTube qui sopra!
                </p>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {(coachSettings.videoLibrary || [])
                    .filter((v) => v.title.toLowerCase().includes(videoSearch.toLowerCase()))
                    .map((v) => (
                      <div key={v.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-white">{v.title}</p>
                          <p className="text-[11px] text-zinc-500">{v.category}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href={v.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-amber-400" /> Apri
                          </a>
                          <button
                            onClick={() => handleDeleteVideoFromLibrary(v.id)}
                            className="p-1.5 text-zinc-500 hover:text-rose-400"
                            title="Elimina video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {coachTab === 'dashboard' && (
          <div className="space-y-4">
            {/* AVVISO COMPLEANNI IN ARRIVO ENTRO 3 GIORNI */}
            {upcomingBirthdays.length > 0 && (
              <div className="bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-zinc-900 border border-amber-400/45 rounded-2xl p-4 shadow-lg space-y-2">
                <div className="flex items-center gap-2">
                  <Cake className="w-4 h-4 text-amber-400" />
                  <h2 className="text-xs font-extrabold uppercase text-amber-300">
                    Compleanni in Arrivo
                  </h2>
                </div>
                <div className="space-y-1.5">
                  {upcomingBirthdays.map((b) => (
                    <div key={b.client.id} className="flex items-center justify-between bg-zinc-950/80 border border-zinc-800 px-3 py-2 rounded-xl text-xs">
                      <span className="font-bold text-white">
                        {b.client.name}{' '}
                        {b.turningAge ? <span className="text-zinc-400 font-normal">({b.turningAge} anni)</span> : ''}
                      </span>
                      <span className="font-extrabold text-amber-400">
                        {b.isToday ? 'OGGI! 🎂' : b.daysLeft === 1 ? 'Domani' : `Tra ${b.daysLeft} giorni (${b.formattedDayMonth})`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 text-center shadow-lg">
                <p className="text-[10px] font-bold uppercase text-zinc-400">Accessi App</p>
                <p className="text-xl font-extrabold text-amber-400 mt-1">
                  {activityLogs.filter((l) => l.type === 'login').length}
                </p>
              </div>
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 text-center shadow-lg">
                <p className="text-[10px] font-bold uppercase text-zinc-400">Video Visti</p>
                <p className="text-xl font-extrabold text-emerald-400 mt-1">
                  {activityLogs.filter((l) => l.type === 'video').length}
                </p>
              </div>
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 text-center shadow-lg">
                <p className="text-[10px] font-bold uppercase text-zinc-400">Prenotazioni</p>
                <p className="text-xl font-extrabold text-white mt-1">
                  {activeValidAppointments.length}
                </p>
              </div>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4" /> Giorni Preferiti dalle Atlete
                </h2>
                <span className="text-[11px] text-zinc-500">Su {activeValidAppointments.length} sedute</span>
              </div>

              <div className="space-y-2">
                {weekdayOrder.map((dayName) => {
                  const count = dayCountsMap[dayName] || 0;
                  const pct = activeValidAppointments.length > 0
                    ? Math.round((count / activeValidAppointments.length) * 100)
                    : 0;
                  const barWidth = Math.round((count / maxDayCount) * 100);
                  return (
                    <div key={dayName} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-zinc-200">{dayName}</span>
                        <span className="text-zinc-400">
                          <strong className="text-amber-400">{count}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-800">
                        <div
                          className="bg-gradient-to-r from-amber-400 to-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <h2 className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Fasce Orarie Più Richieste
              </h2>
              {sortedFavoriteTimes.length === 0 ? (
                <p className="text-xs text-zinc-500">Nessuna prenotazione registrata per calcolare gli orari preferiti.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {sortedFavoriteTimes.map(([timeSlot, count], idx) => (
                    <div
                      key={timeSlot}
                      className={`p-3 rounded-xl border ${
                        idx === 0
                          ? 'bg-amber-500/15 border-amber-500/40'
                          : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-white">{timeSlot}</span>
                        {idx === 0 && (
                          <span className="text-[9px] font-extrabold uppercase bg-amber-400 text-zinc-950 px-1.5 py-0.5 rounded">
                            Top
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        <strong className="text-amber-400">{count}</strong> {count === 1 ? 'prenotazione' : 'prenotazioni'}
                      </p>
                      <div className="w-full bg-zinc-900 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-amber-400 h-full"
                          style={{ width: `${Math.round((count / maxTimeCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <h2 className="text-xs font-extrabold uppercase text-white">Attività in Tempo Reale</h2>
                </div>
                {activityLogs.length > 0 && (
                  <button
                    onClick={handleClearActivityLogs}
                    className="text-[11px] text-zinc-500 hover:text-rose-400"
                  >
                    Svuota log
                  </button>
                )}
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'ALL', label: 'Tutti' },
                  { id: 'login', label: 'Accessi' },
                  { id: 'video', label: 'Video Visti' },
                  { id: 'booking', label: 'Prenotazioni' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDashFilter(tab.id)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                      dashFilter === tab.id
                        ? 'bg-amber-400 text-zinc-950'
                        : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredActivityLogs.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">
                  Nessuna attività registrata in questa categoria. Appena un’atleta entrerà nell’app, guarderà un video o prenoterà, apparirà qui in tempo reale.
                </p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {filteredActivityLogs.slice(0, 50).map((log) => {
                    const isVideo = log.type === 'video';
                    const isBooking = log.type === 'booking';
                    return (
                      <div
                        key={log.id}
                        className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-3 flex items-start justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                              isVideo
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : isBooking
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-zinc-800 text-zinc-300'
                            }`}
                          >
                            {isVideo ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : isBooking ? (
                              <CalendarIcon className="w-3.5 h-3.5" />
                            ) : (
                              <LogIn className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">{log.clientName}</p>
                            <p className="text-[11px] text-zinc-300">{log.details}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[11px] font-extrabold text-amber-400 block">{log.time}</span>
                          <span className="text-[10px] text-zinc-500">{formatDateIt(log.date).slice(0, 5)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {coachTab === 'barbell' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-4">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-400" /> Calcolatore Bilanciere & Percentuali
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Inserisci il peso di riferimento, tocca la percentuale e leggi subito quali dischi caricare per lato.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  1. Peso del Bilanciere
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { kg: 20, label: '20 kg', sub: 'Olimpico' },
                    { kg: 15, label: '15 kg', sub: 'Donna' },
                    { kg: 10, label: '10 kg', sub: 'Tecnico' },
                    { kg: 8, label: '8 kg', sub: 'EZ / Curvo' }
                  ].map((b) => (
                    <button
                      key={b.kg}
                      type="button"
                      onClick={() => setBarWeight(b.kg)}
                      className={`py-2 px-2 rounded-xl border text-center transition ${
                        barWeight === b.kg
                          ? 'bg-amber-400 text-zinc-950 border-amber-400 font-extrabold shadow'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <span className="block text-xs font-extrabold">{b.label}</span>
                      <span className={`block text-[9px] ${barWeight === b.kg ? 'text-zinc-900' : 'text-zinc-500'}`}>
                        {b.sub}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  2. Peso Riferimento / Massimale (kg)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBaseLoadKg((prev) => Math.max(0, (Number(prev) || 0) - 2.5))}
                    className="bg-zinc-950 border border-zinc-800 text-zinc-200 font-extrabold px-3.5 py-3 rounded-xl text-sm active:bg-zinc-800"
                  >
                    -2.5
                  </button>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={baseLoadKg}
                    onChange={(e) => setBaseLoadKg(e.target.value)}
                    className="flex-1 text-center bg-zinc-950 border border-zinc-800 text-white text-xl font-extrabold rounded-xl py-2.5 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setBaseLoadKg((prev) => (Number(prev) || 0) + 2.5)}
                    className="bg-zinc-950 border border-zinc-800 text-amber-400 font-extrabold px-3.5 py-3 rounded-xl text-sm active:bg-zinc-800"
                  >
                    +2.5
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  3. Percentuale di Carico Rapida
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[50, 60, 65, 70, 75, 80, 85, 90, 95, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setSelectedPct(pct)}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                        selectedPct === pct
                          ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 border-amber-400 shadow'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-amber-400/50'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-zinc-900/95 rounded-2xl border border-amber-500/30 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-zinc-400">
                    Carico Target ({selectedPct}% di {Number(baseLoadKg) || 0} kg)
                  </p>
                  <p className="text-3xl font-extrabold text-amber-400 mt-0.5">
                    {targetCalculatedKg} <span className="text-base text-zinc-300 font-bold">kg totali</span>
                  </p>
                </div>
                <div className="text-right bg-zinc-950 border border-zinc-800 px-3.5 py-2 rounded-2xl">
                  <p className="text-[10px] uppercase font-bold text-zinc-400">Per ogni lato</p>
                  <p className="text-lg font-extrabold text-white">{barbellResult.perSideKg} kg</p>
                </div>
              </div>

              {targetCalculatedKg < barWeight ? (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 p-3 rounded-xl text-center">
                  Il peso calcolato ({targetCalculatedKg} kg) è inferiore al peso del bilanciere selezionato ({barWeight} kg).
                </p>
              ) : barbellResult.plates.length === 0 ? (
                <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-xl text-center font-semibold">
                  Usa solo il bilanciere scarico da {barWeight} kg (nessun disco da aggiungere).
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-zinc-300 text-center">
                    Dischi da inserire su <span className="text-amber-400 underline">CIASCUN LATO</span>:
                  </p>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-center gap-1.5 overflow-x-auto min-h-[96px]">
                    <div className="h-3 w-12 bg-zinc-600 rounded-l-md shrink-0 flex items-center justify-center">
                      <span className="text-[8px] font-extrabold text-zinc-950">{barWeight}kg</span>
                    </div>
                    <div className="h-7 w-2 bg-zinc-400 rounded-sm shrink-0" />
                    {barbellResult.plates.map((p, i) => (
                      <div
                        key={`${p}_${i}`}
                        className={`px-2 rounded-md border font-extrabold text-xs flex items-center justify-center shrink-0 shadow ${getPlateBadgeStyle(p)}`}
                      >
                        {p}
                      </div>
                    ))}
                    <div className="h-3 w-4 bg-zinc-600 rounded-r-md shrink-0" />
                  </div>

                  <div className="flex flex-wrap justify-center gap-2">
                    {Object.entries(
                      barbellResult.plates.reduce((acc, p) => {
                        acc[p] = (acc[p] || 0) + 1;
                        return acc;
                      }, {})
                    ).map(([plateKg, qty]) => (
                      <span
                        key={plateKg}
                        className="bg-zinc-950 border border-zinc-800 text-xs font-bold text-white px-3 py-1.5 rounded-xl"
                      >
                        <strong className="text-amber-400">{qty}×</strong> disco da <strong>{plateKg} kg</strong>
                      </span>
                    ))}
                  </div>

                  {barbellResult.remainderKg > 0 && (
                    <p className="text-[11px] text-amber-300/90 text-center">
                      Carico reale con dischi standard: <strong>{barbellResult.actualTotalKg} kg</strong> (differenza {barbellResult.remainderKg} kg).
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {coachTab === 'settings' && (
          <div className="space-y-4">
            {/* BACHECA COMUNICAZIONI A COMPARSA */}
            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-amber-400" /> Bacheca Comunicazioni Studio
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Scrivi un avviso qui sotto per mostrarlo in cima all’app delle atlete. Se lo lasci vuoto o premi <strong className="text-zinc-200">Rimuovi</strong>, scompare senza lasciare alcuno spazio vuoto.
                </p>
              </div>

              <form onSubmit={handleSaveStudioAnnouncement} className="space-y-2.5">
                <textarea
                  rows={2}
                  value={announcementDraft}
                  onChange={(e) => setAnnouncementDraft(e.target.value)}
                  placeholder="Es. Sabato prossimo apertura straordinaria alle 8:30 oppure Ricordate le scarpe pulite di ricambio..."
                  className="w-full bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                />
                <div className="flex items-center justify-end gap-2">
                  {activeAnnouncement && (
                    <button
                      type="button"
                      onClick={handleClearStudioAnnouncement}
                      className="bg-zinc-950 border border-zinc-700 text-zinc-300 hover:text-rose-300 text-xs font-bold px-3.5 py-2 rounded-xl"
                    >
                      Rimuovi Avviso
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold px-4 py-2 rounded-xl"
                  >
                    Pubblica alle Atlete
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <CalendarOff className="w-4 h-4 text-rose-400" /> Ferie & Chiusura Studio
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Blocca uno o più giorni (ponti, ferie, festività): le atlete non potranno prenotarsi nelle date selezionate.
                </p>
              </div>

              <form onSubmit={handleAddHolidayRange} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">Dal giorno</label>
                    <input
                      type="date"
                      required
                      value={holidayForm.startDate}
                      onChange={(e) =>
                        setHolidayForm((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                          endDate: prev.endDate < e.target.value ? e.target.value : prev.endDate
                        }))
                      }
                      className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">Al giorno (incluso)</label>
                    <input
                      type="date"
                      required
                      min={holidayForm.startDate}
                      value={holidayForm.endDate}
                      onChange={(e) => setHolidayForm({ ...holidayForm, endDate: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Motivo (es. Ferie Estive, Festività...)"
                    value={holidayForm.reason}
                    onChange={(e) => setHolidayForm({ ...holidayForm, reason: e.target.value })}
                    className="flex-1 bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-rose-400"
                  />
                  <button
                    type="submit"
                    className="bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold px-4 py-2 rounded-xl shrink-0"
                  >
                    Blocca Date
                  </button>
                </div>
              </form>

              {blockedDatesList.length > 0 && (
                <div className="pt-2 border-t border-zinc-800 space-y-1.5">
                  <p className="text-[11px] font-bold text-zinc-400">Giorni attualmente bloccati ({blockedDatesList.length}):</p>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                    {blockedDatesList.map((b) => (
                      <span
                        key={b.date}
                        className="inline-flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-200 text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                      >
                        {formatDateIt(b.date)} ({b.reason})
                        <button
                          type="button"
                          onClick={() => handleRemoveBlockedDate(b.date)}
                          className="text-rose-400 hover:text-white font-extrabold ml-0.5"
                          title="Rimuovi blocco"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg">
              <h2 className="font-bold text-sm text-white mb-1">Capienza per Fascia Oraria</h2>
              <p className="text-xs text-zinc-400 mb-3">
                Scegli quante ragazze possono prenotare contemporaneamente la stessa ora (es. 2 per allenamenti in coppia).
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((cap) => (
                  <button
                    key={cap}
                    onClick={() => {
                      saveSettings({ ...coachSettings, maxAthletesPerSlot: cap });
                      showToast(`Capienza impostata a ${cap} ${cap === 1 ? 'atleta' : 'atlete'} per ora!`);
                    }}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                      maxPerSlot === cap
                        ? 'bg-amber-400 border-amber-400 text-zinc-950 shadow-sm'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {cap === 1 ? '1 Atleta (Singola)' : `${cap} Atlete / ora`}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg">
              <h2 className="font-bold text-sm text-white mb-1">Orari Prenotabili dalle Atlete (ogni 15 min)</h2>
              <p className="text-xs text-zinc-400 mb-4">
                Attiva gli orari di inizio lezione (es. 09:00, 09:15, 09:30...). Ogni fascia resta prenotabile fino a {maxPerSlot} {maxPerSlot === 1 ? 'atleta' : 'atlete'}.
              </p>

              <div className="space-y-5">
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
                    <div key={day.idx} className="border-b border-zinc-800 pb-4 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold text-zinc-200">{day.label}</p>
                        <span className="text-[11px] text-zinc-500">{activeSlots.length} attivi</span>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                        {DEFAULT_SLOTS.map((slot) => {
                          const enabled = activeSlots.includes(slot);
                          return (
                            <button
                              key={slot}
                              onClick={() => toggleSlotForDay(day.idx, slot)}
                              className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                                enabled
                                  ? 'bg-amber-400 text-zinc-950 font-bold'
                                  : 'bg-zinc-950 text-zinc-500 border border-zinc-800 hover:bg-zinc-800'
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

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <h2 className="font-bold text-sm text-white">Password & Sicurezza Coach</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={coachSettings.coachPassword}
                  onChange={(e) => saveSettings({ ...coachSettings, coachPassword: e.target.value })}
                  className="flex-1 bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={() => showToast('Password aggiornata!')}
                  className="bg-amber-400 text-zinc-950 text-xs font-extrabold px-4 rounded-xl"
                >
                  Salva
                </button>
              </div>
              <div className="pt-2 border-t border-zinc-800">
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4 text-zinc-400" /> Esci dalla Console Coach
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 px-1 py-2.5 flex justify-around items-center z-40">
        <button
          onClick={() => setCoachTab('agenda')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            coachTab === 'agenda' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <CalendarIcon className="w-5 h-5" />
          Agenda
        </button>
        <button
          onClick={() => setCoachTab('clients')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            coachTab === 'clients' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <Users className="w-5 h-5" />
          Atlete
        </button>
        <button
          onClick={() => setCoachTab('videos')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            coachTab === 'videos' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <Video className="w-5 h-5" />
          Video
        </button>
        <button
          onClick={() => setCoachTab('dashboard')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            coachTab === 'dashboard' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <Activity className="w-5 h-5" />
          Dashboard
        </button>
        <button
          onClick={() => setCoachTab('barbell')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            coachTab === 'barbell' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <Scale className="w-5 h-5" />
          Bilanciere
        </button>
        <button
          onClick={() => setCoachTab('settings')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            coachTab === 'settings' ? 'text-amber-400' : 'text-zinc-500'
          }`}
        >
          <Settings className="w-5 h-5" />
          Orari
        </button>
      </nav>

      {showCheckInModal && activeClient && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCheckIn} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-3.5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Check Foto 360° & Misure — {activeClient.name}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Carica le foto Frontale, Profilo e Posteriore insieme alle misure corporee.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Data Check</label>
                <input
                  type="date"
                  required
                  value={checkInForm.date}
                  onChange={(e) => setCheckInForm({ ...checkInForm, date: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Es. 58.5"
                  value={checkInForm.weightKg}
                  onChange={(e) => setCheckInForm({ ...checkInForm, weightKg: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Vita (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="66"
                  value={checkInForm.waistCm}
                  onChange={(e) => setCheckInForm({ ...checkInForm, waistCm: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Fianchi (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="96"
                  value={checkInForm.hipsCm}
                  onChange={(e) => setCheckInForm({ ...checkInForm, hipsCm: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Coscia (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="55"
                  value={checkInForm.thighCm}
                  onChange={(e) => setCheckInForm({ ...checkInForm, thighCm: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-zinc-950 border border-dashed border-zinc-700 rounded-xl p-2 text-center">
                <label className="block text-[10px] font-bold text-amber-400 mb-1">1. Frontale</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload('photoFront', e.target.files?.[0])}
                  className="text-[9px] w-full text-zinc-400"
                />
                {checkInForm.photoFront && (
                  <img src={checkInForm.photoFront} alt="Frontale" className="mt-1.5 h-20 w-full object-cover rounded-lg" />
                )}
              </div>
              <div className="bg-zinc-950 border border-dashed border-zinc-700 rounded-xl p-2 text-center">
                <label className="block text-[10px] font-bold text-amber-400 mb-1">2. Profilo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload('photoSide', e.target.files?.[0])}
                  className="text-[9px] w-full text-zinc-400"
                />
                {checkInForm.photoSide && (
                  <img src={checkInForm.photoSide} alt="Profilo" className="mt-1.5 h-20 w-full object-cover rounded-lg" />
                )}
              </div>
              <div className="bg-zinc-950 border border-dashed border-zinc-700 rounded-xl p-2 text-center">
                <label className="block text-[10px] font-bold text-amber-400 mb-1">3. Posteriore</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload('photoBack', e.target.files?.[0])}
                  className="text-[9px] w-full text-zinc-400"
                />
                {checkInForm.photoBack && (
                  <img src={checkInForm.photoBack} alt="Posteriore" className="mt-1.5 h-20 w-full object-cover rounded-lg" />
                )}
              </div>
            </div>

            <input
              placeholder="Commento coach (es. Ottima ricomposizione su fianchi e glutei)"
              value={checkInForm.note}
              onChange={(e) => setCheckInForm({ ...checkInForm, note: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2 text-xs"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCheckInModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button
                type="submit"
                disabled={uploadingPhoto}
                className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl disabled:opacity-50"
              >
                {uploadingPhoto ? 'Ottimizzazione...' : 'Salva Check'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showBillingModal && activeClient && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBilling} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Piano Mensile — {activeClient.name}</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Imposta pacchetto lezioni, lezioni già svolte, importo e scadenza.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Tot. Lezioni</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={billingForm.lessonsCount}
                  onChange={(e) => setBillingForm({ ...billingForm, lessonsCount: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Già Usate</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={billingForm.lessonsUsed ?? 0}
                  onChange={(e) => setBillingForm({ ...billingForm, lessonsUsed: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Importo (€)</label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  required
                  value={billingForm.amount}
                  onChange={(e) => setBillingForm({ ...billingForm, amount: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Data di scadenza</label>
              <input
                type="date"
                required
                value={billingForm.dueDate}
                onChange={(e) => setBillingForm({ ...billingForm, dueDate: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={billingForm.paid}
                onChange={(e) => setBillingForm({ ...billingForm, paid: e.target.checked })}
                className="rounded text-amber-400 focus:ring-amber-500"
              />
              Pagamento già saldato per questo mese
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowBillingModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Salva Piano
              </button>
            </div>
          </form>
        </div>
      )}

      {showArchiveModal && activeClient && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleArchiveCurrentPlan} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Archivia Scheda Attuale</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Salva una copia completa della scheda attuale di <strong className="text-white">{activeClient.name}</strong> nello storico.
              </p>
            </div>
            <input
              required
              placeholder="Nome scheda (es. Mesociclo Ottobre/Novembre)"
              value={archiveTitle}
              onChange={(e) => setArchiveTitle(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowArchiveModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Salva in Archivio
              </button>
            </div>
          </form>
        </div>
      )}

      {showCoachHistoryModal && activeClient && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-white">Storico Carichi — {activeClient.name}</h3>
              <button onClick={() => setShowCoachHistoryModal(false)} className="text-xs text-zinc-400 font-semibold">
                Chiudi
              </button>
            </div>

            <select
              value={selectedExerciseFilter}
              onChange={(e) => setSelectedExerciseFilter(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none"
            >
              <option value="ALL">Tutti gli esercizi ({activeClientHistory.length} registrazioni)</option>
              {activeClientExerciseNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <div className="overflow-y-auto space-y-2 pr-1 flex-1">
              {activeClientHistory.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  Nessun carico ancora salvato.
                </p>
              ) : (
                activeClientHistory
                  .filter((h) => selectedExerciseFilter === 'ALL' || h.exerciseName === selectedExerciseFilter)
                  .map((h) => (
                    <div key={h.id} className="flex items-center justify-between bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-xs">
                      <div>
                        <p className="font-bold text-white">{h.exerciseName}</p>
                        <p className="text-zinc-500">{formatDateIt(h.date)} • Colpi: {h.reps}</p>
                      </div>
                      <span className="font-extrabold text-amber-400 bg-amber-500/15 px-2.5 py-1 rounded-lg">
                        {h.weight} kg
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {pasteModalWorkoutId && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handlePasteWorkoutSubmit} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Incolla Scheda da Testo</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Incolla gli esercizi (uno per riga) da WhatsApp, Note o Word. Se incolli più giorni insieme (es. "Giorno A..." e "Giorno B..."), li crea tutti in automatico!
              </p>
            </div>

            <textarea
              required
              rows={7}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={`Esempio:\nHip Thrust Bilanciere 4x10 60kg rec 90s - pausa 2s\nSquat 4x8 50kg rec 90s\nLeg Curl 4x12 30kg rec 60s`}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-2xl p-3.5 text-xs font-mono focus:outline-none focus:border-amber-400"
            />

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceExistingOnPaste}
                  onChange={(e) => setReplaceExistingOnPaste(e.target.checked)}
                  className="rounded text-amber-400"
                />
                Sostituisci gli esercizi attuali
              </label>

              {replaceExistingOnPaste && (
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pl-5">
                  <input
                    type="checkbox"
                    checked={archiveBeforePaste}
                    onChange={(e) => setArchiveBeforePaste(e.target.checked)}
                    className="rounded text-amber-400"
                  />
                  Archivia prima automaticamente la vecchia scheda nello storico
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPasteModalWorkoutId(null)}
                className="px-4 py-2 text-sm text-zinc-400"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl"
              >
                Importa Scheda
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddDayModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddWorkoutDay} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Nuovo Giorno di Scheda</h3>
            <input
              required
              placeholder="Nome giorno (es. Giorno B — Upper & Core)"
              value={newDayName}
              onChange={(e) => setNewDayName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddDayModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Aggiungi Giorno
              </button>
            </div>
          </form>
        </div>
      )}

      {showNewClientModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateClient} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Aggiungi Nuova Atleta</h3>
            <input
              required
              placeholder="Nome e Cognome (es. Chiara Verdi)"
              value={newClientForm.name}
              onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              required
              placeholder="Password personale (es. chiara123)"
              value={newClientForm.password}
              onChange={(e) => setNewClientForm({ ...newClientForm, password: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              placeholder="Obiettivo (es. Glutei & Tonificazione)"
              value={newClientForm.goal}
              onChange={(e) => setNewClientForm({ ...newClientForm, goal: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Arriva tramite "Porta un'Amica"? (Opzionale)
              </label>
              <select
                value={newClientForm.referredByClientId}
                onChange={(e) => setNewClientForm({ ...newClientForm, referredByClientId: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
              >
                <option value="">Nessun codice invito</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    Invitata da {c.name} ({getClientReferralCode(c)}) — accredita +1 seduta omaggio
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewClientModal(false)}
                className="px-4 py-2 text-sm text-zinc-400"
              >
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Crea Profilo
              </button>
            </div>
          </form>
        </div>
      )}

      {showNewApptModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateAppointment} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Nuovo Appuntamento</h3>
            <select
              value={newApptForm.clientId}
              onChange={(e) => setNewApptForm({ ...newApptForm, clientId: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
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
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="time"
                step="900"
                value={newApptForm.time}
                onChange={(e) => setNewApptForm({ ...newApptForm, time: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewApptModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Prenota
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddExerciseModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddExercise} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Nuovo Esercizio</h3>
            <input
              required
              placeholder="Nome esercizio (es. Hip Thrust)"
              value={newExForm.name}
              onChange={(e) => setNewExForm({ ...newExForm, name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                placeholder="Serie (4)"
                value={newExForm.sets}
                onChange={(e) => setNewExForm({ ...newExForm, sets: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
              />
              <input
                placeholder="Rip (10-12)"
                value={newExForm.reps}
                onChange={(e) => setNewExForm({ ...newExForm, reps: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
              />
              <input
                type="number"
                step="0.5"
                placeholder="Kg"
                value={newExForm.weight}
                onChange={(e) => setNewExForm({ ...newExForm, weight: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
            <input
              placeholder="Note tecniche (opzionale)"
              value={newExForm.note}
              onChange={(e) => setNewExForm({ ...newExForm, note: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              type="url"
              placeholder="Link video YouTube specifico (opzionale)"
              value={newExForm.videoUrl}
              onChange={(e) => setNewExForm({ ...newExForm, videoUrl: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddExerciseModal(null)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Aggiungi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
<ul className="space-y-1">
                                  {(aw.exercises || []).map((aex) => (
                                    <li key={aex.id} className="text-[11px] text-zinc-300 flex justify-between">
                                      <span>
                                        • <strong>{aex.name}</strong> ({aex.sets}×{aex.reps})
                                      </span>
                                      <span className="font-bold text-white">{aex.weight} kg</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* AREA STUDIO (AGENDA, ATLETE, VIDEO, DASHBOARD, BILANCIERE, ORARI) */}
        {coachMode === 'studio' && coachTab === 'agenda' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                  <Wallet className="w-4 h-4" /> Controllo Economico Mensile
                </span>
                <span className="text-[11px] text-zinc-400">{studioClients.length} atlete</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-emerald-300">Incassato (Saldato)</p>
                  <p className="text-xl font-extrabold text-emerald-400">{totalPaidAmount} €</p>
                </div>
                <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-amber-300">Da Incassare</p>
                  <p className="text-xl font-extrabold text-amber-400">{totalUnpaidAmount} €</p>
                </div>
              </div>

              {clientsToCollect.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-bold text-zinc-400">Da saldare / in scadenza:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {clientsToCollect.map((c) => {
                      const overdue = c.billing.dueDate && c.billing.dueDate < getTodayStr(0);
                      return (
                        <button
                          key={c.id}
                          onClick={() => {
                            setActiveClientId(c.id);
                            setCoachTab('clients');
                          }}
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                            overdue
                              ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                              : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                          }`}
                        >
                          {c.name.split(' ')[0]} ({c.billing.amount} € • {formatDateIt(c.billing.dueDate).slice(0, 5)})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                  <CalendarIcon className="w-4 h-4" /> Prospetto Mensile
                </span>
                <button
                  onClick={() => setShowMonthGrid(!showMonthGrid)}
                  className="text-[11px] font-semibold text-zinc-400 hover:text-amber-400"
                >
                  {showMonthGrid ? 'Nascondi' : 'Mostra'}
                </button>
              </div>

              {showMonthGrid && (
                <>
                  <div className="flex items-center justify-between bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-800">
                    <button onClick={() => shiftCalendarMonth(-1)} className="p-1 text-zinc-400 hover:text-white">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-extrabold uppercase text-white capitalize">{monthLabelIt}</span>
                    <button onClick={() => shiftCalendarMonth(1)} className="p-1 text-zinc-400 hover:text-white">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((d) => (
                      <div key={d} className="text-[10px] font-bold text-zinc-500 py-1">{d}</div>
                    ))}
                    {Array.from({ length: firstWeekdayOffset }).map((_, i) => (
                      <div key={`empty_${i}`} />
                    ))}
                    {Array.from({ length: daysInMonthCount }, (_, idx) => {
                      const dayNum = idx + 1;
                      const dateStr = `${calendarMonth}-${String(dayNum).padStart(2, '0')}`;
                      const count = appointments.filter(
                        (a) => a.date === dateStr && a.status !== 'cancelled' && a.status !== 'late_cancelled'
                      ).length;
                      const isSelected = selectedDate === dateStr;
                      const isBlocked = Boolean(getBlockedInfo(dateStr));
                      return (
                        <button
                          key={dateStr}
                          onClick={() => setSelectedDate(dateStr)}
                          className={`py-1.5 rounded-xl text-xs font-bold border flex flex-col items-center justify-center transition ${
                            isSelected
                              ? isBlocked
                                ? 'bg-rose-500 text-white border-rose-400 shadow'
                                : 'bg-amber-400 text-zinc-950 border-amber-400 shadow'
                              : isBlocked
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                              : 'bg-zinc-950/80 text-zinc-200 border-zinc-800 hover:border-amber-400/50'
                          }`}
                        >
                          <span>{dayNum}</span>
                          <span
                            className={`text-[9px] leading-none mt-0.5 ${
                              isSelected
                                ? isBlocked
                                  ? 'text-white font-extrabold'
                                  : 'text-zinc-900 font-extrabold'
                                : isBlocked
                                ? 'text-rose-400 font-bold'
                                : 'text-amber-400'
                            }`}
                          >
                            {isBlocked ? 'Ferie' : count > 0 ? `${count} app.` : '·'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between bg-zinc-900/90 p-3 rounded-2xl border border-zinc-800 shadow-lg">
              <button
                onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00');
                  d.setDate(d.getDate() - 1);
                  const nextStr = d.toISOString().split('T')[0];
                  setSelectedDate(nextStr);
                  setCalendarMonth(nextStr.slice(0, 7));
                }}
                className="p-2 rounded-xl hover:bg-zinc-800 text-zinc-300"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-center">
                <p className="text-xs font-bold text-amber-400 uppercase">{getDayNameIt(selectedDate)}</p>
                <p className="font-extrabold text-white">{formatDateIt(selectedDate)}</p>
              </div>
              <button
                onClick={() => {
                  const d = new Date(selectedDate + 'T12:00:00');
                  d.setDate(d.getDate() + 1);
                  const nextStr = d.toISOString().split('T')[0];
                  setSelectedDate(nextStr);
                  setCalendarMonth(nextStr.slice(0, 7));
                }}
                className="p-2 rounded-xl hover:bg-zinc-800 text-zinc-300"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {selectedDateBlocked && (
              <div className="bg-rose-500/15 border border-rose-500/40 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CalendarOff className="w-5 h-5 text-rose-400 shrink-0" />
                  <div>
                    <p className="text-xs font-extrabold text-rose-300">Giornata Bloccata (Prenotazioni Sospese)</p>
                    <p className="text-[11px] text-zinc-300">{selectedDateBlocked.reason}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveBlockedDate(selectedDate)}
                  className="text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200 px-2.5 py-1.5 rounded-xl shrink-0"
                >
                  Riapri
                </button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <h2 className="font-bold text-zinc-200 text-sm">
                Appuntamenti ({dayAppointments.length})
              </h2>
              <button
                onClick={() => {
                  setNewApptForm({
                    clientId: studioClients[0]?.id || '',
                    date: selectedDate,
                    time: '10:00',
                    workoutDay: studioClients[0]?.workouts?.[0]?.dayName || ''
                  });
                  setShowNewApptModal(true);
                }}
                className="bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 text-xs font-extrabold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                <Plus className="w-4 h-4 text-zinc-950" /> Nuovo Appuntamento
              </button>
            </div>

            {dayAppointments.length === 0 ? (
              <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-8 text-center">
                <Clock className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-zinc-300">Nessun appuntamento in questa data</p>
                <p className="text-xs text-zinc-500 mt-1">Le ragazze possono prenotarsi autonomamente negli orari liberi.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {dayAppointments.map((appt) => {
                  const isLate = appt.status === 'late_cancelled';
                  const isDone = appt.status === 'completed';
                  return (
                    <div
                      key={appt.id}
                      className={`bg-zinc-900/90 rounded-2xl border p-4 shadow-lg transition ${
                        isDone
                          ? 'border-emerald-500/40'
                          : isLate
                          ? 'border-rose-500/40'
                          : 'border-zinc-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="bg-zinc-950 border border-amber-500/30 text-amber-400 font-extrabold text-sm px-3 py-2 rounded-xl">
                            {appt.time}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-white">{appt.clientName}</h3>
                              {isLate && (
                                <span className="text-[10px] font-bold bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full">
                                  Disdetta &lt;24h (Scalata)
                                </span>
                              )}
                              {isDone && (
                                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                                  Svolta ✓
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-400">{appt.workoutDay}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {!isLate && (
                            <button
                              onClick={() => handleCompleteAppointmentWithConfirm(appt)}
                              className={`p-2 rounded-lg ${
                                isDone
                                  ? 'text-emerald-400 bg-emerald-500/15'
                                  : 'text-zinc-500 hover:text-emerald-400 hover:bg-emerald-500/10'
                              }`}
                              title="Conferma lezione svolta e scala 1 dal pacchetto"
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </button>
                          )}
                          <button
                            onClick={() => deleteAppointment(appt.id)}
                            className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                            title="Elimina"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-zinc-800 flex justify-end">
                        <button
                          onClick={() => {
                            setActiveClientId(appt.clientId);
                            setCoachTab('clients');
                          }}
                          className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                        >
                          <Dumbbell className="w-3.5 h-3.5" /> Apri Scheda & Aggiorna Carichi →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {coachMode === 'studio' && coachTab === 'clients' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {studioClients.map((c) => {
                const unpaid = c.billing && c.billing.amount > 0 && !c.billing.paid;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveClientId(c.id)}
                    className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      activeClient?.id === c.id
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                        : 'bg-zinc-900 text-zinc-300 border border-zinc-800'
                    }`}
                  >
                    {c.name}
                    {unpaid && <span className="w-2 h-2 rounded-full bg-rose-500" title="Pagamento da saldare" />}
                  </button>
                );
              })}
              <button
                onClick={() => setShowNewClientModal(true)}
                className="shrink-0 px-3 py-2 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Nuova
              </button>
            </div>

            {activeClient && (
              <>
                <div className="bg-zinc-900/95 rounded-3xl border border-zinc-800 overflow-hidden shadow-xl">
                  <div className="bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950/30 border-b border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 flex items-center justify-center font-extrabold text-base">
                        {activeClient.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h2 className="font-bold text-base text-white">{activeClient.name}</h2>
                        <p className="text-xs text-zinc-400">{activeClient.goal}</p>
                        <p className="text-[11px] text-amber-400 mt-0.5">
                          Password App: <strong>{activeClient.password}</strong> • Codice Invito:{' '}
                          <strong>{getClientReferralCode(activeClient)}</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyInvite(activeClient)}
                        className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5"
                      >
                        {copiedId === activeClient.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        Invito WhatsApp
                      </button>
                      <button
                        onClick={() => handleDeleteClient(activeClient)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 bg-zinc-950 border border-zinc-800"
                        title="Elimina Atleta"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                          <StickyNote className="w-4 h-4 text-amber-400" /> Promemoria & Dati Riservati Coach
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400/80 bg-zinc-950/70 px-2 py-0.5 rounded-full">
                          Invisibile all’atleta
                        </span>
                      </div>

                      <textarea
                        rows={2}
                        value={privateNoteDraft}
                        onChange={(e) => setPrivateNoteDraft(e.target.value)}
                        placeholder="Appunti tecnici, fastidi fisici o cose da controllare nella prossima seduta..."
                        className="w-full bg-zinc-950/90 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-2">
                          <Cake className="w-4 h-4 text-amber-400 shrink-0" />
                          <span className="text-[11px] font-semibold text-zinc-300">Compleanno:</span>
                          <input
                            type="date"
                            value={birthDateDraft}
                            onChange={(e) => setBirthDateDraft(e.target.value)}
                            className="bg-zinc-950 border border-zinc-800 text-white rounded-lg px-2.5 py-1 text-xs"
                          />
                        </div>

                        {(privateNoteDraft !== (activeClient.coachPrivateNote || '') ||
                          birthDateDraft !== (activeClient.birthDate || '')) && (
                          <button
                            type="button"
                            onClick={handleSavePrivateCoachDetails}
                            className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold px-3.5 py-1.5 rounded-xl"
                          >
                            Salva Dati Coach
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="bg-zinc-950/90 rounded-2xl p-3.5 border border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Gift className="w-4 h-4 text-amber-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-white">
                            Porta un'Amica ({Number(activeClient.referralsCount) || 0} inviti)
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            Sedute omaggio accreditate: <strong className="text-amber-400">{Number(activeClient.referralBonusSessions) || 0}</strong>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleValidateReferralBonus(activeClient)}
                        className="text-xs font-extrabold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-3 py-1.5 rounded-xl"
                      >
                        +1 Invito Convalidato
                      </button>
                    </div>

                    <div className="bg-zinc-950/90 rounded-2xl p-3.5 border border-zinc-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-amber-400" />
                          <span className="text-xs font-bold text-white">Piano Mensile & Conteggio Lezioni</span>
                        </div>
                        {activeBilling ? (
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              activeBilling.paid
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : activeBillingOverdue
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {activeBilling.paid ? 'Saldato' : activeBillingOverdue ? 'Scaduto' : 'Da Saldare'}
                          </span>
                        ) : (
                          <span className="text-[11px] text-zinc-500">Non impostato</span>
                        )}
                      </div>

                      {activeBilling && (
                        <div className="space-y-1.5">
                          <p className="text-xs text-zinc-300">
                            Lezioni usate: <strong className="text-amber-400">{Number(activeBilling.lessonsUsed) || 0} / {activeBilling.lessonsCount}</strong> • Importo:{' '}
                            <strong className="text-white">{activeBilling.amount} €</strong> • Scadenza:{' '}
                            <strong className="text-white">{formatDateIt(activeBilling.dueDate)}</strong>
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleAdjustLessonsUsed(activeClient, -1)}
                              className="text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200 px-2.5 py-1 rounded-lg hover:bg-zinc-800"
                            >
                              -1 Lezione
                            </button>
                            <button
                              onClick={() => handleAdjustLessonsUsed(activeClient, +1)}
                              className="text-[11px] font-bold bg-zinc-900 border border-zinc-700 text-zinc-200 px-2.5 py-1 rounded-lg hover:bg-zinc-800"
                            >
                              +1 Lezione Usata
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() => {
                            setBillingForm(
                              activeBilling
                                ? { lessonsUsed: 0, ...activeBilling }
                                : {
                                    lessonsCount: 8,
                                    lessonsUsed: 0,
                                    amount: 160,
                                    dueDate: getTodayStr(30),
                                    paid: false
                                  }
                            );
                            setShowBillingModal(true);
                          }}
                          className="text-xs font-extrabold bg-amber-400 text-zinc-950 px-3 py-1.5 rounded-xl"
                        >
                          {activeBilling ? 'Modifica Piano' : 'Imposta Piano Mensile'}
                        </button>

                        {activeBilling && (
                          <>
                            <button
                              onClick={() => handleToggleBillingPaid(activeClient)}
                              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border ${
                                activeBilling.paid
                                  ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
                                  : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                              }`}
                            >
                              {activeBilling.paid ? 'Segna Da Saldare' : 'Segna Saldato ✓'}
                            </button>

                            <button
                              onClick={() => handleRenewNextMonth(activeClient)}
                              className="text-xs font-semibold bg-zinc-900 border border-zinc-700 text-zinc-300 px-3 py-1.5 rounded-xl"
                            >
                              +1 Mese
                            </button>

                            <button
                              onClick={() => copyBillingReminder(activeClient)}
                              className="text-xs font-semibold bg-zinc-900 border border-zinc-700 text-zinc-300 px-3 py-1.5 rounded-xl flex items-center gap-1"
                            >
                              <Copy className="w-3 h-3" /> Promemoria
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setShowCheckInModal(true)}
                        className="text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" /> Check Foto 360° & Misure ({(activeClient.checkIns || []).length})
                      </button>
                      <button
                        onClick={() => {
                          setArchiveTitle(`Scheda del ${formatDateIt(getTodayStr(0))}`);
                          setShowArchiveModal(true);
                        }}
                        className="text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                      >
                        <Archive className="w-3.5 h-3.5 text-amber-400" /> Archivia Scheda
                      </button>
                      <button
                        onClick={() => {
                          setSelectedExerciseFilter('ALL');
                          setShowCoachHistoryModal(true);
                        }}
                        className="text-xs font-semibold bg-zinc-950 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
                      >
                        <History className="w-3.5 h-3.5 text-amber-400" /> Storico Carichi ({subjectHistory.length})
                      </button>
                    </div>
                  </div>
                </div>

                {(activeClient.checkIns || []).length > 0 && (
                  <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-xs uppercase text-amber-400 flex items-center gap-1.5">
                        <Ruler className="w-4 h-4" /> Check Foto & Misure Salvati ({activeClient.checkIns.length})
                      </h3>
                      {activeClient.checkIns.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => setPhotoCompareMode(!photoCompareMode)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                            photoCompareMode
                              ? 'bg-amber-400 text-zinc-950 border-amber-400'
                              : 'bg-zinc-950 text-amber-300 border-zinc-800'
                          }`}
                        >
                          <Columns className="w-3.5 h-3.5" />
                          {photoCompareMode ? 'Confronto Multiplo Attivo' : 'Confronta Date'}
                        </button>
                      )}
                    </div>

                    {photoCompareMode && activeClient.checkIns.length >= 2 && (
                      <div className="bg-zinc-950 border border-amber-500/30 rounded-2xl p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-amber-400">
                            Confronto fino a {subjectChecksChronological.length} check:
                          </span>
                          <div className="flex gap-1">
                            {[
                              { id: 'photoFront', label: 'Fronte' },
                              { id: 'photoSide', label: 'Profilo' },
                              { id: 'photoBack', label: 'Retro' }
                            ].map((ang) => (
                              <button
                                key={ang.id}
                                type="button"
                                onClick={() => setPhotoCompareAngle(ang.id)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  photoCompareAngle === ang.id
                                    ? 'bg-amber-400 text-zinc-950'
                                    : 'bg-zinc-900 text-zinc-400'
                                }`}
                              >
                                {ang.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className={`grid gap-2 ${subjectChecksChronological.length >= 3 ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2'}`}>
                          {subjectChecksChronological.map((chk) => {
                            const imgSrc = chk[photoCompareAngle] || chk.photoFront || chk.photoSide || chk.photoBack;
                            return (
                              <div key={chk.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                                <div className="px-2 py-1 bg-zinc-950 border-b border-zinc-800 text-center">
                                  <p className="text-[10px] font-extrabold text-white">{formatDateIt(chk.date).slice(0, 5)}</p>
                                  {chk.weightKg && <p className="text-[9px] text-amber-400 font-bold">{chk.weightKg} kg</p>}
                                </div>
                                {imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={chk.date}
                                    onClick={() => setLightboxImg(imgSrc)}
                                    className="w-full h-32 object-cover cursor-pointer"
                                  />
                                ) : (
                                  <div className="w-full h-32 flex items-center justify-center text-[10px] text-zinc-600">
                                    Nessuna foto
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {activeClient.checkIns.map((chk) => (
                        <div key={chk.id} className="bg-zinc-950 rounded-xl p-3 border border-zinc-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">
                              {formatDateIt(chk.date)} {chk.weightKg ? `• ${chk.weightKg} kg` : ''}
                            </span>
                            <button
                              onClick={() => handleDeleteCheckIn(activeClient, chk.id)}
                              className="text-zinc-500 hover:text-rose-400 p-1"
                              title="Elimina check"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {(chk.waistCm || chk.hipsCm || chk.thighCm) && (
                            <p className="text-[11px] text-zinc-400">
                              {chk.waistCm ? `Vita: ${chk.waistCm}cm  ` : ''}
                              {chk.hipsCm ? `Fianchi: ${chk.hipsCm}cm  ` : ''}
                              {chk.thighCm ? `Coscia: ${chk.thighCm}cm` : ''}
                            </p>
                          )}
                          {(chk.photoFront || chk.photoSide || chk.photoBack) && (
                            <div className="grid grid-cols-3 gap-2">
                              {chk.photoFront && (
                                <div className="space-y-1">
                                  <img
                                    src={chk.photoFront}
                                    alt="Frontale"
                                    onClick={() => setLightboxImg(chk.photoFront)}
                                    className="w-full h-32 object-cover rounded-lg border border-zinc-800 cursor-pointer"
                                  />
                                  <p className="text-[10px] text-center font-semibold text-zinc-400">Frontale</p>
                                </div>
                              )}
                              {chk.photoSide && (
                                <div className="space-y-1">
                                  <img
                                    src={chk.photoSide}
                                    alt="Profilo"
                                    onClick={() => setLightboxImg(chk.photoSide)}
                                    className="w-full h-32 object-cover rounded-lg border border-zinc-800 cursor-pointer"
                                  />
                                  <p className="text-[10px] text-center font-semibold text-zinc-400">Profilo</p>
                                </div>
                              )}
                              {chk.photoBack && (
                                <div className="space-y-1">
                                  <img
                                    src={chk.photoBack}
                                    alt="Posteriore"
                                    onClick={() => setLightboxImg(chk.photoBack)}
                                    className="w-full h-32 object-cover rounded-lg border border-zinc-800 cursor-pointer"
                                  />
                                  <p className="text-[10px] text-center font-semibold text-zinc-400">Posteriore</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(activeClient.workouts || []).map((w) => (
                  <div key={w.id} className="bg-zinc-900/90 rounded-2xl border border-zinc-800 shadow-xl overflow-hidden">
                    <div className="bg-zinc-950 border-b border-zinc-800 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-sm text-white">{w.dayName}</h3>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setPasteModalWorkoutId(w.id);
                            setPastedText('');
                          }}
                          className="text-xs bg-amber-400 hover:bg-amber-300 text-zinc-950 px-2.5 py-1 rounded-lg font-extrabold flex items-center gap-1"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" /> Incolla Testo
                        </button>
                        <button
                          onClick={() => setShowAddExerciseModal(w.id)}
                          className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-2.5 py-1 rounded-lg flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Esercizio
                        </button>
                        {(activeClient.workouts || []).length > 1 && (
                          <button
                            onClick={() => handleDeleteWorkoutDay(w.id)}
                            className="p-1 text-zinc-500 hover:text-rose-400"
                            title="Elimina Giorno"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-zinc-800/80">
                      {w.exercises.map((ex) => {
                        const seriesArr = normalizeSetReps(ex);
                        const videoLink = findVideoForExercise(ex);
                        return (
                          <div key={ex.id} className="p-4 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-bold text-sm text-white">{ex.name}</p>
                                  {videoLink && (
                                    <a
                                      href={videoLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full"
                                    >
                                      <Play className="w-3 h-3 fill-amber-400" /> Video
                                    </a>
                                  )}
                                </div>
                                <p className="text-xs text-zinc-400">
                                  Target: {ex.sets} × {ex.reps} • Rec. {ex.rest}
                                </p>
                                {ex.note && <p className="text-[11px] text-amber-400/90 mt-0.5">{ex.note}</p>}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-lg font-extrabold text-amber-400">{ex.weight} kg</span>
                                <button
                                  onClick={() => handleDeleteExercise(w.id, ex.id)}
                                  className="p-1.5 text-zinc-600 hover:text-rose-400 rounded-lg"
                                  title="Rimuovi esercizio"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="bg-zinc-950/80 rounded-xl p-2.5 border border-zinc-800/80">
                              <p className="text-[11px] font-semibold text-zinc-400 mb-1.5">
                                Colpi effettuati per singola serie:
                              </p>
                              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                                {seriesArr.map((val, sIdx) => (
                                  <div key={sIdx} className="flex flex-col items-center">
                                    <span className="text-[10px] font-bold text-zinc-500 mb-0.5">
                                      S{sIdx + 1}
                                    </span>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      placeholder={String(ex.reps).split('-')[0]}
                                      value={val}
                                      onChange={(e) =>
                                        handleUpdateSetRep(activeClient, w.id, ex.id, sIdx, e.target.value)
                                      }
                                      className="w-full text-center bg-zinc-900 border border-zinc-700 rounded-lg py-1 text-xs font-bold text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] text-zinc-500">Aggiorna carico:</span>
                              <div className="flex items-center gap-1.5">
                                {[-2.5, -1, +1, +2.5].map((delta) => (
                                  <button
                                    key={delta}
                                    onClick={() => handleUpdateWeight(w.id, ex.id, delta)}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                                      delta > 0
                                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300 active:bg-amber-500/25'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 active:bg-zinc-800'
                                    }`}
                                  >
                                    {delta > 0 ? `+${delta}` : delta}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-3 bg-zinc-950 border-t border-zinc-800">
                      <button
                        onClick={() => handleSaveWorkoutSession(w)}
                        className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 text-xs font-extrabold py-3 rounded-xl shadow-lg shadow-amber-500/15 transition"
                      >
                        Salva Sessione & Aggiorna Storico Carichi
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => setShowAddDayModal(true)}
                  className="w-full py-3 rounded-2xl border-2 border-dashed border-zinc-700 text-zinc-400 hover:border-amber-400 hover:text-amber-400 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" /> Aggiungi Giorno di Scheda (es. Giorno B / C)
                </button>

                {(activeClient.archivedWorkouts || []).length > 0 && (
                  <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
                    <h3 className="font-bold text-xs uppercase text-amber-400 flex items-center gap-1.5">
                      <Archive className="w-4 h-4 text-amber-400" />
                      Schede Archiviate di {activeClient.name} ({activeClient.archivedWorkouts.length})
                    </h3>
                    <div className="divide-y divide-zinc-800">
                      {activeClient.archivedWorkouts.map((arch) => {
                        const isOpen = expandedArchiveId === arch.id;
                        return (
                          <div key={arch.id} className="py-2.5 first:pt-0 last:pb-0">
                            <div className="flex items-center justify-between">
                              <button
                                onClick={() => setExpandedArchiveId(isOpen ? null : arch.id)}
                                className="text-left"
                              >
                                <p className="text-xs font-bold text-white">{arch.title}</p>
                                <p className="text-[11px] text-zinc-500">
                                  Salvata il {formatDateIt(arch.archivedDate)} • {(arch.workouts || []).length} giorni
                                </p>
                              </button>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => setExpandedArchiveId(isOpen ? null : arch.id)}
                                  className="text-xs font-semibold text-amber-400"
                                >
                                  {isOpen ? 'Chiudi' : 'Apri'}
                                </button>
                                <button
                                  onClick={() => handleDeleteArchive(activeClient, arch.id)}
                                  className="p-1 text-zinc-500 hover:text-rose-400"
                                  title="Elimina da archivio"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {isOpen && (
                              <div className="mt-2.5 space-y-2.5 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                                {(arch.workouts || []).map((aw) => (
                                  <div key={aw.id}>
                                    <p className="text-xs font-bold text-amber-400 mb-1">{aw.dayName}</p>
                                    <ul className="space-y-1">
                                      {(aw.exercises || []).map((aex) => (
                                        <li key={aex.id} className="text-[11px] text-zinc-300 flex justify-between">
                                          <span>
                                            • <strong>{aex.name}</strong> ({aex.sets}×{aex.reps})
                                          </span>
                                          <span className="font-bold text-white">{aex.weight} kg</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {coachMode === 'studio' && coachTab === 'videos' && (
          <div className="space-y-4">
            <form onSubmit={handleAddVideoToLibrary} className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <Video className="w-4 h-4 text-amber-400" /> Videoteca Esecuzioni (YouTube)
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Salva qui i link YouTube (es. <em>Non in elenco</em>) con il nome dell'esercizio: quando scrivi lo stesso esercizio nella scheda di un'atleta, il tasto <strong className="text-amber-400">▶ Video</strong> compare in automatico!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  placeholder="Nome esercizio (es. Hip Thrust Bilanciere)"
                  value={videoForm.title}
                  onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })}
                  className="bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                />
                <select
                  value={videoForm.category}
                  onChange={(e) => setVideoForm({ ...videoForm, category: e.target.value })}
                  className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                >
                  <option>Glutei & Gambe</option>
                  <option>Dorso & Spalle</option>
                  <option>Petto & Braccia</option>
                  <option>Core & Addome</option>
                  <option>Mobilità & Riscaldamento</option>
                </select>
              </div>

              <div className="flex gap-2">
                <input
                  required
                  type="url"
                  placeholder="Incolla link YouTube (https://youtu.be/...)"
                  value={videoForm.url}
                  onChange={(e) => setVideoForm({ ...videoForm, url: e.target.value })}
                  className="flex-1 bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold px-4 rounded-xl shrink-0"
                >
                  Salva Video
                </button>
              </div>
            </form>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-xs uppercase text-amber-400">
                  Video Salvati ({(coachSettings.videoLibrary || []).length})
                </h3>
                <input
                  type="text"
                  placeholder="Cerca esercizio..."
                  value={videoSearch}
                  onChange={(e) => setVideoSearch(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3 py-1.5 text-xs w-44"
                />
              </div>

              {(coachSettings.videoLibrary || []).length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">
                  Nessun video ancora salvato. Aggiungi il primo link YouTube qui sopra!
                </p>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {(coachSettings.videoLibrary || [])
                    .filter((v) => v.title.toLowerCase().includes(videoSearch.toLowerCase()))
                    .map((v) => (
                      <div key={v.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-white">{v.title}</p>
                          <p className="text-[11px] text-zinc-500">{v.category}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href={v.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-amber-400" /> Apri
                          </a>
                          <button
                            onClick={() => handleDeleteVideoFromLibrary(v.id)}
                            className="p-1.5 text-zinc-500 hover:text-rose-400"
                            title="Elimina video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {coachMode === 'studio' && coachTab === 'dashboard' && (
          <div className="space-y-4">
            {upcomingBirthdays.length > 0 && (
              <div className="bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-zinc-900 border border-amber-400/45 rounded-2xl p-4 shadow-lg space-y-2">
                <div className="flex items-center gap-2">
                  <Cake className="w-4 h-4 text-amber-400" />
                  <h2 className="text-xs font-extrabold uppercase text-amber-300">
                    Compleanni in Arrivo
                  </h2>
                </div>
                <div className="space-y-1.5">
                  {upcomingBirthdays.map((b) => (
                    <div key={b.client.id} className="flex items-center justify-between bg-zinc-950/80 border border-zinc-800 px-3 py-2 rounded-xl text-xs">
                      <span className="font-bold text-white">
                        {b.client.name}{' '}
                        {b.turningAge ? <span className="text-zinc-400 font-normal">({b.turningAge} anni)</span> : ''}
                      </span>
                      <span className="font-extrabold text-amber-400">
                        {b.isToday ? 'OGGI! 🎂' : b.daysLeft === 1 ? 'Domani' : `Tra ${b.daysLeft} giorni (${b.formattedDayMonth})`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 text-center shadow-lg">
                <p className="text-[10px] font-bold uppercase text-zinc-400">Accessi App</p>
                <p className="text-xl font-extrabold text-amber-400 mt-1">
                  {activityLogs.filter((l) => l.type === 'login').length}
                </p>
              </div>
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 text-center shadow-lg">
                <p className="text-[10px] font-bold uppercase text-zinc-400">Video Visti</p>
                <p className="text-xl font-extrabold text-emerald-400 mt-1">
                  {activityLogs.filter((l) => l.type === 'video').length}
                </p>
              </div>
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 text-center shadow-lg">
                <p className="text-[10px] font-bold uppercase text-zinc-400">Prenotazioni</p>
                <p className="text-xl font-extrabold text-white mt-1">
                  {activeValidAppointments.length}
                </p>
              </div>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4" /> Giorni Preferiti dalle Atlete
                </h2>
                <span className="text-[11px] text-zinc-500">Su {activeValidAppointments.length} sedute</span>
              </div>

              <div className="space-y-2">
                {weekdayOrder.map((dayName) => {
                  const count = dayCountsMap[dayName] || 0;
                  const pct = activeValidAppointments.length > 0
                    ? Math.round((count / activeValidAppointments.length) * 100)
                    : 0;
                  const barWidth = Math.round((count / maxDayCount) * 100);
                  return (
                    <div key={dayName} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-zinc-200">{dayName}</span>
                        <span className="text-zinc-400">
                          <strong className="text-amber-400">{count}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-800">
                        <div
                          className="bg-gradient-to-r from-amber-400 to-amber-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <h2 className="text-xs font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Fasce Orarie Più Richieste
              </h2>
              {sortedFavoriteTimes.length === 0 ? (
                <p className="text-xs text-zinc-500">Nessuna prenotazione registrata per calcolare gli orari preferiti.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {sortedFavoriteTimes.map(([timeSlot, count], idx) => (
                    <div
                      key={timeSlot}
                      className={`p-3 rounded-xl border ${
                        idx === 0
                          ? 'bg-amber-500/15 border-amber-500/40'
                          : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-white">{timeSlot}</span>
                        {idx === 0 && (
                          <span className="text-[9px] font-extrabold uppercase bg-amber-400 text-zinc-950 px-1.5 py-0.5 rounded">
                            Top
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1">
                        <strong className="text-amber-400">{count}</strong> {count === 1 ? 'prenotazione' : 'prenotazioni'}
                      </p>
                      <div className="w-full bg-zinc-900 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-amber-400 h-full"
                          style={{ width: `${Math.round((count / maxTimeCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <h2 className="text-xs font-extrabold uppercase text-white">Attività in Tempo Reale</h2>
                </div>
                {activityLogs.length > 0 && (
                  <button
                    onClick={handleClearActivityLogs}
                    className="text-[11px] text-zinc-500 hover:text-rose-400"
                  >
                    Svuota log
                  </button>
                )}
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'ALL', label: 'Tutti' },
                  { id: 'login', label: 'Accessi' },
                  { id: 'video', label: 'Video Visti' },
                  { id: 'booking', label: 'Prenotazioni' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDashFilter(tab.id)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                      dashFilter === tab.id
                        ? 'bg-amber-400 text-zinc-950'
                        : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {filteredActivityLogs.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-6">
                  Nessuna attività registrata in questa categoria. Appena un’atleta entrerà nell’app, guarderà un video o prenoterà, apparirà qui in tempo reale.
                </p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {filteredActivityLogs.slice(0, 50).map((log) => {
                    const isVideo = log.type === 'video';
                    const isBooking = log.type === 'booking';
                    return (
                      <div
                        key={log.id}
                        className="bg-zinc-950 border border-zinc-800/90 rounded-xl p-3 flex items-start justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                              isVideo
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : isBooking
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-zinc-800 text-zinc-300'
                            }`}
                          >
                            {isVideo ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : isBooking ? (
                              <CalendarIcon className="w-3.5 h-3.5" />
                            ) : (
                              <LogIn className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-white">{log.clientName}</p>
                            <p className="text-[11px] text-zinc-300">{log.details}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[11px] font-extrabold text-amber-400 block">{log.time}</span>
                          <span className="text-[10px] text-zinc-500">{formatDateIt(log.date).slice(0, 5)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {coachMode === 'studio' && coachTab === 'barbell' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-xl space-y-4">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-400" /> Calcolatore Bilanciere & Percentuali
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Inserisci il peso di riferimento, tocca la percentuale e leggi subito quali dischi caricare per lato.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  1. Peso del Bilanciere
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { kg: 20, label: '20 kg', sub: 'Olimpico' },
                    { kg: 15, label: '15 kg', sub: 'Donna' },
                    { kg: 10, label: '10 kg', sub: 'Tecnico' },
                    { kg: 8, label: '8 kg', sub: 'EZ / Curvo' }
                  ].map((b) => (
                    <button
                      key={b.kg}
                      type="button"
                      onClick={() => setBarWeight(b.kg)}
                      className={`py-2 px-2 rounded-xl border text-center transition ${
                        barWeight === b.kg
                          ? 'bg-amber-400 text-zinc-950 border-amber-400 font-extrabold shadow'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <span className="block text-xs font-extrabold">{b.label}</span>
                      <span className={`block text-[9px] ${barWeight === b.kg ? 'text-zinc-900' : 'text-zinc-500'}`}>
                        {b.sub}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  2. Peso Riferimento / Massimale (kg)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBaseLoadKg((prev) => Math.max(0, (Number(prev) || 0) - 2.5))}
                    className="bg-zinc-950 border border-zinc-800 text-zinc-200 font-extrabold px-3.5 py-3 rounded-xl text-sm active:bg-zinc-800"
                  >
                    -2.5
                  </button>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={baseLoadKg}
                    onChange={(e) => setBaseLoadKg(e.target.value)}
                    className="flex-1 text-center bg-zinc-950 border border-zinc-800 text-white text-xl font-extrabold rounded-xl py-2.5 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setBaseLoadKg((prev) => (Number(prev) || 0) + 2.5)}
                    className="bg-zinc-950 border border-zinc-800 text-amber-400 font-extrabold px-3.5 py-3 rounded-xl text-sm active:bg-zinc-800"
                  >
                    +2.5
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-400 mb-1.5">
                  3. Percentuale di Carico Rapida
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {[50, 60, 65, 70, 75, 80, 85, 90, 95, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setSelectedPct(pct)}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                        selectedPct === pct
                          ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-zinc-950 border-amber-400 shadow'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-amber-400/50'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-zinc-900/95 rounded-2xl border border-amber-500/30 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-zinc-400">
                    Carico Target ({selectedPct}% di {Number(baseLoadKg) || 0} kg)
                  </p>
                  <p className="text-3xl font-extrabold text-amber-400 mt-0.5">
                    {targetCalculatedKg} <span className="text-base text-zinc-300 font-bold">kg totali</span>
                  </p>
                </div>
                <div className="text-right bg-zinc-950 border border-zinc-800 px-3.5 py-2 rounded-2xl">
                  <p className="text-[10px] uppercase font-bold text-zinc-400">Per ogni lato</p>
                  <p className="text-lg font-extrabold text-white">{barbellResult.perSideKg} kg</p>
                </div>
              </div>

              {targetCalculatedKg < barWeight ? (
                <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 p-3 rounded-xl text-center">
                  Il peso calcolato ({targetCalculatedKg} kg) è inferiore al peso del bilanciere selezionato ({barWeight} kg).
                </p>
              ) : barbellResult.plates.length === 0 ? (
                <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-xl text-center font-semibold">
                  Usa solo il bilanciere scarico da {barWeight} kg (nessun disco da aggiungere).
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-zinc-300 text-center">
                    Dischi da inserire su <span className="text-amber-400 underline">CIASCUN LATO</span>:
                  </p>

                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-center gap-1.5 overflow-x-auto min-h-[96px]">
                    <div className="h-3 w-12 bg-zinc-600 rounded-l-md shrink-0 flex items-center justify-center">
                      <span className="text-[8px] font-extrabold text-zinc-950">{barWeight}kg</span>
                    </div>
                    <div className="h-7 w-2 bg-zinc-400 rounded-sm shrink-0" />
                    {barbellResult.plates.map((p, i) => (
                      <div
                        key={`${p}_${i}`}
                        className={`px-2 rounded-md border font-extrabold text-xs flex items-center justify-center shrink-0 shadow ${getPlateBadgeStyle(p)}`}
                      >
                        {p}
                      </div>
                    ))}
                    <div className="h-3 w-4 bg-zinc-600 rounded-r-md shrink-0" />
                  </div>

                  <div className="flex flex-wrap justify-center gap-2">
                    {Object.entries(
                      barbellResult.plates.reduce((acc, p) => {
                        acc[p] = (acc[p] || 0) + 1;
                        return acc;
                      }, {})
                    ).map(([plateKg, qty]) => (
                      <span
                        key={plateKg}
                        className="bg-zinc-950 border border-zinc-800 text-xs font-bold text-white px-3 py-1.5 rounded-xl"
                      >
                        <strong className="text-amber-400">{qty}×</strong> disco da <strong>{plateKg} kg</strong>
                      </span>
                    ))}
                  </div>

                  {barbellResult.remainderKg > 0 && (
                    <p className="text-[11px] text-amber-300/90 text-center">
                      Carico reale con dischi standard: <strong>{barbellResult.actualTotalKg} kg</strong> (differenza {barbellResult.remainderKg} kg).
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {coachMode === 'studio' && coachTab === 'settings' && (
          <div className="space-y-4">
            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-amber-400" /> Bacheca Comunicazioni Studio
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Scrivi un avviso qui sotto per mostrarlo in cima all’app delle atlete. Se lo lasci vuoto o premi <strong className="text-zinc-200">Rimuovi</strong>, scompare senza lasciare alcuno spazio vuoto.
                </p>
              </div>

              <form onSubmit={handleSaveStudioAnnouncement} className="space-y-2.5">
                <textarea
                  rows={2}
                  value={announcementDraft}
                  onChange={(e) => setAnnouncementDraft(e.target.value)}
                  placeholder="Es. Sabato prossimo apertura straordinaria alle 8:30 oppure Ricordate le scarpe pulite di ricambio..."
                  className="w-full bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                />
                <div className="flex items-center justify-end gap-2">
                  {activeAnnouncement && (
                    <button
                      type="button"
                      onClick={handleClearStudioAnnouncement}
                      className="bg-zinc-950 border border-zinc-700 text-zinc-300 hover:text-rose-300 text-xs font-bold px-3.5 py-2 rounded-xl"
                    >
                      Rimuovi Avviso
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-extrabold px-4 py-2 rounded-xl"
                  >
                    Pubblica alle Atlete
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  <CalendarOff className="w-4 h-4 text-rose-400" /> Ferie & Chiusura Studio
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Blocca uno o più giorni (ponti, ferie, festività): le atlete non potranno prenotarsi nelle date selezionate.
                </p>
              </div>

              <form onSubmit={handleAddHolidayRange} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">Dal giorno</label>
                    <input
                      type="date"
                      required
                      value={holidayForm.startDate}
                      onChange={(e) =>
                        setHolidayForm((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                          endDate: prev.endDate < e.target.value ? e.target.value : prev.endDate
                        }))
                      }
                      className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-zinc-400 mb-1">Al giorno (incluso)</label>
                    <input
                      type="date"
                      required
                      min={holidayForm.startDate}
                      value={holidayForm.endDate}
                      onChange={(e) => setHolidayForm({ ...holidayForm, endDate: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Motivo (es. Ferie Estive, Festività...)"
                    value={holidayForm.reason}
                    onChange={(e) => setHolidayForm({ ...holidayForm, reason: e.target.value })}
                    className="flex-1 bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-rose-400"
                  />
                  <button
                    type="submit"
                    className="bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold px-4 py-2 rounded-xl shrink-0"
                  >
                    Blocca Date
                  </button>
                </div>
              </form>

              {blockedDatesList.length > 0 && (
                <div className="pt-2 border-t border-zinc-800 space-y-1.5">
                  <p className="text-[11px] font-bold text-zinc-400">Giorni attualmente bloccati ({blockedDatesList.length}):</p>
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                    {blockedDatesList.map((b) => (
                      <span
                        key={b.date}
                        className="inline-flex items-center gap-1.5 bg-rose-500/15 border border-rose-500/30 text-rose-200 text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                      >
                        {formatDateIt(b.date)} ({b.reason})
                        <button
                          type="button"
                          onClick={() => handleRemoveBlockedDate(b.date)}
                          className="text-rose-400 hover:text-white font-extrabold ml-0.5"
                          title="Rimuovi blocco"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg">
              <h2 className="font-bold text-sm text-white mb-1">Capienza per Fascia Oraria</h2>
              <p className="text-xs text-zinc-400 mb-3">
                Scegli quante ragazze possono prenotare contemporaneamente la stessa ora (es. 2 per allenamenti in coppia).
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((cap) => (
                  <button
                    key={cap}
                    onClick={() => {
                      saveSettings({ ...coachSettings, maxAthletesPerSlot: cap });
                      showToast(`Capienza impostata a ${cap} ${cap === 1 ? 'atleta' : 'atlete'} per ora!`);
                    }}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                      maxPerSlot === cap
                        ? 'bg-amber-400 border-amber-400 text-zinc-950 shadow-sm'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {cap === 1 ? '1 Atleta (Singola)' : `${cap} Atlete / ora`}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg">
              <h2 className="font-bold text-sm text-white mb-1">Orari Prenotabili dalle Atlete (ogni 15 min)</h2>
              <p className="text-xs text-zinc-400 mb-4">
                Attiva gli orari di inizio lezione (es. 09:00, 09:15, 09:30...). Ogni fascia resta prenotabile fino a {maxPerSlot} {maxPerSlot === 1 ? 'atleta' : 'atlete'}.
              </p>

              <div className="space-y-5">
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
                    <div key={day.idx} className="border-b border-zinc-800 pb-4 last:border-0">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold text-zinc-200">{day.label}</p>
                        <span className="text-[11px] text-zinc-500">{activeSlots.length} attivi</span>
                      </div>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                        {DEFAULT_SLOTS.map((slot) => {
                          const enabled = activeSlots.includes(slot);
                          return (
                            <button
                              key={slot}
                              onClick={() => toggleSlotForDay(day.idx, slot)}
                              className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                                enabled
                                  ? 'bg-amber-400 text-zinc-950 font-bold'
                                  : 'bg-zinc-950 text-zinc-500 border border-zinc-800 hover:bg-zinc-800'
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

            <div className="bg-zinc-900/90 rounded-2xl border border-zinc-800 p-4 shadow-lg space-y-3">
              <h2 className="font-bold text-sm text-white">Password & Sicurezza Coach</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={coachSettings.coachPassword}
                  onChange={(e) => saveSettings({ ...coachSettings, coachPassword: e.target.value })}
                  className="flex-1 bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={() => showToast('Password aggiornata!')}
                  className="bg-amber-400 text-zinc-950 text-xs font-extrabold px-4 rounded-xl"
                >
                  Salva
                </button>
              </div>
              <div className="pt-2 border-t border-zinc-800">
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4 text-zinc-400" /> Esci dalla Console Coach
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {coachMode === 'studio' && (
        <nav className="fixed bottom-0 inset-x-0 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800 px-1 py-2.5 flex justify-around items-center z-40">
          <button
            onClick={() => setCoachTab('agenda')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
              coachTab === 'agenda' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <CalendarIcon className="w-5 h-5" />
            Agenda
          </button>
          <button
            onClick={() => setCoachTab('clients')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
              coachTab === 'clients' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Users className="w-5 h-5" />
            Atlete
          </button>
          <button
            onClick={() => setCoachTab('videos')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
              coachTab === 'videos' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Video className="w-5 h-5" />
            Video
          </button>
          <button
            onClick={() => setCoachTab('dashboard')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
              coachTab === 'dashboard' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Activity className="w-5 h-5" />
            Dashboard
          </button>
          <button
            onClick={() => setCoachTab('barbell')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
              coachTab === 'barbell' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Scale className="w-5 h-5" />
            Bilanciere
          </button>
          <button
            onClick={() => setCoachTab('settings')}
            className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
              coachTab === 'settings' ? 'text-amber-400' : 'text-zinc-500'
            }`}
          >
            <Settings className="w-5 h-5" />
            Orari
          </button>
        </nav>
      )}

      {showCheckInModal && targetSubject && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCheckIn} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-3.5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Check Foto 360° & Misure — {targetSubject.name}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Carica le foto Frontale, Profilo e Posteriore insieme alle misure corporee.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Data Check</label>
                <input
                  type="date"
                  required
                  value={checkInForm.date}
                  onChange={(e) => setCheckInForm({ ...checkInForm, date: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Es. 58.5"
                  value={checkInForm.weightKg}
                  onChange={(e) => setCheckInForm({ ...checkInForm, weightKg: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Vita (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="66"
                  value={checkInForm.waistCm}
                  onChange={(e) => setCheckInForm({ ...checkInForm, waistCm: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Fianchi (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="96"
                  value={checkInForm.hipsCm}
                  onChange={(e) => setCheckInForm({ ...checkInForm, hipsCm: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Coscia (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="55"
                  value={checkInForm.thighCm}
                  onChange={(e) => setCheckInForm({ ...checkInForm, thighCm: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-zinc-950 border border-dashed border-zinc-700 rounded-xl p-2 text-center">
                <label className="block text-[10px] font-bold text-amber-400 mb-1">1. Frontale</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload('photoFront', e.target.files?.[0])}
                  className="text-[9px] w-full text-zinc-400"
                />
                {checkInForm.photoFront && (
                  <img src={checkInForm.photoFront} alt="Frontale" className="mt-1.5 h-20 w-full object-cover rounded-lg" />
                )}
              </div>
              <div className="bg-zinc-950 border border-dashed border-zinc-700 rounded-xl p-2 text-center">
                <label className="block text-[10px] font-bold text-amber-400 mb-1">2. Profilo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload('photoSide', e.target.files?.[0])}
                  className="text-[9px] w-full text-zinc-400"
                />
                {checkInForm.photoSide && (
                  <img src={checkInForm.photoSide} alt="Profilo" className="mt-1.5 h-20 w-full object-cover rounded-lg" />
                )}
              </div>
              <div className="bg-zinc-950 border border-dashed border-zinc-700 rounded-xl p-2 text-center">
                <label className="block text-[10px] font-bold text-amber-400 mb-1">3. Posteriore</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload('photoBack', e.target.files?.[0])}
                  className="text-[9px] w-full text-zinc-400"
                />
                {checkInForm.photoBack && (
                  <img src={checkInForm.photoBack} alt="Posteriore" className="mt-1.5 h-20 w-full object-cover rounded-lg" />
                )}
              </div>
            </div>

            <input
              placeholder="Note check (es. Ottima ricomposizione)"
              value={checkInForm.note}
              onChange={(e) => setCheckInForm({ ...checkInForm, note: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2 text-xs"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCheckInModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button
                type="submit"
                disabled={uploadingPhoto}
                className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl disabled:opacity-50"
              >
                {uploadingPhoto ? 'Ottimizzazione...' : 'Salva Check'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showBillingModal && activeClient && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveBilling} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Piano Mensile — {activeClient.name}</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Imposta pacchetto lezioni, lezioni già svolte, importo e scadenza.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Tot. Lezioni</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={billingForm.lessonsCount}
                  onChange={(e) => setBillingForm({ ...billingForm, lessonsCount: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Già Usate</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={billingForm.lessonsUsed ?? 0}
                  onChange={(e) => setBillingForm({ ...billingForm, lessonsUsed: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Importo (€)</label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  required
                  value={billingForm.amount}
                  onChange={(e) => setBillingForm({ ...billingForm, amount: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Data di scadenza</label>
              <input
                type="date"
                required
                value={billingForm.dueDate}
                onChange={(e) => setBillingForm({ ...billingForm, dueDate: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={billingForm.paid}
                onChange={(e) => setBillingForm({ ...billingForm, paid: e.target.checked })}
                className="rounded text-amber-400 focus:ring-amber-500"
              />
              Pagamento già saldato per questo mese
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowBillingModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Salva Piano
              </button>
            </div>
          </form>
        </div>
      )}

      {showArchiveModal && targetSubject && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleArchiveCurrentPlan} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Archivia Scheda Attuale</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Salva una copia completa della scheda attuale di <strong className="text-white">{targetSubject.name}</strong> nello storico.
              </p>
            </div>
            <input
              required
              placeholder="Nome scheda (es. Mesociclo Ottobre/Novembre)"
              value={archiveTitle}
              onChange={(e) => setArchiveTitle(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowArchiveModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Salva in Archivio
              </button>
            </div>
          </form>
        </div>
      )}

      {showCoachHistoryModal && targetSubject && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-white">Storico Carichi — {targetSubject.name}</h3>
              <button onClick={() => setShowCoachHistoryModal(false)} className="text-xs text-zinc-400 font-semibold">
                Chiudi
              </button>
            </div>

            <select
              value={selectedExerciseFilter}
              onChange={(e) => setSelectedExerciseFilter(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2 text-xs font-semibold focus:outline-none"
            >
              <option value="ALL">Tutti gli esercizi ({subjectHistory.length} registrazioni)</option>
              {subjectExerciseNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <div className="overflow-y-auto space-y-2 pr-1 flex-1">
              {subjectHistory.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  Nessun carico ancora salvato.
                </p>
              ) : (
                subjectHistory
                  .filter((h) => selectedExerciseFilter === 'ALL' || h.exerciseName === selectedExerciseFilter)
                  .map((h) => (
                    <div key={h.id} className="flex items-center justify-between bg-zinc-950 border border-zinc-800 p-3 rounded-xl text-xs">
                      <div>
                        <p className="font-bold text-white">{h.exerciseName}</p>
                        <p className="text-zinc-500">{formatDateIt(h.date)} • Colpi: {h.reps}</p>
                      </div>
                      <span className="font-extrabold text-amber-400 bg-amber-500/15 px-2.5 py-1 rounded-lg">
                        {h.weight} kg
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {pasteModalWorkoutId && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handlePasteWorkoutSubmit} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div>
              <h3 className="font-bold text-lg text-white">Incolla Scheda da Testo</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Incolla gli esercizi (uno per riga) da WhatsApp, Note o Word. Se incolli più giorni insieme (es. "Giorno A..." e "Giorno B..."), li crea tutti in automatico!
              </p>
            </div>

            <textarea
              required
              rows={7}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={`Esempio:\nHip Thrust Bilanciere 4x10 60kg rec 90s - pausa 2s\nSquat 4x8 50kg rec 90s\nLeg Curl 4x12 30kg rec 60s`}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-2xl p-3.5 text-xs font-mono focus:outline-none focus:border-amber-400"
            />

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceExistingOnPaste}
                  onChange={(e) => setReplaceExistingOnPaste(e.target.checked)}
                  className="rounded text-amber-400"
                />
                Sostituisci gli esercizi attuali
              </label>

              {replaceExistingOnPaste && (
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pl-5">
                  <input
                    type="checkbox"
                    checked={archiveBeforePaste}
                    onChange={(e) => setArchiveBeforePaste(e.target.checked)}
                    className="rounded text-amber-400"
                  />
                  Archivia prima automaticamente la vecchia scheda nello storico
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPasteModalWorkoutId(null)}
                className="px-4 py-2 text-sm text-zinc-400"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="bg-amber-400 hover:bg-amber-300 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl"
              >
                Importa Scheda
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddDayModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddWorkoutDay} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Nuovo Giorno di Scheda</h3>
            <input
              required
              placeholder="Nome giorno (es. Giorno B — Upper & Core)"
              value={newDayName}
              onChange={(e) => setNewDayName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddDayModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Aggiungi Giorno
              </button>
            </div>
          </form>
        </div>
      )}

      {showNewClientModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateClient} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Aggiungi Nuova Atleta</h3>
            <input
              required
              placeholder="Nome e Cognome (es. Chiara Verdi)"
              value={newClientForm.name}
              onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              required
              placeholder="Password personale (es. chiara123)"
              value={newClientForm.password}
              onChange={(e) => setNewClientForm({ ...newClientForm, password: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              placeholder="Obiettivo (es. Glutei & Tonificazione)"
              value={newClientForm.goal}
              onChange={(e) => setNewClientForm({ ...newClientForm, goal: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                Arriva tramite "Porta un'Amica"? (Opzionale)
              </label>
              <select
                value={newClientForm.referredByClientId}
                onChange={(e) => setNewClientForm({ ...newClientForm, referredByClientId: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
              >
                <option value="">Nessun codice invito</option>
                {studioClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    Invitata da {c.name} ({getClientReferralCode(c)}) — accredita +1 seduta omaggio
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewClientModal(false)}
                className="px-4 py-2 text-sm text-zinc-400"
              >
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Crea Profilo
              </button>
            </div>
          </form>
        </div>
      )}

      {showNewApptModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateAppointment} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Nuovo Appuntamento</h3>
            <select
              value={newApptForm.clientId}
              onChange={(e) => setNewApptForm({ ...newApptForm, clientId: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
            >
              {studioClients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={newApptForm.date}
                onChange={(e) => setNewApptForm({ ...newApptForm, date: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="time"
                step="900"
                value={newApptForm.time}
                onChange={(e) => setNewApptForm({ ...newApptForm, time: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewApptModal(false)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Prenota
              </button>
            </div>
          </form>
        </div>
      )}

      {showAddExerciseModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddExercise} className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <h3 className="font-bold text-lg text-white">Nuovo Esercizio</h3>
            <input
              required
              placeholder="Nome esercizio (es. Hip Thrust)"
              value={newExForm.name}
              onChange={(e) => setNewExForm({ ...newExForm, name: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                placeholder="Serie (4)"
                value={newExForm.sets}
                onChange={(e) => setNewExForm({ ...newExForm, sets: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
              />
              <input
                placeholder="Rip (10-12)"
                value={newExForm.reps}
                onChange={(e) => setNewExForm({ ...newExForm, reps: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
              />
              <input
                type="number"
                step="0.5"
                placeholder="Kg"
                value={newExForm.weight}
                onChange={(e) => setNewExForm({ ...newExForm, weight: e.target.value })}
                className="bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
            <input
              placeholder="Note tecniche (opzionale)"
              value={newExForm.note}
              onChange={(e) => setNewExForm({ ...newExForm, note: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              type="url"
              placeholder="Link video YouTube specifico (opzionale)"
              value={newExForm.videoUrl}
              onChange={(e) => setNewExForm({ ...newExForm, videoUrl: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddExerciseModal(null)} className="px-4 py-2 text-sm text-zinc-400">
                Annulla
              </button>
              <button type="submit" className="bg-amber-400 text-zinc-950 text-sm font-extrabold px-5 py-2 rounded-xl">
                Aggiungi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
