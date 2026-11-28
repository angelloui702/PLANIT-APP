import React, { useState } from 'react';
import { Cloud, Lock, Mail, X } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface CloudAuthModalProps {
  isOpen: boolean;
  initialMode?: 'signin' | 'signup';
  defaultEmail?: string;
  onClose: () => void;
  onAuthenticate: (
    mode: 'signin' | 'signup',
    email: string,
    password: string
  ) => Promise<{ error?: string; info?: string }>;
}

export const CloudAuthModal: React.FC<CloudAuthModalProps> = ({
  isOpen,
  initialMode = 'signin',
  defaultEmail = '',
  onClose,
  onAuthenticate,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onAuthenticate(mode, trimmedEmail, password);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.info) {
        setInfoMsg(res.info);
      } else {
        setPassword('');
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloudAuthTitle"
      className="fixed inset-0 z-50 bg-[#191932]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-[#e2dfff]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#efecff] text-[#4d3abf] flex items-center justify-center">
              <Cloud className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="cloudAuthTitle" className="text-base font-bold text-[#191932]">
                {mode === 'signin' ? 'Iniciar sesión en Supabase' : 'Conectar cuenta Supabase'}
              </h3>
              <p className="text-xs text-[#474554]">Sincroniza tu agenda entre dispositivos</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#787585] hover:bg-[#f5f2ff] hover:text-[#191932] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <div className="p-4 rounded-2xl bg-[#f5f2ff] border border-[#e2dfff] text-xs text-[#474554] leading-relaxed">
            Configura las variables <span className="font-mono font-semibold">VITE_SUPABASE_URL</span> y{' '}
            <span className="font-mono font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</span> en el panel de{' '}
            <strong>Secrets</strong> para habilitar la autenticación y sincronización con Supabase.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <div className="flex items-center gap-1 p-1 bg-[#f5f2ff] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'signin' ? 'bg-white text-[#191932] shadow-sm' : 'text-[#5e5c72]'
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'signup' ? 'bg-white text-[#191932] shadow-sm' : 'text-[#5e5c72]'
                }`}
              >
                Crear cuenta
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="cloudEmailInput" className="text-xs font-semibold text-[#191932]">
                Correo electrónico
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-[#787585] absolute left-3.5" aria-hidden="true" />
                <input
                  id="cloudEmailInput"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu.correo@ejemplo.com"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#f5f2ff] text-sm text-[#191932] border border-[#e2dfff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="cloudPasswordInput" className="text-xs font-semibold text-[#191932]">
                Contraseña
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-[#787585] absolute left-3.5" aria-hidden="true" />
                <input
                  id="cloudPasswordInput"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#f5f2ff] text-sm text-[#191932] border border-[#e2dfff] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-xs font-medium" role="alert">
                {errorMsg}
              </p>
            )}

            {infoMsg && (
              <p className="p-3 rounded-xl bg-[#6ffbbe]/40 text-[#005e3f] text-xs font-medium">
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 mt-1 rounded-full bg-[#6655d9] text-white text-sm font-semibold hover:bg-[#4d3abf] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Conectando...'
                : mode === 'signin'
                  ? 'Entrar y sincronizar'
                  : 'Crear cuenta en Supabase'}
            </button>
          </form>
        )}
      </div>
    </aside>
  );
};
