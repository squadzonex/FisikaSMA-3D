import React, { useState, useMemo } from 'react';
import { X, Search, GraduationCap } from 'lucide-react';
import { SimulationModule, GradeLevel } from '../types/physics';
import { sounds } from '../utils/soundEffects';
import { ThemeConfig } from '../utils/theme';
import { PhysicsText } from './FormulaView';

interface CurriculumSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  modules: SimulationModule[];
  activeModuleId: string;
  currentTheme: ThemeConfig;
  onSelectModule: (module: SimulationModule) => void;
}

export const CurriculumSidebar: React.FC<CurriculumSidebarProps> = ({
  isOpen,
  onClose,
  modules,
  activeModuleId,
  currentTheme,
  onSelectModule,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredModules = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return modules.filter((m) => {
      const matchGrade = selectedGrade === 'ALL' || m.grade === selectedGrade;
      const matchSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.subtitle.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q);
      return matchGrade && matchSearch;
    });
  }, [modules, selectedGrade, searchQuery]);

  const gradeCounts = useMemo(
    () => ({
      ALL: modules.length,
      X: modules.filter((m) => m.grade === 'X').length,
      XI: modules.filter((m) => m.grade === 'XI').length,
      XII: modules.filter((m) => m.grade === 'XII').length,
    }),
    [modules]
  );

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 top-14 sm:top-16 z-[35] bg-slate-900/25 backdrop-blur-[1px] md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Daftar Modul Kurikulum Fisika SMA"
        className={`fixed top-14 sm:top-16 left-0 bottom-0 z-40 w-[86vw] max-w-80 bg-white/97 backdrop-blur-md border-r ${currentTheme.border} flex flex-col transition-transform duration-200 ease-out shadow-xl pb-safe ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl ${currentTheme.accentSoftBg} ${currentTheme.accentText} flex items-center justify-center`}>
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Kurikulum Fisika SMA</h2>
              <p className="text-[11px] text-slate-500">18 eksperimen interaktif 3D</p>
            </div>
          </div>
          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Tutup Menu Kurikulum"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="px-3.5 py-2.5 border-b border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari topik, rumus, atau bab..."
              aria-label="Cari modul fisika"
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-400 transition-colors"
            />
          </div>
        </div>

        {/* Interactive Grade Filter Tabs */}
        <div className="p-2.5 border-b border-slate-100">
          <div className="grid grid-cols-[1.35fr_1fr_1fr_1fr] gap-1 bg-slate-100/90 p-1 rounded-xl text-[11px]">
            {(['ALL', 'X', 'XI', 'XII'] as const).map((grade) => (
              <button
                key={grade}
                onClick={() => {
                  sounds.playClick();
                  setSelectedGrade(grade);
                }}
                className={`py-1.5 px-1 rounded-lg font-semibold text-center transition-colors whitespace-nowrap ${
                  selectedGrade === grade
                    ? currentTheme.activeTabBg
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {grade === 'ALL' ? 'Semua' : grade}{' '}
                <span className="opacity-75">({gradeCounts[grade]})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Module List — Zero-pill clean unboxed metadata */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {filteredModules.length === 0 ? (
            <div className="text-center py-10 px-4 text-slate-500 text-xs">
              Tidak ada modul yang cocok dengan “{searchQuery}”.
            </div>
          ) : (
            filteredModules.map((m) => {
              const isActive = m.id === activeModuleId;
              const gradeColor =
                m.grade === 'X'
                  ? currentTheme.gradeXText
                  : m.grade === 'XI'
                  ? currentTheme.gradeXIText
                  : currentTheme.gradeXIIText;

              return (
                <button
                  key={m.id}
                  onClick={() => {
                    sounds.playAction();
                    onSelectModule(m);
                    if (window.innerWidth < 768) {
                      onClose();
                    }
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    isActive
                      ? `${currentTheme.accentSoftBg} ${currentTheme.accentSoftBorder}`
                      : 'bg-white hover:bg-slate-50 border-transparent hover:border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1">
                    <span className={`font-semibold ${gradeColor}`}>Kelas {m.grade}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{m.category}</span>
                  </div>
                  <h3
                    className={`text-xs font-bold leading-snug ${
                      isActive ? currentTheme.accentText : 'text-slate-900'
                    }`}
                  >
                    {m.number}. <PhysicsText text={m.title} />
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    <PhysicsText text={m.subtitle} />
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Clean Footer */}
        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Kurikulum Merdeka & K13</span>
          <span className="font-mono font-semibold text-slate-700">{modules.length} modul</span>
        </div>
      </aside>
    </>
  );
};
