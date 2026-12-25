import React, { useState } from 'react';
import { Sliders, ChevronDown, ChevronUp, PlayCircle } from 'lucide-react';
import { ParamDefinition } from '../types/physics';
import { sounds } from '../utils/soundEffects';
import { ThemeConfig } from '../utils/theme';
import { PhysicsText } from './FormulaView';

interface ControlDockProps {
  paramDefs: ParamDefinition[];
  currentParams: Record<string, any>;
  currentTheme: ThemeConfig;
  isSidebarOpen: boolean;
  onParamChange: (key: string, value: any) => void;
  onTriggerAction: (actionName: string) => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  paramDefs,
  currentParams,
  currentTheme,
  isSidebarOpen,
  onParamChange,
  onTriggerAction,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div
      className={`fixed bottom-4 z-20 transition-all duration-200 select-none px-3 hidden sm:flex flex-col items-center pointer-events-none ${
        isSidebarOpen ? 'left-0 md:left-80 right-0' : 'left-0 right-0'
      }`}
    >
      <div className="w-full max-w-4xl flex flex-col items-center pointer-events-auto">
        {/* Collapse Toggle Tab */}
        <button
          onClick={() => {
            sounds.playClick();
            setIsCollapsed((prev) => !prev);
          }}
          className={`relative z-10 -mb-px px-4 py-1.5 bg-white/95 border border-b-0 ${currentTheme.border} rounded-t-xl text-[11px] font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 shadow-sm backdrop-blur-md transition-colors whitespace-nowrap`}
          aria-label={isCollapsed ? 'Tampilkan Panel Kontrol Parameter' : 'Sembunyikan Panel Kontrol'}
          aria-expanded={!isCollapsed}
        >
          <Sliders className={`w-3.5 h-3.5 ${currentTheme.accentText}`} />
          <span>{isCollapsed ? 'Buka Kontrol' : 'Sembunyikan Kontrol'}</span>
          {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {/* Main Bright Glassmorphic Control Panel */}
        {!isCollapsed && (
          <div
            style={{ '--slider-accent': currentTheme.accentHex } as React.CSSProperties}
            className={`w-full bg-white/95 border ${currentTheme.border} rounded-2xl p-3.5 shadow-lg backdrop-blur-md transition-colors duration-200`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-48 overflow-y-auto pr-0.5">
              {paramDefs.map((def) => {
                if (def.type === 'slider') {
                  const val = currentParams[def.key] ?? def.defaultValue;
                  return (
                    <div
                      key={def.key}
                      className={`${currentTheme.surfaceSubtle} border border-slate-200/70 rounded-xl px-3 py-2.5 flex flex-col justify-between gap-2`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`param-${def.key}`}
                          className="text-[11px] font-semibold text-slate-700 truncate"
                        >
                          <PhysicsText text={def.label} />
                        </label>
                        <span className={`text-[11px] font-bold ${currentTheme.accentText} font-mono whitespace-nowrap shrink-0`}>
                          {val} {def.unit ? <PhysicsText text={def.unit} /> : null}
                        </span>
                      </div>
                      <input
                        id={`param-${def.key}`}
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
                      className={`${currentTheme.surfaceSubtle} border border-slate-200/70 rounded-xl px-3 py-2.5 flex flex-col justify-between gap-1.5`}
                    >
                      <label
                        htmlFor={`param-${def.key}`}
                        className="text-[11px] font-semibold text-slate-700"
                      >
                        <PhysicsText text={def.label} />
                      </label>
                      <select
                        id={`param-${def.key}`}
                        value={val}
                        onChange={(e) => onParamChange(def.key, e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-slate-400"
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
                    <div key={def.key} className="flex items-stretch">
                      <button
                        onClick={() => {
                          sounds.playAction();
                          if (def.actionName) onTriggerAction(def.actionName);
                        }}
                        className={`w-full py-2.5 px-4 ${currentTheme.buttonBg} ${currentTheme.buttonHoverBg} font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap`}
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>{def.label}</span>
                      </button>
                    </div>
                  );
                }

                return null;
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
