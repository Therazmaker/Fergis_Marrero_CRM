import { Client, Appointment, PodologyRecord, MassageRecord, ServicePackage } from '@/types/database';

// El CRM opera con datos reales de Supabase.
// Tarifario oficial de Fergis Marrero (Astrología & Tarot).

export const INITIAL_CLIENTS: Client[] = [];

export const INITIAL_APPOINTMENTS: Appointment[] = [];

export const EMPTY_CLIENT: Client = {
  id: '',
  name: '',
  phone: '',
  email: '',
  birthdate: '',
  tags: [],
  totalVisits: 0,
  createdAt: '',
};

export const INITIAL_SOFIA_PODOLOGY_RECORD: PodologyRecord = {
  id: '',
  clientId: '',
  expNumber: '',
  diabetesMellitus: false,
  diabetesType: '',
  hypertension: false,
  peripheralCirculation: false,
  latexAllergy: false,
  iodineAllergy: false,
  currentMedications: [],
  consultationReason: '',
  findings: [],
  appliedTreatment: '',
  autoclaveCycleNumber: '',
  isSterilizationValidated: false,
  photos: [],
  evolutionHistory: [],
  informedConsent: {
    signed: false,
    signerName: '',
    signerIdDoc: '',
  },
  audit: {
    lastEditedBy: '',
    professionalLicense: '',
    lastEditedAt: '',
    cabin: '',
  },
};

export const INITIAL_CAMILA_MASSAGE_RECORD: MassageRecord = {
  id: '',
  clientId: '',
  massageType: 'relajante',
  preferredPressure: 'Media',
  tensionZones: [],
  contraindications: [],
  aromatherapyOil: '',
  sessionNotes: '',
  durationMinutes: 60,
  lastSessionDate: '',
};

export const INITIAL_SERVICES: ServicePackage[] = [
  // ─── TAROT ──────────────────────────────────────────────────────────────────
  {
    id: 'srv-tarot-completa',
    name: 'Sesión Completa Virtual (Tarot)',
    category: 'tarot',
    durationMinutes: 60,
    price: 120,
    description: 'Lectura completa de Tarot en modalidad virtual (1 hora).',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-tarot-1p',
    name: 'Tarot: 1 Pregunta',
    category: 'tarot',
    durationMinutes: 15,
    price: 15,
    description: 'Consulta puntual de Tarot por 1 pregunta.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-tarot-2p',
    name: 'Tarot: 2 Preguntas',
    category: 'tarot',
    durationMinutes: 20,
    price: 25,
    description: 'Consulta de Tarot por 2 preguntas.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-tarot-3p',
    name: 'Tarot: 3 Preguntas',
    category: 'tarot',
    durationMinutes: 25,
    price: 35,
    description: 'Consulta de Tarot por 3 preguntas.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-tarot-4p',
    name: 'Tarot: 4 Preguntas',
    category: 'tarot',
    durationMinutes: 30,
    price: 50,
    description: 'Consulta de Tarot por 4 preguntas.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-tarot-5p',
    name: 'Tarot: 5 Preguntas',
    category: 'tarot',
    durationMinutes: 35,
    price: 60,
    description: 'Consulta de Tarot por 5 preguntas.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-tarot-10p',
    name: 'Tarot: 10 Preguntas (o Plan Mensual)',
    category: 'tarot',
    durationMinutes: 60,
    price: 100,
    description: 'Paquete de 10 preguntas de Tarot (en una sesión o distribuidas durante el mes).',
    sessionsIncluded: 10,
  },

  // ─── ASTROLOGÍA ─────────────────────────────────────────────────────────────
  {
    id: 'srv-astro-carta-natal',
    name: 'Carta Natal',
    category: 'astrologia',
    durationMinutes: 60,
    price: 250,
    description: 'Lectura e interpretación completa de tu Carta Natal.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-astro-carta-infantil',
    name: 'Carta Natal Infantil',
    category: 'astrologia',
    durationMinutes: 60,
    price: 250,
    description: 'Lectura de Carta Natal orientada al acompañamiento y potencial infantil.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-astro-revolucion-solar',
    name: 'Revolución Solar',
    category: 'astrologia',
    durationMinutes: 60,
    price: 250,
    description: 'Análisis astrológico de tu nuevo año solar, ciclos y energías clave.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-astro-transitos',
    name: 'Tránsitos Astrológicos',
    category: 'astrologia',
    durationMinutes: 60,
    price: 250,
    description: 'Lectura de los tránsitos planetarios actuales y próximos sobre tu carta.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-astro-sinastria',
    name: 'Sinastría',
    category: 'astrologia',
    durationMinutes: 75,
    price: 300,
    description: 'Comparación de dos cartas natales para comprender dinámicas y afinidades del vínculo.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-astro-carta-compuesta',
    name: 'Carta Compuesta',
    category: 'astrologia',
    durationMinutes: 75,
    price: 300,
    description: 'Análisis de la carta compuesta como entidad propia de la relación.',
    sessionsIncluded: 1,
  },
  {
    id: 'srv-astro-big-three',
    name: 'Sesión Big Three (Sol, Ascendente y Luna)',
    category: 'astrologia',
    durationMinutes: 45,
    price: 120,
    description: 'Sesión enfocada en tu tríada principal: Sol, Ascendente y Luna.',
    sessionsIncluded: 1,
  },
];
