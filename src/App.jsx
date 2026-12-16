import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import {
  Check,
  Plus,
  Trash2,
  Mic,
  MicOff,
  Sparkles,
  ShoppingBag,
  Users,
  LogOut,
  Lock,
  KeyRound,
  Sun,
  Moon,
  Star,
  ClipboardPaste,
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Wifi,
  WifiOff,
  RotateCcw,
  AlertCircle,
  Share2,
  Copy,
  ShieldCheck,
  UserPlus,
  HelpCircle,
  Download,
  Upload,
  Smartphone,
  UtensilsCrossed,
  Store,
  MessageCircle,
  Edit3,
  Minus,
  BellRing,
  BookOpen,
  Wand2,
  RefreshCw,
  Clock,
  Lightbulb,
  Heart,
} from 'lucide-react';

// ============================================================================
// FIREBASE INITIALISATIE (WERKT IN GEMINI PREVIEW ÉN OP VERCEL)
// ============================================================================
function resolveFirebaseConfig() {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    return typeof __firebase_config === 'string'
      ? JSON.parse(__firebase_config)
      : __firebase_config;
  }

  try {
    const env =
      typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env
        : {};

    if (env.VITE_FIREBASE_CONFIG) {
      return typeof env.VITE_FIREBASE_CONFIG === 'string'
        ? JSON.parse(env.VITE_FIREBASE_CONFIG)
        : env.VITE_FIREBASE_CONFIG;
    }

    if (env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID) {
      return {
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
        messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
        appId: env.VITE_FIREBASE_APP_ID || '',
      };
    }
  } catch (err) {
    console.warn('Kon Vite Firebase-configuratie niet parsen:', err);
  }

  return null;
}

function resolveAppId() {
  if (typeof __app_id !== 'undefined' && __app_id) {
    return __app_id;
  }
  try {
    const env =
      typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env
        : {};
    if (env.VITE_APP_ID) return env.VITE_APP_ID;
  } catch {
    // Negeer
  }
  return 'familie-bouman-live';
}

const firebaseConfig = resolveFirebaseConfig();
const appId = resolveAppId();

let firebaseApp = null;
let auth = null;
let db = null;

if (firebaseConfig) {
  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
}

// ============================================================================
// CONSTANTEN & SUPERMARKT-GANGPADEN
// ============================================================================
const DEFAULT_ROOM_CODE = 'familie-bouman';
const SAVED_SESSION_STORAGE_KEY = 'bouman_saved_session_v1';

const SHOP_LISTS = [
  { id: 'supermarkt', label: 'Supermarkt', emoji: '🛒' },
  { id: 'drogist', label: 'Drogist / Markt', emoji: '🧴' },
  { id: 'klussen', label: 'Overig / Klussen', emoji: '🛠️' },
];

const PICKY_STRATEGIES = [
  { id: 'all', label: 'Alles', emoji: '✨' },
  {
    id: 'verstopte-groenten',
    label: 'Verstopte groenten',
    emoji: '🥕',
  },
  {
    id: 'zelf-samenstellen',
    label: 'Zelf samenstellen',
    emoji: '🧩',
  },
  {
    id: 'mild-romig',
    label: 'Mild & romig',
    emoji: '🧀',
  },
  {
    id: 'snel-klaar',
    label: 'Binnen 25 min',
    emoji: '⏱️',
  },
];

