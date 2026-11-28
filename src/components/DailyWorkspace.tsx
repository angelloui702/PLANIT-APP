import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  Check,
  Clock,
  Cloud,
  CloudOff,
  Download,
  Flame,
  Flower2,
  Lock,
  LogOut,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  formatDateKey,
  generateUuid,
  getWeekStrip,
  GOAL_META,
  ROUTINE_META,
} from '../data/seedData';
import { isSupabaseConfigured } from '../lib/supabase';
import { HabitItem, PlanitVaultData, RoutinePeriod, TaskItem, WorkspaceTab } from '../types/planit';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'schema_missing' | 'error' | 'offline';

interface DailyWorkspaceProps {
  vault: PlanitVaultData;
  supabaseEmail: string | null;
  syncStatus: SyncStatus;
  syncMessage: string | null;
  onUpdateVault: (next: PlanitVaultData) => void;
  onSyncNow: () => void;
  onOpenCloudAuth: () => void;
  onSignOutCloud: () => void;
  onLockVault: () => void;
  onReplayTransition: () => void;
  onEditProfile: () => void;
  onResetVault: () => void;
}

export const DailyWorkspace: React.FC<DailyWorkspaceProps> = ({
  vault,
  supabaseEmail,
  syncStatus,
  syncMessage,
  onUpdateVault,
  onSyncNow,
  onOpenCloudAuth,
  onSignOutCloud,
  onLockVault,
  onReplayTransition,
  onEditProfile,
  onResetVault,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('agenda');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => formatDateKey(new Date()));
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPeriod, setNewTaskPeriod] = useState<RoutinePeriod>(vault.profile.routine);
  const [newTaskPriority, setNewTaskPriority] = useState<'alta' | 'media' | 'suave'>('media');

  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitSubtitle, setNewHabitSubtitle] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Focus timer state
  const [presetMinutes, setPresetMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const weekStrip = useMemo(() => getWeekStrip(new Date()), []);
  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const goalInfo = GOAL_META[vault.profile.goal];
  const routineInfo = ROUTINE_META[vault.profile.routine];

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          onUpdateVault({
            ...vault,
            focusMinutesTotal: vault.focusMinutesTotal + presetMinutes,
            focusSessionsCompleted: vault.focusSessionsCompleted + 1,
          });
          return presetMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, presetMinutes, vault, onUpdateVault]);

  const tasksForDay = useMemo(
    () => vault.tasks.filter((t) => t.dateKey === selectedDateKey),
    [vault.tasks, selectedDateKey]
  );

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'pending') return tasksForDay.filter((t) => !t.completed);
    if (taskFilter === 'completed') return tasksForDay.filter((t) => t.completed);
    return tasksForDay;
  }, [tasksForDay, taskFilter]);

  const completedCount = tasksForDay.filter((t) => t.completed).length;
  const totalDayCount = tasksForDay.length;
  const completionPct = totalDayCount > 0 ? Math.round((completedCount / totalDayCount) * 100) : 0;

  const habitsCompletedToday = vault.habits.filter((h) => h.completedDates.includes(todayKey)).length;

  const handleToggleTask = (taskId: string) => {
    onUpdateVault({
      ...vault,
      tasks: vault.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    });
  };

  const handleDeleteTask = (taskId: string) => {
    onUpdateVault({
      ...vault,
      tasks: vault.tasks.filter((t) => t.id !== taskId),
    });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;

    const item: TaskItem = {
      id: generateUuid(),
      title: trimmed,
      period: newTaskPeriod,
      priority: newTaskPriority,
      completed: false,
      dateKey: selectedDateKey,
      durationMin: newTaskPriority === 'alta' ? 40 : newTaskPriority === 'media' ? 25 : 15,
      category: goalInfo.badge,
    };

    onUpdateVault({
      ...vault,
      tasks: [item, ...vault.tasks],
    });
    setNewTaskTitle('');
  };

  const handleToggleHabit = (habitId: string) => {
    onUpdateVault({
      ...vault,
      habits: vault.habits.map((h) => {
        if (h.id !== habitId) return h;
        const already = h.completedDates.includes(todayKey);
        return {
          ...h,
          streak: already ? Math.max(0, h.streak - 1) : h.streak + 1,
          completedDates: already
            ? h.completedDates.filter((d) => d !== todayKey)
            : [...h.completedDates, todayKey],
        };
      }),
    });
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newHabitTitle.trim();
    if (!title) return;
    const newHabit: HabitItem = {
      id: generateUuid(),
      title,
      subtitle: newHabitSubtitle.trim() || 'Práctica diaria consciente',
      streak: 0,
      completedDates: [],
      targetDaysPerWeek: 5,
    };
    onUpdateVault({
      ...vault,
      habits: [...vault.habits, newHabit],
    });
    setNewHabitTitle('');
    setNewHabitSubtitle('');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(vault, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planit_backup_${formatDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectPreset = (mins: number) => {
    setTimerRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const formattedTime = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;

  const timerProgress =
    presetMinutes > 0 ? ((presetMinutes * 60 - secondsLeft) / (presetMinutes * 60)) * 100 : 0;

  const periodLabel = (p: RoutinePeriod) =>
    p === 'morning' ? 'Mañana' : p === 'afternoon' ? 'Tarde' : 'Noche';

  const periodIcon = (p: RoutinePeriod) =>
    p === 'morning' ? (
      <Sun className="w-3.5 h-3.5 text-[#4d3abf]" aria-hidden="true" />
    ) : p === 'afternoon' ? (
      <Sunset className="w-3.5 h-3.5 text-[#4d3abf]" aria-hidden="true" />
    ) : (
      <Moon className="w-3.5 h-3.5 text-[#4d3abf]" aria-hidden="true" />
    );

  const selectedDayInfo = weekStrip.find((d) => d.dateKey === selectedDateKey);

  return (
    <div className="min-h-screen bg-[#fcf8ff] text-[#191932] flex flex-col pb-24 md:pb-10">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#fcf8ff]/90 backdrop-blur-md border-b border-[#e2dfff]/80">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('agenda')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-xl bg-[#6655d9] flex items-center justify-center text-white shadow-sm">
              <CalendarClock className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#191932]">
              PLANIT
            </span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5e5c72]"
          >
            {[
              { id: 'agenda' as WorkspaceTab, label: 'Agenda' },
              { id: 'focus' as WorkspaceTab, label: 'Enfoque' },
              { id: 'habits' as WorkspaceTab, label: 'Hábitos' },
              { id: 'profile' as WorkspaceTab, label: 'Perfil' },
            ].map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-[#4d3abf] border-[#6655d9] font-semibold'
                      : 'border-transparent hover:text-[#191932]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLockVault}
              className="min-h-[40px] px-4 py-2 rounded-full bg-[#2e2e48] text-[#f2efff] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#191932] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#6ffbbe]" aria-hidden="true" />
              <span>Bloquear PIN</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-5 sm:px-8 pt-6 sm:pt-8 flex-1">
        {/* Welcome Banner & Context */}
        <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#e1ddf6] flex items-center justify-center text-xl font-bold text-[#4d3abf] shadow-inner shrink-0">
              <span>{vault.profile.avatar}</span>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#191932] tracking-tight">
                Hola, {vault.profile.name}
              </h1>
              <p className="text-xs sm:text-sm text-[#474554] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>{goalInfo.title}</span>
                <span aria-hidden="true">·</span>
                <span>{routineInfo.greeting}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={onReplayTransition}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#efecff] text-[#422cb4] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#e4dfff] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Repetir transición</span>
            </button>
          </div>
        </section>

        {/* Summary Metric Row (60-30-10 discipline with tabular numerals) */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
          {/* Progress Ring Card */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfff]/70 shadow-sm flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#5e5c72]">Progreso del día</span>
              <div className="text-2xl font-extrabold text-[#191932] tabular-nums mt-1">
                {completedCount}/{totalDayCount}{' '}
                <span className="text-sm font-medium text-[#474554]">tareas</span>
              </div>
              <span className="text-xs text-[#005e3f] font-semibold mt-1 inline-block">
                {completionPct}% completado
              </span>
            </div>

            <div className="relative w-14 h-14 shrink-0">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="#efecff"
                  strokeWidth="6"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="#007953"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 22}
                  strokeDashoffset={2 * Math.PI * 22 * (1 - completionPct / 100)}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold tabular-nums text-[#191932]">
                {completionPct}%
              </span>
            </div>
          </div>

          {/* Focus Sessions Card */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfff]/70 shadow-sm flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#5e5c72]">Tiempo de enfoque</span>
              <div className="text-2xl font-extrabold text-[#191932] tabular-nums mt-1">
                {vault.focusMinutesTotal}{' '}
                <span className="text-sm font-medium text-[#474554]">min</span>
              </div>
              <span className="text-xs text-[#4d3abf] font-semibold mt-1 inline-block tabular-nums">
                {vault.focusSessionsCompleted} sesiones Zen
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#efecff] text-[#6655d9] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>

          {/* Habits Card */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfff]/70 shadow-sm flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-[#5e5c72]">Hábitos de hoy</span>
              <div className="text-2xl font-extrabold text-[#191932] tabular-nums mt-1">
                {habitsCompletedToday}/{vault.habits.length}{' '}
                <span className="text-sm font-medium text-[#474554]">activos</span>
              </div>
              <span className="text-xs text-[#474554] mt-1 inline-block">
                Constancia consciente
              </span>
            </div>
            <div className="w-11 h-11 rounded-xl bg-[#6ffbbe]/40 text-[#005e3f] flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>
        </section>

        {/* TAB 1: AGENDA */}
        {activeTab === 'agenda' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 flex flex-col gap-5">
              {/* Horizontal Date Scroller */}
              <div className="bg-white rounded-2xl p-3 sm:p-4 border border-[#e2dfff]/70 shadow-sm">
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#191932]">
                    <Calendar className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                    <span>{selectedDayInfo?.fullLabel || 'Agenda diaria'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDateKey(todayKey)}
                    className="text-xs font-semibold text-[#4d3abf] hover:underline cursor-pointer"
                  >
                    Ir a hoy
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {weekStrip.map((day) => {
                    const active = day.dateKey === selectedDateKey;
                    return (
                      <button
                        key={day.dateKey}
                        type="button"
                        onClick={() => setSelectedDateKey(day.dateKey)}
                        className={`min-h-[56px] rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#6655d9] text-white shadow-sm'
                            : 'bg-[#f5f2ff] text-[#474554] hover:bg-[#e8e5ff]'
                        }`}
                      >
                        <span className="text-[11px] font-medium opacity-85">{day.dayShort}</span>
                        <span className="text-sm font-bold tabular-nums">{day.dayNum}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add Task Form */}
              <form
                onSubmit={handleAddTask}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfff]/70 shadow-sm flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Agregar nueva tarea o meta para este día..."
                    className="flex-1 h-11 px-4 rounded-xl bg-[#f5f2ff] text-sm text-[#191932] border border-[#e2dfff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30"
                  />
                  <button
                    type="submit"
                    className="h-11 px-5 rounded-xl bg-[#6655d9] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#4d3abf] transition-colors shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Agregar tarea</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-[#5e5c72] mr-1">Bloque:</span>
                    {(['morning', 'afternoon', 'night'] as RoutinePeriod[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setNewTaskPeriod(p)}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          newTaskPeriod === p
                            ? 'bg-[#e4dfff] text-[#170065]'
                            : 'bg-[#f5f2ff] text-[#5e5c72] hover:bg-[#efecff]'
                        }`}
                      >
                        {periodLabel(p)}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-[#5e5c72] mr-1">Prioridad:</span>
                    {(['alta', 'media', 'suave'] as const).map((prio) => (
                      <button
                        key={prio}
                        type="button"
                        onClick={() => setNewTaskPriority(prio)}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          newTaskPriority === prio
                            ? 'bg-[#2e2e48] text-white'
                            : 'bg-[#f5f2ff] text-[#5e5c72] hover:bg-[#efecff]'
                        }`}
                      >
                        {prio}
                      </button>
                    ))}
                  </div>
                </div>
              </form>

              {/* Task Filter Bar + Task List */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2dfff]/70 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-base font-bold text-[#191932]">Tareas planificadas</h2>
                  <div className="flex items-center gap-1 p-1 bg-[#f5f2ff] rounded-xl">
                    {[
                      { id: 'all' as const, label: 'Todas' },
                      { id: 'pending' as const, label: 'Pendientes' },
                      { id: 'completed' as const, label: 'Completadas' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setTaskFilter(tab.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          taskFilter === tab.id
                            ? 'bg-white text-[#191932] shadow-sm'
                            : 'text-[#5e5c72] hover:text-[#191932]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredTasks.length === 0 ? (
                  <div className="py-10 text-center flex flex-col items-center gap-2">
                    <Flower2 className="w-8 h-8 text-[#c7bfff]" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#191932]">
                      Día despejado y en calma
                    </p>
                    <p className="text-xs text-[#5e5c72] max-w-xs">
                      No hay tareas en esta vista. Agrega una meta arriba para comenzar.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#efecff]">
                    {filteredTasks.map((task) => (
                      <li
                        key={task.id}
                        className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task.id)}
                          className="flex items-start gap-3 text-left flex-1 min-w-0 min-h-[44px] cursor-pointer group"
                        >
                          <span
                            className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              task.completed
                                ? 'bg-[#007953] text-white'
                                : 'bg-[#f5f2ff] border border-[#c9c4d6] text-transparent group-hover:border-[#6655d9]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
                          </span>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-semibold leading-snug ${
                                task.completed
                                  ? 'line-through text-[#787585]'
                                  : 'text-[#191932]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5e5c72] mt-1">
                              <span className="inline-flex items-center gap-1">
                                {periodIcon(task.period)}
                                {periodLabel(task.period)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{task.durationMin} min</span>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">Prioridad {task.priority}</span>
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          aria-label={`Eliminar ${task.title}`}
                          onClick={() => handleDeleteTask(task.id)}
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-[#787585] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/40 transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Right Sidebar on Desktop: Quick Focus + Today's Habits */}
            <div className="lg:col-span-4 flex flex-col gap-5">
              <div className="bg-white rounded-2xl p-5 border border-[#e2dfff]/70 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-[#191932]">Sesión Zen rápida</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('focus')}
                    className="text-xs font-semibold text-[#4d3abf] hover:underline cursor-pointer"
                  >
                    Abrir enfoque
                  </button>
                </div>
                <p className="text-xs text-[#474554] mb-4">{goalInfo.focusSuggestion}</p>
                <div className="flex items-center justify-between bg-[#f5f2ff] rounded-xl p-3.5">
                  <span className="text-2xl font-extrabold font-mono tabular-nums text-[#191932]">
                    {formattedTime}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((prev) => !prev)}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#6655d9] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#4d3abf] transition-colors cursor-pointer"
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Iniciar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-[#e2dfff]/70 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-[#191932]">Hábitos de hoy</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('habits')}
                    className="text-xs font-semibold text-[#4d3abf] hover:underline cursor-pointer"
                  >
                    Ver todos
                  </button>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {vault.habits.slice(0, 3).map((habit) => {
                    const done = habit.completedDates.includes(todayKey);
                    return (
                      <li key={habit.id}>
                        <button
                          type="button"
                          onClick={() => handleToggleHabit(habit.id)}
                          className={`w-full min-h-[48px] p-3 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            done ? 'bg-[#6ffbbe]/25' : 'bg-[#f5f2ff] hover:bg-[#efecff]'
                          }`}
                        >
                          <span
                            className={`text-xs font-semibold ${
                              done ? 'text-[#005e3f]' : 'text-[#191932]'
                            }`}
                          >
                            {habit.title}
                          </span>
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                              done ? 'bg-[#007953] text-white' : 'bg-white text-transparent border border-[#c9c4d6]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FOCUS TIMER */}
        {activeTab === 'focus' && (
          <section className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-[#e2dfff]/70 shadow-sm flex flex-col items-center text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4d3abf] mb-1">
              Productividad Consciente
            </span>
            <h2 className="text-2xl font-extrabold text-[#191932]">Temporizador de Enfoque Zen</h2>
            <p className="text-sm text-[#474554] mt-1 mb-6 max-w-md">
              {goalInfo.focusSuggestion}. Todo tu progreso se suma localmente a tu bóveda.
            </p>

            {/* Preset Switcher */}
            <div className="flex items-center gap-2 p-1.5 bg-[#f5f2ff] rounded-2xl mb-8">
              {[
                { mins: 25, label: '25m Pomodoro' },
                { mins: 15, label: '15m Sprint' },
                { mins: 5, label: '5m Pausa' },
              ].map((p) => (
                <button
                  key={p.mins}
                  type="button"
                  onClick={() => selectPreset(p.mins)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    presetMinutes === p.mins
                      ? 'bg-[#6655d9] text-white shadow-sm'
                      : 'text-[#474554] hover:text-[#191932]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Circular Timer */}
            <div className="relative w-56 h-56 flex items-center justify-center mb-8">
              <svg className="w-56 h-56 -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
                <circle
                  cx="110"
                  cy="110"
                  r="96"
                  fill="none"
                  stroke="#efecff"
                  strokeWidth="12"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="96"
                  fill="none"
                  stroke="#6655d9"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 96}
                  strokeDashoffset={2 * Math.PI * 96 * (1 - timerProgress / 100)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-extrabold font-mono tabular-nums text-[#191932]">
                  {formattedTime}
                </span>
                <span className="text-xs text-[#5e5c72] mt-1">
                  {timerRunning ? 'En calma y foco' : 'Listo para iniciar'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setTimerRunning((prev) => !prev)}
                className="min-h-[48px] px-7 py-3 rounded-full bg-[#6655d9] text-white text-sm font-semibold flex items-center gap-2 shadow-md hover:bg-[#4d3abf] transition-colors cursor-pointer"
              >
                {timerRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pausar sesión</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Comenzar sesión</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(presetMinutes * 60);
                }}
                className="min-h-[48px] px-5 py-3 rounded-full bg-[#efecff] text-[#422cb4] text-sm font-semibold hover:bg-[#e4dfff] transition-colors cursor-pointer"
              >
                Reiniciar
              </button>

              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(presetMinutes * 60);
                  onUpdateVault({
                    ...vault,
                    focusMinutesTotal: vault.focusMinutesTotal + presetMinutes,
                    focusSessionsCompleted: vault.focusSessionsCompleted + 1,
                  });
                }}
                className="min-h-[48px] px-5 py-3 rounded-full bg-[#6ffbbe]/50 text-[#005e3f] text-sm font-semibold hover:bg-[#6ffbbe] transition-colors cursor-pointer"
              >
                Registrar sesión (+{presetMinutes}m)
              </button>
            </div>
          </section>
        )}

        {/* TAB 3: HABITS */}
        {activeTab === 'habits' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white rounded-2xl p-5 sm:p-6 border border-[#e2dfff]/70 shadow-sm">
              <h2 className="text-lg font-bold text-[#191932] mb-1">Hábitos conscientes</h2>
              <p className="text-xs text-[#474554] mb-5">
                Marca tus prácticas diarias para mantener tu ritmo sin presión.
              </p>

              <ul className="flex flex-col gap-3">
                {vault.habits.map((habit) => {
                  const doneToday = habit.completedDates.includes(todayKey);
                  return (
                    <li
                      key={habit.id}
                      className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                        doneToday
                          ? 'bg-[#6ffbbe]/20 border-[#4edea3]/60'
                          : 'bg-[#f5f2ff] border-[#e2dfff]/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleHabit(habit.id)}
                        className="flex items-center gap-3.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            doneToday
                              ? 'bg-[#007953] text-white'
                              : 'bg-white border border-[#c9c4d6] text-transparent'
                          }`}
                        >
                          <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#191932]">{habit.title}</p>
                          <p className="text-xs text-[#474554] mt-0.5">{habit.subtitle}</p>
                        </div>
                      </button>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-[#005e3f] tabular-nums">
                          {habit.streak} días
                        </span>
                        <p className="text-[11px] text-[#5e5c72]">racha actual</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <form
              onSubmit={handleAddHabit}
              className="lg:col-span-4 bg-white rounded-2xl p-5 sm:p-6 border border-[#e2dfff]/70 shadow-sm flex flex-col gap-3.5"
            >
              <h3 className="text-base font-bold text-[#191932]">Nuevo hábito diario</h3>
              <input
                type="text"
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="Ej. Leer 15 páginas al despertar"
                className="h-11 px-4 rounded-xl bg-[#f5f2ff] text-sm text-[#191932] border border-[#e2dfff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30"
              />
              <input
                type="text"
                value={newHabitSubtitle}
                onChange={(e) => setNewHabitSubtitle(e.target.value)}
                placeholder="Detalle breve (opcional)"
                className="h-11 px-4 rounded-xl bg-[#f5f2ff] text-sm text-[#191932] border border-[#e2dfff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30"
              />
              <button
                type="submit"
                className="h-11 rounded-full bg-[#6655d9] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#4d3abf] transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Añadir hábito</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: PROFILE & LOCAL VAULT */}
        {activeTab === 'profile' && (
          <section className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-[#e2dfff]/70 shadow-sm flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#e1ddf6] flex items-center justify-center text-3xl font-bold text-[#4d3abf] shadow-inner shrink-0">
                <span>{vault.profile.avatar}</span>
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#191932]">{vault.profile.name}</h2>
                <p className="text-xs text-[#474554] mt-0.5">
                  {vault.profile.alias || 'Perfil local sin correo vinculado'}
                </p>
                <p className="text-xs font-semibold text-[#005e3f] mt-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    PIN activo · {vault.profile.biometricEnabled ? 'Huella habilitada' : 'Solo PIN'}
                  </span>
                </p>
              </div>
            </div>

            {/* Supabase Cloud Sync Panel */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#f5f2ff] border border-[#e2dfff] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {supabaseEmail ? (
                    <Cloud className="w-4 h-4 text-[#007953]" aria-hidden="true" />
                  ) : (
                    <CloudOff className="w-4 h-4 text-[#5e5c72]" aria-hidden="true" />
                  )}
                  <span className="text-sm font-bold text-[#191932]">
                    Respaldo en Supabase
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#422cb4]">
                  {supabaseEmail
                    ? syncStatus === 'syncing'
                      ? 'Sincronizando...'
                      : syncStatus === 'schema_missing'
                        ? 'Requiere esquema SQL'
                        : 'Conectado'
                    : isSupabaseConfigured
                      ? 'Solo local'
                      : 'Pendiente de Secrets'}
                </span>
              </div>

              <p className="text-xs text-[#474554] leading-relaxed">
                {supabaseEmail
                  ? `Sesión activa como ${supabaseEmail}. Tus tareas, hábitos y progreso de enfoque se sincronizan con tu proyecto Supabase.`
                  : isSupabaseConfigured
                    ? 'Conecta tu cuenta de Supabase para respaldar tus tareas y hábitos en PostgreSQL.'
                    : 'Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en Secrets para activar la sincronización en la nube.'}
              </p>

              {syncMessage && (
                <p className="text-xs font-medium text-[#422cb4] bg-white/80 rounded-xl px-3 py-2 border border-[#e2dfff]">
                  {syncMessage}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {supabaseEmail ? (
                  <>
                    <button
                      type="button"
                      onClick={onSyncNow}
                      disabled={syncStatus === 'syncing'}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-[#6655d9] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#4d3abf] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sincronizar ahora</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSignOutCloud}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-white text-[#474554] text-xs font-semibold border border-[#e2dfff] flex items-center gap-1.5 hover:bg-[#efecff] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Desconectar cuenta</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenCloudAuth}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#6655d9] text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#4d3abf] transition-colors cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Conectar cuenta Supabase</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#efecff]">
              <button
                type="button"
                onClick={handleExportBackup}
                className="min-h-[48px] px-4 py-3 rounded-2xl bg-[#efecff] text-[#422cb4] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#e4dfff] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Exportar copia local (.json)</span>
              </button>

              <button
                type="button"
                onClick={onLockVault}
                className="min-h-[48px] px-4 py-3 rounded-2xl bg-[#2e2e48] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#191932] transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4 text-[#6ffbbe]" aria-hidden="true" />
                <span>Bloquear pantalla con PIN</span>
              </button>

              <button
                type="button"
                onClick={onEditProfile}
                className="min-h-[48px] px-4 py-3 rounded-2xl bg-[#f5f2ff] text-[#191932] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#e8e5ff] transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                <span>Editar perfil / Registro</span>
              </button>

              <button
                type="button"
                onClick={onReplayTransition}
                className="min-h-[48px] px-4 py-3 rounded-2xl bg-[#f5f2ff] text-[#191932] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#e8e5ff] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                <span>Ver animación de bienvenida</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#efecff] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-[#5e5c72]">
                Tus datos viven únicamente en el almacenamiento local de este navegador.
              </p>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs font-semibold text-[#ba1a1a] hover:underline self-start sm:self-auto cursor-pointer"
                >
                  Restablecer bóveda local
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetVault();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#ba1a1a] text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirmar borrado
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#f5f2ff] text-[#474554] text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Ergonomics, <= 15% height) */}
      <nav
        aria-label="Navegación inferior móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#fcf8ff]/95 backdrop-blur-md border-t border-[#e2dfff] pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-16">
          {[
            { id: 'agenda' as WorkspaceTab, label: 'Agenda', icon: Calendar },
            { id: 'focus' as WorkspaceTab, label: 'Enfoque', icon: Clock },
            { id: 'habits' as WorkspaceTab, label: 'Hábitos', icon: Flame },
            { id: 'profile' as WorkspaceTab, label: 'Perfil', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                  active ? 'text-[#4d3abf] font-bold' : 'text-[#5e5c72]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                <span className="text-[11px] tracking-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
