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
    label: 'Briefing',
    shortLabel: 'Briefing',
  },
  {
    id: 'evidence',
    label: 'Evidence Locker',
    shortLabel: 'Evidence',
  },
  {
    id: 'suspects',
    label: 'Suspects',
    shortLabel: 'Suspects',
  },
  {
    id: 'board',
    label: 'Investigation Board',
    shortLabel: 'Board',
  },
];