// Betrouwbare, gezonde gezinsgerechten voor kieskeurige eters (100% AH & Jumbo)
// Hoeveelheden afgestemd op 2 volwassenen + 2 kinderen (7,5 en 6 jaar)
const CREDIBLE_FAMILY_RECIPES = [
  {
    catalogId: 'pauline-bolo',
    title: 'Verborgen-Groenten Bolognese',
    creator: 'Geïnspireerd op Uit Paulines Keuken',
    strategy: 'verstopte-groenten',
    prepTime: '30 min',
    pickyTip:
      'Pureer de wortel, courgette en paprika glad door de tomatensaus: nul zichtbare stukjes, wel volop groente voor 2 volwassenen en 2 kinderen.',
    note: 'Volkoren spaghetti met fluweelzachte groentesaus (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Volkoren spaghetti', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Mager rundergehakt', quantity: '350 gram', aisle: 'overig' },
      { name: 'Winterpeen', quantity: '2 stuks', aisle: 'groente-fruit' },
      { name: 'Courgette', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Rode paprika', quantity: '1 stuk', aisle: 'groente-fruit' },
      {
        name: 'Passata (gezeefde tomaten)',
        quantity: '1 pak (500 ml)',
        aisle: 'voorraadkast',
      },
      {
        name: 'Geraspte jong belegen kaas',
        quantity: '1 zakje (150 gram)',
        aisle: 'zuivel-eieren',
      },
    ],
  },
  {
    catalogId: 'francesca-broccoli-pasta',
    title: 'Romige Pasta met Broccoli-Courgettesaus',
    creator: 'Geïnspireerd op Francesca Kookt',
    strategy: 'verstopte-groenten',
    prepTime: '25 min',
    pickyTip:
      'Door de broccoli en courgette mee te koken en glad te blenden met zuivelspread ontstaat een milde, romige saus.',
    note: 'Volkoren fusilli met zachte groene roomsaus (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Volkoren fusilli', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Broccoli', quantity: '1 stronk (500 gram)', aisle: 'groente-fruit' },
      { name: 'Courgette', quantity: '1 stuk', aisle: 'groente-fruit' },
      {
        name: 'Zuivelspread naturel light',
        quantity: '1 kuipje (200 gram)',
        aisle: 'zuivel-eieren',
      },
      {
        name: 'Parmezaanse kaas',
        quantity: '1 zakje',
        aisle: 'zuivel-eieren',
      },
      { name: 'Kipfilet blokjes', quantity: '350 gram', aisle: 'overig' },
    ],
  },
  {
    catalogId: 'pauline-vakjes-wraps',
    title: 'Zelf-Samenstellen Volkoren Wraps',
    creator: 'Geïnspireerd op Uit Paulines Keuken',
    strategy: 'zelf-samenstellen',
    prepTime: '20 min',
    pickyTip:
      'Zet alle toppings in losse schaaltjes op tafel; met 1 pak (6 stuks) hebben jullie 2 wraps per volwassene en 1 per kind.',
    note: 'Volkoren tortilla’s met milde kip & bakjes groenten (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Volkoren wraps', quantity: '1 pak (6 stuks)', aisle: 'bakkerij' },
      { name: 'Kipfilet', quantity: '350 gram', aisle: 'overig' },
      { name: 'Komkommer', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Cherrytomaten', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
      { name: 'Maïs in blik', quantity: '1 blikje (150 gram)', aisle: 'voorraadkast' },
      { name: 'Mild paprikapoeder', quantity: '1 potje', aisle: 'voorraadkast' },
      {
        name: 'Geraspte jong belegen kaas',
        quantity: '1 zakje (150 gram)',
        aisle: 'zuivel-eieren',
      },
    ],
  },
  {
    catalogId: 'familie-eenpanspasta',
    title: 'Milde Eenpanspasta met Gehakt & Erwtjes',
    creator: 'Geïnspireerd op Familie over de Kook',
    strategy: 'snel-klaar',
    prepTime: '25 min',
    pickyTip:
      'Alles gaart in één pan waardoor de pasta het milde tomatenvocht opneemt. Doperwtjes geven een lichtzoete smaak.',
    note: 'Weinig afwas en zachte, vertrouwde smaken (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Volkoren penne', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Mager rundergehakt', quantity: '350 gram', aisle: 'overig' },
      {
        name: 'Tomatenblokjes in blik',
        quantity: '1 blik (400 gram)',
        aisle: 'voorraadkast',
      },
      { name: 'Diepvries doperwten', quantity: '250 gram', aisle: 'diepvries' },
      { name: 'Ui', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Groentebouillonblokjes', quantity: '1 pakje', aisle: 'voorraadkast' },
    ],
  },
  {
    catalogId: 'francesca-mac-courgette',
    title: 'Gezonde Mac & Cheese met Courgette',
    creator: 'Geïnspireerd op Francesca Kookt',
    strategy: 'mild-romig',
    prepTime: '20 min',
    pickyTip:
      'Fijngeraspte courgette smelt vrijwel onzichtbaar weg in de romige kaassaus; kinderen herkennen vooral de mac & cheese.',
    note: 'Smeuïge volkoren macaroni met verborgen courgette (2 volw. + 2 kids)',
    ingredients: [
      {
        name: 'Volkoren macaroni',
        quantity: '400 gram',
        aisle: 'voorraadkast',
      },
      { name: 'Courgette', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Halfvolle melk', quantity: '400 ml', aisle: 'zuivel-eieren' },
      {
        name: 'Geraspte jong belegen kaas',
        quantity: '150 gram',
        aisle: 'zuivel-eieren',
      },
      { name: 'Bloem', quantity: '1 pak', aisle: 'voorraadkast' },
      { name: 'Cherrytomaten', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
    ],
  },
  {
    catalogId: 'eef-pita-kip',
    title: 'Volkoren Pita’s met Kip & Yoghurtsaus',
    creator: 'Geïnspireerd op Eef Kookt Zo',
    strategy: 'zelf-samenstellen',
    prepTime: '20 min',
    pickyTip:
      'Een "broodzakje" voelt als feesteten; 1 pak (6 pita’s) is precies goed voor 2 per volwassene en 1 per dochter.',
    note: 'Snelle volkoren pita’s met frisse kruidenyoghurt (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Volkoren pitabroodjes', quantity: '1 pak (6 stuks)', aisle: 'bakkerij' },
      { name: 'Kipfilet', quantity: '350 gram', aisle: 'overig' },
      { name: 'Griekse yoghurt', quantity: '1 bakje (250 gram)', aisle: 'zuivel-eieren' },
      { name: 'Komkommer', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Rode paprika', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'IJsbergsla', quantity: '1 zakje', aisle: 'groente-fruit' },
    ],
  },
  {
    catalogId: 'brenda-orzo-kip',
    title: 'Romige Orzo met Kip, Spinazie & Erwtjes',
    creator: 'Geïnspireerd op Brenda Kookt',
    strategy: 'mild-romig',
    prepTime: '25 min',
    pickyTip:
      'Orzo lijkt op rijst maar is zachte pasta — ideaal voor kinderen die niet van losse rijstkorrels houden.',
    note: 'Eenpans-orzo met zachte roomkaas en zoete erwtjes (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Orzo (Griekse pasta)', quantity: '350 gram', aisle: 'voorraadkast' },
      { name: 'Kipfilet blokjes', quantity: '350 gram', aisle: 'overig' },
      { name: 'Diepvries doperwten', quantity: '200 gram', aisle: 'diepvries' },
      { name: 'Verse bladspinazie', quantity: '200 gram', aisle: 'groente-fruit' },
      {
        name: 'Zuivelspread naturel light',
        quantity: '1 kuipje (200 gram)',
        aisle: 'zuivel-eieren',
      },
      { name: 'Groentebouillonblokjes', quantity: '1 pakje', aisle: 'voorraadkast' },
    ],
  },
  {
    catalogId: 'familie-broccoli-stamppot',
    title: 'Zachte Broccoli-Stamppot met Kipworstjes',
    creator: 'Geïnspireerd op Familie over de Kook',
    strategy: 'mild-romig',
    prepTime: '25 min',
    pickyTip:
      'Door broccoli fijn mee te stampen met een scheutje melk en geraspte kaas wordt de smaak heel zacht; 1 pakje van 4 kipworstjes past precies.',
    note: 'Hollandse gezinsstamppot zonder scherpe smaken (2 volw. + 2 kids)',
    ingredients: [
      {
        name: 'Kruimige aardappelen',
        quantity: '1 kilo',
        aisle: 'groente-fruit',
      },
      { name: 'Broccoli', quantity: '500 gram', aisle: 'groente-fruit' },
      { name: 'Kipworstjes', quantity: '1 pakje (4 stuks)', aisle: 'overig' },
      { name: 'Halfvolle melk', quantity: '1 pak', aisle: 'zuivel-eieren' },
      {
        name: 'Geraspte jong belegen kaas',
        quantity: '1 zakje (150 gram)',
        aisle: 'zuivel-eieren',
      },
    ],
  },
  {
    catalogId: 'francesca-pompoen-soep',
    title: 'Zoete Pompoen-Tomatensoep met Balletjes',
    creator: 'Geïnspireerd op Francesca Kookt',
    strategy: 'verstopte-groenten',
    prepTime: '25 min',
    pickyTip:
      'Flespompoen maakt tomatensoep van nature zoeter en romiger zonder room, en je pureert alle groenten helemaal glad.',
    note: 'Gladde groentesoep met soepballetjes & stokbrood (2 volw. + 2 kids)',
    ingredients: [
      {
        name: 'Pompoenblokjes (koelvers)',
        quantity: '400 gram',
        aisle: 'groente-fruit',
      },
      { name: 'Trostomaten', quantity: '500 gram', aisle: 'groente-fruit' },
      { name: 'Soepballetjes', quantity: '1 bakje (250 gram)', aisle: 'overig' },
      { name: 'Volkoren stokbrood', quantity: '1 brood', aisle: 'bakkerij' },
      { name: 'Groentebouillonblokjes', quantity: '1 pakje', aisle: 'voorraadkast' },
    ],
  },
  {
    catalogId: 'pauline-courgette-pannenkoek',
    title: 'Groene Hulk-Pannenkoekjes (Courgette)',
    creator: 'Geïnspireerd op Uit Paulines Keuken',
    strategy: 'verstopte-groenten',
    prepTime: '20 min',
    pickyTip:
      'Blender 1 courgette door ca. 300g volkorenmeel, 3 eieren en 500ml melk voor ca. 10-12 vrolijke groene pannenkoekjes.',
    note: 'Volkoren pannenkoekjes met verborgen courgette (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Courgette', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Volkoren tarwemeel', quantity: '1 pak (300 gram nodig)', aisle: 'voorraadkast' },
      { name: 'Eieren', quantity: '1 doos (6 stuks)', aisle: 'zuivel-eieren' },
      { name: 'Halfvolle melk', quantity: '1 pak', aisle: 'zuivel-eieren' },
      { name: 'Aardbeien of banaan', quantity: '1 bakje / tros', aisle: 'groente-fruit' },
    ],
  },
  {
    catalogId: 'lekkerensimpel-traybake',
    title: 'Oven-Traybake met Krieltjes, Wortel & Kip',
    creator: 'Geïnspireerd op Lekker en Simpel',
    strategy: 'snel-klaar',
    prepTime: '30 min',
    pickyTip:
      'Alles ligt overzichtelijk naast elkaar op de bakplaat (geen "door elkaar gehusselde" saus), wat rust geeft voor kieskeurige eters.',
    note: 'Overzichtelijke bakplaat uit de oven voor 4 personen (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Krieltjes met schil', quantity: '600 gram', aisle: 'groente-fruit' },
      { name: 'Bospeen of worteltjes', quantity: '400 gram', aisle: 'groente-fruit' },
      { name: 'Kipfilet', quantity: '350 gram', aisle: 'overig' },
      { name: 'Cherrytomaten', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
      { name: 'Olijfolie', quantity: '1 fles', aisle: 'voorraadkast' },
    ],
  },
  {
    catalogId: 'pauline-naanpizza',
    title: 'Zelf-Beleggen Naanpizza’s uit de Oven',
    creator: 'Geïnspireerd op Uit Paulines Keuken',
    strategy: 'zelf-samenstellen',
    prepTime: '15 min',
    pickyTip:
      'Met 2 pakken naanbrood (4 stuks) belegt ieder gezinslid zijn eigen pizza met tomatensaus, mozzarella en groente naar keuze.',
    note: 'Supersnelle familiepizza’s: 1 naan per persoon (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Volkoren naanbrood', quantity: '2 pakken (4 stuks)', aisle: 'bakkerij' },
      {
        name: 'Passata (gezeefde tomaten)',
        quantity: '1 pak',
        aisle: 'voorraadkast',
      },
      { name: 'Mozzarella', quantity: '2 bollen', aisle: 'zuivel-eieren' },
      { name: 'Rode paprika', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Champignons', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
      { name: 'Cherrytomaten', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
    ],
  },
];

