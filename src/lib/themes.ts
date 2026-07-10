/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Theme {
  id: string;
  name: string;
  bgMain: string;        // Overall main page background
  bgCard: string;        // Card / Container background
  bgSidebar: string;     // Sidebar background
  border: string;        // Main borders
  textTitle: string;     // Primary headings
  textBody: string;      // Standard text
  textMuted: string;     // Grey / descriptive text
  accent: string;        // Primary brand / button color
  accentHover: string;   // Hover color
  accentText: string;    // Accent text / link color
  accentBadge: string;   // Badge / alert bg
  accentBadgeText: string; // Badge text color
  inputBg: string;       // Text inputs background
  cardHeaderBg: string;  // Card headers background
  buttonText: string;    // Primary button text
}

export const THEMES: Theme[] = [
  {
    id: 'blue',
    name: 'Blue Professional (أزرق محترف)',
    bgMain: 'bg-slate-950 text-slate-100',
    bgCard: 'bg-slate-900/60 border border-slate-800/80 shadow-xl',
    bgSidebar: 'bg-slate-950 border-l border-slate-900',
    border: 'border-slate-800/60',
    textTitle: 'text-white font-black',
    textBody: 'text-slate-200',
    textMuted: 'text-slate-400',
    accent: 'bg-indigo-600',
    accentHover: 'hover:bg-indigo-500',
    accentText: 'text-indigo-400',
    accentBadge: 'bg-indigo-500/10 border border-indigo-500/20',
    accentBadgeText: 'text-indigo-400',
    inputBg: 'bg-slate-900 border border-slate-800 focus:border-indigo-500',
    cardHeaderBg: 'bg-slate-900/40 border-b border-slate-800/60',
    buttonText: 'text-white'
  },
  {
    id: 'green',
    name: 'Green Enterprise (أخضر ريادي)',
    bgMain: 'bg-emerald-950/80 text-emerald-50 min-h-screen',
    bgCard: 'bg-emerald-900/30 border border-emerald-800/40 shadow-xl backdrop-blur-md',
    bgSidebar: 'bg-emerald-950 border-l border-emerald-900/60',
    border: 'border-emerald-900/30',
    textTitle: 'text-white font-bold',
    textBody: 'text-emerald-100',
    textMuted: 'text-emerald-300/70',
    accent: 'bg-emerald-600',
    accentHover: 'hover:bg-emerald-500',
    accentText: 'text-emerald-400',
    accentBadge: 'bg-emerald-500/10 border border-emerald-500/20',
    accentBadgeText: 'text-emerald-300',
    inputBg: 'bg-emerald-900/40 border border-emerald-800/50 focus:border-emerald-500',
    cardHeaderBg: 'bg-emerald-900/20 border-b border-emerald-900/30',
    buttonText: 'text-white'
  },
  {
    id: 'dark',
    name: 'Dark Mode (الوضع الداكن المتكامل)',
    bgMain: 'bg-black text-slate-100 min-h-screen',
    bgCard: 'bg-neutral-900/80 border border-neutral-800 shadow-2xl',
    bgSidebar: 'bg-neutral-950 border-l border-neutral-900',
    border: 'border-neutral-800/80',
    textTitle: 'text-white font-black',
    textBody: 'text-neutral-200',
    textMuted: 'text-neutral-400',
    accent: 'bg-violet-600',
    accentHover: 'hover:bg-violet-500',
    accentText: 'text-violet-400',
    accentBadge: 'bg-violet-500/10 border border-violet-500/20',
    accentBadgeText: 'text-violet-400',
    inputBg: 'bg-neutral-950 border border-neutral-800 focus:border-violet-500',
    cardHeaderBg: 'bg-neutral-900/60 border-b border-neutral-800',
    buttonText: 'text-white'
  },
  {
    id: 'light',
    name: 'Light Mode (الوضع المضيء المريح)',
    bgMain: 'bg-slate-50 text-slate-800 min-h-screen',
    bgCard: 'bg-white border border-slate-200 shadow-md',
    bgSidebar: 'bg-slate-900 border-l border-slate-800 text-slate-100', // Let's keep sidebar dark or clean for premium contrast
    border: 'border-slate-200',
    textTitle: 'text-slate-950 font-extrabold',
    textBody: 'text-slate-700',
    textMuted: 'text-slate-500',
    accent: 'bg-indigo-600',
    accentHover: 'hover:bg-indigo-700',
    accentText: 'text-indigo-600',
    accentBadge: 'bg-indigo-50/80 border border-indigo-100',
    accentBadgeText: 'text-indigo-600',
    inputBg: 'bg-slate-100/60 border border-slate-300 focus:border-indigo-600 focus:bg-white',
    cardHeaderBg: 'bg-slate-50 border-b border-slate-200',
    buttonText: 'text-white'
  },
  {
    id: 'purple',
    name: 'Purple Corporate (بنفسجي مؤسسي)',
    bgMain: 'bg-slate-950 text-slate-100 min-h-screen',
    bgCard: 'bg-purple-950/20 border border-purple-900/40 shadow-xl',
    bgSidebar: 'bg-slate-950 border-l border-purple-950',
    border: 'border-purple-900/30',
    textTitle: 'text-white font-bold',
    textBody: 'text-purple-100',
    textMuted: 'text-purple-300/70',
    accent: 'bg-fuchsia-700',
    accentHover: 'hover:bg-fuchsia-600',
    accentText: 'text-fuchsia-400',
    accentBadge: 'bg-fuchsia-500/10 border border-fuchsia-500/20',
    accentBadgeText: 'text-fuchsia-300',
    inputBg: 'bg-purple-950/30 border border-purple-900/40 focus:border-fuchsia-500',
    cardHeaderBg: 'bg-purple-950/10 border-b border-purple-900/30',
    buttonText: 'text-white'
  },
  {
    id: 'gray',
    name: 'Gray Modern (رمادي عصري)',
    bgMain: 'bg-zinc-900 text-zinc-100 min-h-screen',
    bgCard: 'bg-zinc-800/50 border border-zinc-700/60 shadow-xl',
    bgSidebar: 'bg-zinc-950 border-l border-zinc-800',
    border: 'border-zinc-700/50',
    textTitle: 'text-white font-extrabold',
    textBody: 'text-zinc-200',
    textMuted: 'text-zinc-400',
    accent: 'bg-slate-700',
    accentHover: 'hover:bg-slate-600',
    accentText: 'text-zinc-300',
    accentBadge: 'bg-zinc-700/30 border border-zinc-600',
    accentBadgeText: 'text-zinc-200',
    inputBg: 'bg-zinc-900/80 border border-zinc-700 focus:border-zinc-500',
    cardHeaderBg: 'bg-zinc-800/30 border-b border-zinc-700/50',
    buttonText: 'text-white'
  }
];

export const getTheme = (id: string): Theme => {
  return THEMES.find(t => t.id === id) || THEMES[0];
};
