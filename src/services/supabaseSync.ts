import { supabase } from '../lib/supabase';
import { createStarterHabits, createStarterTasks } from '../data/seedData';
import { HabitItem, PlanitVaultData, PrimaryGoal, RoutinePeriod, TaskItem, UserProfile } from '../types/planit';

export interface SupabaseSyncResult {
  ok: boolean;
  schemaMissing?: boolean;
  errorMessage?: string;
}

function isSchemaMissingError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    (err.message?.includes('Could not find the table') ?? false) ||
    (err.message?.includes('does not exist') ?? false)
  );
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function ensureUuid(id: string): string {
  if (UUID_REGEX.test(id)) return id;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return '00000000-0000-4000-8000-000000000000';
}

export async function signUpPlanitAccount(
  email: string,
  password: string,
  profile: UserProfile
): Promise<{ userId: string | null; needsEmailConfirmation: boolean; error?: string }> {
  if (!supabase) {
    return {
      userId: null,
      needsEmailConfirmation: false,
      error: 'Supabase no está configurado en las variables de entorno.',
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        name: profile.name,
        avatar: profile.avatar,
      },
    },
  });

  if (error) {
    return { userId: null, needsEmailConfirmation: false, error: error.message };
  }

  return {
    userId: data.user?.id ?? null,
    needsEmailConfirmation: Boolean(data.user && !data.session),
  };
}

export async function signInPlanitAccount(
  email: string,
  password: string
): Promise<{ userId: string | null; error?: string }> {
  if (!supabase) {
    return {
      userId: null,
      error: 'Supabase no está configurado en las variables de entorno.',
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return { userId: null, error: error.message };
  }

  return { userId: data.user?.id ?? null };
}

export async function signOutPlanitAccount(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchVaultFromSupabase(
  userId: string,
  fallbackPin = '2025'
): Promise<{ vault: PlanitVaultData | null; schemaMissing?: boolean; error?: string }> {
  if (!supabase) {
    return { vault: null, error: 'Cliente Supabase no disponible.' };
  }

  const [profileRes, tasksRes, habitsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('habits').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
  ]);

  const anyErr = profileRes.error || tasksRes.error || habitsRes.error;
  if (anyErr) {
    if (isSchemaMissingError(anyErr)) {
      return {
        vault: null,
        schemaMissing: true,
        error: 'Las tablas de PLANIT aún no han sido creadas en tu base de datos Supabase.',
      };
    }
    return { vault: null, error: anyErr.message };
  }

  if (!profileRes.data) {
    return { vault: null };
  }

  const p = profileRes.data;
  const goal = (p.goal as PrimaryGoal) || 'studies';
  const routine = (p.routine as RoutinePeriod) || 'morning';

  const profile: UserProfile = {
    name: p.name || 'Viajero/a',
    alias: p.alias || '',
    avatar: p.avatar || '🌱',
    pin: fallbackPin,
    biometricEnabled: Boolean(p.biometric_enabled),
    goal,
    routine,
    isGuest: false,
    createdAt: p.updated_at || new Date().toISOString(),
  };

  const tasks: TaskItem[] =
    (tasksRes.data || []).map((row) => ({
      id: row.id,
      title: row.title,
      period: row.period as RoutinePeriod,
      priority: row.priority as 'alta' | 'media' | 'suave',
      completed: Boolean(row.completed),
      dateKey: row.date_key,
      durationMin: Number(row.duration_min) || 25,
      category: row.category || 'General',
    })) || createStarterTasks(goal, routine);

  const habits: HabitItem[] =
    (habitsRes.data || []).map((row) => ({
      id: row.id,
      title: row.title,
      subtitle: row.subtitle || '',
      streak: Number(row.streak) || 0,
      completedDates: Array.isArray(row.completed_dates) ? row.completed_dates : [],
      targetDaysPerWeek: Number(row.target_days_per_week) || 5,
    })) || createStarterHabits(goal);

  return {
    vault: {
      profile,
      tasks,
      habits,
      focusMinutesTotal: Number(p.focus_minutes_total) || 0,
      focusSessionsCompleted: Number(p.focus_sessions_completed) || 0,
    },
  };
}

export async function pushVaultToSupabase(
  userId: string,
  vault: PlanitVaultData
): Promise<SupabaseSyncResult> {
  if (!supabase) {
    return { ok: false, errorMessage: 'Supabase no configurado.' };
  }

  const { error: profileError } = await supabase.from('profiles').upsert({
    id: userId,
    name: vault.profile.name,
    alias: vault.profile.alias,
    avatar: vault.profile.avatar,
    biometric_enabled: vault.profile.biometricEnabled,
    goal: vault.profile.goal,
    routine: vault.profile.routine,
    focus_minutes_total: vault.focusMinutesTotal,
    focus_sessions_completed: vault.focusSessionsCompleted,
    updated_at: new Date().toISOString(),
  });

  if (profileError) {
    if (isSchemaMissingError(profileError)) {
      return {
        ok: false,
        schemaMissing: true,
        errorMessage: 'Falta ejecutar supabase/schema.sql en tu proyecto Supabase.',
      };
    }
    return { ok: false, errorMessage: profileError.message };
  }

  if (vault.tasks.length > 0) {
    const taskRows = vault.tasks.map((t) => ({
      id: ensureUuid(t.id),
      user_id: userId,
      title: t.title,
      period: t.period,
      priority: t.priority,
      completed: t.completed,
      date_key: t.dateKey,
      duration_min: t.durationMin,
      category: t.category,
    }));
    const { error: tasksError } = await supabase.from('tasks').upsert(taskRows);
    if (tasksError) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(tasksError),
        errorMessage: tasksError.message,
      };
    }
  }

  if (vault.habits.length > 0) {
    const habitRows = vault.habits.map((h) => ({
      id: ensureUuid(h.id),
      user_id: userId,
      title: h.title,
      subtitle: h.subtitle,
      streak: h.streak,
      completed_dates: h.completedDates,
      target_days_per_week: h.targetDaysPerWeek,
    }));
    const { error: habitsError } = await supabase.from('habits').upsert(habitRows);
    if (habitsError) {
      return {
        ok: false,
        schemaMissing: isSchemaMissingError(habitsError),
        errorMessage: habitsError.message,
      };
    }
  }

  return { ok: true };
}