const STARTER_RECIPES = [
  {
    title: 'Pasta Pesto met Kip & Tomaatjes',
    note: 'Snelle doordeweekse favoriet (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Pasta', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Groene pesto', quantity: '1 potje', aisle: 'voorraadkast' },
      { name: 'Cherrytomaten', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
      { name: 'Rucola', quantity: '1 zakje', aisle: 'groente-fruit' },
      { name: 'Parmezaanse kaas', quantity: '1 zakje', aisle: 'zuivel-eieren' },
      { name: 'Kipfilet', quantity: '350 gram', aisle: 'overig' },
    ],
  },
  {
    title: 'Nasi Goreng met Satésaus',
    note: 'Lekker met kroepoek en gebakken ei (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Basmatirijst', quantity: '350 gram', aisle: 'voorraadkast' },
      { name: 'Nasigroenten', quantity: '1 zak (400 gram)', aisle: 'groente-fruit' },
      { name: 'Eieren', quantity: '1 doos (6 stuks)', aisle: 'zuivel-eieren' },
      { name: 'Satésaus', quantity: '1 bakje', aisle: 'voorraadkast' },
      { name: 'Kroepoek', quantity: '1 zak', aisle: 'voorraadkast' },
    ],
  },
  {
    title: 'Zondagochtend-ontbijt',
    note: 'Uitgebreid ontbijten met het gezin (2 volw. + 2 kids)',
    ingredients: [
      { name: 'Croissants', quantity: '4 stuks', aisle: 'bakkerij' },
      { name: 'Zuurdesembrood', quantity: '1 brood', aisle: 'bakkerij' },
      { name: 'Sinaasappels', quantity: '1 net', aisle: 'groente-fruit' },
      { name: 'Eieren', quantity: '6 stuks', aisle: 'zuivel-eieren' },
      { name: 'Aardbeien', quantity: '1 bakje', aisle: 'groente-fruit' },
    ],
  },
];

