import type { SetOptions } from '@devvit/redis';
import type { PlayerInvestigationState } from '../../shared/types/session';
import type { ServerCaseDefinition } from '../cases/types';

/**
 * Narrow interface matching the exact method signatures of Devvit's installed
 * @devvit/redis@0.15.6 RedisClient (verified in node_modules/@devvit/redis/types/redis.d.ts).
 */
export type DevvitRedisClient = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string, options?: SetOptions): Promise<string>;
  hGetAll(key: string): Promise<Record<string, string>>;
  hSet(key: string, fieldValues: Record<string, string>): Promise<number>;
  hSetNX(key: string, field: string, value: string): Promise<number>;
  hIncrBy(key: string, field: string, value: number): Promise<number>;
};

const SAFE_IDENTIFIER_RE = /^[a-zA-Z0-9_-]{1,64}$/;

const assertSafeIdentifier = (label: string, value: string): string => {
  const trimmed = value.trim();
  if (!SAFE_IDENTIFIER_RE.test(trimmed)) {
    throw new Error(`Invalid ${label} for Redis key isolation.`);
  }
  return trimmed;
};

/**
 * Deterministic Devvit Redis key builder.
 * All keys are automatically subreddit-scoped by Devvit and isolated by caseId + userId.
 * Zero hidden solution data is ever stored under player keys.
 */
export const buildCaseRedisKeys = (caseId: string, userId: string) => {
  const safeCaseId = assertSafeIdentifier('caseId', caseId);
  const safeUserId = assertSafeIdentifier('userId', userId);
  const prefix = `case:${safeCaseId}`;
  return {
    meta: `${prefix}:meta:${safeUserId}`,
    inspected: `${prefix}:inspected:${safeUserId}`,
    contradictions: `${prefix}:contradictions:${safeUserId}`,
    hints: `${prefix}:hints:${safeUserId}`,
    /** Atomic accusation-lock key preserved for Phase 5 final accusation workflow. */
    accusationLock: `${prefix}:lock:${safeUserId}`,
  };
};

const parseNonNegativeInt = (raw: string | undefined): number => {
  if (typeof raw !== 'string') {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
};

const parseIsoOrNull = (raw: string | undefined): string | null => {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return null;
  }
  return Number.isFinite(Date.parse(raw)) ? raw : null;
};

const filterValidHashRecord = (
  rawHash: Record<string, string> | undefined,
  allowedIds: ReadonlySet<string>,
  canonicalOrder: readonly string[]
): { ids: string[]; timestamps: Record<string, string> } => {
  if (!rawHash || typeof rawHash !== 'object') {
    return { ids: [], timestamps: {} };
  }

  const timestamps: Record<string, string> = {};
  for (const [field, value] of Object.entries(rawHash)) {
    if (!allowedIds.has(field)) {
      continue;
    }
    const validTs = parseIsoOrNull(value);
    timestamps[field] = validTs ?? '';
  }

  // Return deterministic canonical order matching the case dossier.
  const ids = canonicalOrder.filter((id) => Object.hasOwn(timestamps, id));
  return { ids, timestamps };
};

export type InvestigationStore = {
  getState(
    caseDef: ServerCaseDefinition,
    userId: string
  ): Promise<PlayerInvestigationState>;
  recordEvidenceInspection(
    caseDef: ServerCaseDefinition,
    userId: string,
    evidenceId: string,
    nowIso?: string
  ): Promise<{
    alreadyInspected: boolean;
    inspectedAt: string;
    state: PlayerInvestigationState;
  }>;
  recordContradictionDiscovery(
    caseDef: ServerCaseDefinition,
    userId: string,
    contradictionId: string,
    nowIso?: string
  ): Promise<{
    alreadyDiscovered: boolean;
    discoveredAt: string;
    state: PlayerInvestigationState;
  }>;
  incrementWrongLinkAttempts(
    caseDef: ServerCaseDefinition,
    userId: string,
    nowIso?: string
  ): Promise<PlayerInvestigationState>;
  recordHintReveal(
    caseDef: ServerCaseDefinition,
    userId: string,
    hintId: string,
    nowIso?: string
  ): Promise<{
    alreadyRevealed: boolean;
    revealedAt: string;
    state: PlayerInvestigationState;
  }>;
  /**
   * Minimal atomic lock primitive preserved for Phase 5 final accusation.
   * Uses Devvit Redis SET NX (returns true only for the first caller).
   */
  tryAcquireAccusationLock(
    caseDef: ServerCaseDefinition,
    userId: string,
    nowIso?: string
  ): Promise<boolean>;
};

