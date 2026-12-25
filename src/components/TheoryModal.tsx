import React, { useEffect, useState, useMemo } from 'react';
import { X, BookOpen, Lightbulb, Compass, Sigma, Search } from 'lucide-react';
import { TheoryInfo } from '../types/physics';
import { sounds } from '../utils/soundEffects';
import { ThemeConfig } from '../utils/theme';
import { FormulaView, PhysicsText } from './FormulaView';
import { PHYSICS_SYMBOLS, SymbolCategory } from '../data/physicsSymbols';

interface TheoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  theory: TheoryInfo;
  moduleNumber: number;
  currentTheme: ThemeConfig;
}

type ModalTab = 'formulas' | 'symbols';

export const TheoryModal: React.FC<TheoryModalProps> = ({
  isOpen,
  onClose,
  theory,
  moduleNumber,
  currentTheme,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('formulas');
  const [symbolFilter, setSymbolFilter] = useState<SymbolCategory | 'Semua'>('Semua');
  const [symbolSearch, setSymbolSearch] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredSymbols = useMemo(() => {
    const q = symbolSearch.toLowerCase().trim();
    return PHYSICS_SYMBOLS.filter((entry) => {
      const matchCat = symbolFilter === 'Semua' || entry.category === symbolFilter;
      const matchQuery =
        !q ||
        entry.symbol.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q) ||
        entry.meaning.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [symbolFilter, symbolSearch]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/35 backdrop-blur-sm select-none"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="theory-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`bg-white border ${currentTheme.border} border-b-0 sm:border-b w-full max-w-3xl max-h-[90dvh] sm:max-h-[86vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden`}
      >
        {/* Mobile grab indicator */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
              <span className={`font-semibold ${currentTheme.accentText}`}>Modul {moduleNumber}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{theory.topic}</span>
            </div>
            <h2 id="theory-modal-title" className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
              <PhysicsText text={theory.title} />
            </h2>
          </div>
          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors shrink-0"
            aria-label="Tutup Jendela Teori"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Tab Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 bg-slate-50/60 shrink-0">
          <div className="grid grid-cols-2 sm:inline-flex items-center bg-slate-200/70 p-1 rounded-xl gap-1 w-full sm:w-auto">
            <button
              onClick={() => {
                sounds.playClick();
                setActiveTab('formulas');
              }}
              className={`flex-1 sm:flex-initial min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'formulas' ? currentTheme.activeTabBg : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Konsep & Rumus</span>
            </button>
            <button
              onClick={() => {
                sounds.playClick();
                setActiveTab('symbols');
              }}
              className={`flex-1 sm:flex-initial min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'symbols' ? currentTheme.activeTabBg : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sigma className="w-3.5 h-3.5 shrink-0" />
              <span>Kamus Simbol ({PHYSICS_SYMBOLS.length})</span>
            </button>
          </div>
        </div>

        {/* Body */}
        {activeTab === 'formulas' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 sm:space-y-6 text-slate-700 text-sm leading-relaxed select-text">
            {/* Concept */}
            <section>
              <h3 className={`flex items-center gap-2 text-xs font-bold ${currentTheme.accentText} mb-2`}>
                <BookOpen className="w-4 h-4" />
                <span>Konsep & Landasan Teori</span>
              </h3>
              <p className={`${currentTheme.surfaceSubtle} border border-slate-200/70 p-4 rounded-xl text-slate-800`}>
                <PhysicsText text={theory.concept} />
              </p>
            </section>

            {/* Real KaTeX Formulas */}
            <section>
              <h3 className={`flex items-center gap-2 text-xs font-bold ${currentTheme.accentText} mb-2.5`}>
                <Sigma className="w-4 h-4" />
                <span>Rumus Fisika Utama</span>
              </h3>
              <div className="space-y-3">
                {theory.formulas.map((f, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                      <span className="font-bold text-slate-900 text-sm">
                        <PhysicsText text={f.name} />
                      </span>
                      <span className="text-xs text-slate-500">
                        <PhysicsText text={f.description} />
                      </span>
                    </div>
                    <div
                      className={`px-4 py-3 ${currentTheme.formulaBg} border ${currentTheme.formulaBorder} ${currentTheme.formulaText} rounded-xl overflow-x-auto flex items-center justify-center`}
                    >
                      <FormulaView latex={f.formula} displayMode={false} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Real World Application */}
            <section>
              <h3 className="flex items-center gap-2 text-xs font-bold text-amber-700 mb-2">
                <Lightbulb className="w-4 h-4" />
                <span>Penerapan di Kehidupan & Teknologi</span>
              </h3>
              <p className="bg-amber-50/80 border border-amber-200/80 p-4 rounded-xl text-amber-950 text-sm">
                <PhysicsText text={theory.realWorldApplication} />
              </p>
            </section>

            {/* Guide */}
            <section>
              <h3 className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-2">
                <Compass className="w-4 h-4" />
                <span>Tips Eksperimen</span>
              </h3>
              <ul className="list-disc list-inside space-y-1.5 text-slate-600 text-xs bg-slate-50 border border-slate-200/70 p-4 rounded-xl">
                <li>Geser slider parameter di panel bawah untuk melihat perubahan grafik dan vektor 3D secara langsung.</li>
                <li>Seret kanvas 3D untuk memutar sudut pandang, lalu gunakan scroll mouse untuk memperbesar/memperkecil.</li>
                <li>Amati nilai besaran real-time (dengan simbol standar fisika seperti θ, ω, τ, ρ, Δt, Eₖ, Eₚ) di kanan atas.</li>
                <li>Gunakan mode gerak lambat 0.25× atau 0.5× saat ingin mengamati momen tumbukan atau osilasi cepat.</li>
              </ul>
            </section>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 select-text">
            {/* Search & category filters */}
            <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={symbolSearch}
                  onChange={(e) => setSymbolSearch(e.target.value)}
                  placeholder="Cari simbol (mis. theta, rho, torsi)..."
                  aria-label="Cari simbol fisika"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-400"
                />
              </div>

              <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
                {(['Semua', 'Huruf Yunani', 'Vektor & Operator', 'Konstanta & Satuan'] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        sounds.playClick();
                        setSymbolFilter(cat);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        symbolFilter === cat
                          ? currentTheme.activeTabBg
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Symbol Reference Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredSymbols.map((entry) => (
                <div
                  key={entry.name}
                  className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`min-w-11 h-10 px-2 rounded-lg ${currentTheme.formulaBg} border ${currentTheme.formulaBorder} ${currentTheme.accentText} font-serif text-lg font-bold flex items-center justify-center shrink-0`}
                      >
                        {entry.symbol}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{entry.name}</div>
                        <div className="text-[11px] text-slate-500">{entry.category}</div>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{entry.meaning}</p>
                  <div className={`px-3 py-1.5 ${currentTheme.surfaceSubtle} rounded-lg text-slate-900 overflow-x-auto`}>
                    <FormulaView latex={entry.exampleLatex} />
                  </div>
                </div>
              ))}
            </div>
            {filteredSymbols.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-500">
                Simbol “{symbolSearch}” tidak ditemukan.
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 pb-safe border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500 hidden sm:inline">
            Tekan Esc untuk kembali ke ruang laboratorium 3D
          </span>
          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className={`w-full sm:w-auto sm:ml-auto min-h-[44px] sm:min-h-0 px-5 py-2.5 sm:py-2 ${currentTheme.buttonBg} ${currentTheme.buttonHoverBg} font-bold text-xs rounded-xl transition-colors`}
          >
            Tutup & Lanjutkan Praktikum
          </button>
        </div>
      </div>
    </div>
  );
};