const AISLES = [
  {
    id: 'groente-fruit',
    label: 'Groente & Fruit',
    shortLabel: 'Groente',
    emoji: '🥬',
    badgeLight: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    badgeDark: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60',
  },
  {
    id: 'zuivel-eieren',
    label: 'Zuivel & Eieren',
    shortLabel: 'Zuivel',
    emoji: '🥛',
    badgeLight: 'bg-sky-50 text-sky-800 border-sky-200',
    badgeDark: 'bg-sky-950/70 text-sky-300 border-sky-800/60',
  },
  {
    id: 'bakkerij',
    label: 'Bakkerij & Brood',
    shortLabel: 'Bakkerij',
    emoji: '🥖',
    badgeLight: 'bg-amber-50 text-amber-800 border-amber-200',
    badgeDark: 'bg-amber-950/70 text-amber-300 border-amber-800/60',
  },
  {
    id: 'voorraadkast',
    label: 'Voorraadkast & Kruiden',
    shortLabel: 'Voorraad',
    emoji: '🥫',
    badgeLight: 'bg-orange-50 text-orange-800 border-orange-200',
    badgeDark: 'bg-orange-950/70 text-orange-300 border-orange-800/60',
  },
  {
    id: 'diepvries',
    label: 'Diepvries',
    shortLabel: 'Diepvries',
    emoji: '❄️',
    badgeLight: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    badgeDark: 'bg-cyan-950/70 text-cyan-300 border-cyan-800/60',
  },
  {
    id: 'huishouden',
    label: 'Huishouden & Verzorging',
    shortLabel: 'Huishouden',
    emoji: '🧴',
    badgeLight: 'bg-purple-50 text-purple-800 border-purple-200',
    badgeDark: 'bg-purple-950/70 text-purple-300 border-purple-800/60',
  },
  {
    id: 'overig',
    label: 'Overig & Vers',
    shortLabel: 'Overig',
    emoji: '🧺',
    badgeLight: 'bg-stone-100 text-stone-700 border-stone-200',
    badgeDark: 'bg-stone-800/80 text-stone-300 border-stone-700',
  },
];

