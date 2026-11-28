import React, { useRef, useState } from 'react';
import { FileUp, History, Sparkles, X } from 'lucide-react';
import { createSampleBackupVault } from '../data/seedData';
import { PlanitVaultData } from '../types/planit';

interface RestoreBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestore: (vault: PlanitVaultData) => void;
}

export const RestoreBackupModal: React.FC<RestoreBackupModalProps> = ({
  isOpen,
  onClose,
  onRestore,
}) => {
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PlanitVaultData;
      if (!parsed?.profile?.name || !Array.isArray(parsed?.tasks)) {
        setErrorMsg('El archivo no tiene el formato válido de bóveda PLANIT.');
        return;
      }
      setErrorMsg('');
      onRestore(parsed);
    } catch {
      setErrorMsg('No se pudo leer el respaldo. Asegúrate de seleccionar un archivo .json exportado por PLANIT.');
    }
  };

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="restoreTitle"
      className="fixed inset-0 z-50 bg-[#191932]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-[#e2dfff]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#efecff] text-[#4d3abf] flex items-center justify-center">
              <History className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="restoreTitle" className="text-base font-bold text-[#191932]">
                Restaurar copia local
              </h3>
              <p className="text-xs text-[#474554]">Importa tu respaldo sin conexión</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar ventana"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#787585] hover:bg-[#f5f2ff] hover:text-[#191932] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-[#474554] leading-relaxed mb-5">
          Selecciona un archivo <span className="font-mono text-xs bg-[#f5f2ff] px-1.5 py-0.5 rounded">planit_backup.json</span> guardado anteriormente en este dispositivo, o carga una bóveda de ejemplo para probar la agenda al instante.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        {errorMsg && (
          <p className="mb-4 p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-xs font-medium">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-12 rounded-full bg-[#6655d9] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#4d3abf] transition-colors cursor-pointer"
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            <span>Elegir archivo de respaldo (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => onRestore(createSampleBackupVault())}
            className="w-full h-12 rounded-full bg-[#efecff] text-[#422cb4] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#e4dfff] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Cargar bóveda de demostración (Sofía)</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
