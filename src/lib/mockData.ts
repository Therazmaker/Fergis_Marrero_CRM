import { Client, Appointment, PodologyRecord, MassageRecord, ServicePackage } from '@/types/database';

// El CRM opera con datos reales de Supabase.
// Catálogo base de referencia para Astrología & Tarot (editable desde /servicios).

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
  {
    id: 'srv-1',
    name: 'Lectura de Carta Natal',
    category: 'astrologia',
    durationMinutes: 60,
    price: 150,
    description: 'Análisis completo de carta natal: sol, luna, ascendente, casas astrológicas y aspectos principales.',
  },
  {
    id: 'srv-2',
    name: 'Revolución Solar',
    category: 'astrologia',
    durationMinutes: 60,
    price: 150,
    description: 'Lectura de energías, aprendizajes y tránsitos clave para tu nuevo año solar.',
  },
  {
    id: 'srv-3',
    name: 'Lectura de Tarot Evolutivo',
    category: 'tarot',
    durationMinutes: 45,
    price: 100,
    description: 'Sesión de tarot terapéutico y evolutivo para claridad emocional, decisiones y guía práctica.',
  },
  {
    id: 'srv-4',
    name: 'Sinastría de Pareja',
    category: 'astrologia',
    durationMinutes: 75,
    price: 200,
    description: 'Comparación de cartas natales para comprender dinámicas, afinidades y aprendizajes del vínculo.',
  },
];