const AISLE_KEYWORDS = {
  'groente-fruit': [
    'appel',
    'banaan',
    'bananen',
    'tomaat',
    'tomaten',
    'cherrytomaat',
    'trostomaten',
    'komkommer',
    'paprika',
    'ui',
    'uien',
    'knoflook',
    'aardappel',
    'aardappelen',
    'krieltjes',
    'sla',
    'ijsbergsla',
    'rucola',
    'spinazie',
    'bladspinazie',
    'broccoli',
    'bloemkool',
    'wortel',
    'wortels',
    'worteltjes',
    'winterpeen',
    'bospeen',
    'courgette',
    'aubergine',
    'avocado',
    'citroen',
    'limoen',
    'sinaasappel',
    'mandarijn',
    'aardbei',
    'aardbeien',
    'blauwe bes',
    'framboos',
    'druiven',
    'peer',
    'peren',
    'champignon',
    'paddenstoel',
    'prei',
    'selderij',
    'gember',
    'basilicum',
    'peterselie',
    'koriander',
    'munt',
    'groente',
    'fruit',
    'nasigroenten',
    'pompoen',
  ],
  'zuivel-eieren': [
    'melk',
    'havermelk',
    'sojamelk',
    'karnemelk',
    'yoghurt',
    'griekse yoghurt',
    'kwark',
    'vla',
    'kaas',
    'jong belegen',
    'oude kaas',
    'parmezaan',
    'mozzarella',
    'feta',
    'zuivelspread',
    'roomkaas',
    'boter',
    'roomboter',
    'margarine',
    'slagroom',
    'kookroom',
    'creme fraiche',
    'crème fraîche',
    'ei',
    'eieren',
    'hummus',
  ],
  bakkerij: [
    'brood',
    'volkorenbrood',
    'witbrood',
    'zuurdesem',
    'bolletjes',
    'kadetjes',
    'pistolet',
    'stokbrood',
    'croissant',
    'croissants',
    'beschuit',
    'crackers',
    'knäckebröd',
    'ontbijtkoek',
    'krentenbol',
    'wrap',
    'wraps',
    'tortilla',
    'pita',
    'pitabroodjes',
    'naan',
    'naanbrood',
  ],
  voorraadkast: [
    'pasta',
    'spaghetti',
    'penne',
    'fusilli',
    'macaroni',
    'orzo',
    'rijst',
    'basmatirijst',
    'couscous',
    'quinoa',
    'havermout',
    'muesli',
    'cruesli',
    'cornflakes',
    'pindakaas',
    'hagelslag',
    'jam',
    'chocopasta',
    'honing',
    'stroop',
    'olijfolie',
    'zonnebloemolie',
    'azijn',
    'balsamico',
    'sojasaus',
    'ketjap',
    'pesto',
    'tomatenpuree',
    'passata',
    'gepelde tomaten',
    'tomatenblokjes',
    'kokosmelk',
    'bonen',
    'kidneybonen',
    'kikkererwten',
    'linzen',
    'maïs',
    'tonijn',
    'soep',
    'bouillon',
    'groentebouillonblokjes',
    'bloem',
    'tarwemeel',
    'suiker',
    'bakpoeder',
    'koffie',
    'koffiebonen',
    'koffiecups',
    'thee',
    'noten',
    'amandelen',
    'walnoten',
    'cashewnoten',
    'rozijnen',
    'chips',
    'koek',
    'koekjes',
    'chocolade',
    'satesaus',
    'satésaus',
    'kroepoek',
    'kruiden',
    'peper',
    'zout',
    'kaneel',
    'paprikapoeder',
  ],
  diepvries: [
    'diepvries',
    'ijs',
    'ijsjes',
    'pizza',
    'friet',
    'patat',
    'doperwten',
    'tuinerwten',
    'spinazie a la creme',
    'bladerdeeg',
    'vissticks',
    'bitterballen',
    'kroketten',
  ],
  huishouden: [
    'wc-papier',
    'toiletpapier',
    'keukenrol',
    'zakdoekjes',
    'tissues',
    'afwasmiddel',
    'vaatwastabletten',
    'wasmiddel',
    'wasverzachter',
    'allesreiniger',
    'schoonmaakazijn',
    'vuilniszakken',
    'pedaalemmerzakken',
    'bakpapier',
    'vershoudfolie',
    'aluminiumfolie',
    'tandpasta',
    'tandenborstel',
    'shampoo',
    'douchegel',
    'handzeep',
    'zeep',
    'deodorant',
    'deo',
    'scheermesjes',
    'luiers',
    'billendoekjes',
    'wattenschijfjes',
  ],
};

