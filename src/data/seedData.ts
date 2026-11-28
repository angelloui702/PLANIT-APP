import { HabitItem, PlanitVaultData, PrimaryGoal, RoutinePeriod, TaskItem, UserProfile } from '../types/planit';

export const VAULT_STORAGE_KEY = 'planit_local_vault_v1';

export const AVATAR_OPTIONS = ['S', '🌱', '🦊', '⚡', '🌸', '🎯', '✨'];

export const GOAL_META: Record<
  PrimaryGoal,
  {
    title: string;
    subtitle: string;
    badge: string;
    focusSuggestion: string;
  }
> = {
  studies: {
    title: 'Estudios y Exámenes',
    subtitle: 'Gestión de materias y tareas académicas',
    badge: 'Enfoque Académico',
    focusSuggestion: 'Bloque Pomodoro 25/5 ideal para repaso activo',
  },
  work: {
    title: 'Proyectos de Trabajo',
    subtitle: 'Metas diarias y foco profesional',
    badge: 'Foco Profesional',
    focusSuggestion: 'Sprint de trabajo profundo sin notificaciones',
  },
  wellness: {
    title: 'Bienestar y Hábitos',
    subtitle: 'Equilibrio de vida y rutinas conscientes',
    badge: 'Balance Diario',
    focusSuggestion: 'Pausa consciente y respiración guiada de 15 min',
  },
};

export const ROUTINE_META: Record<
  RoutinePeriod,
  {
    label: string;
    time: string;
    greeting: string;
  }
