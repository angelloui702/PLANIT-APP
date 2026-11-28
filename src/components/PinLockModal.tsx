import React, { useRef, useState } from 'react';
import { Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { UserProfile } from '../types/planit';

interface PinLockModalProps {
  isLocked: boolean;
  profile: UserProfile;
  onUnlock: () => void;
}

export const PinLockModal: React.FC<PinLockModalProps> = ({ isLocked, profile, onUnlock }) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [error, setError] = useState('');
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  if (!isLocked) return null;

  const verifyPin = (candidate: string[]) => {
    const code = candidate.join('');
    if (code.length < 4) return;
    if (code === profile.pin) {
      setDigits(['', '', '', '']);
      setError('');
      onUnlock();
    } else {
      setError('PIN incorrecto. Intenta nuevamente.');
      setDigits(['', '', '', '']);
      window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 40);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    setError('');

    if (cleaned && index < 3) {
      inputRefs.current[index + 1]?.focus();
    } else if (cleaned && index === 3) {
      verifyPin(next);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && digits[index] === '' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-label="Desbloquear bóveda PLANIT"
      className="fixed inset-0 z-50 bg-[#191932]/85 backdrop-blur-md flex items-center justify-center p-5"
    >
      <div className="w-full max-w-sm bg-[#fcf8ff] rounded-3xl p-7 shadow-2xl border border-[#e2dfff] flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full bg-[#e1ddf6] text-[#4d3abf] flex items-center justify-center text-2xl font-bold mb-4 shadow-inner">
          <span>{profile.avatar}</span>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#422cb4] mb-1">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Bóveda bloqueada</span>
        </div>

        <h2 className="text-xl font-bold text-[#191932]">Hola, {profile.name}</h2>
        <p className="text-xs text-[#474554] mt-1 mb-6">
          Ingresa tu PIN local de 4 dígitos para abrir tu agenda diaria.
        </p>

        <div className="flex items-center justify-center gap-2.5 mb-3">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              aria-label={`Dígito ${index + 1}`}
              inputMode="numeric"
              maxLength={1}
              type="password"
              autoFocus={index === 0}
              value={digit}
              onChange={(e) => handleDigitChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="w-14 h-14 text-center text-xl font-bold font-mono tabular-nums bg-white text-[#191932] rounded-xl border border-[#c9c4d6] focus:border-[#6655d9] focus:outline-none focus:ring-2 focus:ring-[#6655d9]/30 shadow-sm"
            />
          ))}
        </div>

        {error ? (
          <p className="text-xs font-semibold text-[#ba1a1a] mb-4" role="alert">
            {error}
          </p>
        ) : (
          <p className="text-[11px] text-[#787585] mb-4">
            PIN configurado: <span className="font-mono">{'••••'}</span>
          </p>
        )}

        {profile.biometricEnabled && (
          <button
            type="button"
            onClick={() => {
              setDigits(['', '', '', '']);
              setError('');
              onUnlock();
            }}
            className="w-full h-12 rounded-full bg-[#e4dfff] text-[#170065] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#d9d2ff] transition-colors cursor-pointer mb-2"
          >
            <Fingerprint className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
            <span>Desbloquear con Huella Local</span>
          </button>
        )}

        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#005e3f] font-medium">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Almacenamiento 100% offline en tu dispositivo</span>
        </div>
      </div>
    </aside>
  );
};
