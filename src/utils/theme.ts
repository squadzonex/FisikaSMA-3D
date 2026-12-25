export type ThemeId = 'sky-breeze' | 'matcha-fresh' | 'berry-pop' | 'peach-sunny';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  shortLabel: string;
  swatch: string;
  secondarySwatch: string;
  pageBg: string;
  surface: string;
  surfaceSubtle: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentHex: string;
  accentText: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  activeTabBg: string;
  buttonBg: string;
  buttonHoverBg: string;
  gradeXText: string;
  gradeXIText: string;
  gradeXIIText: string;
  formulaBg: string;
  formulaBorder: string;
  formulaText: string;
  // 3D studio colors
  sceneBg: number;
  fogColor: number;
  groundColor: number;
  gridLineColor: number;
  gridCenterColor: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  'sky-breeze': {
    id: 'sky-breeze',
    name: 'Langit Cerah',
    shortLabel: 'Langit',
    swatch: '#0284c7',
    secondarySwatch: '#f97316',
    pageBg: 'bg-[#eef5ff]',
    surface: 'bg-white/92',
    surfaceSubtle: 'bg-[#f4f8ff]',
    border: 'border-sky-200/80',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    accentHex: '#0284c7',
    accentText: 'text-sky-700',
    accentSoftBg: 'bg-sky-50',
    accentSoftBorder: 'border-sky-200',
    activeTabBg: 'bg-sky-600 text-white shadow-sm',
    buttonBg: 'bg-sky-600 text-white shadow-sm shadow-sky-600/20',
    buttonHoverBg: 'hover:bg-sky-700',
    gradeXText: 'text-sky-700',
    gradeXIText: 'text-teal-700',
    gradeXIIText: 'text-orange-700',
    formulaBg: 'bg-sky-50/90',
    formulaBorder: 'border-sky-200/90',
    formulaText: 'text-sky-950',
    sceneBg: 0xeef5ff,
    fogColor: 0xeef5ff,
    groundColor: 0xe1edfc,
    gridLineColor: 0xc2d7f2,
    gridCenterColor: 0x0284c7,
    hemiSkyColor: 0xffffff,
    hemiGroundColor: 0xbdd4f0,
  },
  'matcha-fresh': {
    id: 'matcha-fresh',
    name: 'Matcha Segar',
    shortLabel: 'Matcha',
    swatch: '#059669',
    secondarySwatch: '#eab308',
    pageBg: 'bg-[#effaf5]',
    surface: 'bg-white/92',
    surfaceSubtle: 'bg-[#f3fbf7]',
    border: 'border-emerald-200/80',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    accentHex: '#059669',
    accentText: 'text-emerald-700',
    accentSoftBg: 'bg-emerald-50',
    accentSoftBorder: 'border-emerald-200',
    activeTabBg: 'bg-emerald-600 text-white shadow-sm',
    buttonBg: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20',
    buttonHoverBg: 'hover:bg-emerald-700',
    gradeXText: 'text-emerald-700',
    gradeXIText: 'text-cyan-700',
    gradeXIIText: 'text-amber-700',
    formulaBg: 'bg-emerald-50/90',
    formulaBorder: 'border-emerald-200/90',
    formulaText: 'text-emerald-950',
    sceneBg: 0xeffaf5,
    fogColor: 0xeffaf5,
    groundColor: 0xdcf2e8,
    gridLineColor: 0xb4dfc9,
    gridCenterColor: 0x059669,
    hemiSkyColor: 0xffffff,
    hemiGroundColor: 0xb7dfd0,
  },
  'berry-pop': {
    id: 'berry-pop',
    name: 'Berry Pastel',
    shortLabel: 'Berry',
    swatch: '#7c3aed',
    secondarySwatch: '#ec4899',
    pageBg: 'bg-[#f5f2ff]',
    surface: 'bg-white/92',
    surfaceSubtle: 'bg-[#faf8ff]',
    border: 'border-violet-200/80',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    accentHex: '#7c3aed',
    accentText: 'text-violet-700',
    accentSoftBg: 'bg-violet-50',
    accentSoftBorder: 'border-violet-200',
    activeTabBg: 'bg-violet-600 text-white shadow-sm',
    buttonBg: 'bg-violet-600 text-white shadow-sm shadow-violet-600/20',
    buttonHoverBg: 'hover:bg-violet-700',
    gradeXText: 'text-indigo-700',
    gradeXIText: 'text-violet-700',
    gradeXIIText: 'text-pink-700',
    formulaBg: 'bg-violet-50/90',
    formulaBorder: 'border-violet-200/90',
    formulaText: 'text-violet-950',
    sceneBg: 0xf5f2ff,
    fogColor: 0xf5f2ff,
    groundColor: 0xebe5fc,
    gridLineColor: 0xd2c3f3,
    gridCenterColor: 0x7c3aed,
    hemiSkyColor: 0xffffff,
    hemiGroundColor: 0xd1c6ed,
  },
  'peach-sunny': {
    id: 'peach-sunny',
    name: 'Mentari Pagi',
    shortLabel: 'Mentari',
    swatch: '#ea580c',
    secondarySwatch: '#0d9488',
    pageBg: 'bg-[#fff6ee]',
    surface: 'bg-white/92',
    surfaceSubtle: 'bg-[#fff9f3]',
    border: 'border-orange-200/80',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    accentHex: '#ea580c',
    accentText: 'text-orange-700',
    accentSoftBg: 'bg-orange-50',
    accentSoftBorder: 'border-orange-200',
    activeTabBg: 'bg-orange-600 text-white shadow-sm',
    buttonBg: 'bg-orange-600 text-white shadow-sm shadow-orange-600/20',
    buttonHoverBg: 'hover:bg-orange-700',
    gradeXText: 'text-teal-700',
    gradeXIText: 'text-amber-700',
    gradeXIIText: 'text-orange-700',
    formulaBg: 'bg-orange-50/90',
    formulaBorder: 'border-orange-200/90',
    formulaText: 'text-orange-950',
    sceneBg: 0xfff6ee,
    fogColor: 0xfff6ee,
    groundColor: 0xfce9d7,
    gridLineColor: 0xf0cdb0,
    gridCenterColor: 0xea580c,
    hemiSkyColor: 0xffffff,
    hemiGroundColor: 0xedd1ba,
  },
};
