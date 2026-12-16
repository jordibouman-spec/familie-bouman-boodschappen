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
  ChefHat,
  ExternalLink,
  CheckSquare,
  GripVertical,
  Search,
  Globe,
  MoveRight,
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
  { id: 'verstopte-groenten', label: 'Verstopte groenten', emoji: '🥕' },
  { id: 'zelf-samenstellen', label: 'Zelf samenstellen', emoji: '🧩' },
  { id: 'mild-romig', label: 'Mild & romig', emoji: '🧀' },
  { id: 'snel-klaar', label: 'Binnen 25 min', emoji: '⏱️' },
];

// Betrouwbare Nederlandse kookbronnen & gezinsrecepten (2 volwassenen + 2 kinderen, 100% AH & Jumbo)
const CREDIBLE_FAMILY_RECIPES = [
  {
    catalogId: 'pauline-bolo',
    title: 'Verborgen-Groenten Bolognese',
    creator: 'Uit Paulines Keuken',
    sourceUrl: 'https://uitpaulineskeuken.nl/recept/spaghetti-bolognese-met-verstopte-groenten',
    strategy: 'verstopte-groenten',
    prepTime: '30 min',
    pickyTip:
      'Pureer de wortel, courgette en paprika glad door de tomatensaus: nul zichtbare stukjes, wel volop groente voor 2 volwassenen en 2 kinderen.',
    note: 'Volkoren spaghetti met fluweelzachte groentesaus (2 volw. + 2 kids)',
    steps: [
      'Snijd de winterpeen, courgette en rode paprika in kleine stukjes.',
      'Breng een ruime pan water aan de kook en kook de volkoren spaghetti in circa 9 minuten beetgaar.',
      'Verhit een scheutje olijfolie in een hapjespan en rul het rundergehakt in 4 minuten rul en bruin.',
      'Voeg de wortel, courgette en paprika toe aan het gehakt en bak 5 minuten mee.',
      'Schenk de passata erbij, breng zachtjes aan de kook en laat 8 minuten pruttelen tot de groenten zacht zijn.',
      'Pureer de saus met een staafmixer helemaal glad tot een fluweelzachte saus.',
      'Serveer de spaghetti met de groentesaus en geraspte jong belegen kaas.',
    ],
    ingredients: [
      { name: 'Volkoren spaghetti', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Mager rundergehakt', quantity: '350 gram', aisle: 'overig' },
      { name: 'Winterpeen', quantity: '2 stuks', aisle: 'groente-fruit' },
      { name: 'Courgette', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Rode paprika', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Passata (gezeefde tomaten)', quantity: '1 pak (500 ml)', aisle: 'voorraadkast' },
      { name: 'Geraspte jong belegen kaas', quantity: '1 zakje (150 gram)', aisle: 'zuivel-eieren' },
    ],
  },
  {
    catalogId: 'francesca-broccoli-pasta',
    title: 'Romige Pasta met Broccoli-Courgettesaus',
    creator: 'Francesca Kookt',
    sourceUrl: 'https://www.francescakookt.nl/pasta-met-broccolisaus/',
    strategy: 'verstopte-groenten',
    prepTime: '25 min',
    pickyTip:
      'Door de broccoli en courgette mee te koken en glad te blenden met zuivelspread ontstaat een milde, romige saus.',
    note: 'Volkoren fusilli met zachte groene roomsaus (2 volw. + 2 kids)',
    steps: [
      'Snijd de broccoli in kleine roosjes en de courgette in blokjes.',
      'Kook de volkoren fusilli volgens de verpakking in circa 9 minuten gaar. Voeg de laatste 5 minuten de broccoli en courgette toe aan dezelfde pan.',
      'Verhit ondertussen een scheutje olijfolie in een koekenpan en bak de kipfiletblokjes in 6 minuten goudbruin en gaar.',
      'Schep een kopje kookvocht uit de pastapan en giet de pasta en groenten daarna af.',
      'Doe de broccoli en courgette samen met de zuivelspread en een scheutje kookvocht in een hoge maatbeker en pureer tot een gladde, romige saus.',
      'Meng de groene roomsaus door de fusilli, schep de kipfilet erdoor en bestrooi met Parmezaanse kaas.',
    ],
    ingredients: [
      { name: 'Volkoren fusilli', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Broccoli', quantity: '1 stronk (500 gram)', aisle: 'groente-fruit' },
      { name: 'Courgette', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Zuivelspread naturel light', quantity: '1 kuipje (200 gram)', aisle: 'zuivel-eieren' },
      { name: 'Parmezaanse kaas', quantity: '1 zakje', aisle: 'zuivel-eieren' },
      { name: 'Kipfilet blokjes', quantity: '350 gram', aisle: 'overig' },
    ],
  },
  {
    catalogId: 'pauline-vakjes-wraps',
    title: 'Zelf-Samenstellen Volkoren Wraps',
    creator: 'Uit Paulines Keuken',
    sourceUrl: 'https://uitpaulineskeuken.nl/recept/gezonde-wraps-met-kip',
    strategy: 'zelf-samenstellen',
    prepTime: '20 min',
    pickyTip:
      'Zet alle toppings in losse schaaltjes op tafel; met 1 pak (6 stuks) hebben jullie 2 wraps per volwassene en 1 per kind.',
    note: 'Volkoren tortilla’s met milde kip & bakjes groenten (2 volw. + 2 kids)',
    steps: [
      'Snijd de kipfilet in smalle reepjes en bestrooi met het milde paprikapoeder en een snufje zout.',
      'Bak de kipreepjes in een koekenpan met een beetje olie in 6 tot 7 minuten gaar en goudbruin.',
      'Snijd de komkommer in blokjes, halveer de cherrytomaten en laat de maïs uitlekken.',
      'Zet de komkommer, cherrytomaten, maïs, kip en geraspte kaas in losse schaaltjes op tafel.',
      'Verwarm de volkoren wraps 30 seconden in de magnetron of kort in een droge koekenpan en laat iedereen zijn eigen wrap vullen.',
    ],
    ingredients: [
      { name: 'Volkoren wraps', quantity: '1 pak (6 stuks)', aisle: 'bakkerij' },
      { name: 'Kipfilet', quantity: '350 gram', aisle: 'overig' },
      { name: 'Komkommer', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Cherrytomaten', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
      { name: 'Maïs in blik', quantity: '1 blikje (150 gram)', aisle: 'voorraadkast' },
      { name: 'Mild paprikapoeder', quantity: '1 potje', aisle: 'voorraadkast' },
      { name: 'Geraspte jong belegen kaas', quantity: '1 zakje (150 gram)', aisle: 'zuivel-eieren' },
    ],
  },
  {
    catalogId: 'familie-eenpanspasta',
    title: 'Milde Eenpanspasta met Gehakt & Erwtjes',
    creator: 'Familie over de Kook',
    sourceUrl: 'https://familieoverdekook.nl/eenpanspasta-met-gehakt/',
    strategy: 'snel-klaar',
    prepTime: '25 min',
    pickyTip:
      'Alles gaart in één pan waardoor de pasta het milde tomatenvocht opneemt. Doperwtjes geven een lichtzoete smaak.',
    note: 'Weinig afwas en zachte, vertrouwde smaken (2 volw. + 2 kids)',
    steps: [
      'Snipper de ui fijn en los 1 groentebouillonblokje op in 750 ml heet water.',
      'Verhit een beetje olie in een ruime hapjespan en bak de ui met het rundergehakt in 5 minuten rul.',
      'Voeg de ongekookte volkoren penne, de tomatenblokjes en de warme groentebouillon toe.',
      'Breng aan de kook, zet het vuur laag en laat met de deksel op de pan 10 minuten zachtjes pruttelen.',
      'Roer de diepvries doperwten erdoor en laat nog 3 minuten meegaren tot de pasta beetgaar en smeuïg is.',
    ],
    ingredients: [
      { name: 'Volkoren penne', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Mager rundergehakt', quantity: '350 gram', aisle: 'overig' },
      { name: 'Tomatenblokjes in blik', quantity: '1 blik (400 gram)', aisle: 'voorraadkast' },
      { name: 'Diepvries doperwten', quantity: '250 gram', aisle: 'diepvries' },
      { name: 'Ui', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Groentebouillonblokjes', quantity: '1 pakje', aisle: 'voorraadkast' },
    ],
  },
  {
    catalogId: 'francesca-mac-courgette',
    title: 'Gezonde Mac & Cheese met Courgette',
    creator: 'Francesca Kookt',
    sourceUrl: 'https://www.francescakookt.nl/gezonde-mac-and-cheese/',
    strategy: 'mild-romig',
    prepTime: '20 min',
    pickyTip:
      'Fijngeraspte courgette smelt vrijwel onzichtbaar weg in de romige kaassaus; kinderen herkennen vooral de mac & cheese.',
    note: 'Smeuïge volkoren macaroni met verborgen courgette (2 volw. + 2 kids)',
    steps: [
      'Kook de volkoren macaroni volgens de aanwijzingen op de verpakking in circa 8 minuten gaar en giet af.',
      'Rasp de courgette heel fijn en halveer de cherrytomaten voor erbij.',
      'Smelt een klontje boter of scheutje olie in een steelpan, roer 2 eetlepels bloem erdoor en bak 1 minuut al roerend.',
      'Schenk scheutje voor scheutje de halfvolle melk erbij en klop met een garde tot een gladde, dikke saus.',
      'Roer de fijngeraspte courgette en geraspte kaas door de warme saus tot de kaas is gesmolten.',
      'Meng de kaassaus door de macaroni en serveer met de cherrytomaten.',
    ],
    ingredients: [
      { name: 'Volkoren macaroni', quantity: '400 gram', aisle: 'voorraadkast' },
      { name: 'Courgette', quantity: '1 stuk', aisle: 'groente-fruit' },
      { name: 'Halfvolle melk', quantity: '400 ml', aisle: 'zuivel-eieren' },
      { name: 'Geraspte jong belegen kaas', quantity: '150 gram', aisle: 'zuivel-eieren' },
      { name: 'Bloem', quantity: '1 pak', aisle: 'voorraadkast' },
      { name: 'Cherrytomaten', quantity: '1 bakje (250 gram)', aisle: 'groente-fruit' },
    ],
  },
  {
    catalogId: 'eef-pita-kip',
    title: 'Volkoren Pita’s met Kip & Yoghurtsaus',
    creator: 'Eef Kookt Zo',
    sourceUrl: 'https://www.eefkooktzo.nl/pita-kip-gyros/',
    strategy: 'zelf-samenstellen',
    prepTime: '20 min',
    pickyTip:
      'Een "broodzakje" voelt als feesteten; 1 pak (6 pita’s) is precies goed voor 2 per volwassene en 1 per dochter.',
    note: 'Snelle volkoren pita’s met frisse kruidenyoghurt (2 volw. + 2 kids)',
    steps: [
      'Verwarm de oven of broodrooster voor en bak de volkoren pitabroodjes in 5 tot 6 minuten goudbruin.',
      'Snijd de kipfilet in kleine blokjes en bak ze in een koekenpan in 6 minuten gaar en lichtbruin.',
      'Snijd de komkommer en rode paprika in kleine stukjes en doe ze samen met de ijsbergsla in schaaltjes.',
      'Roer de Griekse yoghurt los met een snufje zout en eventueel wat gedroogde of verse kruiden.',
      'Snijd de warme pita’s open en laat iedereen aan tafel zijn eigen broodje vullen.',
    ],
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
    creator: 'Brenda Kookt',
    sourceUrl: 'https://www.brendakookt.nl/eenpans-orzo-met-kip-en-spinazie/',
    strategy: 'mild-romig',
    prepTime: '25 min',
    pickyTip:
      'Orzo lijkt op rijst maar is zachte pasta — ideaal voor kinderen die niet van losse rijstkorrels houden.',
    note: 'Eenpans-orzo met zachte roomkaas en zoete erwtjes (2 volw. + 2 kids)',
    steps: [
      'Los 1 groentebouillonblokje op in 700 ml heet water.',
      'Verhit een scheutje olie in een hapjespan en bak de kipfiletblokjes in 4 minuten rondom bruin.',
      'Voeg de droge orzo toe aan de kip, bak 1 minuut mee en schenk daarna de groentebouillon erbij.',
      'Laat de orzo op laag vuur in circa 9 minuten zachtjes gaar koken; roer regelmatig zodat niets aanzet.',
      'Schep de laatste 3 minuten de diepvries doperwten en verse bladspinazie erdoor tot de spinazie slinkt.',
      'Roer tot slot de zuivelspread door de pan voor een heerlijk romige saus.',
    ],
    ingredients: [
      { name: 'Orzo (Griekse pasta)', quantity: '350 gram', aisle: 'voorraadkast' },
      { name: 'Kipfilet blokjes', quantity: '350 gram', aisle: 'overig' },
      { name: 'Diepvries doperwten', quantity: '200 gram', aisle: 'diepvries' },
      { name: 'Verse bladspinazie', quantity: '200 gram', aisle: 'groente-fruit' },
      { name: 'Zuivelspread naturel light', quantity: '1 kuipje (200 gram)', aisle: 'zuivel-eieren' },
      { name: 'Groentebouillonblokjes', quantity: '1 pakje', aisle: 'voorraadkast' },
    ],
  },
  {
    catalogId: 'familie-broccoli-stamppot',
    title: 'Zachte Broccoli-Stamppot met Kipworstjes',
    creator: 'Familie over de Kook',
    sourceUrl: 'https://familieoverdekook.nl/broccolistamppot/',
    strategy: 'mild-romig',
    prepTime: '25 min',
    pickyTip:
      'Door broccoli fijn mee te stampen met een scheutje melk en geraspte kaas wordt de smaak heel zacht; 1 pakje van 4 kipworstjes past precies.',
    note: 'Hollandse gezinsstamppot zonder scherpe smaken (2 volw. + 2 kids)',
    steps: [
      'Schil de kruimige aardappelen, snijd ze in gelijke stukken en verdeel de broccoli in kleine roosjes.',
      'Kook de aardappelen in een ruime pan met water in 15 minuten gaar; voeg de laatste 6 minuten de broccoliroosjes toe.',
      'Verhit ondertussen een klontje boter of olie in een koekenpan en bak de 4 kipworstjes op middelhoog vuur in 10 tot 12 minuten rondom bruin.',
      'Giet de aardappelen en broccoli af en laat 1 minuut uitstomen.',
      'Stamp alles fijn met een scheutje warme melk en roer de geraspte jong belegen kaas erdoor tot een smeuïge stamppot.',
    ],
    ingredients: [
      { name: 'Kruimige aardappelen', quantity: '1 kilo', aisle: 'groente-fruit' },
      { name: 'Broccoli', quantity: '500 gram', aisle: 'groente-fruit' },
      { name: 'Kipworstjes', quantity: '1 pakje (4 stuks)', aisle: 'overig' },
      { name: 'Halfvolle melk', quantity: '1 pak', aisle: 'zuivel-eieren' },
      { name: 'Geraspte jong belegen kaas', quantity: '1 zakje (150 gram)', aisle: 'zuivel-eieren' },
    ],
  },
  {
    catalogId: 'francesca-pompoen-soep',
    title: 'Zoete Pompoen-Tomatensoep met Balletjes',
    creator: 'Francesca Kookt',
    sourceUrl: 'https://www.francescakookt.nl/pompoen-tomatensoep/',
    strategy: 'verstopte-groenten',
    prepTime: '25 min',
    pickyTip:
      'Flespompoen maakt tomatensoep van nature zoeter en romiger zonder room, en je pureert alle groenten helemaal glad.',
    note: 'Gladde groentesoep met soepballetjes & stokbrood (2 volw. + 2 kids)',
    steps: [
      'Verwarm de oven voor om het volkoren stokbrood af te bakken. Snijd de trostomaten in parten.',
      'Doe de pompoenblokjes en trostomaten in een ruime soeppan met 750 ml water en 1,5 groentebouillonblokje.',
      'Breng aan de kook en laat 12 minuten zachtjes koken tot de pompoen helemaal zacht is.',
      'Pureer de soep met een staafmixer helemaal glad tot een fluweelzachte pompoen-tomatensoep.',
      'Voeg de soepballetjes toe aan de hete soep en laat nog 5 minuten zachtjes garen terwijl je het stokbrood snijdt.',
    ],
    ingredients: [
      { name: 'Pompoenblokjes (koelvers)', quantity: '400 gram', aisle: 'groente-fruit' },
      { name: 'Trostomaten', quantity: '500 gram', aisle: 'groente-fruit' },
      { name: 'Soepballetjes', quantity: '1 bakje (250 gram)', aisle: 'overig' },
      { name: 'Volkoren stokbrood', quantity: '1 brood', aisle: 'bakkerij' },
      { name: 'Groentebouillonblokjes', quantity: '1 pakje', aisle: 'voorraadkast' },
    ],
  },
  {
    catalogId: 'pauline-courgette-pannenkoek',
    title: 'Groene Hulk-Pannenkoekjes (Courgette)',
    creator: 'Uit Paulines Keuken',
    sourceUrl: 'https://uitpaulineskeuken.nl/recept/groene-pannenkoekjes-met-spinazie',
    strategy: 'verstopte-groenten',
    prepTime: '20 min',
    pickyTip:
      'Blender 1 courgette door ca. 300g volkorenmeel, 3 eieren en 500ml melk voor ca. 10-12 vrolijke groene pannenkoekjes.',
    note: 'Volkoren pannenkoekjes met verborgen courgette (2 volw. + 2 kids)',
    steps: [
      'Snijd de courgette in grove stukken (schillen hoeft niet — de schil zorgt juist voor de vrolijke groene kleur).',
      'Doe de courgette, 3 eieren en 500 ml halfvolle melk in een blender of hoge maatbeker en mix helemaal glad.',
      'Schenk het groene mengsel bij 300 gram volkoren tarwemeel en een snufje zout en klop tot een glad beslag.',
      'Verhit een klontje boter of scheutje olie in een koekenpan en bak 10 tot 12 pannenkoekjes aan beide kanten goudbruin.',
      'Serveer met plakjes banaan of aardbeien (en eventueel een klein beetje poedersuiker of stroop).',
    ],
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
    creator: 'Lekker en Simpel',
    sourceUrl: 'https://www.lekkerensimpel.com/traybake-met-kip-en-krieltjes/',
    strategy: 'snel-klaar',
    prepTime: '30 min',
    pickyTip:
      'Alles ligt overzichtelijk naast elkaar op de bakplaat (geen "door elkaar gehusselde" saus), wat rust geeft voor kieskeurige eters.',
    note: 'Overzichtelijke bakplaat uit de oven voor 4 personen (2 volw. + 2 kids)',
    steps: [
      'Verwarm de oven voor op 200 °C en bekleed een bakplaat met bakpapier.',
      'Snijd de kipfilet in blokjes en snijd grotere worteltjes eventueel doormidden.',
      'Verdeel de krieltjes, worteltjes en kipfilet netjes naast elkaar op de bakplaat, besprenkel met olijfolie en bestrooi met een snufje zout.',
      'Schuif de bakplaat 20 minuten in het midden van de oven en schep halverwege even om.',
      'Leg de laatste 7 minuten de cherrytomaten erbij op de bakplaat tot de kip gaar is en de krieltjes goudbruin zijn.',
    ],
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
    creator: 'Uit Paulines Keuken',
    sourceUrl: 'https://uitpaulineskeuken.nl/recept/naan-pizza-margherita',
    strategy: 'zelf-samenstellen',
    prepTime: '15 min',
    pickyTip:
      'Met 2 pakken naanbrood (4 stuks) belegt ieder gezinslid zijn eigen pizza met tomatensaus, mozzarella en groente naar keuze.',
    note: 'Supersnelle familiepizza’s: 1 naan per persoon (2 volw. + 2 kids)',
    steps: [
      'Verwarm de oven voor op 200 °C en leg de 4 volkoren naanbroden op een met bakpapier beklede bakplaat.',
      'Snijd de rode paprika in reepjes, de champignons in plakjes en halveer de cherrytomaten. Scheur de mozzarella in stukjes.',
      'Bestrijk elk naanbrood met 2 à 3 eetlepels passata.',
      'Laat ieder gezinslid zijn eigen naanpizza beleggen met mozzarella en de groenten die hij of zij lekker vindt.',
      'Bak de naanpizza’s in 8 tot 10 minuten in de oven tot de kaas bubbelt en de randjes knapperig zijn.',
    ],
    ingredients: [
      { name: 'Volkoren naanbrood', quantity: '2 pakken (4 stuks)', aisle: 'bakkerij' },
      { name: 'Passata (gezeefde tomaten)', quantity: '1 pak', aisle: 'voorraadkast' },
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
    steps: [
      'Kook de pasta volgens de verpakking in circa 9 minuten beetgaar.',
      'Snijd de kipfilet in blokjes en bak ze in een koekenpan met een beetje olijfolie in 6 minuten goudbruin en gaar.',
      'Halveer ondertussen de cherrytomaten.',
      'Giet de pasta af, roer de groene pesto erdoor en schep de kipfilet, cherrytomaten en rucola er luchtig doorheen.',
      'Bestrooi aan tafel met Parmezaanse kaas.',
    ],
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
    steps: [
      'Kook de basmatirijst volgens de aanwijzingen op de verpakking gaar en laat even uitstomen.',
      'Verhit een scheutje olie in een wok of ruime hapjespan en roerbak de nasigroenten in 5 minuten beetgaar.',
      'Voeg de gekookte rijst toe aan de groenten en bak 3 minuten mee op hoog vuur.',
      'Bak ondertussen 4 spiegeleieren in een koekenpan en verwarm de satésaus.',
      'Serveer de nasi met gebakken ei, warme satésaus en kroepoek.',
    ],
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
    steps: [
      'Verwarm de oven voor en bak de croissants in 10 tot 12 minuten goudbruin en knapperig.',
      'Pers de sinaasappels voor verse jus d’orange.',
      'Kook of bak de eieren naar wens en snijd het zuurdesembrood en de aardbeien.',
      'Zet alles gezellig samen op tafel!',
    ],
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
    'appel', 'banaan', 'bananen', 'tomaat', 'tomaten', 'cherrytomaat',
    'trostomaten', 'komkommer', 'paprika', 'ui', 'uien', 'knoflook',
    'aardappel', 'aardappelen', 'krieltjes', 'sla', 'ijsbergsla', 'rucola',
    'spinazie', 'bladspinazie', 'broccoli', 'bloemkool', 'wortel', 'wortels',
    'worteltjes', 'winterpeen', 'bospeen', 'courgette', 'aubergine', 'avocado',
    'citroen', 'limoen', 'sinaasappel', 'mandarijn', 'aardbei', 'aardbeien',
    'blauwe bes', 'framboos', 'druiven', 'peer', 'peren', 'champignon',
    'paddenstoel', 'prei', 'selderij', 'gember', 'basilicum', 'peterselie',
    'koriander', 'munt', 'groente', 'fruit', 'nasigroenten', 'pompoen',
  ],
  'zuivel-eieren': [
    'melk', 'havermelk', 'sojamelk', 'karnemelk', 'yoghurt', 'griekse yoghurt',
    'kwark', 'vla', 'kaas', 'jong belegen', 'oude kaas', 'parmezaan',
    'mozzarella', 'feta', 'zuivelspread', 'roomkaas', 'boter', 'roomboter',
    'margarine', 'slagroom', 'kookroom', 'creme fraiche', 'crème fraîche',
    'ei', 'eieren', 'hummus',
  ],
  bakkerij: [
    'brood', 'volkorenbrood', 'witbrood', 'zuurdesem', 'bolletjes', 'kadetjes',
    'pistolet', 'stokbrood', 'croissant', 'croissants', 'beschuit', 'crackers',
    'knäckebröd', 'ontbijtkoek', 'krentenbol', 'wrap', 'wraps', 'tortilla',
    'pita', 'pitabroodjes', 'naan', 'naanbrood',
  ],
  voorraadkast: [
    'pasta', 'spaghetti', 'penne', 'fusilli', 'macaroni', 'orzo', 'rijst',
    'basmatirijst', 'couscous', 'quinoa', 'havermout', 'muesli', 'cruesli',
    'cornflakes', 'pindakaas', 'hagelslag', 'jam', 'chocopasta', 'honing',
    'stroop', 'olijfolie', 'zonnebloemolie', 'azijn', 'balsamico', 'sojasaus',
    'ketjap', 'pesto', 'tomatenpuree', 'passata', 'gepelde tomaten',
    'tomatenblokjes', 'kokosmelk', 'bonen', 'kidneybonen', 'kikkererwten',
    'linzen', 'maïs', 'tonijn', 'soep', 'bouillon', 'groentebouillonblokjes',
    'bloem', 'tarwemeel', 'suiker', 'bakpoeder', 'koffie', 'koffiebonen',
    'koffiecups', 'thee', 'noten', 'amandelen', 'walnoten', 'cashewnoten',
    'rozijnen', 'chips', 'koek', 'koekjes', 'chocolade', 'satesaus', 'satésaus',
    'kroepoek', 'kruiden', 'peper', 'zout', 'kaneel', 'paprikapoeder',
  ],
  diepvries: [
    'diepvries', 'ijs', 'ijsjes', 'pizza', 'friet', 'patat', 'doperwten',
    'tuinerwten', 'spinazie a la creme', 'bladerdeeg', 'vissticks',
    'bitterballen', 'kroketten',
  ],
  huishouden: [
    'wc-papier', 'toiletpapier', 'keukenrol', 'zakdoekjes', 'tissues',
    'afwasmiddel', 'vaatwastabletten', 'wasmiddel', 'wasverzachter',
    'allesreiniger', 'schoonmaakazijn', 'vuilniszakken', 'pedaalemmerzakken',
    'bakpapier', 'vershoudfolie', 'aluminiumfolie', 'tandpasta', 'tandenborstel',
    'shampoo', 'douchegel', 'handzeep', 'zeep', 'deodorant', 'deo',
    'scheermesjes', 'luiers', 'billendoekjes', 'wattenschijfjes',
  ],
};

// ============================================================================
// HULPFUNCTIES (SHA-256, PARSER, KLEMBORD, LIVE ONLINE RECEPTEN & WHATSAPP)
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

// Live online recepten ophalen via publieke Recepten-API (TheMealDB) met Nederlandse vertaling & AH/Jumbo porties
const EN_TO_NL_DICTIONARY = {
  chicken: 'Kipfilet',
  'chicken breast': 'Kipfilet',
  'chicken breasts': 'Kipfilet',
  'chicken thighs': 'Kippendijfilet',
  beef: 'Rundergehakt',
  'minced beef': 'Mager rundergehakt',
  'ground beef': 'Mager rundergehakt',
  salmon: 'Zalmfilet',
  pasta: 'Volkoren pasta',
  spaghetti: 'Volkoren spaghetti',
  penne: 'Volkoren penne',
  rice: 'Basmatirijst',
  tomatoes: 'Trostomaten',
  tomato: 'Tomaat',
  'cherry tomatoes': 'Cherrytomaten',
  'tomato puree': 'Tomatenpuree',
  passata: 'Passata (gezeefde tomaten)',
  onion: 'Ui',
  onions: 'Uien',
  garlic: 'Knoflook',
  carrot: 'Winterpeen',
  carrots: 'Worteltjes',
  courgette: 'Courgette',
  zucchini: 'Courgette',
  broccoli: 'Broccoli',
  spinach: 'Verse bladspinazie',
  peas: 'Diepvries doperwten',
  sweetcorn: 'Maïs in blik',
  mushrooms: 'Champignons',
  pepper: 'Rode paprika',
  'red pepper': 'Rode paprika',
  potatoes: 'Kruimige aardappelen',
  milk: 'Halfvolle melk',
  cheese: 'Geraspte jong belegen kaas',
  'cheddar cheese': 'Geraspte jong belegen kaas',
  parmesan: 'Parmezaanse kaas',
  mozzarella: 'Mozzarella',
  cream: 'Kookroom light',
  'creme fraiche': 'Crème fraîche',
  butter: 'Roomboter',
  eggs: 'Eieren',
  egg: 'Ei',
  flour: 'Volkoren tarwemeel',
  'olive oil': 'Olijfolie',
  'vegetable stock': 'Groentebouillonblokjes',
  'chicken stock': 'Kippenbouillonblokjes',
  wraps: 'Volkoren wraps',
  tortillas: 'Volkoren wraps',
  bread: 'Volkorenbrood',
};

function translateIngredientToDutch(rawEn) {
  const lower = String(rawEn || '').trim().toLowerCase();
  if (!lower) return '';
  if (EN_TO_NL_DICTIONARY[lower]) return EN_TO_NL_DICTIONARY[lower];
  for (const [enKey, nlVal] of Object.entries(EN_TO_NL_DICTIONARY)) {
    if (lower.includes(enKey)) return nlVal;
  }
  return rawEn.charAt(0).toUpperCase() + rawEn.slice(1);
}

async function fetchLiveOnlineFamilyRecipes(strategy = 'all', query = '') {
  const q = String(query || '').trim().toLowerCase();
  const searchTerms = q
    ? [q]
    : strategy === 'verstopte-groenten'
    ? ['pasta', 'soup', 'bolognese', 'lasagne']
    : strategy === 'zelf-samenstellen'
    ? ['wrap', 'fajita', 'taco', 'pita']
    : strategy === 'mild-romig'
    ? ['pasta', 'mac', 'risotto', 'chicken']
    : strategy === 'snel-klaar'
    ? ['pasta', 'chicken', 'noodles', 'stir']
    : ['pasta', 'chicken', 'soup', 'wrap', 'rice'];

  const chosenTerm =
    searchTerms[Math.floor(Math.random() * searchTerms.length)];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(
        chosenTerm
      )}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const meals = Array.isArray(data?.meals) ? data.meals : [];
    if (meals.length === 0) return [];

    // Filter op kindvriendelijke hoofdgerechten (geen alcohol/extreem pittige ingrediënten)
    const kidFriendlyMeals = meals.filter((m) => {
      const cat = String(m.strCategory || '').toLowerCase();
      if (cat === 'dessert' || cat === 'goat') return false;
      const instr = String(m.strInstructions || '').toLowerCase();
      if (
        instr.includes('wine') ||
        instr.includes('beer') ||
        instr.includes('whisky') ||
        instr.includes('habanero')
      ) {
        return false;
      }
      return true;
    });

    const sampled = pickRandomSample(
      kidFriendlyMeals.length > 0 ? kidFriendlyMeals : meals,
      3
    );

    return sampled.map((meal) => {
      const ingredients = [];
      for (let i = 1; i <= 15; i++) {
        const rawIng = meal[`strIngredient${i}`];
        const rawMeas = meal[`strMeasure${i}`];
        if (rawIng && rawIng.trim()) {
          const nlName = translateIngredientToDutch(rawIng);
          const skipBasics = ['Water', 'Salt', 'Black Pepper', 'Pepper'];
          if (!skipBasics.includes(nlName)) {
            ingredients.push({
              name: nlName,
              quantity: rawMeas && rawMeas.trim() ? rawMeas.trim() : '',
              aisle: detectAisle(nlName),
            });
          }
        }
      }

      const rawSteps = String(meal.strInstructions || '')
        .split(/\r?\n|\.\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15 && !/^step\s*\d+/i.test(s))
        .slice(0, 7)
        .map((s) => (s.endsWith('.') ? s : `${s}.`));

      return {
        catalogId: `online-${meal.idMeal}`,
        title: meal.strMeal,
        creator: `Online Recept · ${meal.strArea || 'Wereldkeuken'} (AH & Jumbo)`,
        sourceUrl:
          meal.strSource ||
          `https://www.google.com/search?q=${encodeURIComponent(
            `${meal.strMeal} recept makkelijk gezin`
          )}`,
        strategy: strategy === 'all' ? 'mild-romig' : strategy,
        prepTime: '25-30 min',
        pickyTip:
          'Tip voor moeilijke eters: houd eventuele groenten of saus apart in schaaltjes en pas kruiden mild aan voor de kinderen (2 volw. + 2 kids).',
        note: `Online recept (${meal.strCategory || 'Hoofdgerecht'}) · 2 volw. + 2 kids`,
        steps:
          rawSteps.length > 0
            ? rawSteps
            : [
                'Zet alle ingrediënten klaar en snijd de groenten en kip/vlees in hapklare stukjes.',
                'Bereid de basis (pasta, rijst of aardappelen) volgens de verpakking.',
                'Bak de eiwitten en groenten op middelhoog vuur gaar en breng mild op smaak.',
                'Serveer de onderdelen overzichtelijk voor 2 volwassenen en 2 kinderen.',
              ],
        ingredients:
          ingredients.length > 0
            ? ingredients
            : [{ name: meal.strMeal, quantity: '4 pers.', aisle: 'overig' }],
      };
    });
  } catch {
    return [];
  }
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
      className={`rounded-2xl flex items-center justify-center shrink-0 shadow-sm border transition-all ${
        isDark
          ? 'bg-gradient-to-br from-emerald-900/90 to-emerald-950 border-emerald-500/30 text-emerald-200 shadow-emerald-950/60'
          : 'bg-gradient-to-br from-[#16382B] to-[#235340] border-[#2C644E] text-[#FAF8F5] shadow-[#16382B]/15'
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
        <div className="min-h-screen flex items-center justify-center bg-[#F6F5F2] p-6 text-[#141A17]">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-black/[0.06] text-center">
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
  // Thema-status (Warm Daglicht vs. OLED Donker)
  const [isDark, setIsDark] = useState(false);

  // Firebase Auth gebruiker
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isOnline, setIsOnline] = useState(true);

  // Geauthenticeerde huishoudsessie (blijvend bewaard via localStorage)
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

  // Login / Registratie formulierstatus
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

  // Wachtwoordherstel op inlogscherm
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetMode, setResetMode] = useState('personal');
  const [resetFamilyPass, setResetFamilyPass] = useState('');
  const [resetNewFamilyPass, setResetNewFamilyPass] = useState('');
  const [resetMemberName, setResetMemberName] = useState('');
  const [resetNewPersonalPass, setResetNewPersonalPass] = useState('');

  // Back-up herstel op inlogscherm
  const [showRestoreBox, setShowRestoreBox] = useState(false);
  const [restoreCodeInput, setRestoreCodeInput] = useState('');
  const [restoreMemberSelect, setRestoreMemberSelect] = useState('');

  // Lijstitems, vaste boodschappen, recepten & huishoudgegevens
  const [items, setItems] = useState([]);
  const [staples, setStaples] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [householdMeta, setHouseholdMeta] = useState(null);

  // Navigatie: Hoofdtab ('list' | 'recipes') & Winkel-lijst
  const [activeMainTab, setActiveMainTab] = useState('list');
  const [activeShopList, setActiveShopList] = useState('supermarkt');

  // Winkelmodus (Screen Wake Lock)
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockMessage, setWakeLockMessage] = useState('');
  const wakeLockSentinelRef = useRef(null);

  // Undo Toast na afvinken
  const [undoToast, setUndoToast] = useState(null);
  const undoTimerRef = useRef(null);

  // Slimme dubbele-item detectie prompt
  const [duplicatePrompt, setDuplicatePrompt] = useState(null);

  // Inline bewerken van een bestaand item
  const [editingItemId, setEditingItemId] = useState(null);

  // Drag-and-drop status (slepen naar andere gangpaden en winkels, muis én mobiel touch)
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);

  // Siri / Google Assistent URL-snelkoppeling
  const [pendingUrlAddItems, setPendingUrlAddItems] = useState([]);
  const [urlShortcutNotice, setUrlShortcutNotice] = useState('');
  const [shortcutCopied, setShortcutCopied] = useState(false);

  // Recepten formulier, live online generator & feedback
  const [showRecipeForm, setShowRecipeForm] = useState(false);
  const [showRecipeGenerator, setShowRecipeGenerator] = useState(false);
  const [generatorStrategy, setGeneratorStrategy] = useState('all');
  const [onlineRecipeQuery, setOnlineRecipeQuery] = useState('');
  const [isSearchingOnlineRecipes, setIsSearchingOnlineRecipes] = useState(false);
  const [generatedPicks, setGeneratedPicks] = useState(() =>
    pickRandomSample(CREDIBLE_FAMILY_RECIPES, 3)
  );
  const [recipeTitle, setRecipeTitle] = useState('');
  const [recipeNote, setRecipeNote] = useState('');
  const [recipeIngredientsText, setRecipeIngredientsText] = useState('');
  const [recipeStepsText, setRecipeStepsText] = useState('');
  const [recipeSourceUrl, setRecipeSourceUrl] = useState('');
  const [recipeFeedback, setRecipeFeedback] = useState('');

  // Actieve Kookmodus Modal (inclusief stappen toevoegen/bewerken bij opgeslagen gerechten)
  const [cookingRecipe, setCookingRecipe] = useState(null);
  const [completedCookingSteps, setCompletedCookingSteps] = useState({});
  const [isEditingCookingSteps, setIsEditingCookingSteps] = useState(false);
  const [cookingStepsDraft, setCookingStepsDraft] = useState('');
  const [cookingUrlDraft, setCookingUrlDraft] = useState('');

  // Invoerbalk & Dock
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const [newItemNote, setNewItemNote] = useState('');
  const [newItemAisle, setNewItemAisle] = useState('overig');
  const [aisleManuallySet, setAisleManuallySet] = useState(false);
  const [showExtraInputs, setShowExtraInputs] = useState(false);

  // Filters & Weergave
  const [selectedAisleFilter, setSelectedAisleFilter] = useState('all');
  const [groupByAisle, setGroupByAisle] = useState(true);
  const [showCheckedSection, setShowCheckedSection] = useState(true);
  const [showStaplesDrawer, setShowStaplesDrawer] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Modals: Spraak / Keep import & Gezinsbeheer / Back-up
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [parsedCandidates, setParsedCandidates] = useState([]);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);

  const [showManageModal, setShowManageModal] = useState(false);
  const [newFamilyPassInput, setNewFamilyPassInput] = useState('');
  const [familyPassUpdatedMsg, setFamilyPassUpdatedMsg] = useState('');
  const [backupCopiedMsg, setBackupCopiedMsg] = useState('');
  const [backupPreviewText, setBackupPreviewText] = useState('');

  // Laad Google Fonts, hulp-CSS & PWA Manifest
  useEffect(() => {
    const id = 'bouman-google-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }

    const styleId = 'bouman-helper-styles';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `.no-scrollbar::-webkit-scrollbar{display:none;}.no-scrollbar{-ms-overflow-style:none;scrollbar-width:none;}`;
      document.head.appendChild(style);
    }

    try {
      const metaSpecs = [
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: 'Familie Bouman' },
        { name: 'theme-color', content: '#16382B' },
      ];
      metaSpecs.forEach(({ name, content }) => {
        if (!document.querySelector(`meta[name="${name}"]`)) {
          const m = document.createElement('meta');
          m.name = name;
          m.content = content;
          document.head.appendChild(m);
        }
      });

      if (!document.getElementById('bouman-pwa-manifest')) {
        const iconSvg = encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" rx="44" fill="#16382B"/><text x="38" y="124" fill="#FAF8F5" font-family="Georgia,serif" font-weight="700" font-size="76">FB</text></svg>`
        );
        const manifestObj = {
          name: 'Familie Bouman Boodschappen',
          short_name: 'Bouman Lijst',
          start_url: window.location.pathname || '/',
          display: 'standalone',
          background_color: '#F6F5F2',
          theme_color: '#16382B',
          icons: [
            {
              src: `data:image/svg+xml,${iconSvg}`,
              sizes: '192x192',
              type: 'image/svg+xml',
            },
          ],
        };
        const blob = new Blob([JSON.stringify(manifestObj)], {
          type: 'application/manifest+json',
        });
        const manifestLink = document.createElement('link');
        manifestLink.id = 'bouman-pwa-manifest';
        manifestLink.rel = 'manifest';
        manifestLink.href = URL.createObjectURL(blob);
        document.head.appendChild(manifestLink);
      }
    } catch {
      // Negeer in beperkte iframe-omgevingen
    }
  }, []);

  // Lees ?add=... snelkoppeling bij openen
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      const addParam = params.get('add');
      if (addParam && addParam.trim()) {
        const parsed = parseMultiItems(addParam);
        if (parsed.length > 0) {
          setPendingUrlAddItems(parsed);
        }
        params.delete('add');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${
          nextSearch ? `?${nextSearch}` : ''
        }${window.location.hash || ''}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Negeer
    }
  }, []);

  // Bewaar sessie in localStorage
  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(
          SAVED_SESSION_STORAGE_KEY,
          JSON.stringify(session)
        );
      } else {
        window.localStorage.removeItem(SAVED_SESSION_STORAGE_KEY);
      }
    } catch {
      // Negeer
    }
  }, [session]);

  // Online/offline status
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    setIsOnline(navigator.onLine);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const ensureFirebaseUser = async () => {
    if (!auth) {
      throw new Error(
        'Database nog niet gekoppeld. Voeg VITE_FIREBASE_CONFIG toe in je Vercel-instellingen.'
      );
    }
    if (auth.currentUser) return auth.currentUser;

    const token =
      typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

    if (token) {
      try {
        const res = await signInWithCustomToken(auth, token);
        return res.user;
      } catch (err) {
        console.warn('Custom token geweigerd, schakel over op anonieme login:', err);
      }
    }

    const anonRes = await signInAnonymously(auth);
    return anonRes.user;
  };

  useEffect(() => {
    if (!auth) return;
    ensureFirebaseUser().catch((err) => {
      console.error('Firebase achtergrond-auth fout:', err);
    });

    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (session || !db || !firebaseUser) return;
    const room = normalizeRoomCode(roomCodeInput);
    if (!room) return;

    let cancelled = false;
    const checkRoom = async () => {
      try {
        const ref = doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'bouman_households',
          room
        );
        const snap = await getDoc(ref);
        if (cancelled) return;
        if (snap.exists()) {
          const membersObj = snap.data().members || {};
          const names = Object.values(membersObj)
            .map((m) => m.name)
            .filter(Boolean);
          setRoomStatusPreview({
            checked: true,
            exists: true,
            memberNames: names,
          });
        } else {
          setRoomStatusPreview({
            checked: true,
            exists: false,
            memberNames: [],
          });
        }
      } catch {
        // Negeer
      }
    };

    const timer = setTimeout(checkRoom, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [roomCodeInput, firebaseUser, session]);

  // Firestore Realtime Listeners
  useEffect(() => {
    if (!db || !firebaseUser || !session?.roomCode) {
      setItems([]);
      setStaples([]);
      setRecipes([]);
      setHouseholdMeta(null);
      return;
    }

    const room = session.roomCode;

    const householdRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'bouman_households',
      room
    );
    const unsubHousehold = onSnapshot(
      householdRef,
      (snap) => {
        if (snap.exists()) {
          setHouseholdMeta(snap.data());
        } else {
          setSession(null);
        }
      },
      (err) => console.error('Household listener fout:', err)
    );

    const itemsCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${room}`
    );
    const unsubItems = onSnapshot(
      itemsCol,
      (snapshot) => {
        const loaded = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        loaded.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setItems(loaded);
      },
      (err) => console.error('Items listener fout:', err)
    );

    const staplesCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_staples_${room}`
    );
    const unsubStaples = onSnapshot(
      staplesCol,
      (snapshot) => {
        const loaded = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        loaded.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setStaples(loaded);
      },
      (err) => console.error('Staples listener fout:', err)
    );

    const recipesCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_recipes_${room}`
    );
    const unsubRecipes = onSnapshot(
      recipesCol,
      (snapshot) => {
        const loaded = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        loaded.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setRecipes(loaded);
      },
      (err) => console.error('Recipes listener fout:', err)
    );

    return () => {
      unsubHousehold();
      unsubItems();
      unsubStaples();
      unsubRecipes();
    };
  }, [firebaseUser, session]);

  useEffect(() => {
    if (
      !db ||
      !firebaseUser ||
      !session?.roomCode ||
      pendingUrlAddItems.length === 0
    ) {
      return;
    }
    let cancelled = false;
    const flushUrlItems = async () => {
      const toProcess = [...pendingUrlAddItems];
      setPendingUrlAddItems([]);
      const learned = householdMeta?.learnedAisles || {};
      const itemsCol = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `bouman_items_${session.roomCode}`
      );
      for (const entry of toProcess) {
        if (cancelled) return;
        await addDoc(itemsCol, {
          name: entry.name,
          quantity: entry.quantity || '',
          note: 'Via spraaksnelkoppeling',
          aisle: detectAisle(entry.name, learned),
          listId: 'supermarkt',
          checked: false,
          addedBy: session.memberName,
          createdAt: Date.now(),
        });
      }
      if (!cancelled) {
        setUrlShortcutNotice(
          `${toProcess.length} product${
            toProcess.length > 1 ? 'en' : ''
          } via snelkoppeling toegevoegd!`
        );
        setTimeout(() => setUrlShortcutNotice(''), 4500);
      }
    };
    flushUrlItems();
    return () => {
      cancelled = true;
    };
  }, [firebaseUser, session, pendingUrlAddItems, householdMeta]);

  useEffect(() => {
    if (!aisleManuallySet) {
      const learned = householdMeta?.learnedAisles || {};
      setNewItemAisle(detectAisle(newItemName, learned));
    }
  }, [newItemName, aisleManuallySet, householdMeta]);

  // ==========================================================================
  // WINKELMODUS (SCREEN WAKE LOCK)
  // ==========================================================================
  const releaseWakeLock = async () => {
    if (wakeLockSentinelRef.current) {
      try {
        await wakeLockSentinelRef.current.release();
      } catch {
        // Negeer
      }
      wakeLockSentinelRef.current = null;
    }
    setWakeLockActive(false);
  };

  const requestWakeLock = async () => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      setWakeLockActive(true);
      setWakeLockMessage(
        'Winkelmodus staat aan (schermvergrendeling voorkomen werkt op mobiele browsers).'
      );
      setTimeout(() => setWakeLockMessage(''), 4500);
      return;
    }
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinelRef.current = sentinel;
      setWakeLockActive(true);
      setWakeLockMessage('Winkelmodus actief: je scherm blijft wakker.');
      setTimeout(() => setWakeLockMessage(''), 3000);
      sentinel.addEventListener('release', () => {
        wakeLockSentinelRef.current = null;
      });
    } catch {
      setWakeLockActive(true);
      setWakeLockMessage('Winkelmodus actief.');
      setTimeout(() => setWakeLockMessage(''), 3500);
    }
  };

  const toggleWakeLock = async () => {
    if (wakeLockActive) {
      await releaseWakeLock();
      setWakeLockMessage('');
    } else {
      await requestWakeLock();
    }
  };

  useEffect(() => {
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        wakeLockActive &&
        !wakeLockSentinelRef.current &&
        typeof navigator !== 'undefined' &&
        'wakeLock' in navigator
      ) {
        navigator.wakeLock
          .request('screen')
          .then((s) => {
            wakeLockSentinelRef.current = s;
          })
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [wakeLockActive]);

  // ==========================================================================
  // LIVE SAMENWERKINGS-SEINTJE & WHATSAPP (WINDOWS DESKTOP + MOBIEL)
  // ==========================================================================
  const toggleInStoreStatus = async () => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const householdRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'bouman_households',
      session.roomCode
    );
    const currentShopper = householdMeta?.activeShopper;
    const isMeShopping = currentShopper?.memberKey === session.memberKey;

    await updateDoc(householdRef, {
      activeShopper: isMeShopping
        ? null
        : {
            memberKey: session.memberKey,
            memberName: session.memberName,
            startedAt: Date.now(),
          },
    });
  };

  const openWhatsAppShopperPing = async () => {
    const listLabel =
      SHOP_LISTS.find((l) => l.id === activeShopList)?.label || 'supermarkt';
    const currentUrl =
      typeof window !== 'undefined' ? window.location.href : '';
    const msg = `Hoi! Ik sta nu in de ${listLabel.toLowerCase()} 🛒 Wil je nog iets snel op onze Familie Bouman boodschappenlijst zetten? ${currentUrl}`;
    const encoded = encodeURIComponent(msg);

    await copyTextSafely(msg);

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);

    if (isMobile) {
      window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
      return;
    }

    // Op Windows/Mac desktop: probeer eerst de native WhatsApp Desktop app (`whatsapp://`)
    // en val terug op WhatsApp Web + klembord-notificatie als de browser het protocol blokkeert.
    let appOpened = false;
    const onBlur = () => {
      appOpened = true;
    };
    window.addEventListener('blur', onBlur);

    try {
      window.location.href = `whatsapp://send?text=${encoded}`;
    } catch {
      // Negeer
    }

    setTimeout(() => {
      window.removeEventListener('blur', onBlur);
      if (!appOpened) {
        setUrlShortcutNotice(
          'Bericht gekopieerd naar je klembord! WhatsApp Web wordt geopend...'
        );
        setTimeout(() => setUrlShortcutNotice(''), 4500);
        window.open(
          `https://web.whatsapp.com/send?text=${encoded}`,
          '_blank',
          'noopener,noreferrer'
        );
      }
    }, 950);
  };

  // ==========================================================================
  // ZELFLEREND GANGPAD-GEHEUGEN & DRAG-AND-DROP VERPLAATSEN
  // ==========================================================================
  const learnProductAisle = async (productName, aisleId) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const key = String(productName || '').trim().toLowerCase();
    if (!key || !aisleId) return;
    const currentLearned = householdMeta?.learnedAisles || {};
    if (currentLearned[key] === aisleId) return;

    const householdRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'bouman_households',
      session.roomCode
    );
    await updateDoc(householdRef, {
      learnedAisles: {
        ...currentLearned,
        [key]: aisleId,
      },
    });
  };

  const handleDropItemToTarget = async (targetType, targetId, explicitItem = null) => {
    const itemToMove = explicitItem || draggedItem;
    setDraggedItem(null);
    setDragOverTarget(null);

    if (!itemToMove || !db || !firebaseUser || !session?.roomCode) return;

    const itemRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${session.roomCode}`,
      itemToMove.id
    );

    if (targetType === 'aisle') {
      if ((itemToMove.aisle || 'overig') === targetId) return;
      const aisleMeta = getAisleMeta(targetId);
      await updateDoc(itemRef, { aisle: targetId });
      await learnProductAisle(itemToMove.name, targetId);
      setUrlShortcutNotice(
        `"${itemToMove.name}" verplaatst naar ${aisleMeta.emoji} ${aisleMeta.label} (onthouden voor volgende keer)`
      );
      setTimeout(() => setUrlShortcutNotice(''), 3500);
    } else if (targetType === 'list') {
      if ((itemToMove.listId || 'supermarkt') === targetId) return;
      const shopMeta = SHOP_LISTS.find((s) => s.id === targetId);
      await updateDoc(itemRef, { listId: targetId });
      setUrlShortcutNotice(
        `"${itemToMove.name}" verplaatst naar ${shopMeta?.emoji || ''} ${
          shopMeta?.label || targetId
        }`
      );
      setTimeout(() => setUrlShortcutNotice(''), 3500);
    }
  };

  // Touch drag-and-drop ondersteuning op smartphones
  const handleTouchMoveItem = (e) => {
    if (!draggedItem) return;
    const touch = e.touches?.[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const dropZone = el?.closest?.('[data-drop-type]');
    if (dropZone) {
      const dType = dropZone.getAttribute('data-drop-type');
      const dId = dropZone.getAttribute('data-drop-id');
      setDragOverTarget(`${dType}:${dId}`);
    } else {
      setDragOverTarget(null);
    }
  };

  const handleTouchEndItem = async () => {
    if (!draggedItem) return;
    if (dragOverTarget) {
      const [dType, dId] = dragOverTarget.split(':');
      await handleDropItemToTarget(dType, dId, draggedItem);
    } else {
      setDraggedItem(null);
      setDragOverTarget(null);
    }
  };

  // ==========================================================================
  // INLOGGEN, NIEUW HUISHOUDEN & AANSLUITEN HANDLERS
  // ==========================================================================
  const withTimeout = (promise, ms = 10000) =>
    Promise.race([
      promise,
      new Promise((_, reject) =>
        setTimeout(
          () =>
            reject(
              new Error(
                'Verbinding duurt te lang. Controleer je internet of Firebase-instellingen.'
              )
            ),
          ms
        )
      ),
    ]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    setShowRoomNotFoundCta(false);

    if (!db) {
      setAuthError(
        'Database nog niet gekoppeld. Voeg VITE_FIREBASE_CONFIG toe in Vercel.'
      );
      return;
    }

    const room = normalizeRoomCode(roomCodeInput);
    const memberName = memberNameInput.trim();
    const memberKey = memberName.toLowerCase();
    const personalPass = personalPassInput.trim();
    const familyPass = familyPassInput.trim();

    if (!room) {
      setAuthError('Vul een geldige lijstcode in (bijv. familie-bouman).');
      return;
    }
    if (!memberName) {
      setAuthError('Vul je voornaam in.');
      return;
    }
    if (!personalPass) {
      setAuthError('Vul je persoonlijke wachtwoord in.');
      return;
    }

    setAuthLoading(true);
    try {
      const user = await withTimeout(ensureFirebaseUser());
      setFirebaseUser(user);

      const householdRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'bouman_households',
        room
      );
      const snap = await withTimeout(getDoc(householdRef));

      if (authTab === 'create') {
        if (!familyPass) {
          setAuthError('Bedenk een gedeeld gezinswachtwoord.');
          setAuthLoading(false);
          return;
        }
        if (snap.exists()) {
          setAuthError(
            `De lijstcode "${room}" bestaat al. Kies "Inloggen" of "Aansluiten".`
          );
          setAuthLoading(false);
          return;
        }

        const familyPassHash = await hashText(familyPass);
        const personalPassHash = await hashText(personalPass);

        await withTimeout(
          setDoc(householdRef, {
            roomCode: room,
            familyName: 'Familie Bouman',
            familyPassHash,
            createdAt: Date.now(),
            members: {
              [memberKey]: {
                name: memberName,
                passHash: personalPassHash,
                joinedAt: Date.now(),
              },
            },
          })
        );

        setSession({ roomCode: room, memberKey, memberName });
      } else if (authTab === 'join') {
        if (!familyPass) {
          setAuthError('Vul het gezinswachtwoord in om aan te sluiten.');
          setAuthLoading(false);
          return;
        }
        if (!snap.exists()) {
          setAuthError(
            `De lijstcode "${room}" bestaat nog niet. Maak hem eerst eenmalig aan via "Nieuw".`
          );
          setShowRoomNotFoundCta(true);
          setAuthLoading(false);
          return;
        }

        const data = snap.data();
        const familyPassHash = await hashText(familyPass);
        if (data.familyPassHash !== familyPassHash) {
          setAuthError('Het gezinswachtwoord klopt niet.');
          setAuthLoading(false);
          return;
        }

        const personalPassHash = await hashText(personalPass);
        const updatedMembers = {
          ...(data.members || {}),
          [memberKey]: {
            name: memberName,
            passHash: personalPassHash,
            joinedAt: Date.now(),
          },
        };

        await withTimeout(updateDoc(householdRef, { members: updatedMembers }));
        setSession({ roomCode: room, memberKey, memberName });
      } else {
        if (!snap.exists()) {
          setAuthError(
            `De lijstcode "${room}" bestaat nog niet. Maak hem eerst eenmalig aan via "Nieuw".`
          );
          setShowRoomNotFoundCta(true);
          setAuthLoading(false);
          return;
        }

        const data = snap.data();
        const members = data.members || {};
        const memberRecord = members[memberKey];

        if (!memberRecord) {
          const availableNames = Object.values(members)
            .map((m) => m.name)
            .filter(Boolean);
          setAuthError(
            availableNames.length > 0
              ? `Geen account gevonden voor "${memberName}". Bekende namen op deze lijst: ${availableNames.join(
                  ', '
                )}. Gebruik "Aansluiten" als je nieuw bent.`
              : `Geen account gevonden voor "${memberName}". Gebruik "Aansluiten".`
          );
          setAuthLoading(false);
          return;
        }

        const personalPassHash = await hashText(personalPass);
        if (memberRecord.passHash !== personalPassHash) {
          setAuthError(
            'Onjuist persoonlijk wachtwoord. Gebruik eventueel "Wachtwoord vergeten?" hieronder.'
          );
          setAuthLoading(false);
          return;
        }

        setSession({
          roomCode: room,
          memberKey,
          memberName: memberRecord.name || memberName,
        });
      }
    } catch (err) {
      console.error('Auth fout:', err);
      setAuthError(
        err?.message || 'Inloggen mislukt. Controleer je verbinding.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');

    const room = normalizeRoomCode(roomCodeInput);
    const name = resetMemberName.trim();
    const mKey = name.toLowerCase();

    if (!room || !name || !resetNewPersonalPass.trim()) {
      setAuthError('Vul je naam en een nieuw persoonlijk wachtwoord in.');
      return;
    }

    if (resetMode === 'personal' && !resetFamilyPass.trim()) {
      setAuthError('Vul het gezinswachtwoord in.');
      return;
    }

    if (resetMode === 'both' && !resetNewFamilyPass.trim()) {
      setAuthError('Bedenk een nieuw gezinswachtwoord.');
      return;
    }

    setAuthLoading(true);
    try {
      const user = await withTimeout(ensureFirebaseUser());
      setFirebaseUser(user);

      const householdRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'bouman_households',
        room
      );
      const snap = await withTimeout(getDoc(householdRef));
      if (!snap.exists()) {
        setAuthError(
          `De lijstcode "${room}" bestaat nog niet. Kies hierboven "Nieuw".`
        );
        setAuthLoading(false);
        return;
      }

      const data = snap.data();

      if (resetMode === 'personal') {
        const famHash = await hashText(resetFamilyPass.trim());
        if (data.familyPassHash !== famHash) {
          setAuthError(
            'Het gezinswachtwoord klopt niet. Kies eventueel "Beide wachtwoorden vergeten" hierboven.'
          );
          setAuthLoading(false);
          return;
        }
      }

      const newPersonalHash = await hashText(resetNewPersonalPass.trim());
      const updatedMembers = {
        ...(data.members || {}),
        [mKey]: {
          name: data.members?.[mKey]?.name || name,
          passHash: newPersonalHash,
          joinedAt: data.members?.[mKey]?.joinedAt || Date.now(),
        },
      };

      const updatePayload = { members: updatedMembers };
      if (resetMode === 'both') {
        updatePayload.familyPassHash = await hashText(
          resetNewFamilyPass.trim()
        );
      }

      await withTimeout(updateDoc(householdRef, updatePayload));
      setShowResetBox(false);
      setResetFamilyPass('');
      setResetNewFamilyPass('');
      setResetNewPersonalPass('');
      setSession({
        roomCode: room,
        memberKey: mKey,
        memberName: updatedMembers[mKey].name,
      });
    } catch (err) {
      setAuthError(err?.message || 'Herstellen mislukt.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRestoreFromBackup = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');

    try {
      const parsed = decodeBackupPayload(restoreCodeInput);
      const room = normalizeRoomCode(parsed.roomCode || DEFAULT_ROOM_CODE);
      const members = parsed.members || {};
      const memberKeys = Object.keys(members);

      if (!parsed.familyPassHash || memberKeys.length === 0) {
        setAuthError('Deze back-upcode bevat geen geldige gezinsaccounts.');
        return;
      }

      const chosenKey =
        restoreMemberSelect && members[restoreMemberSelect]
          ? restoreMemberSelect
          : memberKeys[0];

      setAuthLoading(true);
      const user = await withTimeout(ensureFirebaseUser());
      setFirebaseUser(user);

      const householdRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'bouman_households',
        room
      );

      await withTimeout(
        setDoc(householdRef, {
          roomCode: room,
          familyName: parsed.familyName || 'Familie Bouman',
          familyPassHash: parsed.familyPassHash,
          members,
          learnedAisles: parsed.learnedAisles || {},
          createdAt: parsed.createdAt || Date.now(),
        })
      );

      const staplesCol = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `bouman_staples_${room}`
      );
      for (const s of parsed.staples || []) {
        if (s?.name) {
          await addDoc(staplesCol, {
            name: s.name,
            aisle: s.aisle || detectAisle(s.name),
            createdAt: Date.now(),
          });
        }
      }

      const recipesCol = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `bouman_recipes_${room}`
      );
      for (const r of parsed.recipes || []) {
        if (r?.title && Array.isArray(r.ingredients)) {
          await addDoc(recipesCol, {
            title: r.title,
            note: r.note || '',
            creator: r.creator || '',
            pickyTip: r.pickyTip || '',
            steps: Array.isArray(r.steps) ? r.steps : [],
            sourceUrl: r.sourceUrl || '',
            ingredients: r.ingredients,
            createdBy: members[chosenKey]?.name || 'Familie Bouman',
            createdAt: Date.now(),
          });
        }
      }

      const itemsCol = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `bouman_items_${room}`
      );
      for (const it of parsed.items || []) {
        if (it?.name) {
          await addDoc(itemsCol, {
            name: it.name,
            quantity: it.quantity || '',
            note: it.note || '',
            aisle: it.aisle || detectAisle(it.name),
            listId: it.listId || 'supermarkt',
            checked: Boolean(it.checked),
            addedBy: it.addedBy || members[chosenKey]?.name || 'Familie Bouman',
            createdAt: it.createdAt || Date.now(),
          });
        }
      }

      setShowRestoreBox(false);
      setRestoreCodeInput('');
      setSession({
        roomCode: room,
        memberKey: chosenKey,
        memberName: members[chosenKey]?.name || chosenKey,
      });
    } catch (err) {
      setAuthError(
        err?.message ||
          'Back-upcode kon niet worden gelezen. Controleer of je de hele code hebt gekopieerd.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCopyBackupCode = async () => {
    if (!householdMeta || !session) return;
    const payload = {
      v: 1,
      roomCode: session.roomCode,
      familyName: householdMeta.familyName || 'Familie Bouman',
      familyPassHash: householdMeta.familyPassHash,
      members: householdMeta.members || {},
      learnedAisles: householdMeta.learnedAisles || {},
      createdAt: householdMeta.createdAt || Date.now(),
      staples: staples.map((s) => ({ name: s.name, aisle: s.aisle })),
      recipes: recipes.map((r) => ({
        title: r.title,
        note: r.note || '',
        creator: r.creator || '',
        pickyTip: r.pickyTip || '',
        steps: Array.isArray(r.steps) ? r.steps : [],
        sourceUrl: r.sourceUrl || '',
        ingredients: r.ingredients || [],
      })),
      items: items.map((i) => ({
        name: i.name,
        quantity: i.quantity || '',
        note: i.note || '',
        aisle: i.aisle || 'overig',
        listId: i.listId || 'supermarkt',
        checked: Boolean(i.checked),
        addedBy: i.addedBy || '',
        createdAt: i.createdAt || Date.now(),
      })),
    };

    const code = encodeBackupPayload(payload);
    setBackupPreviewText(code);
    const ok = await copyTextSafely(code);
    setBackupCopiedMsg(
      ok
        ? 'Back-upcode gekopieerd!'
        : 'Kon niet automatisch kopiëren; selecteer de code hieronder handmatig.'
    );
    setTimeout(() => setBackupCopiedMsg(''), 6000);
  };

  const handleUpdateFamilyPassword = async (e) => {
    e.preventDefault();
    if (!db || !session?.roomCode || !newFamilyPassInput.trim()) return;
    try {
      const newHash = await hashText(newFamilyPassInput.trim());
      const householdRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'bouman_households',
        session.roomCode
      );
      await updateDoc(householdRef, { familyPassHash: newHash });
      setNewFamilyPassInput('');
      setFamilyPassUpdatedMsg('Gezinswachtwoord is bijgewerkt!');
      setTimeout(() => setFamilyPassUpdatedMsg(''), 3500);
    } catch (err) {
      console.error('Fout bij bijwerken gezinswachtwoord:', err);
    }
  };

  const handleLogout = () => {
    stopListening();
    releaseWakeLock();
    setSession(null);
    setItems([]);
    setStaples([]);
    setRecipes([]);
    setHouseholdMeta(null);
    setShowManageModal(false);
    setShowVoiceModal(false);
    setConfirmClearAll(false);
    setDuplicatePrompt(null);
    setEditingItemId(null);
    setAuthError('');
  };

  // ==========================================================================
  // BOODSCHAPPENLIJST ACTIES (CRUD + SLIMME DUBBELE DETECTIE + INLINE EDIT)
  // ==========================================================================
  const addShoppingItem = async ({
    name,
    quantity = '',
    note = '',
    aisle,
    listId,
    forceAdd = false,
  }) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const cleanName = String(name || '').trim();
    if (!cleanName) return;

    const targetList = listId || activeShopList || 'supermarkt';
    const learned = householdMeta?.learnedAisles || {};
    const resolvedAisle = aisle || detectAisle(cleanName, learned);

    if (!forceAdd) {
      const existingMatch = items.find(
        (i) =>
          !i.checked &&
          (i.listId || 'supermarkt') === targetList &&
          String(i.name || '').trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (existingMatch) {
        setDuplicatePrompt({
          existingItem: existingMatch,
          incomingName: cleanName,
          incomingQty: String(quantity || '').trim(),
          incomingNote: String(note || '').trim(),
          incomingAisle: resolvedAisle,
          targetList,
        });
        return;
      }
    }

    const itemsCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${session.roomCode}`
    );

    await addDoc(itemsCol, {
      name: cleanName,
      quantity: String(quantity || '').trim(),
      note: String(note || '').trim(),
      aisle: resolvedAisle,
      listId: targetList,
      checked: false,
      addedBy: session.memberName,
      createdAt: Date.now(),
    });
  };

  const confirmMergeDuplicate = async () => {
    if (!duplicatePrompt || !db || !firebaseUser || !session?.roomCode) return;
    const { existingItem, incomingQty, incomingNote } = duplicatePrompt;
    setDuplicatePrompt(null);

    const nextQty = combineQuantities(existingItem.quantity, incomingQty);
    const nextNote =
      incomingNote && !existingItem.note
        ? incomingNote
        : incomingNote && existingItem.note
        ? `${existingItem.note} · ${incomingNote}`
        : existingItem.note || '';

    const itemRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${session.roomCode}`,
      existingItem.id
    );
    await updateDoc(itemRef, {
      quantity: nextQty,
      note: nextNote,
    });
  };

  const confirmAddDuplicateSeparately = async () => {
    if (!duplicatePrompt) return;
    const {
      incomingName,
      incomingQty,
      incomingNote,
      incomingAisle,
      targetList,
    } = duplicatePrompt;
    setDuplicatePrompt(null);
    await addShoppingItem({
      name: incomingName,
      quantity: incomingQty,
      note: incomingNote,
      aisle: incomingAisle,
      listId: targetList,
      forceAdd: true,
    });
  };

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const nameToAdd = newItemName.trim();
    const qtyToAdd = newItemQty.trim();
    const noteToAdd = newItemNote.trim();
    const aisleToAdd = newItemAisle;
    const wasManualAisle = aisleManuallySet;

    setNewItemName('');
    setNewItemQty('');
    setNewItemNote('');
    setAisleManuallySet(false);
    setNewItemAisle('overig');

    try {
      if (wasManualAisle) {
        await learnProductAisle(nameToAdd, aisleToAdd);
      }
      await addShoppingItem({
        name: nameToAdd,
        quantity: qtyToAdd,
        note: noteToAdd,
        aisle: aisleToAdd,
        listId: activeShopList,
      });
    } catch (err) {
      console.error('Toevoegen mislukt:', err);
    }
  };

  const toggleItemChecked = async (item) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const willBeChecked = !item.checked;
    if (editingItemId === item.id) {
      setEditingItemId(null);
    }

    const itemRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${session.roomCode}`,
      item.id
    );
    await updateDoc(itemRef, {
      checked: willBeChecked,
      checkedBy: willBeChecked ? session.memberName : '',
    });

    if (willBeChecked) {
      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
      }
      setUndoToast({
        itemId: item.id,
        itemName: item.name,
      });
      undoTimerRef.current = setTimeout(() => {
        setUndoToast(null);
      }, 4000);
    }
  };

  const handleUndoCheck = async () => {
    if (!undoToast || !db || !firebaseUser || !session?.roomCode) return;
    const targetId = undoToast.itemId;
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
    }
    setUndoToast(null);

    const itemRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${session.roomCode}`,
      targetId
    );
    await updateDoc(itemRef, {
      checked: false,
      checkedBy: '',
    });
  };

  const updateItemDetails = async (item, patch) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const itemRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${session.roomCode}`,
      item.id
    );
    await updateDoc(itemRef, patch);
    if (patch.aisle && patch.aisle !== item.aisle) {
      await learnProductAisle(item.name, patch.aisle);
    }
  };

  const deleteShoppingItem = async (itemId) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    if (editingItemId === itemId) setEditingItemId(null);
    const itemRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_items_${session.roomCode}`,
      itemId
    );
    await deleteDoc(itemRef);
  };

  const uncheckAllItems = async () => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const checked = listItems.filter((i) => i.checked);
    await Promise.all(
      checked.map((i) =>
        updateDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            `bouman_items_${session.roomCode}`,
            i.id
          ),
          { checked: false, checkedBy: '' }
        )
      )
    );
  };

  const clearCheckedItems = async () => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const checked = listItems.filter((i) => i.checked);
    await Promise.all(
      checked.map((i) =>
        deleteDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            `bouman_items_${session.roomCode}`,
            i.id
          )
        )
      )
    );
  };

  const clearEntireList = async () => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    await Promise.all(
      listItems.map((i) =>
        deleteDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            `bouman_items_${session.roomCode}`,
            i.id
          )
        )
      )
    );
    setConfirmClearAll(false);
  };

  const isItemStaple = (itemName) => {
    const target = String(itemName || '').trim().toLowerCase();
    return staples.some((s) => (s.name || '').trim().toLowerCase() === target);
  };

  const toggleStaple = async (item) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const target = String(item.name || '').trim().toLowerCase();
    const existing = staples.find(
      (s) => (s.name || '').trim().toLowerCase() === target
    );
    const staplesCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_staples_${session.roomCode}`
    );

    if (existing) {
      await deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          `bouman_staples_${session.roomCode}`,
          existing.id
        )
      );
    } else {
      const learned = householdMeta?.learnedAisles || {};
      await addDoc(staplesCol, {
        name: item.name.trim(),
        aisle: item.aisle || detectAisle(item.name, learned),
        createdAt: Date.now(),
      });
    }
  };

  const addFromStaple = async (staple) => {
    const learned = householdMeta?.learnedAisles || {};
    await addShoppingItem({
      name: staple.name,
      aisle: staple.aisle || detectAisle(staple.name, learned),
      listId: activeShopList,
    });
  };

  // ==========================================================================
  // FAVORIETE GEZINSGERECHTEN & LIVE ONLINE GENERATOR
  // ==========================================================================
  const handleRegenerateRecipes = async (
    nextStrategy = generatorStrategy,
    customQuery = onlineRecipeQuery
  ) => {
    setIsSearchingOnlineRecipes(true);
    const currentIds = generatedPicks.map((p) => p.catalogId);
    const q = String(customQuery || '').trim().toLowerCase();

    // 1. Zoek eerst live online in de receptendatabase
    const liveOnlinePicks = await fetchLiveOnlineFamilyRecipes(nextStrategy, q);

    // 2. Filter daarnaast uit de betrouwbare Nederlandse familiekoks
    const nlMatches = CREDIBLE_FAMILY_RECIPES.filter((r) => {
      const stratOk = nextStrategy === 'all' || r.strategy === nextStrategy;
      if (!stratOk) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.creator.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    });

    const combinedPool = [...liveOnlinePicks, ...nlMatches];
    const finalPool =
      combinedPool.length > 0 ? combinedPool : CREDIBLE_FAMILY_RECIPES;

    setGeneratedPicks(pickRandomSample(finalPool, 3, currentIds));
    setIsSearchingOnlineRecipes(false);
  };

  const handleSaveGeneratedRecipe = async (catalogRecipe) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const alreadyExists = recipes.some(
      (r) =>
        String(r.title || '').trim().toLowerCase() ===
        catalogRecipe.title.trim().toLowerCase()
    );
    if (alreadyExists) {
      setRecipeFeedback(
        `"${catalogRecipe.title}" staat al bij jullie favorieten!`
      );
      setTimeout(() => setRecipeFeedback(''), 3000);
      return;
    }

    const recipesCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_recipes_${session.roomCode}`
    );

    await addDoc(recipesCol, {
      title: catalogRecipe.title,
      note: catalogRecipe.note || '',
      creator: catalogRecipe.creator || '',
      pickyTip: catalogRecipe.pickyTip || '',
      steps: Array.isArray(catalogRecipe.steps) ? catalogRecipe.steps : [],
      sourceUrl: catalogRecipe.sourceUrl || '',
      ingredients: catalogRecipe.ingredients,
      createdBy: session.memberName,
      createdAt: Date.now(),
    });

    setRecipeFeedback(
      `"${catalogRecipe.title}" bewaard bij jullie gezinsgerechten!`
    );
    setTimeout(() => setRecipeFeedback(''), 3500);
  };

  const openCookingView = (recipe) => {
    // Zoek eventuele bekende stappen als een ouder opgeslagen gerecht nog geen steps had
    let resolvedRecipe = { ...recipe };
    if (
      (!resolvedRecipe.steps || resolvedRecipe.steps.length === 0) &&
      resolvedRecipe.title
    ) {
      const catalogMatch = [...CREDIBLE_FAMILY_RECIPES, ...STARTER_RECIPES].find(
        (c) =>
          c.title.trim().toLowerCase() ===
          resolvedRecipe.title.trim().toLowerCase()
      );
      if (catalogMatch) {
        resolvedRecipe = {
          ...resolvedRecipe,
          steps: catalogMatch.steps || [],
          sourceUrl: resolvedRecipe.sourceUrl || catalogMatch.sourceUrl || '',
          pickyTip: resolvedRecipe.pickyTip || catalogMatch.pickyTip || '',
        };
      }
    }

    setCookingRecipe(resolvedRecipe);
    setCompletedCookingSteps({});
    setIsEditingCookingSteps(false);
    setCookingStepsDraft((resolvedRecipe.steps || []).join('\n'));
    setCookingUrlDraft(resolvedRecipe.sourceUrl || '');
    if (!wakeLockActive) {
      requestWakeLock();
    }
  };

  const handleSaveCookingStepsForSavedRecipe = async (e) => {
    e.preventDefault();
    if (!cookingRecipe || !db || !firebaseUser || !session?.roomCode) return;

    const parsedSteps = String(cookingStepsDraft || '')
      .split('\n')
      .map((line) => line.replace(/^\d+[\.\)\-:]\s*/, '').trim())
      .filter((line) => line.length > 0);

    const rawUrl = cookingUrlDraft.trim();
    const cleanUrl =
      rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;

    if (cookingRecipe.id) {
      const recipeRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `bouman_recipes_${session.roomCode}`,
        cookingRecipe.id
      );
      await updateDoc(recipeRef, {
        steps: parsedSteps,
        sourceUrl: cleanUrl,
      });
    }

    setCookingRecipe((prev) => ({
      ...prev,
      steps: parsedSteps,
      sourceUrl: cleanUrl,
    }));
    setIsEditingCookingSteps(false);
    setRecipeFeedback('Bereidingsstappen opgeslagen!');
    setTimeout(() => setRecipeFeedback(''), 3000);
  };

  const toggleCookingStep = (stepIndex) => {
    setCompletedCookingSteps((prev) => ({
      ...prev,
      [stepIndex]: !prev[stepIndex],
    }));
  };

  const handleAddRecipe = async (e) => {
    e.preventDefault();
    if (!db || !firebaseUser || !session?.roomCode) return;
    const cleanTitle = recipeTitle.trim();
    if (!cleanTitle || !recipeIngredientsText.trim()) return;

    const learned = householdMeta?.learnedAisles || {};
    const parsedIngredients = parseMultiItems(
      recipeIngredientsText,
      learned
    ).map((ing) => ({
      name: ing.name,
      quantity: ing.quantity || '',
      aisle: ing.aisle || 'overig',
    }));

    if (parsedIngredients.length === 0) return;

    const parsedSteps = String(recipeStepsText || '')
      .split('\n')
      .map((line) => line.replace(/^\d+[\.\)\-:]\s*/, '').trim())
      .filter((line) => line.length > 0);

    const rawUrl = recipeSourceUrl.trim();
    const cleanUrl =
      rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;

    const recipesCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_recipes_${session.roomCode}`
    );

    await addDoc(recipesCol, {
      title: cleanTitle,
      note: recipeNote.trim(),
      steps: parsedSteps,
      sourceUrl: cleanUrl,
      ingredients: parsedIngredients,
      createdBy: session.memberName,
      createdAt: Date.now(),
    });

    setRecipeTitle('');
    setRecipeNote('');
    setRecipeIngredientsText('');
    setRecipeStepsText('');
    setRecipeSourceUrl('');
    setShowRecipeForm(false);
    setRecipeFeedback(`Gerecht "${cleanTitle}" opgeslagen!`);
    setTimeout(() => setRecipeFeedback(''), 3500);
  };

  const handleLoadStarterRecipes = async () => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const recipesCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      `bouman_recipes_${session.roomCode}`
    );
    for (const starter of STARTER_RECIPES) {
      await addDoc(recipesCol, {
        ...starter,
        createdBy: session.memberName,
        createdAt: Date.now(),
      });
    }
    setRecipeFeedback('3 gezinsklassiekers toegevoegd!');
    setTimeout(() => setRecipeFeedback(''), 3500);
  };

  const handleAddRecipeToShoppingList = async (recipe) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    const learned = householdMeta?.learnedAisles || {};
    const ingredients = recipe.ingredients || [];

    for (const ing of ingredients) {
      await addShoppingItem({
        name: ing.name,
        quantity: ing.quantity || '',
        note: `Voor ${recipe.title}`,
        aisle: detectAisle(ing.name, learned) || ing.aisle || 'overig',
        listId: 'supermarkt',
        forceAdd: true,
      });
    }

    setActiveShopList('supermarkt');
    setActiveMainTab('list');
    setRecipeFeedback(
      `${ingredients.length} ingrediënten van "${recipe.title}" op de Supermarkt-lijst gezet!`
    );
    setTimeout(() => setRecipeFeedback(''), 4500);
  };

  const handleDeleteRecipe = async (recipeId) => {
    if (!db || !firebaseUser || !session?.roomCode) return;
    await deleteDoc(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        `bouman_recipes_${session.roomCode}`,
        recipeId
      )
    );
  };

  // ==========================================================================
  // SPRAAKHERKENNING (NL-NL) & GOOGLE KEEP PLAK-PARSER
  // ==========================================================================
  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Negeer
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const startListening = () => {
    setVoiceError('');
    const SpeechRecognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (!SpeechRecognition) {
      setVoiceError(
        'Spraakherkenning wordt niet ondersteund in deze browser. Plak of typ hieronder je producten.'
      );
      return;
    }

    try {
      stopListening();
      const recognition = new SpeechRecognition();
      recognition.lang = 'nl-NL';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => setIsListening(true);

      recognition.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        const cleaned = combined.trim();
        setVoiceTranscript(cleaned);
        setParsedCandidates(
          parseMultiItems(cleaned, householdMeta?.learnedAisles || {})
        );
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setVoiceError(
            'Microfoontoegang geweigerd. Sta microfoon toe of plak je tekst hieronder.'
          );
        } else {
          setVoiceError(
            'Spraakherkenning gestopt. Je kunt je tekst hieronder ook direct aanpassen of plakken.'
          );
        }
      };

      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('Kon microfoon niet starten.');
    }
  };

  const openVoiceModal = (autoStartMic = true) => {
    setVoiceTranscript('');
    setParsedCandidates([]);
    setVoiceError('');
    setShowVoiceModal(true);
    if (autoStartMic) {
      setTimeout(() => startListening(), 150);
    }
  };

  const handleTranscriptManualChange = (text) => {
    setVoiceTranscript(text);
    setParsedCandidates(
      parseMultiItems(text, householdMeta?.learnedAisles || {})
    );
  };

  const updateCandidate = (tempId, field, value) => {
    setParsedCandidates((prev) =>
      prev.map((c) => (c.tempId === tempId ? { ...c, [field]: value } : c))
    );
  };

  const removeCandidate = (tempId) => {
    setParsedCandidates((prev) => prev.filter((c) => c.tempId !== tempId));
  };

  const confirmAddParsedCandidates = async () => {
    if (parsedCandidates.length === 0) return;
    stopListening();
    const toAdd = [...parsedCandidates];
    setShowVoiceModal(false);
    setVoiceTranscript('');
    setParsedCandidates([]);

    for (const candidate of toAdd) {
      await addShoppingItem({
        name: candidate.name,
        quantity: candidate.quantity,
        aisle: candidate.aisle,
        listId: activeShopList,
      });
    }
  };

  // ==========================================================================
  // AFGELEIDE LIJSTEN & TELLER-BEREKENINGEN
  // ==========================================================================
  const listCountsByShop = useMemo(() => {
    const counts = { supermarkt: 0, drogist: 0, klussen: 0 };
    for (const item of items) {
      if (!item.checked) {
        const lid = item.listId || 'supermarkt';
        counts[lid] = (counts[lid] || 0) + 1;
      }
    }
    return counts;
  }, [items]);

  const listItems = useMemo(
    () => items.filter((i) => (i.listId || 'supermarkt') === activeShopList),
    [items, activeShopList]
  );

  const uncheckedItems = useMemo(
    () => listItems.filter((i) => !i.checked),
    [listItems]
  );
  const checkedItems = useMemo(
    () => listItems.filter((i) => i.checked),
    [listItems]
  );

  const autocompleteSuggestions = useMemo(() => {
    const q = newItemName.trim().toLowerCase();
    if (q.length < 2) return [];

    const learned = householdMeta?.learnedAisles || {};
    const candidateMap = new Map();

    for (const s of staples) {
      const key = String(s.name || '').trim().toLowerCase();
      if (key && key.includes(q) && key !== q) {
        candidateMap.set(key, {
          name: s.name.trim(),
          aisle: s.aisle || detectAisle(s.name, learned),
        });
      }
    }

    for (const [key, aisleId] of Object.entries(learned)) {
      if (key.includes(q) && key !== q && !candidateMap.has(key)) {
        candidateMap.set(key, {
          name: key.charAt(0).toUpperCase() + key.slice(1),
          aisle: aisleId,
        });
      }
    }

    for (const it of items) {
      const key = String(it.name || '').trim().toLowerCase();
      if (key && key.includes(q) && key !== q && !candidateMap.has(key)) {
        candidateMap.set(key, {
          name: it.name.trim(),
          aisle: it.aisle || detectAisle(it.name, learned),
        });
      }
    }

    return Array.from(candidateMap.values()).slice(0, 6);
  }, [newItemName, staples, householdMeta, items]);

  const filteredUnchecked = useMemo(() => {
    if (selectedAisleFilter === 'all') return uncheckedItems;
    return uncheckedItems.filter(
      (i) => (i.aisle || 'overig') === selectedAisleFilter
    );
  }, [uncheckedItems, selectedAisleFilter]);

  const groupedByAisle = useMemo(() => {
    return AISLES.map((aisle) => ({
      ...aisle,
      items: filteredUnchecked.filter(
        (item) => (item.aisle || 'overig') === aisle.id
      ),
    })).filter((group) => group.items.length > 0);
  }, [filteredUnchecked]);

  const aisleCounts = useMemo(() => {
    const counts = { all: uncheckedItems.length };
    for (const a of AISLES) {
      counts[a.id] = uncheckedItems.filter(
        (i) => (i.aisle || 'overig') === a.id
      ).length;
    }
    return counts;
  }, [uncheckedItems]);

  const totalCount = listItems.length;
  const checkedCount = checkedItems.length;
  const progressPct =
    totalCount === 0 ? 0 : Math.round((checkedCount / totalCount) * 100);

  const householdMembersList = useMemo(() => {
    if (!householdMeta?.members) return [];
    return Object.entries(householdMeta.members).map(([key, val]) => ({
      key,
      name: val.name || key,
    }));
  }, [householdMeta]);

  // ==========================================================================
  // RENDER: MODERNE 2026 THEMA-STIJLEN (AMBIENT MESH + HAIRLINE GLASS)
  // ==========================================================================
  const themeBg = isDark
    ? 'bg-[#090D0B] text-[#F4F5F3] bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.10),_transparent_55%)]'
    : 'bg-[#F6F5F2] text-[#141A17] bg-[radial-gradient(ellipse_at_top,_rgba(22,56,43,0.06),_transparent_60%)]';

  return (
    <div
      style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      className={`min-h-screen transition-colors duration-300 ${themeBg}`}
    >
      {!session ? (
        /* ====================================================================
           1. AFGESCHERMD INLOGSCHERM
           ==================================================================== */
        <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 relative">
          <div className="fixed top-4 right-4 z-20">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className={`p-2.5 rounded-2xl border shadow-sm backdrop-blur-xl transition ${
                isDark
                  ? 'bg-[#111916]/90 border-white/10 text-emerald-300 hover:bg-[#182420]'
                  : 'bg-white/90 border-black/[0.08] text-[#16382B] hover:bg-white'
              }`}
              title="Wissel kleurenthema"
            >
              {isDark ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>
          </div>

          <div className="w-full max-w-md space-y-5">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <BoumanEmblem size={58} isDark={isDark} />
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C96446]">
                Huishouden & Boodschappen
              </p>
              <h1
                style={{ fontFamily: "'Fraunces', serif" }}
                className="text-3xl sm:text-4xl font-bold tracking-tight"
              >
                Familie Bouman
              </h1>
              <p className="text-sm opacity-75">
                Log in met jullie gezinsgegevens om de lijst te openen.
              </p>
            </div>

            {!db && (
              <div className="rounded-2xl p-4 text-xs border bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Firebase-configuratie nog niet ingesteld</span>
                </p>
                <p className="opacity-90">
                  Voeg in Vercel onder{' '}
                  <strong>Settings → Environment Variables</strong> de variabele{' '}
                  <code>VITE_FIREBASE_CONFIG</code> toe met jullie Firebase JSON
                  en klik op Redeploy.
                </p>
              </div>
            )}

            {db && roomStatusPreview.checked && !roomStatusPreview.exists && (
              <div
                className={`rounded-2xl p-3.5 text-xs border flex items-start gap-2.5 ${
                  isDark
                    ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-200'
                    : 'bg-[#EEF5F0] border-[#C9DEC9] text-[#16382B]'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#C96446]" />
                <div>
                  <p className="font-bold">
                    Nieuwe omgeving? Stel jullie gezin eenmalig in
                  </p>
                  <p className="opacity-85 mt-0.5">
                    Kies hieronder <strong>Nieuw</strong> (of plak onderaan een
                    back-upcode) om jullie lijst hier te activeren.
                  </p>
                </div>
              </div>
            )}

            <div
              className={`rounded-[2rem] p-6 sm:p-7 border shadow-2xl backdrop-blur-xl transition-colors ${
                isDark
                  ? 'bg-[#111916]/90 border-white/[0.08] shadow-black/60'
                  : 'bg-white/95 border-black/[0.07] shadow-stone-900/10'
              }`}
            >
              <div
                className={`grid grid-cols-3 gap-1 p-1 rounded-2xl mb-6 ${
                  isDark ? 'bg-[#090D0B]' : 'bg-[#F0EFEA]'
                }`}
              >
                {[
                  { id: 'login', label: 'Inloggen' },
                  { id: 'create', label: 'Nieuw' },
                  { id: 'join', label: 'Aansluiten' },
                ].map((tab) => {
                  const active = authTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setAuthTab(tab.id);
                        setAuthError('');
                        setAuthSuccessMsg('');
                        setShowRoomNotFoundCta(false);
                      }}
                      className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
                        active
                          ? isDark
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-[#16382B] text-white shadow-sm'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider opacity-75 mb-1.5">
                    Lijstcode
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value)}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck="false"
                      placeholder="familie-bouman"
                      className={`w-full pl-10 pr-4 py-3 rounded-2xl text-sm border outline-none transition ${
                        isDark
                          ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                          : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                      }`}
                    />
                  </div>
                </div>

                {(authTab === 'create' || authTab === 'join') && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider opacity-75 mb-1.5">
                      Gedeeld gezinswachtwoord
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                      <input
                        type="password"
                        value={familyPassInput}
                        onChange={(e) => setFamilyPassInput(e.target.value)}
                        placeholder={
                          authTab === 'create'
                            ? 'Bedenk een gezinswachtwoord'
                            : 'Gezinswachtwoord van jullie lijst'
                        }
                        className={`w-full pl-10 pr-4 py-3 rounded-2xl text-sm border outline-none transition ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                            : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                        }`}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider opacity-75">
                      Jouw voornaam
                    </label>
                    {roomStatusPreview.exists &&
                      roomStatusPreview.memberNames.length > 0 && (
                        <div className="flex items-center gap-1">
                          {roomStatusPreview.memberNames.map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setMemberNameInput(n)}
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition ${
                                memberNameInput.toLowerCase() ===
                                n.toLowerCase()
                                  ? 'bg-[#C96446] text-white border-[#C96446]'
                                  : isDark
                                  ? 'bg-[#090D0B] border-white/15 text-emerald-300'
                                  : 'bg-[#F8F7F4] border-black/10 text-[#16382B]'
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                  <input
                    type="text"
                    value={memberNameInput}
                    onChange={(e) => setMemberNameInput(e.target.value)}
                    autoComplete="given-name"
                    placeholder="Bijv. Jordi"
                    className={`w-full px-4 py-3 rounded-2xl text-sm border outline-none transition ${
                      isDark
                        ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                        : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider opacity-75 mb-1.5">
                    Persoonlijk wachtwoord
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      type="password"
                      value={personalPassInput}
                      onChange={(e) => setPersonalPassInput(e.target.value)}
                      placeholder="Jouw eigen wachtwoord"
                      className={`w-full pl-10 pr-4 py-3 rounded-2xl text-sm border outline-none transition ${
                        isDark
                          ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                          : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                      }`}
                    />
                  </div>
                </div>

                {authError && (
                  <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 text-xs space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{authError}</span>
                    </div>
                    {showRoomNotFoundCta && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('create');
                          setAuthError('');
                          setShowRoomNotFoundCta(false);
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-[#C96446] text-white font-semibold text-xs hover:bg-[#B85639] transition"
                      >
                        Ga naar "Nieuw" om deze lijst nu aan te maken
                      </button>
                    )}
                  </div>
                )}

                {authSuccessMsg && (
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authSuccessMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className={`w-full py-3.5 rounded-2xl font-semibold text-sm text-white shadow-lg transition active:scale-[0.99] disabled:opacity-60 ${
                    isDark
                      ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/60'
                      : 'bg-[#16382B] hover:bg-[#1E4D3B] shadow-[#16382B]/20'
                  }`}
                >
                  {authLoading
                    ? 'Bezig met verbinden...'
                    : authTab === 'create'
                    ? 'Huishouden aanmaken & openen'
                    : authTab === 'join'
                    ? 'Aansluiten & lijst openen'
                    : 'Inloggen'}
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowResetBox((v) => !v);
                    setShowRestoreBox(false);
                    setResetMemberName(memberNameInput);
                    setAuthError('');
                  }}
                  className="w-full text-xs opacity-75 hover:opacity-100 flex items-center justify-center gap-1.5 py-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Wachtwoord vergeten? Stel opnieuw in</span>
                </button>

                {showResetBox && (
                  <form
                    onSubmit={handleResetPassword}
                    className={`p-4 rounded-2xl space-y-3 border ${
                      isDark
                        ? 'bg-[#090D0B] border-white/10'
                        : 'bg-[#F8F7F4] border-black/[0.08]'
                    }`}
                  >
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/5">
                      <button
                        type="button"
                        onClick={() => setResetMode('personal')}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                          resetMode === 'personal'
                            ? isDark
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#16382B] text-white'
                            : 'opacity-70'
                        }`}
                      >
                        Alleen eigen wachtwoord
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetMode('both')}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition ${
                          resetMode === 'both'
                            ? isDark
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#16382B] text-white'
                            : 'opacity-70'
                        }`}
                      >
                        Beide wachtwoorden
                      </button>
                    </div>

                    {resetMode === 'personal' ? (
                      <input
                        type="password"
                        value={resetFamilyPass}
                        onChange={(e) => setResetFamilyPass(e.target.value)}
                        placeholder="Huidig gezinswachtwoord"
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                          isDark
                            ? 'bg-[#111916] border-white/10'
                            : 'bg-white border-black/10'
                        }`}
                      />
                    ) : (
                      <input
                        type="password"
                        value={resetNewFamilyPass}
                        onChange={(e) => setResetNewFamilyPass(e.target.value)}
                        placeholder="Nieuw gezinswachtwoord"
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                          isDark
                            ? 'bg-[#111916] border-white/10'
                            : 'bg-white border-black/10'
                        }`}
                      />
                    )}

                    <input
                      type="text"
                      value={resetMemberName}
                      onChange={(e) => setResetMemberName(e.target.value)}
                      placeholder="Jouw voornaam"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                        isDark
                          ? 'bg-[#111916] border-white/10'
                          : 'bg-white border-black/10'
                      }`}
                    />
                    <input
                      type="password"
                      value={resetNewPersonalPass}
                      onChange={(e) => setResetNewPersonalPass(e.target.value)}
                      placeholder="Nieuw persoonlijk wachtwoord"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs border outline-none ${
                        isDark
                          ? 'bg-[#111916] border-white/10'
                          : 'bg-white border-black/10'
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-2.5 rounded-xl bg-[#C96446] text-white text-xs font-semibold hover:bg-[#B85639] transition"
                    >
                      Opslaan & direct inloggen
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowRestoreBox((v) => !v);
                    setShowResetBox(false);
                    setAuthError('');
                  }}
                  className="w-full text-xs opacity-75 hover:opacity-100 flex items-center justify-center gap-1.5 py-1"
                >
                  <Upload className="w-3.5 h-3.5 text-[#C96446]" />
                  <span>Heb je een back-upcode? Zet gezin & lijst over</span>
                </button>

                {showRestoreBox && (
                  <form
                    onSubmit={handleRestoreFromBackup}
                    className={`p-4 rounded-2xl space-y-3 border ${
                      isDark
                        ? 'bg-[#090D0B] border-white/10'
                        : 'bg-[#F8F7F4] border-black/[0.08]'
                    }`}
                  >
                    <p className="text-xs opacity-75">
                      Plak hier je <code>BOUMAN1:...</code> back-upcode om jullie
                      accounts, vaste boodschappen, gerechten en huidige lijst
                      direct over te zetten.
                    </p>
                    <textarea
                      rows={3}
                      value={restoreCodeInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRestoreCodeInput(val);
                        try {
                          const p = decodeBackupPayload(val);
                          const keys = Object.keys(p.members || {});
                          if (keys.length > 0 && !restoreMemberSelect) {
                            setRestoreMemberSelect(keys[0]);
                          }
                        } catch {
                          // Nog aan het plakken
                        }
                      }}
                      placeholder="Plak hier BOUMAN1:..."
                      className={`w-full p-3 rounded-xl text-xs border outline-none font-mono ${
                        isDark
                          ? 'bg-[#111916] border-white/10'
                          : 'bg-white border-black/10'
                      }`}
                    />
                    {(() => {
                      try {
                        const p = decodeBackupPayload(restoreCodeInput);
                        const entries = Object.entries(p.members || {});
                        if (entries.length > 0) {
                          return (
                            <div>
                              <label className="block text-[11px] font-semibold mb-1 opacity-75">
                                Wie ben jij?
                              </label>
                              <select
                                value={restoreMemberSelect}
                                onChange={(e) =>
                                  setRestoreMemberSelect(e.target.value)
                                }
                                className={`w-full px-3 py-2 rounded-xl text-xs border outline-none ${
                                  isDark
                                    ? 'bg-[#111916] border-white/10'
                                    : 'bg-white border-black/10'
                                }`}
                              >
                                {entries.map(([k, m]) => (
                                  <option key={k} value={k}>
                                    {m.name || k}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        }
                      } catch {
                        return null;
                      }
                      return null;
                    })()}
                    <button
                      type="submit"
                      disabled={authLoading}
                      className={`w-full py-2.5 rounded-xl text-white text-xs font-semibold transition ${
                        isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                      }`}
                    >
                      Herstellen & direct openen
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ====================================================================
           2. HOOFDSCHERM: FAMILIE BOUMAN BOODSCHAPPENLIJST (MODERNE 2026 UI)
           ==================================================================== */
        <>
          {/* Sticky Frosted Glass Header */}
          <header
            className={`sticky top-0 z-30 backdrop-blur-2xl border-b transition-colors ${
              isDark
                ? 'bg-[#090D0B]/80 border-white/[0.07]'
                : 'bg-[#F6F5F2]/80 border-black/[0.06]'
            }`}
          >
            <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <BoumanEmblem size={42} isDark={isDark} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1
                      style={{ fontFamily: "'Fraunces', serif" }}
                      className="text-lg sm:text-xl font-bold truncate"
                    >
                      Familie Bouman
                    </h1>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isOnline
                          ? isDark
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-emerald-500/10 text-emerald-900 border border-emerald-600/20'
                          : 'bg-amber-500/20 text-amber-500'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                        }`}
                      />
                      {isOnline ? (
                        <Wifi className="w-3 h-3 sm:hidden" />
                      ) : (
                        <WifiOff className="w-3 h-3" />
                      )}
                      <span className="hidden sm:inline">
                        {isOnline ? 'Live' : 'Offline'}
                      </span>
                    </span>
                  </div>
                  <p className="text-xs opacity-65 truncate">
                    Ingelogd als{' '}
                    <span className="font-semibold text-[#C96446]">
                      {session.memberName}
                    </span>{' '}
                    · <span className="font-mono">{session.roomCode}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={toggleWakeLock}
                  className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition active:scale-95 ${
                    wakeLockActive
                      ? isDark
                        ? 'bg-emerald-500 text-[#090D0B] border-emerald-400 shadow-sm'
                        : 'bg-[#16382B] text-white border-[#16382B] shadow-sm'
                      : isDark
                      ? 'bg-[#111916] border-white/10 text-stone-300 hover:bg-[#192420]'
                      : 'bg-white border-black/[0.08] text-stone-700 hover:bg-stone-50 shadow-2xs'
                  }`}
                  title="Winkelmodus: houd je telefoonscherm wakker in de winkel"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">
                    {wakeLockActive ? 'Scherm wakker' : 'Winkelmodus'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowManageModal(true)}
                  className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition active:scale-95 ${
                    isDark
                      ? 'bg-[#111916] border-white/10 text-emerald-200 hover:bg-[#192420]'
                      : 'bg-white border-black/[0.08] text-[#16382B] hover:bg-stone-50 shadow-2xs'
                  }`}
                  title="Gezinsleden, back-up & snelkoppeling"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Beheer</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDark((d) => !d)}
                  className={`p-2 rounded-xl border transition active:scale-95 ${
                    isDark
                      ? 'bg-[#111916] border-white/10 text-emerald-300 hover:bg-[#192420]'
                      : 'bg-white border-black/[0.08] text-[#16382B] hover:bg-stone-50 shadow-2xs'
                  }`}
                  title="Wissel kleurenthema"
                >
                  {isDark ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className={`p-2 rounded-xl border transition active:scale-95 ${
                    isDark
                      ? 'bg-[#111916] border-white/10 text-stone-300 hover:text-red-400'
                      : 'bg-white border-black/[0.08] text-stone-600 hover:text-red-600 shadow-2xs'
                  }`}
                  title="Uitloggen"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </header>

          {/* Hoofdinhoud */}
          <main className="max-w-3xl mx-auto px-4 pt-4 pb-44 space-y-4">
            {wakeLockMessage && (
              <div
                className={`px-4 py-2.5 rounded-2xl text-xs font-semibold border flex items-center justify-between gap-2 ${
                  isDark
                    ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{wakeLockMessage}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setWakeLockMessage('')}
                  className="opacity-60 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {(urlShortcutNotice || recipeFeedback) && (
              <div
                className={`px-4 py-2.5 rounded-2xl text-xs font-semibold border flex items-center justify-between gap-2 ${
                  isDark
                    ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{urlShortcutNotice || recipeFeedback}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setUrlShortcutNotice('');
                    setRecipeFeedback('');
                  }}
                  className="opacity-60 hover:opacity-100"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Live Samenwerkings-banner: "Ik sta nu in de winkel" */}
            {householdMeta?.activeShopper ? (
              <div
                className={`rounded-3xl p-4 border flex flex-wrap items-center justify-between gap-3 transition-all ${
                  isDark
                    ? 'bg-[#2A1B16] border-[#E07A5F]/50 text-[#FADCD4]'
                    : 'bg-[#FFF5F1] border-[#E6B3A3] text-[#5C2314]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#C96446] text-white flex items-center justify-center shrink-0">
                    <BellRing className="w-5 h-5 animate-bounce" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">
                      {householdMeta.activeShopper.memberKey ===
                      session.memberKey
                        ? 'Jij staat nu in de winkel'
                        : `${householdMeta.activeShopper.memberName} staat nu in de winkel!`}
                    </p>
                    <p className="text-xs opacity-80">
                      {householdMeta.activeShopper.memberKey ===
                      session.memberKey
                        ? 'Stuur eventueel een snel WhatsApp-seintje of tik op klaar als je thuis bent.'
                        : 'Voeg nu nog snel laatste items toe — de lijst werkt live bij.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {householdMeta.activeShopper.memberKey ===
                    session.memberKey && (
                    <>
                      <button
                        type="button"
                        onClick={openWhatsAppShopperPing}
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#25D366] hover:bg-[#20BD5A] text-white flex items-center gap-1.5 shadow-xs"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp seintje</span>
                      </button>
                      <button
                        type="button"
                        onClick={toggleInStoreStatus}
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/90 text-stone-800 hover:bg-white border border-stone-200"
                      >
                        Klaar met winkelen
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div
                className={`rounded-2xl px-4 py-2.5 border flex flex-wrap items-center justify-between gap-2 ${
                  isDark
                    ? 'bg-[#111916] border-white/[0.07]'
                    : 'bg-white border-black/[0.06] shadow-[0_2px_10px_-3px_rgba(20,26,23,0.05)]'
                }`}
              >
                <span className="text-xs opacity-75 flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-[#C96446]" />
                  <span>Ga je boodschappen doen?</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleInStoreStatus}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                      isDark
                        ? 'bg-[#090D0B] border-white/10 text-emerald-300 hover:bg-emerald-950/50'
                        : 'bg-[#F8F7F4] border-black/[0.08] text-[#16382B] hover:bg-stone-100'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5 text-[#C96446]" />
                    <span>Ik sta nu in de winkel</span>
                  </button>
                  <button
                    type="button"
                    onClick={openWhatsAppShopperPing}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1 ${
                      isDark
                        ? 'bg-[#090D0B] border-white/10 text-emerald-400 hover:bg-emerald-950/40'
                        : 'bg-[#F8F7F4] border-black/[0.08] text-emerald-800 hover:bg-emerald-50'
                    }`}
                    title="Stuur via WhatsApp (Windows app of mobiel)"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Appje</span>
                  </button>
                </div>
              </div>
            )}

            {/* Hoofdnavigatie & Meerdere Winkel-lijsten (tevens sleep-doelen!) */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div
                className={`inline-flex p-1 rounded-2xl border ${
                  isDark
                    ? 'bg-[#111916] border-white/[0.07]'
                    : 'bg-white border-black/[0.06] shadow-2xs'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveMainTab('list')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeMainTab === 'list'
                      ? isDark
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#16382B] text-white'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Boodschappen</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMainTab('recipes')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeMainTab === 'recipes'
                      ? isDark
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#16382B] text-white'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  <span>Gerechten ({recipes.length})</span>
                </button>
              </div>

              {activeMainTab === 'list' && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {SHOP_LISTS.map((shop) => {
                    const active = activeShopList === shop.id;
                    const count = listCountsByShop[shop.id] || 0;
                    const isDropHovered = dragOverTarget === `list:${shop.id}`;
                    return (
                      <button
                        key={shop.id}
                        type="button"
                        data-drop-type="list"
                        data-drop-id={shop.id}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverTarget(`list:${shop.id}`);
                        }}
                        onDragLeave={() => setDragOverTarget(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropItemToTarget('list', shop.id);
                        }}
                        onClick={() => {
                          setActiveShopList(shop.id);
                          setSelectedAisleFilter('all');
                          setConfirmClearAll(false);
                          setEditingItemId(null);
                        }}
                        className={`px-3 py-2 rounded-2xl text-xs font-semibold border whitespace-nowrap flex items-center gap-1.5 transition ${
                          isDropHovered
                            ? 'ring-2 ring-[#C96446] bg-[#C96446]/15 border-[#C96446] scale-105'
                            : active
                            ? isDark
                              ? 'bg-[#1B2B25] border-emerald-500/50 text-emerald-300'
                              : 'bg-[#16382B]/10 border-[#16382B] text-[#16382B]'
                            : isDark
                            ? 'bg-[#111916] border-white/[0.07] text-stone-400 hover:text-stone-200'
                            : 'bg-white border-black/[0.06] text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <span>{shop.emoji}</span>
                        <span>{shop.label}</span>
                        {count > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                              active
                                ? isDark
                                  ? 'bg-emerald-500 text-[#090D0B]'
                                  : 'bg-[#16382B] text-white'
                                : 'opacity-70'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Snel-sleepbalk zodra je een boodschappenitem oppakt (voor gangpaden & andere winkels) */}
            {activeMainTab === 'list' && draggedItem && (
              <div
                className={`rounded-3xl p-3.5 border-2 border-dashed space-y-2.5 transition-all ${
                  isDark
                    ? 'bg-[#111916]/95 border-[#C96446]/70 text-emerald-100'
                    : 'bg-white/95 border-[#C96446] text-[#141A17] shadow-lg'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-[#C96446]">
                    <MoveRight className="w-4 h-4" />
                    <span>
                      Sleep "{draggedItem.name}" naar een gangpad of andere
                      winkel:
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraggedItem(null);
                      setDragOverTarget(null);
                    }}
                    className="opacity-60 hover:opacity-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Sleepdoelen: Andere winkels */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold opacity-65 mr-1">
                    Winkel:
                  </span>
                  {SHOP_LISTS.filter(
                    (s) => s.id !== (draggedItem.listId || 'supermarkt')
                  ).map((shop) => (
                    <div
                      key={shop.id}
                      data-drop-type="list"
                      data-drop-id={shop.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverTarget(`list:${shop.id}`);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropItemToTarget('list', shop.id);
                      }}
                      onClick={() => handleDropItemToTarget('list', shop.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                        dragOverTarget === `list:${shop.id}`
                          ? 'bg-[#C96446] text-white border-[#C96446] scale-105'
                          : isDark
                          ? 'bg-[#090D0B] border-white/15'
                          : 'bg-[#F8F7F4] border-black/15'
                      }`}
                    >
                      {shop.emoji} {shop.label}
                    </div>
                  ))}
                </div>

                {/* Sleepdoelen: Gangpaden */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold opacity-65 mr-1">
                    Gangpad:
                  </span>
                  {AISLES.map((aisle) => (
                    <div
                      key={aisle.id}
                      data-drop-type="aisle"
                      data-drop-id={aisle.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverTarget(`aisle:${aisle.id}`);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropItemToTarget('aisle', aisle.id);
                      }}
                      onClick={() => handleDropItemToTarget('aisle', aisle.id)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border cursor-pointer transition ${
                        dragOverTarget === `aisle:${aisle.id}`
                          ? 'bg-[#C96446] text-white border-[#C96446] scale-105'
                          : isDark
                          ? 'bg-[#090D0B] border-white/15'
                          : 'bg-[#F8F7F4] border-black/15'
                      }`}
                    >
                      {aisle.emoji} {aisle.shortLabel}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeMainTab === 'recipes' ? (
              /* ==============================================================
                 TABBLAD: FAVORIETE GEZINSGERECHTEN & LIVE ONLINE GENERATOR
                 ============================================================== */
              <section className="space-y-4">
                <div
                  className={`rounded-3xl p-5 border flex flex-wrap items-center justify-between gap-3 ${
                    isDark
                      ? 'bg-[#111916] border-white/[0.07]'
                      : 'bg-white border-black/[0.06] shadow-[0_2px_12px_-3px_rgba(20,26,23,0.06)]'
                  }`}
                >
                  <div>
                    <h2
                      style={{ fontFamily: "'Fraunces', serif" }}
                      className="text-lg font-bold"
                    >
                      Favoriete gezinsgerechten
                    </h2>
                    <p className="text-xs opacity-70 mt-0.5">
                      Zoek live online naar gezonde kindvriendelijke ideeën of
                      open jullie bewaarde recepten om te koken.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextOpen = !showRecipeGenerator;
                        setShowRecipeGenerator(nextOpen);
                        setShowRecipeForm(false);
                        if (nextOpen) {
                          handleRegenerateRecipes(
                            generatorStrategy,
                            onlineRecipeQuery
                          );
                        }
                      }}
                      className={`px-3.5 py-2 rounded-2xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                        showRecipeGenerator
                          ? isDark
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-[#16382B] text-white border-[#16382B]'
                          : isDark
                          ? 'bg-[#090D0B] border-emerald-500/30 text-emerald-300 hover:bg-emerald-950/50'
                          : 'bg-[#EEF5F0] border-[#C9DEC9] text-[#16382B] hover:bg-[#E2EFE6]'
                      }`}
                    >
                      <Wand2 className="w-3.5 h-3.5 text-[#C96446]" />
                      <span>Online recepten zoeken</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowRecipeForm((v) => !v);
                        setShowRecipeGenerator(false);
                      }}
                      className="px-4 py-2 rounded-2xl bg-[#C96446] hover:bg-[#B85639] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Eigen gerecht</span>
                    </button>
                  </div>
                </div>

                {/* Live Online Gezinsgerechten Zoeker & Generator */}
                {showRecipeGenerator && (
                  <div
                    className={`rounded-3xl p-5 border space-y-4 ${
                      isDark
                        ? 'bg-[#111916] border-emerald-500/30 shadow-xl'
                        : 'bg-white border-[#C9DEC9] shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C96446]">
                          <Globe className="w-3.5 h-3.5" />
                          <span>Live Online Pool · 2 volw. + 2 kids · AH & Jumbo</span>
                        </span>
                        <h3
                          style={{ fontFamily: "'Fraunces', serif" }}
                          className="text-base sm:text-lg font-bold mt-0.5"
                        >
                          Inspiratie voor moeilijke eters
                        </h3>
                        <p className="text-xs opacity-70 mt-0.5">
                          Haalt on-the-spot gerechten op uit online
                          receptbronnen en betrouwbare Nederlandse familiekoks.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowRecipeGenerator(false)}
                        className="p-1.5 rounded-xl opacity-60 hover:opacity-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Vrije online zoekbalk voor gerechten of ingrediënten */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleRegenerateRecipes(
                          generatorStrategy,
                          onlineRecipeQuery
                        );
                      }}
                      className="flex items-center gap-2"
                    >
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                        <input
                          type="text"
                          value={onlineRecipeQuery}
                          onChange={(e) => setOnlineRecipeQuery(e.target.value)}
                          placeholder="Zoek online op ingrediënt of gerecht (bijv. pasta, kip, courgette, zalm)..."
                          className={`w-full pl-10 pr-4 py-2.5 rounded-2xl text-xs border outline-none ${
                            isDark
                              ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                              : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                          }`}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSearchingOnlineRecipes}
                        className={`px-4 py-2.5 rounded-2xl text-xs font-semibold text-white shrink-0 transition ${
                          isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                        }`}
                      >
                        {isSearchingOnlineRecipes ? 'Zoeken...' : 'Zoek online'}
                      </button>
                    </form>

                    {/* Aanpak-filters + 3 nieuwe voorstellen */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {PICKY_STRATEGIES.map((st) => {
                          const active = generatorStrategy === st.id;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                setGeneratorStrategy(st.id);
                                handleRegenerateRecipes(
                                  st.id,
                                  onlineRecipeQuery
                                );
                              }}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap flex items-center gap-1 transition ${
                                active
                                  ? isDark
                                    ? 'bg-emerald-600 text-white border-emerald-500'
                                    : 'bg-[#16382B] text-white border-[#16382B]'
                                  : isDark
                                  ? 'bg-[#090D0B] border-white/10 text-stone-300'
                                  : 'bg-[#F8F7F4] border-black/[0.08] text-stone-700'
                              }`}
                            >
                              <span>{st.emoji}</span>
                              <span>{st.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={isSearchingOnlineRecipes}
                        onClick={() =>
                          handleRegenerateRecipes(
                            generatorStrategy,
                            onlineRecipeQuery
                          )
                        }
                        className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#C96446] hover:bg-[#B85639] text-white flex items-center gap-1.5 shadow-xs transition active:scale-95 disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            isSearchingOnlineRecipes ? 'animate-spin' : ''
                          }`}
                        />
                        <span>3 nieuwe ideeën</span>
                      </button>
                    </div>

                    {/* 3 Gegenereerde Suggesties */}
                    <div className="grid grid-cols-1 gap-3">
                      {generatedPicks.map((pick) => {
                        const strat = getStrategyMeta(pick.strategy);
                        const alreadySaved = recipes.some(
                          (r) =>
                            String(r.title || '').trim().toLowerCase() ===
                            pick.title.trim().toLowerCase()
                        );
                        return (
                          <div
                            key={pick.catalogId}
                            className={`rounded-2xl p-4 border space-y-3 ${
                              isDark
                                ? 'bg-[#090D0B] border-white/[0.08]'
                                : 'bg-[#F8F7F4] border-black/[0.07]'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                      isDark
                                        ? 'bg-emerald-950 border-emerald-500/30 text-emerald-300'
                                        : 'bg-white border-black/[0.08] text-[#16382B]'
                                    }`}
                                  >
                                    {strat.emoji} {strat.label}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[11px] opacity-70">
                                    <Clock className="w-3 h-3" />
                                    {pick.prepTime}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#16382B]/10 text-[#16382B] dark:bg-emerald-500/15 dark:text-emerald-300">
                                    AH & Jumbo
                                  </span>
                                </div>
                                <h4
                                  style={{ fontFamily: "'Fraunces', serif" }}
                                  className="text-base font-bold"
                                >
                                  {pick.title}
                                </h4>
                                <p className="text-[11px] font-medium text-[#C96446]">
                                  {pick.creator}
                                </p>
                              </div>
                            </div>

                            <div
                              className={`p-2.5 rounded-xl text-xs flex items-start gap-2 border ${
                                isDark
                                  ? 'bg-[#111916] border-white/[0.07] text-stone-300'
                                  : 'bg-white border-black/[0.06] text-stone-700'
                              }`}
                            >
                              <Lightbulb className="w-4 h-4 text-[#C96446] shrink-0 mt-0.5" />
                              <span>{pick.pickyTip}</span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {pick.ingredients.map((ing, idx) => (
                                <span
                                  key={idx}
                                  className={`px-2 py-0.5 rounded-full text-[11px] border ${
                                    isDark
                                      ? 'bg-[#111916] border-white/[0.08] text-stone-300'
                                      : 'bg-white border-black/[0.06] text-stone-700'
                                  }`}
                                >
                                  {ing.quantity ? `${ing.quantity} ` : ''}
                                  {ing.name}
                                </span>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => openCookingView(pick)}
                                className="py-2 px-3 rounded-xl text-xs font-semibold bg-[#C96446] hover:bg-[#B85639] text-white flex items-center justify-center gap-1.5 transition"
                              >
                                <ChefHat className="w-3.5 h-3.5" />
                                <span>
                                  Bereiding ({(pick.steps || []).length})
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleSaveGeneratedRecipe(pick)}
                                disabled={alreadySaved}
                                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                                  alreadySaved
                                    ? 'opacity-60 cursor-default border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                                    : isDark
                                    ? 'bg-[#111916] border-white/10 text-emerald-200 hover:bg-emerald-950/60'
                                    : 'bg-white border-black/10 text-[#16382B] hover:bg-stone-50'
                                }`}
                              >
                                <Heart
                                  className={`w-3.5 h-3.5 ${
                                    alreadySaved
                                      ? 'fill-emerald-500 text-emerald-500'
                                      : 'text-[#C96446]'
                                  }`}
                                />
                                <span>
                                  {alreadySaved ? 'Bewaard' : 'Bewaar'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleAddRecipeToShoppingList(pick)
                                }
                                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition ${
                                  isDark
                                    ? 'bg-emerald-600 hover:bg-emerald-500'
                                    : 'bg-[#16382B] hover:bg-[#1E4D3B]'
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>
                                  Op lijst ({pick.ingredients.length})
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showRecipeForm && (
                  <form
                    onSubmit={handleAddRecipe}
                    className={`rounded-3xl p-5 border space-y-3 ${
                      isDark
                        ? 'bg-[#111916] border-emerald-500/30'
                        : 'bg-white border-black/[0.08] shadow-md'
                    }`}
                  >
                    <h3 className="text-sm font-bold">
                      Eigen gezinsgerecht opslaan
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={recipeTitle}
                        onChange={(e) => setRecipeTitle(e.target.value)}
                        placeholder="Naam gerecht (bijv. Chili con carne)"
                        className={`px-3.5 py-2.5 rounded-xl text-sm border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10'
                            : 'bg-[#F8F7F4] border-black/10'
                        }`}
                        required
                      />
                      <input
                        type="text"
                        value={recipeNote}
                        onChange={(e) => setRecipeNote(e.target.value)}
                        placeholder="Korte notitie (optioneel)"
                        className={`px-3.5 py-2.5 rounded-xl text-sm border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10'
                            : 'bg-[#F8F7F4] border-black/10'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1 opacity-75">
                        Ingrediënten (gescheiden door komma of nieuwe regel)
                      </label>
                      <textarea
                        rows={3}
                        value={recipeIngredientsText}
                        onChange={(e) =>
                          setRecipeIngredientsText(e.target.value)
                        }
                        placeholder="Bijv.: 350 gram gehakt, 2 blikken kidneybonen, 2 paprika, 1 potje crème fraîche, tortillachips"
                        className={`w-full p-3 rounded-xl text-sm border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10'
                            : 'bg-[#F8F7F4] border-black/10'
                        }`}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1 opacity-75">
                        Bereidingsstappen (elke regel wordt een afvinkbare stap)
                      </label>
                      <textarea
                        rows={4}
                        value={recipeStepsText}
                        onChange={(e) => setRecipeStepsText(e.target.value)}
                        placeholder={
                          'Bijv.:\nSnijd de paprika en ui fijn.\nRul het gehakt in 5 minuten bruin.\nVoeg paprika, bonen en kruiden toe en laat 10 min pruttelen.'
                        }
                        className={`w-full p-3 rounded-xl text-sm border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10'
                            : 'bg-[#F8F7F4] border-black/10'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1 opacity-75">
                        Recept-link / bron URL (optioneel)
                      </label>
                      <input
                        type="text"
                        value={recipeSourceUrl}
                        onChange={(e) => setRecipeSourceUrl(e.target.value)}
                        placeholder="Bijv. https://www.ah.nl/allerhande/recept/..."
                        className={`w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10'
                            : 'bg-[#F8F7F4] border-black/10'
                        }`}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRecipeForm(false)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold opacity-75 hover:opacity-100"
                      >
                        Annuleren
                      </button>
                      <button
                        type="submit"
                        className={`px-4 py-2 rounded-xl text-xs font-semibold text-white ${
                          isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                        }`}
                      >
                        Gerecht bewaren
                      </button>
                    </div>
                  </form>
                )}

                {recipes.length === 0 &&
                !showRecipeForm &&
                !showRecipeGenerator ? (
                  <div
                    className={`rounded-3xl p-10 border text-center ${
                      isDark
                        ? 'bg-[#111916]/80 border-white/[0.07]'
                        : 'bg-white border-black/[0.06]'
                    }`}
                  >
                    <UtensilsCrossed className="w-10 h-10 mx-auto mb-3 text-[#C96446] opacity-85" />
                    <h3
                      style={{ fontFamily: "'Fraunces', serif" }}
                      className="text-lg font-bold mb-1"
                    >
                      Nog geen favoriete gerechten bewaard
                    </h3>
                    <p className="text-xs opacity-75 max-w-sm mx-auto mb-5">
                      Zoek live online naar kindvriendelijke ideeën (AH & Jumbo)
                      of laad jullie vaste klassiekers.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowRecipeGenerator(true);
                          handleRegenerateRecipes(
                            generatorStrategy,
                            onlineRecipeQuery
                          );
                        }}
                        className={`px-4 py-2.5 rounded-2xl text-xs font-semibold text-white flex items-center gap-1.5 ${
                          isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                        }`}
                      >
                        <Wand2 className="w-4 h-4" />
                        <span>Zoek online gerechten</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleLoadStarterRecipes}
                        className={`px-4 py-2.5 rounded-2xl text-xs font-semibold border flex items-center gap-1.5 ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 text-emerald-300'
                            : 'bg-[#F8F7F4] border-black/10 text-[#16382B]'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Laad 3 klassiekers</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  recipes.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {recipes.map((recipe) => (
                        <div
                          key={recipe.id}
                          className={`rounded-3xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                            isDark
                              ? 'bg-[#111916] border-white/[0.07] hover:border-emerald-500/40'
                              : 'bg-white border-black/[0.06] hover:border-black/[0.14] shadow-[0_2px_10px_-3px_rgba(20,26,23,0.05)]'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openCookingView(recipe)}
                                className="text-left group"
                                title="Tik om bereidingswijze en kookmodus te openen"
                              >
                                <h3
                                  style={{ fontFamily: "'Fraunces', serif" }}
                                  className="text-base font-bold group-hover:text-[#C96446] transition-colors"
                                >
                                  {recipe.title}
                                </h3>
                                {recipe.creator && (
                                  <p className="text-[11px] font-medium text-[#C96446]">
                                    {recipe.creator}
                                  </p>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRecipe(recipe.id)}
                                className="p-1.5 rounded-lg opacity-40 hover:opacity-100 hover:text-red-500"
                                title="Gerecht verwijderen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {recipe.note && (
                              <p className="text-xs opacity-70 mt-0.5">
                                {recipe.note}
                              </p>
                            )}
                            {recipe.pickyTip && (
                              <p className="text-[11px] opacity-80 mt-1.5 flex items-start gap-1.5">
                                <Lightbulb className="w-3.5 h-3.5 text-[#C96446] shrink-0 mt-0.5" />
                                <span>{recipe.pickyTip}</span>
                              </p>
                            )}
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {(recipe.ingredients || []).map((ing, i) => (
                                <span
                                  key={i}
                                  className={`px-2 py-0.5 rounded-full text-[11px] border ${
                                    isDark
                                      ? 'bg-[#090D0B] border-white/[0.08] text-stone-300'
                                      : 'bg-[#F8F7F4] border-black/[0.06] text-stone-700'
                                  }`}
                                >
                                  {ing.quantity ? `${ing.quantity} ` : ''}
                                  {ing.name}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Altijd klikbaar voor Koken & Bereidingswijze bij élk opgeslagen gerecht */}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openCookingView(recipe)}
                              className="py-2.5 px-3.5 rounded-2xl text-xs font-semibold bg-[#C96446] hover:bg-[#B85639] text-white flex items-center justify-center gap-1.5 transition"
                            >
                              <ChefHat className="w-4 h-4" />
                              <span>
                                {recipe.steps && recipe.steps.length > 0
                                  ? `Koken (${recipe.steps.length})`
                                  : 'Bereiding'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleAddRecipeToShoppingList(recipe)
                              }
                              className={`flex-1 py-2.5 px-3 rounded-2xl text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition ${
                                isDark
                                  ? 'bg-emerald-600 hover:bg-emerald-500'
                                  : 'bg-[#16382B] hover:bg-[#1E4D3B]'
                              }`}
                            >
                              <Plus className="w-4 h-4" />
                              <span>
                                Zet op lijst (
                                {(recipe.ingredients || []).length})
                              </span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </section>
            ) : (
              /* ==============================================================
                 TABBLAD: BOODSCHAPPENLIJST
                 ============================================================== */
              <>
                {/* Bento Dashboard Kaart */}
                <section className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div
                    className={`sm:col-span-7 rounded-3xl p-4 sm:p-5 border flex items-center gap-4 ${
                      isDark
                        ? 'bg-[#111916] border-white/[0.07]'
                        : 'bg-white border-black/[0.06] shadow-[0_2px_12px_-3px_rgba(20,26,23,0.06)]'
                    }`}
                  >
                    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          stroke="currentColor"
                          strokeOpacity="0.10"
                          strokeWidth="6"
                          fill="none"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          stroke={isDark ? '#34D399' : '#16382B'}
                          strokeWidth="6"
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={163.36}
                          strokeDashoffset={
                            163.36 - (163.36 * progressPct) / 100
                          }
                          className="transition-all duration-500"
                        />
                      </svg>
                      <span className="absolute text-xs font-bold">
                        {progressPct}%
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#C96446]">
                        {SHOP_LISTS.find((l) => l.id === activeShopList)?.label}
                      </p>
                      <h2
                        style={{ fontFamily: "'Fraunces', serif" }}
                        className="text-lg sm:text-xl font-bold truncate"
                      >
                        {totalCount === 0
                          ? 'Lijst is nog leeg'
                          : `${checkedCount} van ${totalCount} gekocht`}
                      </h2>
                      <p className="text-xs opacity-65 mt-0.5">
                        {uncheckedItems.length === 0 && totalCount > 0
                          ? 'Alles zit in het mandje!'
                          : `Nog ${uncheckedItems.length} te gaan · sleep om te verplaatsen`}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`sm:col-span-5 rounded-3xl p-4 border flex flex-col justify-between gap-2.5 ${
                      isDark
                        ? 'bg-[#111916] border-white/[0.07]'
                        : 'bg-white border-black/[0.06] shadow-[0_2px_12px_-3px_rgba(20,26,23,0.06)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowStaplesDrawer((v) => !v)}
                        className={`flex-1 py-2 px-3 rounded-2xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                          showStaplesDrawer
                            ? 'bg-[#C96446] text-white border-[#C96446]'
                            : isDark
                            ? 'bg-[#090D0B] border-white/10 hover:bg-[#192420]'
                            : 'bg-[#F8F7F4] border-black/[0.08] hover:bg-stone-100'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>Vaste ({staples.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openVoiceModal(false)}
                        className={`flex-1 py-2 px-3 rounded-2xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 hover:bg-[#192420]'
                            : 'bg-[#F8F7F4] border-black/[0.08] hover:bg-stone-100'
                        }`}
                      >
                        <ClipboardPaste className="w-3.5 h-3.5 text-[#C96446]" />
                        <span>Keep / Plak</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setGroupByAisle((g) => !g)}
                        className={`flex-1 py-2 px-3 rounded-2xl text-xs font-semibold border transition ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 hover:bg-[#192420]'
                            : 'bg-[#F8F7F4] border-black/[0.08] hover:bg-stone-100'
                        }`}
                      >
                        {groupByAisle ? 'Per gangpad' : 'Platte lijst'}
                      </button>

                      {totalCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll((c) => !c)}
                          className="py-2 px-3 rounded-2xl text-xs font-semibold border border-red-500/30 text-red-500 hover:bg-red-500/10 transition flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Legen</span>
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                {/* Inline bevestigingsbalk voor Lijst legen */}
                {confirmClearAll && totalCount > 0 && (
                  <div
                    className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3 ${
                      isDark
                        ? 'bg-red-950/40 border-red-800/50 text-red-200'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <span className="text-xs font-semibold">
                      Alle {totalCount} boodschappen op deze lijst wissen?
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/80 text-stone-800 hover:bg-white"
                      >
                        Annuleren
                      </button>
                      <button
                        type="button"
                        onClick={clearEntireList}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                      >
                        Ja, alles wissen
                      </button>
                    </div>
                  </div>
                )}

                {/* Vaste boodschappen (Snelkeuzebalk) */}
                {showStaplesDrawer && (
                  <div
                    className={`rounded-3xl p-4 border space-y-2.5 ${
                      isDark
                        ? 'bg-[#111916] border-white/[0.07]'
                        : 'bg-white border-black/[0.06] shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 text-[#C96446]" />
                        Vaste boodschappen (tik om toe te voegen)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowStaplesDrawer(false)}
                        className="p-1 opacity-60 hover:opacity-100"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {staples.length === 0 ? (
                      <p className="text-xs opacity-70">
                        Nog geen vaste boodschappen. Klik op het sterretje naast
                        een product op de lijst om het hier te bewaren.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {staples.map((s) => {
                          const meta = getAisleMeta(s.aisle);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => addFromStaple(s)}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition active:scale-95 ${
                                isDark
                                  ? 'bg-[#090D0B] border-white/10 hover:border-emerald-400'
                                  : 'bg-[#F8F7F4] border-black/[0.08] hover:border-[#16382B]'
                              }`}
                            >
                              <span>{meta.emoji}</span>
                              <span>{s.name}</span>
                              <Plus className="w-3 h-3 opacity-60" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Horizontaal scrollbare Gangpad-filterpills (tevens sleep-doelen!) */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedAisleFilter('all')}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                      selectedAisleFilter === 'all'
                        ? isDark
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : 'bg-[#16382B] text-white border-[#16382B]'
                        : isDark
                        ? 'bg-[#111916] border-white/[0.07] text-stone-300'
                        : 'bg-white border-black/[0.06] text-stone-700'
                    }`}
                  >
                    Alles ({aisleCounts.all || 0})
                  </button>

                  {AISLES.map((aisle) => {
                    const count = aisleCounts[aisle.id] || 0;
                    const active = selectedAisleFilter === aisle.id;
                    const isDropHovered = dragOverTarget === `aisle:${aisle.id}`;
                    return (
                      <button
                        key={aisle.id}
                        type="button"
                        data-drop-type="aisle"
                        data-drop-id={aisle.id}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverTarget(`aisle:${aisle.id}`);
                        }}
                        onDragLeave={() => setDragOverTarget(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropItemToTarget('aisle', aisle.id);
                        }}
                        onClick={() => setSelectedAisleFilter(aisle.id)}
                        className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap border flex items-center gap-1.5 transition ${
                          isDropHovered
                            ? 'ring-2 ring-[#C96446] bg-[#C96446]/15 border-[#C96446] scale-105'
                            : active
                            ? isDark
                              ? 'bg-emerald-600 text-white border-emerald-500'
                              : 'bg-[#16382B] text-white border-[#16382B]'
                            : isDark
                            ? 'bg-[#111916] border-white/[0.07] text-stone-300'
                            : 'bg-white border-black/[0.06] text-stone-700'
                        }`}
                      >
                        <span>{aisle.emoji}</span>
                        <span>{aisle.shortLabel}</span>
                        {count > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                              active
                                ? 'bg-white/20 text-white'
                                : 'bg-black/5 dark:bg-white/10'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Te kopen producten */}
                {filteredUnchecked.length === 0 ? (
                  <div
                    className={`rounded-3xl p-10 border text-center ${
                      isDark
                        ? 'bg-[#111916]/80 border-white/[0.07]'
                        : 'bg-white border-black/[0.06]'
                    }`}
                  >
                    <ShoppingBag className="w-10 h-10 mx-auto mb-3 text-[#C96446] opacity-85" />
                    <h3
                      style={{ fontFamily: "'Fraunces', serif" }}
                      className="text-lg font-bold mb-1"
                    >
                      {selectedAisleFilter === 'all'
                        ? 'De boodschappenlijst is helemaal leeg'
                        : 'Niets in dit gangpad'}
                    </h3>
                    <p className="text-xs opacity-75 max-w-xs mx-auto">
                      Voeg hieronder producten toe of gebruik{' '}
                      <strong>Inspreken</strong> om meerdere boodschappen
                      tegelijk te dicteren.
                    </p>
                  </div>
                ) : groupByAisle && selectedAisleFilter === 'all' ? (
                  groupedByAisle.map((group) => {
                    const isGroupHovered =
                      dragOverTarget === `aisle:${group.id}`;
                    return (
                      <div
                        key={group.id}
                        data-drop-type="aisle"
                        data-drop-id={group.id}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOverTarget(`aisle:${group.id}`);
                        }}
                        onDragLeave={() => setDragOverTarget(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropItemToTarget('aisle', group.id);
                        }}
                        className={`space-y-2 rounded-3xl transition-all ${
                          isGroupHovered
                            ? 'p-2.5 ring-2 ring-[#C96446] bg-[#C96446]/10'
                            : ''
                        }`}
                      >
                        <div className="flex items-center justify-between px-1">
                          <span className="text-xs font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                            <span>{group.emoji}</span>
                            <span>{group.label}</span>
                          </span>
                          <span className="text-xs opacity-50">
                            {group.items.length}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {group.items.map((item) => (
                            <ShoppingItemRow
                              key={item.id}
                              item={item}
                              isDark={isDark}
                              isDragging={draggedItem?.id === item.id}
                              isEditing={editingItemId === item.id}
                              isStaple={isItemStaple(item.name)}
                              onDragStart={() => setDraggedItem(item)}
                              onDragEnd={() => {
                                setDraggedItem(null);
                                setDragOverTarget(null);
                              }}
                              onTouchDragStart={() => setDraggedItem(item)}
                              onTouchDragMove={handleTouchMoveItem}
                              onTouchDragEnd={handleTouchEndItem}
                              onStartEdit={() =>
                                setEditingItemId((prev) =>
                                  prev === item.id ? null : item.id
                                )
                              }
                              onUpdateItem={(patch) =>
                                updateItemDetails(item, patch)
                              }
                              onToggle={() => toggleItemChecked(item)}
                              onToggleStaple={() => toggleStaple(item)}
                              onDelete={() => deleteShoppingItem(item.id)}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="space-y-2">
                    {filteredUnchecked.map((item) => (
                      <ShoppingItemRow
                        key={item.id}
                        item={item}
                        isDark={isDark}
                        isDragging={draggedItem?.id === item.id}
                        isEditing={editingItemId === item.id}
                        showAisleBadge
                        isStaple={isItemStaple(item.name)}
                        onDragStart={() => setDraggedItem(item)}
                        onDragEnd={() => {
                          setDraggedItem(null);
                          setDragOverTarget(null);
                        }}
                        onTouchDragStart={() => setDraggedItem(item)}
                        onTouchDragMove={handleTouchMoveItem}
                        onTouchDragEnd={handleTouchEndItem}
                        onStartEdit={() =>
                          setEditingItemId((prev) =>
                            prev === item.id ? null : item.id
                          )
                        }
                        onUpdateItem={(patch) => updateItemDetails(item, patch)}
                        onToggle={() => toggleItemChecked(item)}
                        onToggleStaple={() => toggleStaple(item)}
                        onDelete={() => deleteShoppingItem(item.id)}
                      />
                    ))}
                  </div>
                )}

                {/* Inklapbare Sectie: In het mandje (afgevinkt) */}
                {checkedItems.length > 0 && (
                  <div
                    className={`rounded-3xl p-4 border space-y-3 ${
                      isDark
                        ? 'bg-[#111916]/60 border-white/[0.06]'
                        : 'bg-white/80 border-black/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCheckedSection((v) => !v)}
                        className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-75"
                      >
                        {showCheckedSection ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                        <span>In het mandje ({checkedItems.length})</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={uncheckAllItems}
                          className="text-xs opacity-70 hover:opacity-100 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Terugzetten</span>
                        </button>
                        <button
                          type="button"
                          onClick={clearCheckedItems}
                          className="text-xs text-red-500 hover:underline font-semibold"
                        >
                          Opruimen
                        </button>
                      </div>
                    </div>

                    {showCheckedSection && (
                      <div className="space-y-1.5">
                        {checkedItems.map((item) => (
                          <div
                            key={item.id}
                            className={`px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 opacity-60 ${
                              isDark ? 'bg-[#090D0B]/70' : 'bg-[#F8F7F4]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleItemChecked(item)}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left"
                            >
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-white ${
                                  isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-sm line-through truncate">
                                {item.name}
                                {item.quantity ? ` (${item.quantity})` : ''}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteShoppingItem(item.id)}
                              className="p-1.5 opacity-60 hover:opacity-100 hover:text-red-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </main>

          {/* Zwevende "Ongedaan maken" (Undo) Toast bij afvinken */}
          {undoToast && (
            <div className="fixed bottom-24 inset-x-0 z-40 px-4 pointer-events-none flex justify-center">
              <div
                className={`pointer-events-auto px-4 py-2.5 rounded-2xl shadow-xl border flex items-center gap-3 text-xs font-semibold ${
                  isDark
                    ? 'bg-[#1D2F28] border-emerald-500/40 text-emerald-100'
                    : 'bg-[#16382B] border-[#16382B] text-white'
                }`}
              >
                <span>
                  <span className="font-bold">{undoToast.itemName}</span> in
                  mandje
                </span>
                <button
                  type="button"
                  onClick={handleUndoCheck}
                  className="px-2.5 py-1 rounded-xl bg-[#C96446] hover:bg-[#B85639] text-white font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Ongedaan maken</span>
                </button>
              </div>
            </div>
          )}

          {/* Slimme Dubbele-Item Detectie Prompt */}
          {duplicatePrompt && (
            <div className="fixed bottom-24 inset-x-0 z-40 px-4 pointer-events-none flex justify-center">
              <div
                className={`pointer-events-auto max-w-md w-full p-4 rounded-3xl shadow-2xl border space-y-2.5 ${
                  isDark
                    ? 'bg-[#111916] border-amber-500/60 text-[#F4F5F3]'
                    : 'bg-white border-[#C96446] text-[#141A17]'
                }`}
              >
                <p className="text-xs font-bold">
                  "{duplicatePrompt.existingItem.name}" staat al op deze lijst
                  {duplicatePrompt.existingItem.quantity
                    ? ` (${duplicatePrompt.existingItem.quantity})`
                    : ''}
                  .
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={confirmMergeDuplicate}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold text-white ${
                      isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                    }`}
                  >
                    Verhogen naar{' '}
                    {combineQuantities(
                      duplicatePrompt.existingItem.quantity,
                      duplicatePrompt.incomingQty
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={confirmAddDuplicateSeparately}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                      isDark
                        ? 'border-white/10 hover:bg-[#192420]'
                        : 'border-black/10 hover:bg-[#F8F7F4]'
                    }`}
                  >
                    Los toevoegen
                  </button>
                  <button
                    type="button"
                    onClick={() => setDuplicatePrompt(null)}
                    className="p-2 rounded-xl opacity-60 hover:opacity-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Liquid Glass Zwevend Onderdock (alleen in Boodschappen-tab) */}
          {activeMainTab === 'list' && (
            <div className="fixed bottom-0 inset-x-0 z-30 p-3 sm:p-4 pointer-events-none">
              <div className="max-w-3xl mx-auto pointer-events-auto space-y-2">
                {autocompleteSuggestions.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 px-1 no-scrollbar">
                    {autocompleteSuggestions.map((sug) => {
                      const meta = getAisleMeta(sug.aisle);
                      return (
                        <button
                          key={sug.name}
                          type="button"
                          onClick={async () => {
                            setNewItemName('');
                            setNewItemQty('');
                            setNewItemNote('');
                            setAisleManuallySet(false);
                            await addShoppingItem({
                              name: sug.name,
                              aisle: sug.aisle,
                              listId: activeShopList,
                            });
                          }}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-lg backdrop-blur-xl whitespace-nowrap flex items-center gap-1.5 transition active:scale-95 ${
                            isDark
                              ? 'bg-[#111916]/95 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/70'
                              : 'bg-white/95 border-black/[0.08] text-[#16382B] hover:bg-[#F8F7F4]'
                          }`}
                        >
                          <span>{meta.emoji}</span>
                          <span>{sug.name}</span>
                          <Plus className="w-3 h-3 opacity-60" />
                        </button>
                      );
                    })}
                  </div>
                )}

                <form
                  onSubmit={handleQuickAddSubmit}
                  className={`rounded-[1.75rem] p-2.5 sm:p-3 border shadow-2xl backdrop-blur-2xl transition-colors ${
                    isDark
                      ? 'bg-[#111916]/90 border-white/10 shadow-black/80'
                      : 'bg-white/90 border-black/[0.08] shadow-stone-900/15'
                  }`}
                >
                  {showExtraInputs && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2.5 px-1">
                      <input
                        type="text"
                        value={newItemQty}
                        onChange={(e) => setNewItemQty(e.target.value)}
                        placeholder="Aantal (bijv. 2 pakken)"
                        className={`px-3.5 py-2 rounded-xl text-xs border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                            : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                        }`}
                      />
                      <input
                        type="text"
                        value={newItemNote}
                        onChange={(e) => setNewItemNote(e.target.value)}
                        placeholder="Notitie (bijv. alleen bio)"
                        className={`px-3.5 py-2 rounded-xl text-xs border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                            : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                        }`}
                      />
                      <select
                        value={newItemAisle}
                        onChange={(e) => {
                          setNewItemAisle(e.target.value);
                          setAisleManuallySet(true);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                            : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                        }`}
                      >
                        {AISLES.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.emoji} {a.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowExtraInputs((v) => !v)}
                      className={`p-2.5 rounded-2xl border text-xs font-semibold shrink-0 transition ${
                        showExtraInputs
                          ? 'bg-[#C96446]/15 border-[#C96446] text-[#C96446]'
                          : isDark
                          ? 'bg-[#090D0B] border-white/10 opacity-75'
                          : 'bg-[#F8F7F4] border-black/10 opacity-75'
                      }`}
                      title="Aantal, notitie of gangpad instellen"
                    >
                      {getAisleMeta(newItemAisle).emoji}
                    </button>

                    <input
                      type="text"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      placeholder="Product toevoegen..."
                      className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl text-sm border outline-none transition ${
                        isDark
                          ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                          : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                      }`}
                    />

                    <button
                      type="submit"
                      disabled={!newItemName.trim()}
                      className={`p-3 rounded-2xl text-white font-semibold shrink-0 transition disabled:opacity-40 ${
                        isDark
                          ? 'bg-emerald-600 hover:bg-emerald-500'
                          : 'bg-[#16382B] hover:bg-[#1E4D3B]'
                      }`}
                      title="Toevoegen"
                    >
                      <Plus className="w-5 h-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openVoiceModal(true)}
                      className="px-3.5 py-3 rounded-2xl bg-[#C96446] hover:bg-[#B85639] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-md transition active:scale-95"
                      title="Spreek meerdere boodschappen in of plak vanuit Google Keep"
                    >
                      <Mic className="w-4 h-4" />
                      <span className="hidden sm:inline">Inspreken</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ================================================================
              MODAL: SPRAAKHERKENNING & GOOGLE KEEP IMPORT
              ================================================================ */}
          {showVoiceModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
              <div
                className={`w-full max-w-lg rounded-3xl p-6 border shadow-2xl max-h-[90vh] overflow-y-auto ${
                  isDark
                    ? 'bg-[#111916] border-white/10 text-[#F4F5F3]'
                    : 'bg-white border-black/[0.08] text-[#141A17]'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#C96446]" />
                    <h2
                      style={{ fontFamily: "'Fraunces', serif" }}
                      className="text-lg font-bold"
                    >
                      Inspreken of plakken
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      stopListening();
                      setShowVoiceModal(false);
                    }}
                    className="p-1.5 rounded-xl opacity-60 hover:opacity-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <button
                    type="button"
                    onClick={isListening ? stopListening : startListening}
                    className={`flex-1 py-3 px-4 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                      isListening
                        ? 'bg-red-600 text-white animate-pulse'
                        : 'bg-[#C96446] text-white hover:bg-[#B85639]'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-4 h-4" />
                        <span>Luisteren stoppen...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        <span>Start microfoon (Nederlands)</span>
                      </>
                    )}
                  </button>
                </div>

                {voiceError && (
                  <p className="text-xs text-amber-500 mb-3">{voiceError}</p>
                )}

                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
                  Gesproken tekst of geplakte lijst (bijv. uit Google Keep)
                </label>
                <textarea
                  rows={4}
                  value={voiceTranscript}
                  onChange={(e) => handleTranscriptManualChange(e.target.value)}
                  placeholder="Zeg of plak bijv.: 2 liter halfvolle melk, bananen, volkorenbrood en een potje pesto..."
                  className={`w-full p-3.5 rounded-2xl text-sm border outline-none mb-4 ${
                    isDark
                      ? 'bg-[#090D0B] border-white/10 focus:border-emerald-400'
                      : 'bg-[#F8F7F4] border-black/10 focus:border-[#16382B]'
                  }`}
                />

                {parsedCandidates.length > 0 && (
                  <div className="space-y-2 mb-5">
                    <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                      Herkende boodschappen ({parsedCandidates.length})
                    </p>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {parsedCandidates.map((cand) => (
                        <div
                          key={cand.tempId}
                          className={`p-2.5 rounded-2xl border flex items-center gap-2 ${
                            isDark
                              ? 'bg-[#090D0B] border-white/[0.08]'
                              : 'bg-[#F8F7F4] border-black/[0.07]'
                          }`}
                        >
                          <input
                            type="text"
                            value={cand.quantity}
                            onChange={(e) =>
                              updateCandidate(
                                cand.tempId,
                                'quantity',
                                e.target.value
                              )
                            }
                            placeholder="Aantal"
                            className="w-20 px-2 py-1 rounded-lg text-xs border border-stone-300/40 bg-transparent outline-none"
                          />
                          <input
                            type="text"
                            value={cand.name}
                            onChange={(e) =>
                              updateCandidate(
                                cand.tempId,
                                'name',
                                e.target.value
                              )
                            }
                            className="flex-1 min-w-0 px-2 py-1 rounded-lg text-xs font-semibold bg-transparent outline-none"
                          />
                          <select
                            value={cand.aisle}
                            onChange={(e) =>
                              updateCandidate(
                                cand.tempId,
                                'aisle',
                                e.target.value
                              )
                            }
                            className={`px-2 py-1 rounded-lg text-xs border outline-none ${
                              isDark
                                ? 'bg-[#111916] border-white/10'
                                : 'bg-white border-black/10'
                            }`}
                          >
                            {AISLES.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.emoji} {a.shortLabel}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => removeCandidate(cand.tempId)}
                            className="p-1 opacity-60 hover:text-red-500"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      stopListening();
                      setShowVoiceModal(false);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold opacity-75 hover:opacity-100"
                  >
                    Annuleren
                  </button>
                  <button
                    type="button"
                    disabled={parsedCandidates.length === 0}
                    onClick={confirmAddParsedCandidates}
                    className={`px-5 py-2.5 rounded-xl text-xs font-semibold text-white disabled:opacity-40 ${
                      isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                    }`}
                  >
                    Alles toevoegen ({parsedCandidates.length})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              MODAL: BEHEER, BACK-UP & SNELKOPPELING
              ================================================================ */}
          {showManageModal && (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
              <div
                className={`w-full max-w-lg rounded-3xl p-6 border shadow-2xl max-h-[90vh] overflow-y-auto ${
                  isDark
                    ? 'bg-[#111916] border-white/10 text-[#F4F5F3]'
                    : 'bg-white border-black/[0.08] text-[#141A17]'
                }`}
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#C96446]" />
                    <h2
                      style={{ fontFamily: "'Fraunces', serif" }}
                      className="text-lg font-bold"
                    >
                      Gezin & Back-up
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowManageModal(false)}
                    className="p-1.5 rounded-xl opacity-60 hover:opacity-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div
                  className={`p-4 rounded-2xl border mb-5 space-y-2.5 ${
                    isDark
                      ? 'bg-[#090D0B] border-white/10'
                      : 'bg-[#F8F7F4] border-black/[0.08]'
                  }`}
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-[#C96446]" />
                    <span>1-klik Back-upcode</span>
                  </h3>
                  <p className="text-xs opacity-75">
                    Kopieer hiermee jullie volledige huishouden (accounts,
                    wachtwoorden, gerechten, vaste boodschappen én huidige
                    lijst).
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyBackupCode}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#C96446] hover:bg-[#B85639] text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <Copy className="w-4 h-4" />
                    <span>1-klik Back-upcode kopiëren</span>
                  </button>
                  {backupCopiedMsg && (
                    <p className="text-xs text-emerald-500 font-semibold">
                      {backupCopiedMsg}
                    </p>
                  )}
                  {backupPreviewText && (
                    <textarea
                      readOnly
                      rows={2}
                      value={backupPreviewText}
                      onFocus={(e) => e.target.select()}
                      className={`w-full p-2 rounded-xl text-[11px] font-mono border outline-none ${
                        isDark
                          ? 'bg-[#111916] border-white/10'
                          : 'bg-white border-black/10'
                      }`}
                    />
                  )}
                </div>

                <div className="mb-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider opacity-70 mb-2 flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>
                      Gekoppelde gezinsleden ({householdMembersList.length})
                    </span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {householdMembersList.map((m) => (
                      <span
                        key={m.key}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10 text-emerald-200'
                            : 'bg-[#F8F7F4] border-black/[0.08] text-[#16382B]'
                        }`}
                      >
                        {m.name}
                        {m.key === session.memberKey ? ' (jij)' : ''}
                      </span>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={handleUpdateFamilyPassword}
                  className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3"
                >
                  <label className="block text-xs font-semibold opacity-80">
                    Nieuw gedeeld gezinswachtwoord instellen
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={newFamilyPassInput}
                      onChange={(e) => setNewFamilyPassInput(e.target.value)}
                      placeholder="Nieuw gezinswachtwoord"
                      className={`flex-1 px-3.5 py-2 rounded-xl text-xs border outline-none ${
                        isDark
                          ? 'bg-[#090D0B] border-white/10'
                          : 'bg-[#F8F7F4] border-black/10'
                      }`}
                    />
                    <button
                      type="submit"
                      className={`px-4 py-2 rounded-xl text-xs font-semibold text-white ${
                        isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                      }`}
                    >
                      Opslaan
                    </button>
                  </div>
                  {familyPassUpdatedMsg && (
                    <p className="text-xs text-emerald-500 font-semibold">
                      {familyPassUpdatedMsg}
                    </p>
                  )}
                </form>

                <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-[#C96446]" />
                    <span>Siri / Google Assistent snelkoppeling</span>
                  </h3>
                  <div className="flex items-center gap-2">
                    <code
                      className={`flex-1 px-3 py-2 rounded-xl text-[11px] truncate border ${
                        isDark
                          ? 'bg-[#090D0B] border-white/10 text-emerald-300'
                          : 'bg-[#F8F7F4] border-black/[0.08] text-stone-700'
                      }`}
                    >
                      {`${
                        typeof window !== 'undefined'
                          ? window.location.origin + window.location.pathname
                          : 'https://jullie-app.vercel.app/'
                      }?add=melk,brood`}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        const base =
                          typeof window !== 'undefined'
                            ? window.location.origin + window.location.pathname
                            : 'https://jullie-app.vercel.app/';
                        copyTextSafely(`${base}?add=`);
                        setShortcutCopied(true);
                        setTimeout(() => setShortcutCopied(false), 2500);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold text-white shrink-0 ${
                        isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                      }`}
                    >
                      {shortcutCopied ? 'Gekopieerd!' : 'Kopieer'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              MODAL: STAPSGEWIJZE KOOKMODUS (OOK VOOR OPGESLAGEN FAVORIETEN!)
              ================================================================ */}
          {cookingRecipe && (
            <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4">
              <div
                className={`w-full max-w-2xl rounded-3xl p-5 sm:p-6 border shadow-2xl max-h-[92vh] overflow-y-auto space-y-5 ${
                  isDark
                    ? 'bg-[#111916] border-white/10 text-[#F4F5F3]'
                    : 'bg-white border-black/[0.08] text-[#141A17]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#C96446]">
                        <ChefHat className="w-3.5 h-3.5" />
                        <span>Kookmodus · Scherm blijft wakker</span>
                      </span>
                      {cookingRecipe.prepTime && (
                        <span className="inline-flex items-center gap-1 text-[11px] opacity-70">
                          <Clock className="w-3 h-3" />
                          {cookingRecipe.prepTime}
                        </span>
                      )}
                    </div>
                    <h2
                      style={{ fontFamily: "'Fraunces', serif" }}
                      className="text-xl sm:text-2xl font-bold"
                    >
                      {cookingRecipe.title}
                    </h2>
                    {cookingRecipe.creator && (
                      <p className="text-xs font-medium text-[#C96446] mt-0.5">
                        {cookingRecipe.creator}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCookingRecipe(null)}
                    className="p-2 rounded-xl opacity-60 hover:opacity-100"
                    title="Kookmodus sluiten"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {cookingRecipe.pickyTip && (
                  <div
                    className={`p-3 rounded-2xl text-xs flex items-start gap-2.5 border ${
                      isDark
                        ? 'bg-[#090D0B] border-white/[0.08] text-stone-300'
                        : 'bg-[#F8F7F4] border-black/[0.06] text-stone-700'
                    }`}
                  >
                    <Lightbulb className="w-4 h-4 text-[#C96446] shrink-0 mt-0.5" />
                    <span>{cookingRecipe.pickyTip}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider opacity-75">
                      Ingrediënten (2 volw. + 2 kids)
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const target = cookingRecipe;
                        setCookingRecipe(null);
                        handleAddRecipeToShoppingList(target);
                      }}
                      className="text-xs font-semibold text-[#C96446] hover:underline flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Zet op boodschappenlijst</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(cookingRecipe.ingredients || []).map((ing, idx) => (
                      <span
                        key={idx}
                        className={`px-2.5 py-1 rounded-full text-xs border ${
                          isDark
                            ? 'bg-[#090D0B] border-white/[0.08] text-stone-200'
                            : 'bg-[#F8F7F4] border-black/[0.06] text-stone-800'
                        }`}
                      >
                        <strong>{ing.quantity ? `${ing.quantity} ` : ''}</strong>
                        {ing.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Bereidingsstappen weergave OF direct aanpassen/toevoegen */}
                {isEditingCookingSteps ? (
                  <form
                    onSubmit={handleSaveCookingStepsForSavedRecipe}
                    className="space-y-3"
                  >
                    <div>
                      <label className="block text-xs font-semibold mb-1 opacity-80">
                        Bereidingsstappen (elke regel wordt een afvinkbare stap)
                      </label>
                      <textarea
                        rows={5}
                        value={cookingStepsDraft}
                        onChange={(e) => setCookingStepsDraft(e.target.value)}
                        placeholder={
                          '1. Snijd de groenten fijn.\n2. Kook de pasta gaar.\n3. Meng alles en serveer.'
                        }
                        className={`w-full p-3 rounded-2xl text-sm border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10'
                            : 'bg-[#F8F7F4] border-black/10'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1 opacity-80">
                        Recept-link / bron URL (optioneel)
                      </label>
                      <input
                        type="text"
                        value={cookingUrlDraft}
                        onChange={(e) => setCookingUrlDraft(e.target.value)}
                        placeholder="https://..."
                        className={`w-full px-3.5 py-2 rounded-xl text-xs border outline-none ${
                          isDark
                            ? 'bg-[#090D0B] border-white/10'
                            : 'bg-[#F8F7F4] border-black/10'
                        }`}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingCookingSteps(false)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold opacity-75"
                      >
                        Annuleren
                      </button>
                      <button
                        type="submit"
                        className={`px-4 py-2 rounded-xl text-xs font-semibold text-white ${
                          isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                        }`}
                      >
                        Stappen opslaan
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                        <CheckSquare className="w-3.5 h-3.5 text-[#C96446]" />
                        <span>Bereidingswijze</span>
                      </h3>
                      <div className="flex items-center gap-3">
                        {cookingRecipe.steps &&
                          cookingRecipe.steps.length > 0 && (
                            <span className="text-xs opacity-60">
                              {
                                Object.values(completedCookingSteps).filter(
                                  Boolean
                                ).length
                              }
                              /{cookingRecipe.steps.length}
                            </span>
                          )}
                        {cookingRecipe.id && (
                          <button
                            type="button"
                            onClick={() => setIsEditingCookingSteps(true)}
                            className="text-xs font-semibold text-[#C96446] hover:underline flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>
                              {cookingRecipe.steps &&
                              cookingRecipe.steps.length > 0
                                ? 'Bewerken'
                                : 'Stappen toevoegen'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {cookingRecipe.steps && cookingRecipe.steps.length > 0 ? (
                      <div className="space-y-2">
                        {cookingRecipe.steps.map((stepText, idx) => {
                          const done = Boolean(completedCookingSteps[idx]);
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => toggleCookingStep(idx)}
                              className={`w-full text-left p-3.5 rounded-2xl border flex items-start gap-3 transition ${
                                done
                                  ? isDark
                                    ? 'bg-[#090D0B]/50 border-white/[0.05] opacity-55'
                                    : 'bg-[#F8F7F4]/70 border-black/[0.05] opacity-55'
                                  : isDark
                                  ? 'bg-[#090D0B] border-white/10 hover:border-emerald-500/40'
                                  : 'bg-[#F8F7F4] border-black/[0.08] hover:border-[#16382B]'
                              }`}
                            >
                              <span
                                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 transition ${
                                  done
                                    ? isDark
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-[#16382B] text-white'
                                    : 'bg-[#C96446] text-white'
                                }`}
                              >
                                {done ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  idx + 1
                                )}
                              </span>
                              <span
                                className={`text-sm leading-relaxed ${
                                  done ? 'line-through' : ''
                                }`}
                              >
                                {stepText}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className={`p-4 rounded-2xl border text-xs space-y-2 ${
                          isDark
                            ? 'bg-[#090D0B] border-white/[0.08]'
                            : 'bg-[#F8F7F4] border-black/[0.07]'
                        }`}
                      >
                        <p className="opacity-80">
                          Bij dit gerecht staan nog geen losse bereidingsstappen.
                        </p>
                        {cookingRecipe.id && (
                          <button
                            type="button"
                            onClick={() => setIsEditingCookingSteps(true)}
                            className="px-3 py-1.5 rounded-xl bg-[#C96446] text-white font-semibold inline-flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Voeg bereidingsstappen toe</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {cookingRecipe.sourceUrl && (
                  <div className="pt-1">
                    <a
                      href={cookingRecipe.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-semibold border transition ${
                        isDark
                          ? 'bg-[#090D0B] border-white/10 text-emerald-300 hover:bg-emerald-950/50'
                          : 'bg-[#EEF5F0] border-[#C9DEC9] text-[#16382B] hover:bg-[#E2EFE6]'
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open originele receptpagina</span>
                    </a>
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setCookingRecipe(null)}
                    className={`px-5 py-2.5 rounded-2xl text-xs font-semibold text-white ${
                      isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
                    }`}
                  >
                    Klaar met koken
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============================================================================
// SUBCOMPONENT: BOODSCHAPPEN-ITEM KAART (MET DRAG-AND-DROP & INLINE BEWERKEN)
// ============================================================================
function ShoppingItemRow({
  item,
  isDark,
  isDragging = false,
  isEditing = false,
  showAisleBadge = false,
  isStaple = false,
  onDragStart,
  onDragEnd,
  onTouchDragStart,
  onTouchDragMove,
  onTouchDragEnd,
  onStartEdit,
  onUpdateItem,
  onToggle,
  onToggleStaple,
  onDelete,
}) {
  const aisleMeta = getAisleMeta(item.aisle);
  const [editQty, setEditQty] = useState(item.quantity || '');
  const [editNote, setEditNote] = useState(item.note || '');
  const [editAisle, setEditAisle] = useState(item.aisle || 'overig');
  const [editListId, setEditListId] = useState(item.listId || 'supermarkt');

  useEffect(() => {
    setEditQty(item.quantity || '');
    setEditNote(item.note || '');
    setEditAisle(item.aisle || 'overig');
    setEditListId(item.listId || 'supermarkt');
  }, [item.quantity, item.note, item.aisle, item.listId, isEditing]);

  const handleStepQty = (delta) => {
    const nextQty = adjustQuantityString(item.quantity, delta);
    onUpdateItem({ quantity: nextQty });
  };

  const handleSaveInline = (e) => {
    e.preventDefault();
    onUpdateItem({
      quantity: editQty.trim(),
      note: editNote.trim(),
      aisle: editAisle,
      listId: editListId,
    });
    onStartEdit();
  };

  return (
    <div
      draggable
      onDragStart={() => onDragStart?.()}
      onDragEnd={() => onDragEnd?.()}
      className={`group rounded-2xl border backdrop-blur-sm transition-all duration-200 ${
        isDragging
          ? 'opacity-50 scale-[0.98] ring-2 ring-[#C96446]'
          : isDark
          ? 'bg-[#111916]/95 border-white/[0.07] hover:border-emerald-500/40 shadow-sm'
          : 'bg-white border-black/[0.06] hover:border-black/[0.14] shadow-[0_2px_8px_-2px_rgba(20,26,23,0.05)]'
      }`}
    >
      <div className="px-3.5 py-3 flex items-center justify-between gap-2.5">
        {/* Sleep-handvat (voor muis & telefoon touch-slepen) */}
        <div
          onTouchStart={() => onTouchDragStart?.()}
          onTouchMove={(e) => onTouchDragMove?.(e)}
          onTouchEnd={() => onTouchDragEnd?.()}
          className="cursor-grab active:cursor-grabbing p-1 -ml-1 text-stone-400 hover:text-[#C96446] touch-none shrink-0"
          title="Sleep naar een ander gangpad of andere winkel"
        >
          <GripVertical className="w-4 h-4" />
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-3 min-w-0 flex-1 text-left"
        >
          <span
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition group-hover:scale-105 ${
              isDark
                ? 'border-emerald-400/50 group-hover:border-emerald-300'
                : 'border-[#16382B]/40 group-hover:border-[#16382B]'
            }`}
          >
            <Check className="w-3.5 h-3.5 opacity-0 group-hover:opacity-40 transition" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-semibold leading-snug">
                {item.name}
              </span>

              {item.quantity && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    isDark
                      ? 'bg-[#2A1B16] text-[#F29A7E]'
                      : 'bg-[#F8EAE4] text-[#9B4227]'
                  }`}
                >
                  {item.quantity}
                </span>
              )}

              {showAisleBadge && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    isDark ? aisleMeta.badgeDark : aisleMeta.badgeLight
                  }`}
                >
                  {aisleMeta.emoji} {aisleMeta.shortLabel}
                </span>
              )}
            </div>

            {(item.note || item.addedBy) && (
              <p className="text-xs opacity-60 truncate mt-0.5">
                {item.note ? `${item.note} · ` : ''}
                {item.addedBy ? `Door ${item.addedBy}` : ''}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <div
            className={`hidden sm:flex items-center rounded-xl border ${
              isDark
                ? 'bg-[#090D0B] border-white/10'
                : 'bg-[#F8F7F4] border-black/[0.08]'
            }`}
          >
            <button
              type="button"
              onClick={() => handleStepQty(-1)}
              className="p-1.5 opacity-65 hover:opacity-100"
              title="Aantal verlagen"
            >
              <Minus className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleStepQty(1)}
              className="p-1.5 opacity-65 hover:opacity-100"
              title="Aantal verhogen"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={onStartEdit}
            className={`p-2 rounded-xl transition ${
              isEditing
                ? 'text-[#C96446] bg-[#C96446]/15'
                : 'opacity-45 hover:opacity-100'
            }`}
            title="Aantal, notitie, gangpad of winkel wijzigen"
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleStaple}
            className={`p-2 rounded-xl transition ${
              isStaple
                ? 'text-[#C96446]'
                : 'opacity-35 hover:opacity-85 hover:text-[#C96446]'
            }`}
            title={
              isStaple
                ? 'Verwijder uit vaste boodschappen'
                : 'Bewaar als vaste boodschap'
            }
          >
            <Star className={`w-4 h-4 ${isStaple ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="p-2 rounded-xl opacity-35 hover:opacity-100 hover:text-red-500 transition"
            title="Verwijderen"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Bewerkpaneel */}
      {isEditing && (
        <form
          onSubmit={handleSaveInline}
          className={`px-4 pb-3.5 pt-2.5 border-t space-y-2.5 ${
            isDark ? 'border-white/[0.07]' : 'border-black/[0.06]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold opacity-70">Snel:</span>
            <button
              type="button"
              onClick={() => handleStepQty(-1)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                isDark
                  ? 'bg-[#090D0B] border-white/10'
                  : 'bg-[#F8F7F4] border-black/10'
              }`}
            >
              -1
            </button>
            <button
              type="button"
              onClick={() => handleStepQty(1)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                isDark
                  ? 'bg-[#090D0B] border-white/10'
                  : 'bg-[#F8F7F4] border-black/10'
              }`}
            >
              +1
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <input
              type="text"
              value={editQty}
              onChange={(e) => setEditQty(e.target.value)}
              placeholder="Aantal (bijv. 3 pakken)"
              className={`px-3 py-2 rounded-xl text-xs border outline-none ${
                isDark
                  ? 'bg-[#090D0B] border-white/10'
                  : 'bg-[#F8F7F4] border-black/10'
              }`}
            />
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Notitie (bijv. alleen bio)"
              className={`px-3 py-2 rounded-xl text-xs border outline-none ${
                isDark
                  ? 'bg-[#090D0B] border-white/10'
                  : 'bg-[#F8F7F4] border-black/10'
              }`}
            />
            <select
              value={editAisle}
              onChange={(e) => setEditAisle(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs border outline-none ${
                isDark
                  ? 'bg-[#090D0B] border-white/10'
                  : 'bg-[#F8F7F4] border-black/10'
              }`}
            >
              {AISLES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.emoji} {a.label}
                </option>
              ))}
            </select>
            <select
              value={editListId}
              onChange={(e) => setEditListId(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs border outline-none ${
                isDark
                  ? 'bg-[#090D0B] border-white/10'
                  : 'bg-[#F8F7F4] border-black/10'
              }`}
            >
              {SHOP_LISTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.emoji} {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onStartEdit}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold opacity-70"
            >
              Sluiten
            </button>
            <button
              type="submit"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white ${
                isDark ? 'bg-emerald-600' : 'bg-[#16382B]'
              }`}
            >
              Opslaan
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ShoppingListApp />
    </ErrorBoundary>
  );
}