export const createInvestigationStore = (
  client: DevvitRedisClient
): InvestigationStore => {
  const getState = async (
    caseDef: ServerCaseDefinition,
    userId: string
  ): Promise<PlayerInvestigationState> => {
    const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);

    const [metaRaw, inspectedRaw, contradictionsRaw, hintsRaw, lockRaw] =
      await Promise.all([
        client.hGetAll(keys.meta),
        client.hGetAll(keys.inspected),
        client.hGetAll(keys.contradictions),
        client.hGetAll(keys.hints),
        client.get(keys.accusationLock),
      ]);

    const evidenceOrder = caseDef.evidence.map((e) => e.id);
    const contradictionOrder = caseDef.solution.contradictions.map((c) => c.id);
    const hintOrder = caseDef.solution.hints.map((h) => h.id);

    const inspected = filterValidHashRecord(
      inspectedRaw,
      new Set(evidenceOrder),
      evidenceOrder
    );
    const contradictions = filterValidHashRecord(
      contradictionsRaw,
      new Set(contradictionOrder),
      contradictionOrder
    );
    const hints = filterValidHashRecord(
      hintsRaw,
      new Set(hintOrder),
      hintOrder
    );

    const meta = metaRaw && typeof metaRaw === 'object' ? metaRaw : {};

    return {
      caseId: caseDef.metadata.id,
      startedAt: parseIsoOrNull(meta.startedAt),
      updatedAt: parseIsoOrNull(meta.updatedAt),
      inspectedEvidenceIds: inspected.ids,
      inspectedEvidenceTimestamps: inspected.timestamps,
      discoveredContradictionIds: contradictions.ids,
      discoveredContradictionTimestamps: contradictions.timestamps,
      wrongLinkAttempts: parseNonNegativeInt(meta.wrongLinkAttempts),
      revealedHintIds: hints.ids,
      revealedHintTimestamps: hints.timestamps,
      isLocked: typeof lockRaw === 'string' && lockRaw.length > 0,
    };
  };

  const touchSessionMeta = async (
    metaKey: string,
    timestamp: string
  ): Promise<void> => {
    await client.hSetNX(metaKey, 'startedAt', timestamp);
    await client.hSet(metaKey, { updatedAt: timestamp });
  };

  return {
    getState,

    async recordEvidenceInspection(
      caseDef,
      userId,
      evidenceId,
      nowIso = new Date().toISOString()
    ) {
      const valid = caseDef.evidence.some((e) => e.id === evidenceId);
      if (!valid) {
        throw new Error(`Unknown evidenceId "${evidenceId}" for ${caseDef.metadata.id}`);
      }

      const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);
      // Atomic HSETNX guarantees first-inspection timestamp is never overwritten and duplicates are detected.
      const added = await client.hSetNX(keys.inspected, evidenceId, nowIso);
      await touchSessionMeta(keys.meta, nowIso);

      const state = await getState(caseDef, userId);
      const inspectedAt = state.inspectedEvidenceTimestamps[evidenceId] || nowIso;

      return {
        alreadyInspected: added === 0,
        inspectedAt,
        state,
      };
    },

    async recordContradictionDiscovery(
      caseDef,
      userId,
      contradictionId,
      nowIso = new Date().toISOString()
    ) {
      const valid = caseDef.solution.contradictions.some(
        (c) => c.id === contradictionId
      );
      if (!valid) {
        throw new Error(
          `Unknown contradictionId "${contradictionId}" for ${caseDef.metadata.id}`
        );
      }

      const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);
      // Atomic HSETNX prevents duplicate discovery records and duplicate scoring.
      const added = await client.hSetNX(
        keys.contradictions,
        contradictionId,
        nowIso
      );
      await touchSessionMeta(keys.meta, nowIso);

      const state = await getState(caseDef, userId);
      const discoveredAt =
        state.discoveredContradictionTimestamps[contradictionId] || nowIso;

      return {
        alreadyDiscovered: added === 0,
        discoveredAt,
        state,
      };
    },

    async incrementWrongLinkAttempts(
      caseDef,
      userId,
      nowIso = new Date().toISOString()
    ) {
      const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);
      await client.hSetNX(keys.meta, 'startedAt', nowIso);
      await client.hIncrBy(keys.meta, 'wrongLinkAttempts', 1);
      await client.hSet(keys.meta, { updatedAt: nowIso });
      return await getState(caseDef, userId);
    },

    async recordHintReveal(
      caseDef,
      userId,
      hintId,
      nowIso = new Date().toISOString()
    ) {
      const valid = caseDef.solution.hints.some((h) => h.id === hintId);
      if (!valid) {
        throw new Error(`Unknown hintId "${hintId}" for ${caseDef.metadata.id}`);
      }

      const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);
      const added = await client.hSetNX(keys.hints, hintId, nowIso);
      await touchSessionMeta(keys.meta, nowIso);

      const state = await getState(caseDef, userId);
      const revealedAt = state.revealedHintTimestamps[hintId] || nowIso;

      return {
        alreadyRevealed: added === 0,
        revealedAt,
        state,
      };
    },

    async tryAcquireAccusationLock(
      caseDef,
      userId,
      nowIso = new Date().toISOString()
    ) {
      const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);
      const result = await client.set(keys.accusationLock, nowIso, { nx: true });
      return result === 'OK';
    },
  };
};
