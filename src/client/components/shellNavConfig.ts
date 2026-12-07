import type { InvestigationTab } from '../state/investigationState.ts';

export type ShellSectionId = InvestigationTab;

export type ShellNavItem = {
  id: ShellSectionId;
  label: string;
  shortLabel: string;
};

export const SHELL_NAV_ITEMS: readonly ShellNavItem[] = [
  {
    id: 'briefing',
    label: '1. Scene',
    shortLabel: 'Scene',
  },
  {
    id: 'evidence',
    label: '2. Clues',
    shortLabel: 'Clues',
  },
  {
    id: 'suspects',
    label: '3. Suspects',
    shortLabel: 'Suspects',
  },
  {
    id: 'board',
    label: '4. Match Lies',
    shortLabel: 'Lies',
  },
  {
    id: 'accuse',
    label: '5. Accuse',
    shortLabel: 'Accuse',
  },
  {
    id: 'leaderboard',
    label: 'Ranks',
    shortLabel: 'Ranks',
  },
];
