import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  Volume2,
  VolumeX,
  Palette,
  Check,
} from 'lucide-react';
import { CameraPreset } from '../core/PhysicsLabManager';
import { SimulationModule } from '../types/physics';
import { sounds } from '../utils/soundEffects';
import { ThemeConfig, ThemeId, THEMES } from '../utils/theme';

interface HeaderProps {
  activeModule: SimulationModule;
  isRunning: boolean;
  timeScale: number;
  soundEnabled: boolean;
  isSidebarOpen: boolean;
  currentTheme: ThemeConfig;
  onThemeChange: (themeId: ThemeId) => void;
  onToggleSidebar: () => void;
  onTogglePlay: () => void;
  onTimeScaleChange: (scale: number) => void;
  onReset: () => void;
  onToggleSound: () => void;
  onCameraChange: (preset: CameraPreset) => void;
  onOpenTheory: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  isRunning,
  timeScale,
  soundEnabled,
  isSidebarOpen,
  currentTheme,
  onThemeChange,
  onToggleSidebar,
  onTogglePlay,
  onTimeScaleChange,
  onReset,
  onToggleSound,
  onCameraChange,
  onOpenTheory,
}) => {
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const timeScales = [0.25, 0.5, 1.0, 2.0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsThemePickerOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsThemePickerOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 h-14 sm:h-16 ${currentTheme.surface} border-b ${currentTheme.border} backdrop-blur-md px-2.5 sm:px-5 flex items-center justify-between gap-2 sm:gap-3 shadow-sm select-none transition-colors duration-200`}
    >
      {/* Left: Menu trigger & clean wordmark */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
        <button
          onClick={() => {
            sounds.playClick();
            onToggleSidebar();
          }}
          className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
            isSidebarOpen
              ? `${currentTheme.accentSoftBg} ${currentTheme.accentSoftBorder} ${currentTheme.accentText}`
              : `bg-white hover:bg-slate-50 border-slate-200 text-slate-700 hover:text-slate-900`
          }`}
          aria-label="Buka Menu Kurikulum Fisika SMA"
          aria-expanded={isSidebarOpen}
        >
          <Menu className="w-4 h-4" />
          <span className="hidden sm:inline">Modul</span>
        </button>

        <div className="flex flex-col min-w-0">
          <span className={`text-sm sm:text-base font-extrabold tracking-tight ${currentTheme.textPrimary} whitespace-nowrap leading-tight`}>
            FisikaSMA <span className={currentTheme.accentText}>3D</span>
          </span>
          <span className={`text-[11px] ${currentTheme.textMuted} truncate max-w-[190px] sm:max-w-[260px] md:max-w-[340px] leading-tight`}>
            {activeModule.number}. {activeModule.title}
          </span>
        </div>
      </div>

      {/* Center: Playback & speed segmented control */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          onClick={() => {
            sounds.playClick();
            onTogglePlay();
          }}
          className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 px-2.5 sm:px-3 py-2 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
            isRunning
              ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
          }`}
          aria-label={isRunning ? 'Jeda Simulasi' : 'Jalankan Simulasi'}
        >
          {isRunning ? <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5" /> : <Play className="w-4 h-4 sm:w-3.5 sm:h-3.5 fill-emerald-700" />}
          <span className="hidden sm:inline">{isRunning ? 'Jeda' : 'Putar'}</span>
        </button>

        <div className="hidden sm:flex items-center bg-slate-100/90 border border-slate-200/80 rounded-xl p-0.5">
          {timeScales.map((scale) => (
            <button
              key={scale}
              onClick={() => {
                sounds.playClick();
                onTimeScaleChange(scale);
              }}
              className={`px-2.5 py-1.5 text-xs rounded-lg font-semibold font-mono transition-colors whitespace-nowrap ${
                timeScale === scale
                  ? currentTheme.activeTabBg
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              aria-label={`Atur Kecepatan Waktu ${scale}x`}
            >
              {scale === 0.25 ? '0.25×' : `${scale}×`}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            sounds.playAction();
            setIsResetting(true);
            onReset();
            window.setTimeout(() => setIsResetting(false), 380);
          }}
          className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center transition-colors shrink-0"
          title="Atur Ulang Simulasi, Parameter & Kamera"
          aria-label="Atur Ulang Simulasi"
        >
          <RotateCcw
            className={`w-4 h-4 transition-transform duration-300 ${
              isResetting ? '-rotate-[360deg]' : 'rotate-0'
            }`}
          />
        </button>
      </div>

      {/* Right: Camera, Theme, Theory & Symbols, Audio (desktop/tablet; mobile uses ergonomic bottom dock) */}
      <div className="hidden sm:flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden xl:flex items-center bg-slate-100/90 border border-slate-200/80 rounded-xl p-0.5">
          {(['perspective', 'front', 'side', 'top'] as const).map((preset) => {
            const labels = { perspective: '3D', front: 'Depan', side: 'Samping', top: 'Atas' };
            return (
              <button
                key={preset}
                onClick={() => {
                  sounds.playClick();
                  onCameraChange(preset);
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg transition-colors whitespace-nowrap"
                aria-label={`Kamera ${labels[preset]}`}
              >
                {labels[preset]}
              </button>
            );
          })}
        </div>

        {/* Bright Theme Picker */}
        <div className="relative" ref={pickerRef}>
          <button
            onClick={() => {
              sounds.playClick();
              setIsThemePickerOpen((prev) => !prev);
            }}
            className={`px-2.5 py-2 rounded-xl border bg-white hover:bg-slate-50 border-slate-200 ${currentTheme.textSecondary} text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0`}
            aria-label="Ganti Tema Warna Cerah"
            aria-expanded={isThemePickerOpen}
          >
            <Palette className={`w-4 h-4 ${currentTheme.accentText}`} />
            <span className="hidden lg:inline">{currentTheme.shortLabel}</span>
          </button>

          {isThemePickerOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50">
              <div className="text-xs font-semibold text-slate-500 px-2.5 py-1.5">
                Pilih Tema Cerah
              </div>
              {Object.values(THEMES).map((t) => {
                const selected = currentTheme.id === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      sounds.playAction();
                      onThemeChange(t.id);
                      setIsThemePickerOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                      selected
                        ? `${t.accentSoftBg} ${t.accentText}`
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex items-center -space-x-1">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                          style={{ backgroundColor: t.secondarySwatch }}
                        />
                      </span>
                      <span>{t.name}</span>
                    </div>
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Rumus & Kamus Simbol Fisika button */}
        <button
          onClick={() => {
            sounds.playClick();
            onOpenTheory();
          }}
          className={`px-3 py-2 ${currentTheme.buttonBg} ${currentTheme.buttonHoverBg} rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0`}
          aria-label="Buka Penjelasan Teori, Rumus, dan Simbol Fisika"
        >
          <BookOpen className="w-4 h-4" />
          <span className="hidden md:inline">Rumus & Simbol</span>
        </button>

        {/* Audio toggle */}
        <button
          onClick={onToggleSound}
          className={`p-2 rounded-xl border transition-colors shrink-0 ${
            soundEnabled
              ? `bg-white hover:bg-slate-50 ${currentTheme.accentText} border-slate-200`
              : 'bg-slate-100 text-slate-400 border-slate-200'
          }`}
          title={soundEnabled ? 'Matikan Suara Lab' : 'Aktifkan Suara Lab'}
          aria-label={soundEnabled ? 'Matikan Efek Suara' : 'Aktifkan Efek Suara'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
