import type { AsciiPalette } from '../types/settings';

export interface AsciiPaletteMeta {
  id: AsciiPalette;
  label: string;
  short: string;
  description: string;
  bg: string;
  accent: string;
  swatch: string;
  border: string;
}

export const ASCII_PALETTES: AsciiPaletteMeta[] = [
  {
    id: 'monochrome',
    label: 'Deep Monochrome',
    short: 'Mono',
    description: 'Deep obsidian canvas with crisp chalk-white ink',
    bg: '#09090b',
    accent: '#f4f4f5',
    swatch: '#e4e4e7',
    border: 'rgba(244, 244, 245, 0.34)',
  },
  {
    id: 'amber',
    label: 'Warm Amber',
    short: 'Amber',
    description: 'Classic warm monochrome amber terminal',
    bg: '#0c0905',
    accent: '#fbbf24',
    swatch: '#f59e0b',
    border: 'rgba(251, 191, 36, 0.36)',
  },
  {
    id: 'ice',
    label: 'Cold Ice',
    short: 'Ice',
    description: 'Deep midnight slate with crisp ice-blue ink',
    bg: '#060a10',
    accent: '#7dd3fc',
    swatch: '#38bdf8',
    border: 'rgba(125, 211, 252, 0.36)',
  },
  {
    id: 'phosphor',
    label: 'Phosphor Green',
    short: 'Green',
    description: 'Retro CRT phosphor green terminal',
    bg: '#050a07',
    accent: '#6ee7b7',
    swatch: '#34d399',
    border: 'rgba(110, 231, 183, 0.36)',
  },
  {
    id: 'paper',
    label: 'Monochrome Paper',
    short: 'Paper',
    description: 'High-contrast black ink on crisp light paper',
    bg: '#f5f5f3',
    accent: '#18181b',
    swatch: '#27272a',
    border: 'rgba(24, 24, 27, 0.34)',
  },
];

export function getAsciiPaletteMeta(id: AsciiPalette): AsciiPaletteMeta {
  return ASCII_PALETTES.find((p) => p.id === id) ?? ASCII_PALETTES[0];
}
