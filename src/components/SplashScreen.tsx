import React, { useEffect, useState } from 'react';
import { ArrowRight, CalendarClock, Flower2, Leaf } from 'lucide-react';

interface SplashScreenProps {
  isVisible: boolean;
  onComplete: () => void;
}

const SPLASH_BG_URL = '/src/assets/images/planit_zen_splash_bg_1795829919180.jpg';

export const SplashScreen: React.FC<SplashScreenProps> = ({ isVisible, onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (!isVisible) return;

    setProgress(0);
    let current = 0;

    const interval = window.setInterval(() => {
      current += 4;
      if (current >= 100) {
        current = 100;
        setProgress(100);
        window.clearInterval(interval);
        window.setTimeout(() => {
          onComplete();
        }, 350);
      } else {
        setProgress(current);
      }
    }, 60);

    return () => {
      window.clearInterval(interval);
    };
  }, [isVisible, onComplete]);

  const statusText =
    progress >= 80
      ? 'Configurando hábitos conscientes...'
      : progress >= 40
        ? 'Preparando bóveda de datos offline...'
        : 'Iniciando espacio personal...';

  return (
    <section
      aria-label="Pantalla de bienvenida PLANIT"
      onClick={onComplete}
      className={`fixed inset-0 z-40 flex flex-col justify-between transition-all duration-700 ease-out cursor-pointer overflow-hidden pt-safe pb-safe ${
        isVisible
          ? 'opacity-100 scale-100 pointer-events-auto'
          : 'opacity-0 scale-105 blur-sm pointer-events-none'
      }`}
    >
      {/* Immersive Serene Background with gradient overlay */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#e8e5ff] via-[#fcf8ff] to-[#dff9ee]">
        {!imageError && (
          <img
            src={SPLASH_BG_URL}
            alt="Entorno arquitectónico sereno de PLANIT"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-full h-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#191932]/40 via-[#fcf8ff]/65 to-[#fcf8ff]" />
      </div>

      {/* Centered content container across mobile and desktop */}
      <div className="w-full max-w-2xl mx-auto flex flex-col justify-between flex-1 px-5 py-5 sm:px-8 sm:py-8">
        {/* Top Navigation Bar in Splash */}
        <header className="w-full flex items-center justify-between pt-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#ffffff]/85 backdrop-blur-md rounded-full shadow-sm">
            <Leaf className="w-4 h-4 text-[#007953]" aria-hidden="true" />
            <span className="text-[11px] font-bold tracking-wider uppercase text-[#005e3f]">
              Modo Zen Activo
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onComplete();
            }}
            className="min-h-[44px] px-5 py-2 bg-[#e8e5ff]/85 backdrop-blur-md text-[#474554] rounded-full text-xs font-semibold hover:bg-[#e2dfff] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Omitir
          </button>
        </header>

        {/* Center Isotype, Typography & Brand Soul */}
        <div className="flex flex-col items-center text-center my-auto px-4 anim-stagger-1">
          {/* Glow Aura + Isotype */}
          <div className="relative flex items-center justify-center mb-7">
            <div className="absolute w-40 h-40 bg-[#e4dfff]/75 rounded-full blur-2xl pulse-breath -z-10" />
            <div className="w-24 h-24 rounded-3xl bg-[#6655d9] flex items-center justify-center shadow-xl text-white transform hover:rotate-3 transition-transform duration-300">
              <CalendarClock className="w-12 h-12" strokeWidth={1.9} aria-hidden="true" />
            </div>
          </div>

          {/* App Name & Subtitle */}
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#4d3abf] font-bold mb-1.5">
            Tu vida en balance
          </span>
          <h1 className="text-4xl sm:text-5xl text-[#191932] font-extrabold tracking-tight mb-2.5">
            PLANIT
          </h1>
          <p className="text-sm sm:text-base text-[#474554] max-w-[300px] leading-relaxed mb-5">
            Tu tiempo, tus metas, tu organización
          </p>

          {/* Quiet Soul Callout */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#e1ddf6]/80 backdrop-blur-md text-[#464559] rounded-full shadow-sm">
            <Flower2 className="w-4 h-4 text-[#4d3abf]" aria-hidden="true" />
            <span className="text-xs font-semibold">Productividad Consciente</span>
          </div>
        </div>

        {/* Bottom Actions & Animated Progress Bar */}
        <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 pb-4 anim-stagger-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onComplete();
            }}
            className="w-full h-[52px] bg-[#6655d9] text-white rounded-full text-sm font-semibold shadow-lg shadow-[#6655d9]/25 flex items-center justify-center gap-2 hover:bg-[#4d3abf] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>Comenzar ya</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Progress Track with Shimmer */}
          <div className="w-full flex flex-col gap-1.5">
            <div className="w-full h-2 bg-[#e2dfff]/90 rounded-full overflow-hidden relative">
              <div
                className="h-full bg-gradient-to-r from-[#6655d9] via-[#4edea3] to-[#4d3abf] rounded-full transition-all duration-150 relative overflow-hidden"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute inset-0 bg-white/30 shimmer-active" />
              </div>
            </div>
            <div className="flex justify-between items-center px-1 text-[#474554] text-[11px] font-semibold">
              <span>{statusText}</span>
              <span className="tabular-nums font-mono">{progress}%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
