import React from 'react';
import { ArrowRight, BadgeCheck } from 'lucide-react';

interface SuccessModalProps {
  isOpen: boolean;
  userName: string;
  onEnterWorkspace: () => void;
}

export const SuccessModal: React.FC<SuccessModalProps> = ({
  isOpen,
  userName,
  onEnterWorkspace,
}) => {
  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
      className={`fixed inset-0 z-50 bg-[#191932]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 transition-opacity duration-300 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className={`w-full max-w-sm bg-white rounded-3xl p-6 sm:p-7 shadow-2xl flex flex-col items-center text-center transform transition-transform duration-300 ${
          isOpen ? 'translate-y-0 scale-100' : 'translate-y-8 scale-95'
        }`}
      >
        <div className="w-16 h-16 rounded-2xl bg-[#6ffbbe] flex items-center justify-center text-[#007953] mb-4 shadow-md">
          <BadgeCheck className="w-9 h-9" aria-hidden="true" />
        </div>

        <span className="text-[11px] uppercase tracking-wider text-[#005e3f] font-bold mb-1">
          ¡Espacio Configurado!
        </span>
        <h3 id="modalTitle" className="text-xl text-[#191932] font-bold">
          ¡Bienvenida/o a bordo, {userName}!
        </h3>
        <p className="text-sm text-[#474554] mt-2 mb-6 leading-relaxed">
          Tu espacio personal y seguro está listo con tu rutina de enfoque seleccionada. Empieza a dominar tu día con serenidad.
        </p>

        <button
          type="button"
          onClick={onEnterWorkspace}
          className="w-full h-12 bg-[#6655d9] text-white rounded-full text-sm font-semibold shadow-md hover:bg-[#4d3abf] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Entrar a mi agenda diaria</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