// ============================================================================
// HULPFUNCTIES (SHA-256 MET PURE-JS FALLBACK, PARSER & KLEMBORD)
// ============================================================================
function sha256Fallback(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;

  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? 0 : '') + b.toString(16);
    }
  }
  return result;
}

async function hashText(text) {
  const normalized = String(text || '');
  try {
    if (
      typeof window !== 'undefined' &&
      window.crypto &&
      window.crypto.subtle
    ) {
      const encoder = new TextEncoder();
      const data = encoder.encode(normalized);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Val terug op pure-JS SHA-256
  }
  const utf8Bytes = unescape(encodeURIComponent(normalized));
  return sha256Fallback(utf8Bytes);
}

function normalizeRoomCode(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-_]/g, '');
}

function detectAisle(itemName, learnedAisles = {}) {
  const lower = String(itemName || '').toLowerCase().trim();
  if (!lower) return 'overig';
  if (learnedAisles && learnedAisles[lower]) {
    return learnedAisles[lower];
  }
  for (const [aisleId, keywords] of Object.entries(AISLE_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower === kw || lower.includes(kw)) {
        return aisleId;
      }
    }
  }
  return 'overig';
}

function getAisleMeta(aisleId) {
  return AISLES.find((a) => a.id === aisleId) || AISLES[AISLES.length - 1];
}

