import React, { useState } from 'react';
import {
  Sliders,
  Activity,
  Settings2,
  BookOpen,
  X,
  PlayCircle,
  Volume2,
  VolumeX,
  Check,
  Camera,
  Gauge,
  Palette,
} from 'lucide-react';
import { ParamDefinition } from '../types/physics';
import { CameraPreset } from '../core/PhysicsLabManager';
import { ThemeConfig, ThemeId, THEMES } from '../utils/theme';
import { sounds } from '../utils/soundEffects';
import { PhysicsText } from './FormulaView';

export type MobileSheetTab = 'controls' | 'data' | 'settings' | null;

interface MobileBottomDockProps {
  paramDefs: ParamDefinition[];
  currentParams: Record<string, any>;
  telemetry: Record<string, any>;
  timeScale: number;
  soundEnabled: boolean;
  currentTheme: ThemeConfig;
  moduleTitle: string;
  onParamChange: (key: string, value: any) => void;
  onTriggerAction: (actionName: string) => void;
  onTimeScaleChange: (scale: number) => void;
  onCameraChange: (preset: CameraPreset) => void;
  onThemeChange: (themeId: ThemeId) => void;
  onToggleSound: () => void;
  onOpenTheory: () => void;
  onSheetOpenChange?: (isOpen: boolean) => void;
}

