import React, { useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { ThemeConfig } from '../utils/theme';
import { PhysicsText } from './FormulaView';

interface TelemetryHUDProps {
  telemetry: Record<string, any>;
  moduleTitle: string;
  currentTheme: ThemeConfig;
}

export const TelemetryHUD: React.FC<TelemetryHUDProps> = ({ telemetry, currentTheme }) => {
  const [isOpen, setIsOpen] = useState(true);

  const entries = Object.entries(telemetry);
  if (entries.length === 0) return null;

  return (
    <div className="fixed top-20 right-4 z-20 w-72 select-none hidden sm:block">
      <div
        className={`${currentTheme.surface} border ${currentTheme.border} rounded-2xl shadow-lg overflow-hidden backdrop-blur-md transition-colors duration-200`}
      >
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          className="w-full px-3.5 py-2.5 bg-white/80 hover:bg-slate-50 flex items-center justify-between border-b border-slate-100 transition-colors"
          aria-label={isOpen ? 'Sembunyikan Data Pengukuran' : 'Buka Data Pengukuran'}
          aria-expanded={isOpen}
        >
          <div className="flex items-center gap-2">
            <Activity className={`w-4 h-4 ${currentTheme.accentText}`} />
            <span className="text-xs font-bold text-slate-900">Data Pengukuran</span>
          </div>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {isOpen && (
          <div className="px-3.5 py-2.5 space-y-1 max-h-[calc(100vh-20rem)] overflow-y-auto">
            {entries.map(([key, val]) => {
              const strVal = String(val);
              const isLongText = strVal.length > 22;

              if (isLongText) {
                return (
                  <div
                    key={key}
                    className="py-1.5 border-b border-slate-100 last:border-b-0 text-xs flex flex-col gap-0.5"
                  >
                    <span className="text-slate-500 font-medium">
                      <PhysicsText text={key} />
                    </span>
                    <span className={`font-semibold ${currentTheme.accentText} leading-snug`}>
                      <PhysicsText text={strVal} />
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={key}
                  className="flex items-baseline justify-between gap-2 py-1 border-b border-slate-100 last:border-b-0 text-xs"
                >
                  <span className="text-slate-600 font-medium min-w-0 truncate">
                    <PhysicsText text={key} />
                  </span>
                  <span className={`font-semibold ${currentTheme.accentText} font-mono text-right whitespace-nowrap shrink-0`}>
                    <PhysicsText text={strVal} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