function getStrategyMeta(strategyId) {
  return (
    PICKY_STRATEGIES.find((s) => s.id === strategyId) || PICKY_STRATEGIES[1]
  );
}

function adjustQuantityString(currentQty, delta) {
  const trimmed = String(currentQty || '').trim();
  if (!trimmed) {
    return delta > 0 ? '2x' : '';
  }
  const match = trimmed.match(/^(\d+)\s*(.*)$/);
  if (match) {
    const currentNum = parseInt(match[1], 10);
    const suffix = match[2] || '';
    const nextNum = currentNum + delta;
    if (nextNum <= 1 && (!suffix || suffix.toLowerCase() === 'x')) {
      return '';
    }
    if (nextNum < 1) {
      return '';
    }
    return suffix
      ? `${nextNum}${suffix.startsWith('x') ? suffix : ` ${suffix}`}`
      : `${nextNum}x`;
  }
  return delta > 0 ? `2x (${trimmed})` : trimmed;
}

function combineQuantities(existingQty, incomingQty) {
  const ex = String(existingQty || '').trim();
  const inc = String(incomingQty || '').trim();
  if (!inc) return adjustQuantityString(ex, 1);
  if (!ex) {
    const incMatch = inc.match(/^(\d+)\s*(.*)$/);
    if (incMatch) {
      const n = parseInt(incMatch[1], 10) + 1;
      const suf = incMatch[2] || '';
      return suf ? `${n}${suf.startsWith('x') ? suf : ` ${suf}`}` : `${n}x`;
    }
    return `2x (${inc})`;
  }
  const exMatch = ex.match(/^(\d+)\s*(.*)$/);
  const incMatch = inc.match(/^(\d+)\s*(.*)$/);
  if (exMatch && incMatch) {
    const total = parseInt(exMatch[1], 10) + parseInt(incMatch[1], 10);
    const suf = exMatch[2] || incMatch[2] || '';
    return suf
      ? `${total}${suf.startsWith('x') ? suf : ` ${suf}`}`
      : `${total}x`;
  }
  return adjustQuantityString(ex, 1);
}

function parseMultiItems(rawText, learnedAisles = {}) {
  const cleaned = String(rawText || '')
    .replace(/[•\-\*\[\]☐☑✓✔]/g, '\n')
    .replace(/\s+en\s+/gi, '\n')
    .replace(/[,;]+/g, '\n');

  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return lines.map((line, idx) => {
    const qtyMatch = line.match(
      /^(\d+(?:[.,]\d+)?\s*(?:x|stuks?|pak|pakken|fles|flessen|blik|blikken|pot|potje|zak|zakje|zakken|bak|bakje|tros|kilo|kg|gram|gr|g|liter|l|ml)?)\s+(.+)$/i
    );

    let quantity = '';
    let name = line;

    if (qtyMatch) {
      quantity = qtyMatch[1].trim();
      name = qtyMatch[2].trim();
    }

    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);

    return {
      tempId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: formattedName,
      quantity,
      aisle: detectAisle(formattedName, learnedAisles),
    };
  });
}

