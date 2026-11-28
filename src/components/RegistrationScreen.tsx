import React, { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Fingerprint,
  Flag,
  GraduationCap,
  HeartHandshake,
  History,
  Lock,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  User,
  XCircle,
} from 'lucide-react';
import { AVATAR_OPTIONS } from '../data/seedData';
import { isSupabaseConfigured } from '../lib/supabase';
import { PrimaryGoal, RoutinePeriod, UserProfile } from '../types/planit';

interface RegistrationScreenProps {
  isVisible: boolean;
  initialProfile?: UserProfile | null;
  onReplaySplash: () => void;
  onSubmitProfile: (profile: UserProfile, cloudPassword?: string) => Promise<string | null> | void;
  onOpenRestoreModal: () => void;
  onOpenCloudSignIn: () => void;
}

export const RegistrationScreen: React.FC<RegistrationScreenProps> = ({
  isVisible,
  initialProfile,
  onReplaySplash,
  onSubmitProfile,
  onOpenRestoreModal,
  onOpenCloudSignIn,
}) => {
  const [name, setName] = useState(initialProfile?.name || 'Sofía');
  const [alias, setAlias] = useState(initialProfile?.alias || '');
  const [avatar, setAvatar] = useState(initialProfile?.avatar || 'S');
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [pinDigits, setPinDigits] = useState<string[]>(
    initialProfile?.pin ? initialProfile.pin.split('').slice(0, 4) : ['2', '0', '2', '5']
  );
  const [pinMasked, setPinMasked] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(initialProfile?.biometricEnabled ?? false);
  const [goal, setGoal] = useState<PrimaryGoal>(initialProfile?.goal || 'studies');
  const [routine, setRoutine] = useState<RoutinePeriod>(initialProfile?.routine || 'morning');
  const [pinError, setPinError] = useState('');
  const [syncWithCloud, setSyncWithCloud] = useState(false);
  const [cloudPassword, setCloudPassword] = useState('');
  const [cloudError, setCloudError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialProfile) {
      setName(initialProfile.name);
      setAlias(initialProfile.alias);
      setAvatar(initialProfile.avatar);
      setPinDigits(initialProfile.pin.split('').slice(0, 4));
      setBiometricEnabled(initialProfile.biometricEnabled);
      setGoal(initialProfile.goal);
      setRoutine(initialProfile.routine);
    }
  }, [initialProfile]);

  const pinInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const handleCycleAvatar = () => {
    const nextIdx = (avatarIndex + 1) % AVATAR_OPTIONS.length;
    setAvatarIndex(nextIdx);
    setAvatar(AVATAR_OPTIONS[nextIdx]);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    const trimmed = value.trim();
    if (trimmed.length > 0 && (avatar.length === 1 && /^[A-Za-zÁÉÍÓÚÑáéíóúñ•]$/.test(avatar))) {
      setAvatar(trimmed.charAt(0).toUpperCase());
    } else if (trimmed.length === 0 && avatar.length === 1 && /^[A-Za-zÁÉÍÓÚÑáéíóúñ]$/.test(avatar)) {
      setAvatar('•');
    }
  };

  const handleClearName = () => {
    setName('');
    setAvatar('•');
    nameInputRef.current?.focus();
  };

  const handlePinDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, '').slice(-1);
    const updated = [...pinDigits];
    updated[index] = cleaned;
    setPinDigits(updated);
    setPinError('');

    if (cleaned.length === 1 && index < 3) {
      pinInputRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && pinDigits[index] === '' && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (isGuest = false) => {
    setCloudError('');
    const joinedPin = pinDigits.join('');
    if (!isGuest && joinedPin.length < 4) {
      setPinError('Ingresa los 4 dígitos de tu PIN local.');
      const firstEmpty = pinDigits.findIndex((d) => d === '');
      pinInputRefs.current[firstEmpty >= 0 ? firstEmpty : 0]?.focus();
      return;
    }

    if (!isGuest && syncWithCloud) {
      const trimmedEmail = alias.trim();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setCloudError('Para sincronizar con Supabase, ingresa un correo válido arriba.');
        return;
      }
      if (cloudPassword.length < 6) {
        setCloudError('La contraseña de Supabase debe tener al menos 6 caracteres.');
        return;
      }
    }

    const finalName = isGuest ? 'Invitado Zen' : name.trim() || 'Viajero/a';
    const finalAvatar = isGuest ? '✨' : avatar === '•' ? finalName.charAt(0).toUpperCase() : avatar;

    const profile: UserProfile = {
      name: finalName,
      alias: isGuest ? '' : alias.trim(),
      avatar: finalAvatar,
      pin: joinedPin.length === 4 ? joinedPin : '2025',
      biometricEnabled,
      goal,
      routine,
      isGuest,
      createdAt: new Date().toISOString(),
    };

    setIsSubmitting(true);
    try {
      const err = await onSubmitProfile(
        profile,
        !isGuest && syncWithCloud ? cloudPassword : undefined
      );
      if (typeof err === 'string' && err) {
        setCloudError(err);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const goalOptions: Array<{
    id: PrimaryGoal;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'studies',
      title: 'Estudios y Exámenes',
      subtitle: 'Gestión de materias y tareas académicas',
      icon: <GraduationCap className="w-5 h-5" aria-hidden="true" />,
    },
    {
      id: 'work',
      title: 'Proyectos de Trabajo',
      subtitle: 'Metas diarias y foco profesional',
      icon: <Briefcase className="w-5 h-5" aria-hidden="true" />,
    },
    {
      id: 'wellness',
      title: 'Bienestar y Hábitos',
      subtitle: 'Equilibrio de vida y rutinas conscientes',
      icon: <HeartHandshake className="w-5 h-5" aria-hidden="true" />,
    },
  ];

  const routineOptions: Array<{
    id: RoutinePeriod;
    label: string;
    time: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'morning',
      label: 'Mañanas',
      time: '8:00 AM',
      icon: <Sun className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'afternoon',
      label: 'Tardes',
      time: '6:00 PM',
      icon: <Sunset className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'night',
      label: 'Noches',
      time: '9:00 PM',
      icon: <Moon className="w-4 h-4" aria-hidden="true" />,
    },
  ];

  return (
    <div
      aria-label="Formulario de registro PLANIT"
      className={`w-full min-h-screen bg-[#fcf8ff] text-[#191932] transition-all duration-700 ease-out pt-safe pb-safe ${
        isVisible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-8 pointer-events-none'
      }`}
    >
      {/* Top Bar / Replay Transition Bar */}
      <header className="w-full border-b border-[#e2dfff]/70 bg-[#fcf8ff]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-[#6655d9] flex items-center justify-center text-white shadow-sm">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#191932] whitespace-nowrap">
              PLANIT
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-block text-xs font-semibold text-[#422cb4] whitespace-nowrap">
              Paso 1 de 2 · Tu perfil local
            </span>
            <button
              type="button"
              onClick={onReplaySplash}
              className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 bg-[#2e2e48] text-[#f2efff] rounded-full text-xs font-semibold shadow-sm hover:bg-[#191932] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#6ffbbe]" aria-hidden="true" />
              <span>Repetir transición</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 sm:px-8 py-6 sm:py-10">
        {/* Intro Heading */}
        <section className="mb-7 sm:mb-9 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="max-w-xl">
            <span className="sm:hidden inline-block text-xs font-bold text-[#422cb4] mb-1.5">
              Paso 1 de 2: Tu perfil local
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#191932]">
              ¡Crea tu espacio de enfoque!
            </h1>
            <p className="text-sm sm:text-[15px] text-[#474554] mt-1.5 leading-relaxed">
              Configura tu acceso seguro. Tus datos se guardan 100% en tu dispositivo, sin cuentas invasivas ni nube obligatoria.
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-[#005e3f] font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#007953]" aria-hidden="true" />
            <span>Bóveda local privada</span>
          </div>
        </section>

        {/* Responsive 2-column grid on desktop, single column on mobile */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(false);
          }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
        >
          {/* Left Column: Identity, Name, Alias & Local PIN */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            {/* Avatar e identidad */}
            <section className="flex items-center gap-4 p-4 sm:p-5 bg-white rounded-2xl shadow-sm border border-[#e2dfff]/50">
              <div className="relative shrink-0">
                <div className="w-16 h-16 rounded-full bg-[#e1ddf6] flex items-center justify-center text-[#6655d9] text-2xl font-bold overflow-hidden shadow-inner">
                  <span>{avatar}</span>
                </div>
                <button
                  type="button"
                  aria-label="Cambiar avatar"
                  onClick={handleCycleAvatar}
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#6655d9] text-white flex items-center justify-center shadow-md hover:bg-[#4d3abf] active:scale-90 transition-transform cursor-pointer"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-bold text-[#191932]">Avatar e identidad</span>
                <span className="text-xs text-[#474554] mt-0.5">
                  Toca la cámara para alternar íconos o emojis.
                </span>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {[
                    { val: '🌱', label: '🌱 Zen' },
                    { val: '⚡', label: '⚡ Foco' },
                    { val: '🎯', label: '🎯 Meta' },
                  ].map((preset) => {
                    const active = avatar === preset.val;
                    return (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => setAvatar(preset.val)}
                        className={`min-h-[32px] px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#e4dfff] text-[#170065]'
                            : 'bg-[#efecff] text-[#474554] hover:bg-[#e8e5ff]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Name / Nickname Input */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="userNameInput"
                className="text-xs font-semibold text-[#191932] flex items-center gap-1.5"
              >
                <User className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                <span>Tu nombre o apodo</span>
              </label>
              <div className="relative flex items-center">
                <input
                  ref={nameInputRef}
                  id="userNameInput"
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Ej. Sofía, Mateo o Alex"
                  className="w-full h-[50px] pl-4 pr-12 bg-[#f5f2ff] text-[#191932] rounded-xl text-sm border border-[#e2dfff]/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30 transition-all"
                />
                <button
                  type="button"
                  aria-label="Limpiar nombre"
                  onClick={handleClearName}
                  className="absolute right-1.5 w-10 h-10 flex items-center justify-center text-[#787585] hover:text-[#191932] cursor-pointer"
                >
                  <XCircle className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Optional Backup Email / Alias */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="userAliasInput"
                className="text-xs font-semibold text-[#191932] flex items-center justify-between"
              >
                <span className="flex items-center gap-1.5">
                  <AtSign className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                  <span>Correo o alias de respaldo</span>
                </span>
                <span className="text-[11px] text-[#787585] font-normal">
                  {syncWithCloud ? 'Requerido para Supabase' : '(Opcional)'}
                </span>
              </label>
              <input
                id="userAliasInput"
                type="email"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                placeholder="sofia.enfoque@planit.local"
                className="w-full h-[50px] px-4 bg-[#f5f2ff] text-[#191932] rounded-xl text-sm border border-[#e2dfff]/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30 transition-all"
              />

              {isSupabaseConfigured && (
                <div className="mt-1.5 flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#422cb4] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={syncWithCloud}
                      onChange={(e) => {
                        setSyncWithCloud(e.target.checked);
                        setCloudError('');
                      }}
                      className="w-4 h-4 rounded border-[#c9c4d6] text-[#6655d9] focus:ring-[#6655d9]"
                    />
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sincronizar también con Supabase (Nube)</span>
                  </label>

                  {syncWithCloud && (
                    <input
                      type="password"
                      value={cloudPassword}
                      onChange={(e) => {
                        setCloudPassword(e.target.value);
                        setCloudError('');
                      }}
                      placeholder="Crea una contraseña (mín. 6 caracteres)"
                      className="w-full h-[46px] px-4 bg-white text-[#191932] rounded-xl text-sm border border-[#6655d9]/40 focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30"
                    />
                  )}
                </div>
              )}
            </div>

            {/* 4-Digit Local PIN Component */}
            <div className="flex flex-col gap-2.5 p-4 sm:p-5 bg-white rounded-2xl shadow-sm border border-[#e2dfff]/50">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#191932] flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                  <span>Crear PIN local (4 dígitos)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setBiometricEnabled((prev) => !prev)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    biometricEnabled
                      ? 'text-[#005e3f] bg-[#6ffbbe]/35'
                      : 'text-[#4d3abf] hover:bg-[#f5f2ff]'
                  }`}
                >
                  <Fingerprint className="w-4 h-4" aria-hidden="true" />
                  <span>{biometricEnabled ? 'Huella Activa ✓' : 'Habilitar Huella'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 mt-1">
                {pinDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      pinInputRefs.current[index] = el;
                    }}
                    aria-label={`Dígito ${index + 1} del PIN`}
                    inputMode="numeric"
                    maxLength={1}
                    type={pinMasked ? 'password' : 'text'}
                    value={digit}
                    onChange={(e) => handlePinDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handlePinKeyDown(index, e)}
                    className="w-14 h-14 flex-1 max-w-[68px] text-center text-xl font-bold font-mono tabular-nums bg-[#f5f2ff] text-[#191932] rounded-xl border border-[#e2dfff] focus:bg-white focus:text-[#4d3abf] focus:outline-none focus:ring-2 focus:ring-[#6655d9]/40 shadow-sm transition-all"
                  />
                ))}
                <button
                  type="button"
                  aria-label="Mostrar u ocultar PIN"
                  onClick={() => setPinMasked((prev) => !prev)}
                  className="w-12 h-14 flex items-center justify-center bg-[#efecff] text-[#474554] rounded-xl hover:bg-[#e8e5ff] active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  {pinMasked ? (
                    <Eye className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {pinError ? (
                <p className="text-xs font-semibold text-[#ba1a1a]" role="alert">
                  {pinError}
                </p>
              ) : (
                <p className="text-xs text-[#474554]">
                  Protege tu diario de tareas si prestas tu dispositivo.
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Goal, Planning Routine & Submission */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            {/* Primary Goal Selection */}
            <fieldset className="flex flex-col gap-2.5">
              <legend className="text-xs font-semibold text-[#191932] mb-1 flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                <span>¿Cuál es tu objetivo principal con PLANIT?</span>
              </legend>

              <div className="grid grid-cols-1 gap-2.5">
                {goalOptions.map((option) => {
                  const selected = goal === option.id;
                  return (
                    <label
                      key={option.id}
                      onClick={() => setGoal(option.id)}
                      className={`flex items-center justify-between p-3.5 sm:p-4 rounded-2xl cursor-pointer transition-all border ${
                        selected
                          ? 'bg-white border-[#6655d9]/50 shadow-sm'
                          : 'bg-white/90 border-[#e2dfff]/50 hover:bg-[#f5f2ff]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            selected
                              ? 'bg-[#e1ddf6] text-[#6655d9]'
                              : 'bg-[#efecff] text-[#5e5c72]'
                          }`}
                        >
                          {option.icon}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-bold text-[#191932]">
                            {option.title}
                          </span>
                          <span className="text-xs text-[#474554] truncate">
                            {option.subtitle}
                          </span>
                        </div>
                      </div>

                      <input
                        type="radio"
                        name="planitGoal"
                        value={option.id}
                        checked={selected}
                        onChange={() => setGoal(option.id)}
                        className="sr-only"
                      />

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? 'bg-[#007953] text-white shadow-sm'
                            : 'bg-[#e8e5ff] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Favorite Planning Routine Hours */}
            <div className="flex flex-col gap-2.5">
              <label className="text-xs font-semibold text-[#191932] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
                <span>¿Cuándo prefieres planificar tu día?</span>
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {routineOptions.map((item) => {
                  const active = routine === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRoutine(item.id)}
                      className={`min-h-[82px] py-3 px-2 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-1 shadow-sm transition-all cursor-pointer border ${
                        active
                          ? 'bg-[#6655d9] text-white border-[#6655d9]'
                          : 'bg-white text-[#474554] border-[#e2dfff]/60 hover:bg-[#f5f2ff]'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                      <span className="text-[11px] opacity-85 font-mono tabular-nums">
                        {item.time}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Submit CTA Button & Local Actions */}
            <div className="flex flex-col gap-3 pt-2">
              {cloudError && (
                <p className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-xs font-medium" role="alert">
                  {cloudError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[54px] bg-[#6655d9] text-white rounded-full text-sm font-semibold shadow-lg shadow-[#6655d9]/25 flex items-center justify-center gap-2 hover:bg-[#4d3abf] active:scale-[0.98] disabled:opacity-65 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Creando espacio...' : 'Crear mi espacio y empezar'}</span>
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={onOpenRestoreModal}
                  className="min-h-[44px] text-[#4d3abf] hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-4 h-4" aria-hidden="true" />
                  <span>Restaurar copia local</span>
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenCloudSignIn}
                    className="min-h-[44px] text-[#4d3abf] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ya tengo cuenta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmit(true)}
                    className="min-h-[44px] text-[#5e5c72] hover:text-[#191932] cursor-pointer px-1"
                  >
                    Modo invitado
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Privacy & Local Vault Security Guarantee Footer */}
        <footer className="mt-10 pt-6 border-t border-[#e2dfff]/70 flex flex-col items-center gap-2 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#5e5c72]">
            <Lock className="w-3.5 h-3.5 text-[#005e3f]" aria-hidden="true" />
            <span>Cifrado local AES-256 · Cero anuncios · Privacidad garantizada</span>
          </div>
          <p className="text-xs text-[#787585] max-w-md">
            PLANIT opera íntegramente en tu almacenamiento interno sin telemetría ni rastreo personal.
          </p>
        </footer>
      </main>
    </div>
  );
};
