import type { ThemePalette } from './theme-types';

const minimalModernTheme: ThemePalette = {
  label: 'Minimal Modern',
  description: 'Bersih, rapi, dan fokus pada informasi usaha.',
  pageBg: 'bg-gradient-to-br from-slate-100 via-indigo-50/50 to-sky-50/60 text-slate-900',
  topBar: 'bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500',
  cardBorder: 'border-slate-200',
  heroBg: 'bg-gradient-to-r from-indigo-50/90 via-sky-50/70 to-white',
  badgeBg: 'bg-indigo-600 text-white',
  titleFont: 'font-sans',
  titleColor: 'text-slate-900',
  bodyColor: 'text-slate-600',
  primaryBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20',
  secondaryBtn: 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-800',
  waCopyBtn: 'border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900',
  infoCard1: 'border-indigo-200/80 bg-indigo-50/60 text-slate-900',
  infoCard2: 'border-sky-200/80 bg-sky-50/60 text-slate-900',
  infoCard3: 'border-slate-200 bg-slate-50 text-slate-900',
  countPill: 'bg-indigo-100 text-indigo-800',
};

export default minimalModernTheme;