export const MobileBottomDock: React.FC<MobileBottomDockProps> = ({
  paramDefs,
  currentParams,
  telemetry,
  timeScale,
  soundEnabled,
  currentTheme,
  moduleTitle,
  onParamChange,
  onTriggerAction,
  onTimeScaleChange,
  onCameraChange,
  onThemeChange,
  onToggleSound,
  onOpenTheory,
  onSheetOpenChange,
}) => {
  const [activeSheet, setActiveSheet] = useState<MobileSheetTab>(null);

  const setSheet = (next: MobileSheetTab) => {
    setActiveSheet(next);
    onSheetOpenChange?.(next !== null);
  };

  const toggleTab = (tab: Exclude<MobileSheetTab, null>) => {
    sounds.playClick();
    setSheet(activeSheet === tab ? null : tab);
  };

  const telemetryEntries = Object.entries(telemetry);
  const timeScales = [0.25, 0.5, 1.0, 2.0];
  const cameraPresets: { key: CameraPreset; label: string }[] = [
    { key: 'perspective', label: '3D' },
    { key: 'front', label: 'Depan' },
    { key: 'side', label: 'Samping' },
    { key: 'top', label: 'Atas' },
  ];

  const sheetTitleMap = {
    controls: 'Kontrol Parameter',
    data: 'Data Pengukuran',
    settings: 'Tampilan & Kamera',
  };

  return (
    <div
      style={{ '--slider-accent': currentTheme.accentHex } as React.CSSProperties}
      className="sm:hidden fixed bottom-0 left-0 right-0 z-30 flex flex-col select-none pointer-events-none"
    >
      {/* Expandable Edge-to-Edge Bottom Sheet */}
      {activeSheet !== null && (
        <div
          role="region"
          aria-label={sheetTitleMap[activeSheet]}
          className={`pointer-events-auto bg-white/97 backdrop-blur-md border-t ${currentTheme.border} rounded-t-3xl shadow-[0_-10px_30px_-8px_rgba(15,23,42,0.18)] flex flex-col max-h-[52dvh] overflow-hidden`}
        >
          {/* Sheet Grab Handle & Header */}
          <div className="px-4 pt-2 pb-2 border-b border-slate-100 shrink-0">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setSheet(null);
              }}
              aria-label="Tutup Panel"
              className="w-full flex justify-center py-1 -mt-0.5 mb-1"
            >
              <span className="w-10 h-1 rounded-full bg-slate-300" />
            </button>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-extrabold text-slate-900 leading-tight">
                  {sheetTitleMap[activeSheet]}
                </h3>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  <PhysicsText text={moduleTitle} />
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  setSheet(null);
                }}
                aria-label="Tutup Lembar Bawah"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-slate-100 active:bg-slate-200 text-slate-600 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sheet Scrollable Body */}
          <div className="overflow-y-auto px-4 py-3 space-y-3 overscroll-contain">
            {activeSheet === 'controls' && (
              <>
                {paramDefs.map((def) => {
                  if (def.type === 'slider') {
                    const val = currentParams[def.key] ?? def.defaultValue;
                    return (
                      <div
                        key={def.key}
                        className={`${currentTheme.surfaceSubtle} border border-slate-200/70 rounded-2xl px-3.5 py-3 flex flex-col gap-2.5`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`mobile-param-${def.key}`}
                            className="text-xs font-semibold text-slate-800 leading-tight"
                          >
                            <PhysicsText text={def.label} />
                          </label>
                          <span
                            className={`text-xs font-bold ${currentTheme.accentText} font-mono whitespace-nowrap shrink-0`}
                          >
                            {val} {def.unit ? <PhysicsText text={def.unit} /> : null}
                          </span>
                        </div>
                        <input
                          id={`mobile-param-${def.key}`}
                          type="range"
                          min={def.min}
                          max={def.max}
                          step={def.step}
                          value={val}
                          onChange={(e) => onParamChange(def.key, parseFloat(e.target.value))}
                          className="sma-slider w-full cursor-pointer"
                        />
                      </div>
                    );
                  }

                  if (def.type === 'select') {
                    const val = currentParams[def.key] ?? def.defaultValue;
                    return (
                      <div
                        key={def.key}
                        className={`${currentTheme.surfaceSubtle} border border-slate-200/70 rounded-2xl px-3.5 py-3 flex flex-col gap-2`}
                      >
                        <label
                          htmlFor={`mobile-param-${def.key}`}
                          className="text-xs font-semibold text-slate-800"
                        >
                          <PhysicsText text={def.label} />
                        </label>
                        <select
                          id={`mobile-param-${def.key}`}
                          value={val}
                          onChange={(e) => onParamChange(def.key, e.target.value)}
                          className="w-full min-h-[42px] bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-slate-400"
                        >
                          {def.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }

                  if (def.type === 'button') {
                    return (
                      <button
                        key={def.key}
                        type="button"
                        onClick={() => {
                          sounds.playAction();
                          if (def.actionName) onTriggerAction(def.actionName);
                        }}
                        className={`w-full min-h-[46px] py-3 px-4 ${currentTheme.buttonBg} ${currentTheme.buttonHoverBg} font-bold text-xs rounded-2xl flex items-center justify-center gap-2 transition-transform active:scale-[0.98]`}
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>{def.label}</span>
                      </button>
                    );
                  }

                  return null;
                })}
              </>
            )}

            {activeSheet === 'data' && (
              <>
                {telemetryEntries.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    Belum ada data pengukuran untuk modul ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {telemetryEntries.map(([key, val]) => {
                      const strVal = String(val);
                      const isLong = strVal.length > 18;
                      return (
                        <div
                          key={key}
                          className={`${currentTheme.surfaceSubtle} border border-slate-200/70 rounded-2xl px-3 py-2.5 flex flex-col gap-0.5 ${
                            isLong ? 'col-span-2' : ''
                          }`}
                        >
                          <span className="text-[11px] font-medium text-slate-500 leading-snug">
                            <PhysicsText text={key} />
                          </span>
                          <span
                            className={`text-xs font-bold ${currentTheme.accentText} ${
                              isLong ? 'leading-snug' : 'font-mono'
                            }`}
                          >
                            <PhysicsText text={strVal} />
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeSheet === 'settings' && (
              <div className="space-y-2.5 pb-0.5">
                {/* Speed Control */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    <Gauge className={`w-3.5 h-3.5 ${currentTheme.accentText}`} />
                    <span>Kecepatan Simulasi</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-2xl">
                    {timeScales.map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          onTimeScaleChange(scale);
                        }}
                        className={`min-h-[40px] rounded-xl text-xs font-bold font-mono transition-colors ${
                          timeScale === scale
                            ? currentTheme.activeTabBg
                            : 'text-slate-600 active:bg-white'
                        }`}
                      >
                        {scale === 0.25 ? '0.25×' : `${scale}×`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Camera Presets */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    <Camera className={`w-3.5 h-3.5 ${currentTheme.accentText}`} />
                    <span>Sudut Kamera 3D</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {cameraPresets.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          onCameraChange(preset.key);
                        }}
                        className={`min-h-[40px] rounded-xl border border-slate-200 ${currentTheme.surfaceSubtle} active:bg-white text-xs font-semibold text-slate-800 transition-colors`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bright Theme Switcher */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                    <Palette className={`w-3.5 h-3.5 ${currentTheme.accentText}`} />
                    <span>Tema Warna Cerah</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.values(THEMES).map((t) => {
                      const selected = currentTheme.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            sounds.playAction();
                            onThemeChange(t.id);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                            selected
                              ? `${t.accentSoftBg} ${t.accentSoftBorder} ${t.accentText}`
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="flex items-center -space-x-1 shrink-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                                style={{ backgroundColor: t.swatch }}
                              />
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white shadow-xs"
                                style={{ backgroundColor: t.secondarySwatch }}
                              />
                            </span>
                            <span className="truncate">{t.name}</span>
                          </div>
                          {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sound Effects Toggle */}
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between text-xs font-semibold transition-colors ${
                    soundEnabled
                      ? `${currentTheme.accentSoftBg} ${currentTheme.accentSoftBorder} ${currentTheme.accentText}`
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <VolumeX className="w-4 h-4" />
                    )}
                    <span>Efek Suara Lab</span>
                  </span>
                  <span className="font-bold">{soundEnabled ? 'Aktif' : 'Mati'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact Fixed Bottom Thumb Tab Bar (always flush bottom-0, ~60px) */}
      <nav
        aria-label="Navigasi Cepat Laboratorium HP"
        className={`pointer-events-auto bg-white/95 backdrop-blur-md border-t ${
          activeSheet !== null ? 'border-slate-100' : currentTheme.border
        } pb-safe shadow-[0_-2px_12px_rgba(15,23,42,0.06)]`}
      >
        <div className="grid grid-cols-4 h-[60px] items-center px-1">
          <button
            type="button"
            onClick={() => toggleTab('controls')}
            aria-expanded={activeSheet === 'controls'}
            aria-label="Buka Kontrol Parameter"
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              activeSheet === 'controls'
                ? `${currentTheme.accentText} ${currentTheme.accentSoftBg}`
                : 'text-slate-600 active:bg-slate-100'
            }`}
          >
            <Sliders className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">Kontrol</span>
          </button>

          <button
            type="button"
            onClick={() => toggleTab('data')}
            aria-expanded={activeSheet === 'data'}
            aria-label="Buka Data Pengukuran"
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              activeSheet === 'data'
                ? `${currentTheme.accentText} ${currentTheme.accentSoftBg}`
                : 'text-slate-600 active:bg-slate-100'
            }`}
          >
            <Activity className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">Data</span>
          </button>

          <button
            type="button"
            onClick={() => toggleTab('settings')}
            aria-expanded={activeSheet === 'settings'}
            aria-label="Buka Pengaturan Kamera, Kecepatan, dan Tema"
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              activeSheet === 'settings'
                ? `${currentTheme.accentText} ${currentTheme.accentSoftBg}`
                : 'text-slate-600 active:bg-slate-100'
            }`}
          >
            <Settings2 className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">Atur</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              setSheet(null);
              onOpenTheory();
            }}
            aria-label="Buka Penjelasan Teori, Rumus, dan Simbol Fisika"
            className="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl text-slate-600 active:bg-slate-100 transition-colors"
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[11px] font-semibold leading-none">Rumus</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
