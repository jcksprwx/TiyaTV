import { AccentThemeOption } from '@/types';

export interface AccentThemeMeta {
  id: AccentThemeOption;
  name: string;
  primaryHex: string;
  secondaryHex: string;
}

export const ACCENT_THEMES: AccentThemeMeta[] = [
  {
    id: 'violet',
    name: 'Electric Violet',
    primaryHex: '#8B5CF6',
    secondaryHex: '#3B82F6',
  },
  {
    id: 'crimson',
    name: 'Crimson Cinema',
    primaryHex: '#EF4444',
    secondaryHex: '#F43F5E',
  },
  {
    id: 'ocean',
    name: 'Oceanic Cyan',
    primaryHex: '#06B6D4',
    secondaryHex: '#3B82F6',
  },
  {
    id: 'emerald',
    name: 'Emerald Pulse',
    primaryHex: '#10B981',
    secondaryHex: '#14B8A6',
  },
  {
    id: 'amber',
    name: 'Sunset Amber',
    primaryHex: '#F59E0B',
    secondaryHex: '#EF4444',
  },
  {
    id: 'indigo',
    name: 'Royal Indigo',
    primaryHex: '#6366F1',
    secondaryHex: '#EC4899',
  },
];