> = {
  morning: {
    label: 'Mañanas',
    time: '8:00 AM',
    greeting: 'Rutina matutina · 8:00 AM',
  },
  afternoon: {
    label: 'Tardes',
    time: '6:00 PM',
    greeting: 'Rutina vespertina · 6:00 PM',
  },
  night: {
    label: 'Noches',
    time: '9:00 PM',
    greeting: 'Cierre nocturno · 9:00 PM',
  },
};

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekStrip(anchorDate = new Date()): Array<{
  dateKey: string;
  dayShort: string;
  dayNum: string;
  fullLabel: string;
  isToday: boolean;
}> {
  const todayKey = formatDateKey(anchorDate);
  const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];

  const result = [];
  for (let offset = -2; offset <= 4; offset++) {
    const d = new Date(anchorDate);
    d.setDate(anchorDate.getDate() + offset);
    const key = formatDateKey(d);
    result.push({
      dateKey: key,
      dayShort: days[d.getDay()],
      dayNum: String(d.getDate()),
      fullLabel: `${days[d.getDay()]} ${d.getDate()} de ${months[d.getMonth()]}`,
      isToday: key === todayKey,
    });
  }
  return result;
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function createStarterTasks(goal: PrimaryGoal, preferredPeriod: RoutinePeriod): TaskItem[] {
  const today = formatDateKey(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = formatDateKey(tomorrowDate);

  if (goal === 'studies') {
    return [
      {
        id: generateUuid(),
        title: 'Resumir tema clave y crear 10 tarjetas de repaso',
        period: preferredPeriod,
        priority: 'alta',
        completed: true,
        dateKey: today,
        durationMin: 35,
        category: 'Estudio Activo',
      },
      {
        id: generateUuid(),
        title: 'Resolver guía de ejercicios prácticos (bloque 2)',
        period: 'afternoon',
        priority: 'alta',
        completed: false,
        dateKey: today,
        durationMin: 45,
        category: 'Práctica',
      },
      {
        id: generateUuid(),
        title: 'Ordenar apuntes y preparar mochila para mañana',
        period: 'night',
        priority: 'suave',
        completed: false,
        dateKey: today,
        durationMin: 15,
        category: 'Organización',
      },
      {
        id: generateUuid(),
        title: 'Simulacro cronometrado de lectura y síntesis',
        period: 'morning',
        priority: 'media',
        completed: false,
        dateKey: tomorrow,
        durationMin: 40,
        category: 'Examen',
      },
    ];
  }

  if (goal === 'work') {
    return [
      {
        id: generateUuid(),
        title: 'Definir las 3 prioridades de impacto del día',
        period: preferredPeriod,
        priority: 'alta',
        completed: true,
        dateKey: today,
        durationMin: 15,
        category: 'Estrategia',
      },
      {
        id: generateUuid(),
        title: 'Bloque de foco profundo en entregable principal',
        period: 'morning',
        priority: 'alta',
        completed: false,
        dateKey: today,
        durationMin: 50,
        category: 'Proyecto',
      },
      {
        id: generateUuid(),
        title: 'Responder mensajes pendientes y cerrar bandeja',
        period: 'afternoon',
        priority: 'media',
        completed: false,
        dateKey: today,
        durationMin: 25,
        category: 'Comunicación',
      },
      {
        id: generateUuid(),
        title: 'Revisar avances semanales y actualizar tablero',
        period: 'morning',
        priority: 'media',
        completed: false,
        dateKey: tomorrow,
        durationMin: 30,
        category: 'Seguimiento',
      },
    ];
  }

  return [
    {
      id: generateUuid(),
      title: 'Caminata consciente de 20 minutos sin pantallas',
      period: preferredPeriod,
      priority: 'alta',
      completed: true,
      dateKey: today,
      durationMin: 20,
      category: 'Movimiento',
    },
    {
      id: generateUuid(),
      title: 'Preparar comida nutritiva e hidratación constante',
      period: 'afternoon',
      priority: 'media',
      completed: false,
      dateKey: today,
      durationMin: 30,
      category: 'Nutrición',
    },
    {
      id: generateUuid(),
      title: 'Desconexión digital y lectura tranquila antes de dormir',
      period: 'night',
      priority: 'suave',
      completed: false,
      dateKey: today,
      durationMin: 25,
      category: 'Descanso',
    },
    {
      id: generateUuid(),
      title: 'Escribir 3 notas de gratitud y claridad mental',
      period: 'morning',
      priority: 'suave',
      completed: false,
      dateKey: tomorrow,
      durationMin: 10,
      category: 'Mindfulness',
    },
  ];
}

export function createStarterHabits(goal: PrimaryGoal): HabitItem[] {
  const today = formatDateKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = formatDateKey(yesterday);

  if (goal === 'studies') {
    return [
      {
        id: generateUuid(),
        title: '25 min de estudio sin celular',
        subtitle: 'Foco profundo en escritorio despejado',
        streak: 4,
        completedDates: [yesterdayKey, today],
        targetDaysPerWeek: 6,
      },
      {
        id: generateUuid(),
        title: 'Repaso nocturno de 10 minutos',
        subtitle: 'Consolidar memoria antes de descansar',
        streak: 2,
        completedDates: [yesterdayKey],
        targetDaysPerWeek: 5,
      },
      {
        id: generateUuid(),
        title: 'Hidratación en cada descanso',
        subtitle: '2 litros distribuidos en el día',
        streak: 5,
        completedDates: [yesterdayKey, today],
        targetDaysPerWeek: 7,
      },
    ];
  }

  if (goal === 'work') {
    return [
      {
        id: generateUuid(),
        title: 'Primera hora sin correo ni chat',
        subtitle: 'Proteger energía creativa al iniciar',
        streak: 3,
        completedDates: [yesterdayKey, today],
        targetDaysPerWeek: 5,
      },
      {
        id: generateUuid(),
        title: 'Pausa activa de estiramiento',
        subtitle: '5 minutos cada 90 minutos sentado',
        streak: 2,
        completedDates: [yesterdayKey],
        targetDaysPerWeek: 5,
      },
      {
        id: generateUuid(),
        title: 'Cierre de jornada planificado',
        subtitle: 'Dejar lista la prioridad de mañana',
        streak: 6,
        completedDates: [yesterdayKey, today],
        targetDaysPerWeek: 5,
      },
    ];
  }

  return [
    {
      id: generateUuid(),
      title: 'Respiración consciente al despertar',
      subtitle: '5 minutos de calma antes de mirar el teléfono',
      streak: 6,
      completedDates: [yesterdayKey, today],
      targetDaysPerWeek: 7,
    },
    {
      id: generateUuid(),
      title: 'Hidratación y luz natural',
      subtitle: 'Vaso de agua y 10 min de sol matutino',
      streak: 4,
      completedDates: [yesterdayKey],
      targetDaysPerWeek: 7,
    },
    {
      id: generateUuid(),
      title: 'Apagar pantallas 30 min antes de dormir',
      subtitle: 'Descanso profundo y reparador',
      streak: 3,
      completedDates: [yesterdayKey],
      targetDaysPerWeek: 6,
    },
  ];
}

export function createVaultFromProfile(profile: UserProfile): PlanitVaultData {
  return {
    profile,
    tasks: createStarterTasks(profile.goal, profile.routine),
    habits: createStarterHabits(profile.goal),
    focusMinutesTotal: 50,
    focusSessionsCompleted: 2,
  };
}

export function loadVaultFromStorage(): PlanitVaultData | null {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlanitVaultData;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.tasks)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveVaultToStorage(vault: PlanitVaultData): void {
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearVaultStorage(): void {
  try {
    localStorage.removeItem(VAULT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function createSampleBackupVault(): PlanitVaultData {
  const sampleProfile: UserProfile = {
    name: 'Sofía',
    alias: 'sofia.enfoque@planit.local',
    avatar: '🌱',
    pin: '2025',
    biometricEnabled: true,
    goal: 'studies',
    routine: 'morning',
    isGuest: false,
    createdAt: new Date().toISOString(),
  };
  return createVaultFromProfile(sampleProfile);
}
