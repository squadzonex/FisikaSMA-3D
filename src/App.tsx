import React, { useEffect, useRef, useState, useCallback } from 'react';
import { PhysicsLabManager, CameraPreset } from './core/PhysicsLabManager';
import { createAllPhysicsModules } from './modules';
import { SimulationModule } from './types/physics';
import { Header } from './components/Header';
import { CurriculumSidebar } from './components/CurriculumSidebar';
import { ControlDock } from './components/ControlDock';
import { TelemetryHUD } from './components/TelemetryHUD';
import { TheoryModal } from './components/TheoryModal';
import { MobileBottomDock } from './components/MobileBottomDock';
import { sounds } from './utils/soundEffects';
import { THEMES, ThemeId } from './utils/theme';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<PhysicsLabManager | null>(null);

  const modulesRef = useRef<SimulationModule[]>(createAllPhysicsModules());
  const modules = modulesRef.current;

  const [themeId, setThemeId] = useState<ThemeId>('sky-breeze');
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [currentParams, setCurrentParams] = useState<Record<string, any>>({});
  const [telemetry, setTelemetry] = useState<Record<string, any>>({});
  const [isRunning, setIsRunning] = useState(true);
  const [timeScale, setTimeScale] = useState(1.0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [resetToast, setResetToast] = useState(false);
  const resetToastTimerRef = useRef<number | null>(null);

  const currentTheme = THEMES[themeId];
  const activeModule = modules[activeModuleIndex] || modules[0];

  const lastTelemetryUpdateRef = useRef(0);
  const handleTelemetry = useCallback((tele: Record<string, any>, force = false) => {
    const now = performance.now();
    if (force || now - lastTelemetryUpdateRef.current > 80) {
      lastTelemetryUpdateRef.current = now;
      setTelemetry({ ...tele });
    }
  }, []);

  useEffect(() => {
    if (!canvasMountRef.current) return;

    const manager = new PhysicsLabManager(canvasMountRef.current);
    managerRef.current = manager;
    manager.setTelemetryCallback(handleTelemetry);
    manager.setTheme(THEMES['sky-breeze']);

    const urlParams = new URLSearchParams(window.location.search);
    const modParam = parseInt(urlParams.get('module') || '1', 10);
    const targetIdx = Math.max(0, Math.min(modules.length - 1, modParam - 1));

    setActiveModuleIndex(targetIdx);
    const initialMod = modules[targetIdx];
    const initialParams = initialMod.getDefaultParams();
    setCurrentParams(initialParams);
    manager.loadModule(initialMod, initialParams);

    return () => {
      if (resetToastTimerRef.current) {
        window.clearTimeout(resetToastTimerRef.current);
      }
      manager.dispose();
      managerRef.current = null;
    };
  }, [modules, handleTelemetry]);

  const handleThemeChange = useCallback((newId: ThemeId) => {
    setThemeId(newId);
    if (managerRef.current) {
      managerRef.current.setTheme(THEMES[newId]);
    }
  }, []);

  const handleSelectModule = useCallback(
    (mod: SimulationModule) => {
      const idx = modules.findIndex((m) => m.id === mod.id);
      if (idx !== -1 && idx !== activeModuleIndex) {
        setActiveModuleIndex(idx);
        const defaultParams = mod.getDefaultParams();
        setCurrentParams(defaultParams);

        if (managerRef.current) {
          managerRef.current.loadModule(mod, defaultParams);
        }
      }
    },
    [modules, activeModuleIndex]
  );

  const handleParamChange = useCallback((key: string, value: any) => {
    setCurrentParams((prev) => {
      const next = { ...prev, [key]: value };
      if (managerRef.current) {
        managerRef.current.updateParams(next);
      }
      return next;
    });
  }, []);

  const handleTriggerAction = useCallback((actionName: string) => {
    if (managerRef.current) {
      managerRef.current.triggerAction(actionName);
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsRunning((prev) => {
      const next = !prev;
      if (managerRef.current) {
        managerRef.current.setRunning(next);
      }
      return next;
    });
  }, []);

  const handleTimeScaleChange = useCallback((scale: number) => {
    setTimeScale(scale);
    if (managerRef.current) {
      managerRef.current.setTimeScale(scale);
    }
  }, []);

  const handleReset = useCallback(() => {
    const defaultParams = activeModule.getDefaultParams();
    setCurrentParams(defaultParams);
    setTimeScale(1.0);
    if (managerRef.current) {
      managerRef.current.resetSimulation(defaultParams);
    }
    setResetToast(true);
    if (resetToastTimerRef.current) {
      window.clearTimeout(resetToastTimerRef.current);
    }
    resetToastTimerRef.current = window.setTimeout(() => {
      setResetToast(false);
    }, 2200);
  }, [activeModule]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      sounds.enabled = next;
      return next;
    });
  }, []);

  const handleCameraChange = useCallback((preset: CameraPreset) => {
    if (managerRef.current) {
      managerRef.current.setCameraPreset(preset);
    }
  }, []);

  return (
    <div className={`relative w-screen h-[100dvh] overflow-hidden ${currentTheme.pageBg} ${currentTheme.textPrimary} select-none transition-colors duration-200`}>
      {/* 3D WebGL Canvas Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="threejs-canvas-mount"
        className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
      />

      {/* Top Header Navigation */}
      <Header
        activeModule={activeModule}
        isRunning={isRunning}
        timeScale={timeScale}
        soundEnabled={soundEnabled}
        isSidebarOpen={isSidebarOpen}
        currentTheme={currentTheme}
        onThemeChange={handleThemeChange}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        onTogglePlay={handleTogglePlay}
        onTimeScaleChange={handleTimeScaleChange}
        onReset={handleReset}
        onToggleSound={handleToggleSound}
        onCameraChange={handleCameraChange}
        onOpenTheory={() => setIsTheoryOpen(true)}
      />

      {/* Subtle Module Intro Label (Top-Left, hidden when sidebar open) */}
      {!isSidebarOpen && (
        <div className="fixed top-20 left-4 z-10 pointer-events-none hidden lg:block max-w-xs">
          <div className={`${currentTheme.surface} border ${currentTheme.border} rounded-2xl px-4 py-3 shadow-sm backdrop-blur-md`}>
            <div className="text-[11px] font-semibold text-slate-500">
              <span className={currentTheme.accentText}>Kelas {activeModule.grade}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{activeModule.category}</span>
            </div>
            <div className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
              {activeModule.title}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Seret untuk putar · Scroll untuk zoom
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Curriculum Sidebar */}
      <CurriculumSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        modules={modules}
        activeModuleId={activeModule.id}
        currentTheme={currentTheme}
        onSelectModule={handleSelectModule}
      />

      {/* Real-time Measurement HUD (Top-Right, tablet & desktop) */}
      <TelemetryHUD
        telemetry={telemetry}
        moduleTitle={activeModule.title}
        currentTheme={currentTheme}
      />

      {/* Interactive Parameter Control Dock (Bottom Center, tablet & desktop) */}
      <ControlDock
        paramDefs={activeModule.getParamDefinitions()}
        currentParams={currentParams}
        currentTheme={currentTheme}
        isSidebarOpen={isSidebarOpen}
        onParamChange={handleParamChange}
        onTriggerAction={handleTriggerAction}
      />

      {/* Ergonomic Mobile Bottom Navigation & Expandable Sheets (< sm) */}
      <MobileBottomDock
        paramDefs={activeModule.getParamDefinitions()}
        currentParams={currentParams}
        telemetry={telemetry}
        timeScale={timeScale}
        soundEnabled={soundEnabled}
        currentTheme={currentTheme}
        moduleTitle={activeModule.title}
        onParamChange={handleParamChange}
        onTriggerAction={handleTriggerAction}
        onTimeScaleChange={handleTimeScaleChange}
        onCameraChange={handleCameraChange}
        onThemeChange={handleThemeChange}
        onToggleSound={handleToggleSound}
        onOpenTheory={() => setIsTheoryOpen(true)}
        onSheetOpenChange={(isOpen) => {
          if (managerRef.current && window.innerWidth < 640) {
            managerRef.current.setVerticalShiftFraction(isOpen ? 0.22 : 0.0);
          }
        }}
      />

      {/* Subtle Reset Feedback Toast */}
      {resetToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-[68px] sm:top-[76px] left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-white/95 border ${currentTheme.accentSoftBorder} ${currentTheme.accentText} text-xs font-semibold shadow-md backdrop-blur-md pointer-events-none whitespace-nowrap`}
        >
          Simulasi diatur ulang
        </div>
      )}

      {/* Theory, KaTeX Formulas & Kamus Simbol Fisika Modal */}
      <TheoryModal
        isOpen={isTheoryOpen}
        onClose={() => setIsTheoryOpen(false)}
        theory={activeModule.getTheory()}
        moduleNumber={activeModule.number}
        currentTheme={currentTheme}
      />
    </div>
  );
}