function pickRandomSample(list, count = 3, excludeIds = []) {
  const preferred = list.filter((item) => !excludeIds.includes(item.catalogId));
  const pool = preferred.length >= count ? preferred : list;
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

async function copyTextSafely(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Val terug op textarea
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

function encodeBackupPayload(payloadObj) {
  const json = JSON.stringify(payloadObj);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `BOUMAN1:${btoa(binary)}`;
}

function decodeBackupPayload(code) {
  const trimmed = String(code || '').trim();
  if (!trimmed.startsWith('BOUMAN1:')) {
    throw new Error('Ongeldige back-upcode (moet beginnen met BOUMAN1:).');
  }
  const b64 = trimmed.slice('BOUMAN1:'.length);
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

// ============================================================================
// FAMILIE BOUMAN SVG EMBLEEM
// ============================================================================
function BoumanEmblem({ size = 42, isDark = false }) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-2xl flex items-center justify-center shrink-0 shadow-sm border transition-colors ${
        isDark
          ? 'bg-emerald-950/80 border-emerald-700/60 text-emerald-200'
          : 'bg-[#16382B] border-[#234F3E] text-[#FAF8F5]'
      }`}
    >
      <svg
        viewBox="0 0 48 48"
        className="w-7 h-7"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle
          cx="24"
          cy="24"
          r="20"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <text
          x="10"
          y="29"
          fill="currentColor"
          fontFamily="'Fraunces', Georgia, serif"
          fontWeight="700"
          fontSize="17"
          letterSpacing="-0.5"
        >
          FB
        </text>
        <path
          d="M33 13C36.5 15.5 38 19.5 36.5 23.5C33.5 22 31.5 18.5 33 13Z"
          fill="#C96446"
        />
        <path
          d="M31 20C33.5 21 35.5 23.5 35 26.5C32.5 26 30.8 23.5 31 20Z"
          fill="#E08A6F"
        />
      </svg>
    </div>
  );
}

// ============================================================================
// ERROR BOUNDARY
// ============================================================================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Onbekende fout opgetreden.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F4EF] p-6 text-[#1C2420]">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-[#E5DFD5] text-center">
            <AlertCircle className="w-12 h-12 text-[#C96446] mx-auto mb-3" />
            <h2 className="text-xl font-bold mb-2">Er ging iets mis</h2>
            <p className="text-sm text-stone-600 mb-5">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#16382B] text-white text-sm font-semibold"
            >
              Pagina opnieuw laden
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// HOOFDCOMPONENT: FAMILIE BOUMAN BOODSCHAPPENLIJST
// ============================================================================
function ShoppingListApp() {
  const [isDark, setIsDark] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isOnline, setIsOnline] = useState(true);

  const [session, setSession] = useState(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.roomCode && parsed.memberName) {
        return parsed;
      }
    } catch {
      // Negeer als localStorage geblokkeerd is
    }
    return null;
  });

  const [authTab, setAuthTab] = useState('login');
  const [roomCodeInput, setRoomCodeInput] = useState(DEFAULT_ROOM_CODE);
  const [familyPassInput, setFamilyPassInput] = useState('');
  const [memberNameInput, setMemberNameInput] = useState('');
  const [personalPassInput, setPersonalPassInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [showRoomNotFoundCta, setShowRoomNotFoundCta] = useState(false);

  const [roomStatusPreview, setRoomStatusPreview] = useState({
    checked: false,
    exists: false,
    memberNames: [],
  });

  const [showResetBox, setShowResetBox] = useState(false);
  const [resetMode, setResetMode] = useState('personal');
  const [resetFamilyPass, setResetFamilyPass] = useState('');
  const [resetNewFamilyPass, setResetNewFamilyPass] = useState('');
  const [resetMemberName, setResetMemberName] = useState('');
  const [resetNewPersonalPass, setResetNewPersonalPass] = useState('');

  const [showRestoreBox, setShowRestoreBox] = useState(false);
  const [restoreCodeInput, setRestoreCodeInput] = useState('');
  const [restoreMemberSelect, setRestoreMemberSelect] = useState('');

  const [items, setItems] = useState([]);
  const [staples, setStaples] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [householdMeta, setHouseholdMeta] = useState(null);

  const [activeMainTab, setActiveMainTab] = useState('list');
  const [activeShopList, setActiveShopList] = useState('supermarkt');

  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockMessage, setWakeLockMessage] = useState('');
  const wakeLockSentinelRef = useRef(null);

  const [undoToast, setUndoToast