export async function syncTaskUpsert(userId: string, task: TaskItem): Promise<SupabaseSyncResult> {
  if (!supabase) return { ok: false };
  const { error } = await supabase.from('tasks').upsert({
    id: ensureUuid(task.id),
    user_id: userId,
    title: task.title,
    period: task.period,
    priority: task.priority,
    completed: task.completed,
    date_key: task.dateKey,
    duration_min: task.durationMin,
    category: task.category,
  });
  if (error) {
    return { ok: false, schemaMissing: isSchemaMissingError(error), errorMessage: error.message };
  }
  return { ok: true };
}

export async function syncTaskDelete(userId: string, taskId: string): Promise<SupabaseSyncResult> {
  if (!supabase) return { ok: false };
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', ensureUuid(taskId))
    .eq('user_id', userId);
  if (error) {
    return { ok: false, schemaMissing: isSchemaMissingError(error), errorMessage: error.message };
  }
  return { ok: true };
}

export async function syncHabitUpsert(userId: string, habit: HabitItem): Promise<SupabaseSyncResult> {
  if (!supabase) return { ok: false };
  const { error } = await supabase.from('habits').upsert({
    id: ensureUuid(habit.id),
    user_id: userId,
    title: habit.title,
    subtitle: habit.subtitle,
    streak: habit.streak,
    completed_dates: habit.completedDates,
    target_days_per_week: habit.targetDaysPerWeek,
  });
  if (error) {
    return { ok: false, schemaMissing: isSchemaMissingError(error), errorMessage: error.message };
  }
  return { ok: true };
}

export async function syncFocusStats(
  userId: string,
  focusMinutesTotal: number,
  focusSessionsCompleted: number
): Promise<SupabaseSyncResult> {
  if (!supabase) return { ok: false };
  const { error } = await supabase
    .from('profiles')
    .update({
      focus_minutes_total: focusMinutesTotal,
      focus_sessions_completed: focusSessionsCompleted,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error) {
    return { ok: false, schemaMissing: isSchemaMissingError(error), errorMessage: error.message };
  }
  return { ok: true };
}
