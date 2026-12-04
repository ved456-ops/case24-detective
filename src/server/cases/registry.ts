import { CASE_01_917 } from './case-01-917.ts';
import type { ServerCaseDefinition } from './types';

export const DEFAULT_CASE_ID = CASE_01_917.metadata.id;

const CASE_REGISTRY: ReadonlyMap<string, ServerCaseDefinition> = new Map([
  [CASE_01_917.metadata.id, CASE_01_917],
]);

export const getCaseById = (caseId: string): ServerCaseDefinition | null => {
  const normalized = caseId.trim();
  if (!normalized) {
    return null;
  }
  return CASE_REGISTRY.get(normalized) ?? null;
};

export const getDefaultCase = (): ServerCaseDefinition => CASE_01_917;

export const listRegisteredCaseIds = (): readonly string[] =>
  Array.from(CASE_REGISTRY.keys());
