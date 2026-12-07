import type { SetOptions, ZMember, ZRangeOptions } from '@devvit/redis';
import type {
  AccusationSubmission,
  DetectiveGrade,
  LeaderboardEntry,
  PlayerInvestigationState,
  ScoreBreakdown,
  VerdictOutcome,
} from '../../shared/types/session';
import type { ServerCaseDefinition } from '../cases/types';
import {
  computeLeaderboardCompositeScore,
  parseStoredLeaderboardEntry,
  serializeStoredLeaderboardEntry,
  type StoredLeaderboardEntry,
} from '../engine/leaderboard.ts';

/**
 * Narrow interface matching the exact method signatures of Devvit's installed
 * @devvit/redis@0.15.6 RedisClient (verified in node_modules/@devvit/redis/types/redis.d.ts).
 */
export type DevvitRedisClient = {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string, options?: SetOptions): Promise<string>;
  hGet(key: string, field: string): Promise<string | undefined>;
  hMGet(key: string, fields: string[]): Promise<(string | null)[]>;
  hGetAll(key: string): Promise<Record<string, string>>;
  hSet(key: string, fieldValues: Record<string, string>): Promise<number>;
  hSetNX(key: string, field: string, value: string): Promise<number>;
  hIncrBy(key: string, field: string, value: number): Promise<number>;
  zAdd(key: string, ...members: ZMember[]): Promise<number>;
  zCard(key: string): Promise<number>;
  zRank(key: string, member: string): Promise<number | undefined>;
  zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: ZRangeOptions
  ): Promise<{ member: string; score: number }[]>;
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
    /** Atomic accusation-lock key ensuring single immutable submission. */
    accusationLock: `${prefix}:lock:${safeUserId}`,
    /** Immutable final accusation & session-metric snapshot hash. */
    submission: `${prefix}:submission:${safeUserId}`,
  };
};

/**
 * Case-scoped indexed Redis keys for O(log N) sorted-set leaderboard retrieval.
 */
export const buildCaseLeaderboardKeys = (caseId: string) => {
  const safeCaseId = assertSafeIdentifier('caseId', caseId);
  const prefix = `case:${safeCaseId}:leaderboard`;
  return {
    /** Sorted set keyed by userId with composite (score + inverted timestamp) score. */
    scores: `${prefix}:scores`,
    /** Hash mapping userId -> serialized public leaderboard metadata (written via HSETNX). */
    entries: `${prefix}:entries`,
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

const parseStringArrayJson = (
  raw: string | undefined,
  allowedIds: ReadonlySet<string>
): string[] => {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seen = new Set<string>();
    const result: string[] = [];
    for (const entry of parsed) {
      if (
        typeof entry === 'string' &&
        allowedIds.has(entry) &&
        !seen.has(entry)
      ) {
        seen.add(entry);
        result.push(entry);
      }
    }
    return result;
  } catch {
    return [];
  }
};

export type StoredAccusationSubmission = {
  suspectId: string;
  evidenceIds: readonly [string, string];
  submittedAt: string;
  totalScore: number;
  grade: DetectiveGrade;
  verdict: VerdictOutcome;
  isCorrect: boolean;
  inspectedEvidenceIds: readonly string[];
  discoveredContradictionIds: readonly string[];
  revealedHintIds: readonly string[];
  wrongLinkAttempts: number;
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
  getSubmission(
    caseDef: ServerCaseDefinition,
    userId: string
  ): Promise<StoredAccusationSubmission | null>;
  recordAccusationSubmission(
    caseDef: ServerCaseDefinition,
    userId: string,
    submission: AccusationSubmission,
    state: PlayerInvestigationState,
    score: ScoreBreakdown,
    nowIso?: string
  ): Promise<StoredAccusationSubmission>;
  recordLeaderboardEntry(
    caseDef: ServerCaseDefinition,
    userId: string,
    entry: StoredLeaderboardEntry
  ): Promise<{
    recorded: boolean;
    rank: number | null;
    totalPlayers: number;
  }>;
  getPlayerLeaderboardEntry(
    caseDef: ServerCaseDefinition,
    userId: string
  ): Promise<{
    entry: LeaderboardEntry | null;
    totalPlayers: number;
  }>;
  getLeaderboardPage(
    caseDef: ServerCaseDefinition,
    options: {
      offset: number;
      limit: number;
      currentUserId?: string | undefined;
    }
  ): Promise<{
    totalPlayers: number;
    entries: LeaderboardEntry[];
    currentPlayer: LeaderboardEntry | null;
    hasMore: boolean;
  }>;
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

    async getSubmission(caseDef, userId) {
      const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);
      const raw = await client.hGetAll(keys.submission);
      if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) {
        return null;
      }

      const validSuspectIds = new Set(caseDef.suspects.map((s) => s.id));
      const validEvidenceIds = new Set(caseDef.evidence.map((e) => e.id));
      const validContradictionIds = new Set(
        caseDef.solution.contradictions.map((c) => c.id)
      );
      const validHintIds = new Set(caseDef.solution.hints.map((h) => h.id));

      const suspectId = typeof raw.suspectId === 'string' ? raw.suspectId.trim() : '';
      const ev1 = typeof raw.evidenceId1 === 'string' ? raw.evidenceId1.trim() : '';
      const ev2 = typeof raw.evidenceId2 === 'string' ? raw.evidenceId2.trim() : '';

      if (
        !validSuspectIds.has(suspectId) ||
        !validEvidenceIds.has(ev1) ||
        !validEvidenceIds.has(ev2) ||
        ev1 === ev2
      ) {
        return null;
      }

      const gradeRaw = raw.grade;
      const grade: DetectiveGrade =
        gradeRaw === 'S' || gradeRaw === 'A' || gradeRaw === 'B' || gradeRaw === 'C'
          ? gradeRaw
          : 'C';
      const verdict: VerdictOutcome =
        raw.verdict === 'SOLVED' ? 'SOLVED' : 'UNSOLVED';

      return {
        suspectId,
        evidenceIds: [ev1, ev2],
        submittedAt: parseIsoOrNull(raw.submittedAt) ?? '',
        totalScore: parseNonNegativeInt(raw.totalScore),
        grade,
        verdict,
        isCorrect: raw.isCorrect === 'true',
        inspectedEvidenceIds: parseStringArrayJson(
          raw.inspectedEvidenceIds,
          validEvidenceIds
        ),
        discoveredContradictionIds: parseStringArrayJson(
          raw.discoveredContradictionIds,
          validContradictionIds
        ),
        revealedHintIds: parseStringArrayJson(raw.revealedHintIds, validHintIds),
        wrongLinkAttempts: parseNonNegativeInt(raw.wrongLinkAttempts),
      };
    },

    async recordAccusationSubmission(
      caseDef,
      userId,
      submission,
      state,
      score,
      nowIso = new Date().toISOString()
    ) {
      const keys = buildCaseRedisKeys(caseDef.metadata.id, userId);
      const record: StoredAccusationSubmission = {
        suspectId: submission.suspectId,
        evidenceIds: [submission.evidenceIds[0], submission.evidenceIds[1]],
        submittedAt: nowIso,
        totalScore: score.totalScore,
        grade: score.grade,
        verdict: score.verdict,
        isCorrect: score.verdict === 'SOLVED',
        inspectedEvidenceIds: [...state.inspectedEvidenceIds],
        discoveredContradictionIds: [...state.discoveredContradictionIds],
        revealedHintIds: [...state.revealedHintIds],
        wrongLinkAttempts: state.wrongLinkAttempts,
      };

      await client.hSet(keys.submission, {
        suspectId: record.suspectId,
        evidenceId1: record.evidenceIds[0],
        evidenceId2: record.evidenceIds[1],
        submittedAt: record.submittedAt,
        totalScore: String(record.totalScore),
        grade: record.grade,
        verdict: record.verdict,
        isCorrect: record.isCorrect ? 'true' : 'false',
        inspectedEvidenceIds: JSON.stringify(record.inspectedEvidenceIds),
        discoveredContradictionIds: JSON.stringify(
          record.discoveredContradictionIds
        ),
        revealedHintIds: JSON.stringify(record.revealedHintIds),
        wrongLinkAttempts: String(record.wrongLinkAttempts),
      });
      await touchSessionMeta(keys.meta, nowIso);
      return record;
    },

    async recordLeaderboardEntry(caseDef, userId, entry) {
      const safeUserId = assertSafeIdentifier('userId', userId);
      const lbKeys = buildCaseLeaderboardKeys(caseDef.metadata.id);
      const serialized = serializeStoredLeaderboardEntry(entry);

      // Atomic HSETNX prevents duplicate submissions or overwrites from modifying
      // an existing player's immutable leaderboard record.
      const added = await client.hSetNX(
        lbKeys.entries,
        safeUserId,
        serialized
      );
      if (added === 1) {
        const compositeScore = computeLeaderboardCompositeScore(
          entry.totalScore,
          entry.completedAt
        );
        await client.zAdd(lbKeys.scores, {
          member: safeUserId,
          score: compositeScore,
        });
      }

      const [totalPlayers, ascRank] = await Promise.all([
        client.zCard(lbKeys.scores),
        client.zRank(lbKeys.scores, safeUserId),
      ]);
      const rank =
        ascRank !== undefined && totalPlayers > 0
          ? totalPlayers - ascRank
          : null;

      return {
        recorded: added === 1,
        rank,
        totalPlayers,
      };
    },

    async getPlayerLeaderboardEntry(caseDef, userId) {
      const safeUserId = assertSafeIdentifier('userId', userId);
      const lbKeys = buildCaseLeaderboardKeys(caseDef.metadata.id);

      const [totalPlayers, ascRank, rawEntry] = await Promise.all([
        client.zCard(lbKeys.scores),
        client.zRank(lbKeys.scores, safeUserId),
        client.hGet(lbKeys.entries, safeUserId),
      ]);

      if (ascRank === undefined || totalPlayers <= 0) {
        return { entry: null, totalPlayers };
      }

      const parsed = parseStoredLeaderboardEntry(rawEntry);
      if (!parsed) {
        return { entry: null, totalPlayers };
      }

      return {
        entry: {
          rank: totalPlayers - ascRank,
          displayName: parsed.displayName,
          totalScore: parsed.totalScore,
          grade: parsed.grade,
          verdict: parsed.verdict,
          completedAt: parsed.completedAt,
          isCurrentUser: true,
        },
        totalPlayers,
      };
    },

    async getLeaderboardPage(caseDef, options) {
      const lbKeys = buildCaseLeaderboardKeys(caseDef.metadata.id);
      const safeOffset = Math.max(0, Math.floor(options.offset));
      const safeLimit = Math.max(1, Math.floor(options.limit));
      const normalizedCurrentUserId = options.currentUserId?.trim()
        ? assertSafeIdentifier('userId', options.currentUserId)
        : null;

      const totalPlayers = await client.zCard(lbKeys.scores);

      const rangeRows =
        totalPlayers > 0 && safeOffset < totalPlayers
          ? await client.zRange(
              lbKeys.scores,
              safeOffset,
              safeOffset + safeLimit - 1,
              { by: 'rank', reverse: true }
            )
          : [];

      const pageMembers = rangeRows.map((row) => row.member);
      const rawEntries =
        pageMembers.length > 0
          ? await client.hMGet(lbKeys.entries, pageMembers)
          : [];

      const entries: LeaderboardEntry[] = [];
      for (let i = 0; i < pageMembers.length; i += 1) {
        const member = pageMembers[i];
        const parsed = parseStoredLeaderboardEntry(rawEntries[i]);
        if (!member || !parsed) {
          continue;
        }
        entries.push({
          rank: safeOffset + i + 1,
          displayName: parsed.displayName,
          totalScore: parsed.totalScore,
          grade: parsed.grade,
          verdict: parsed.verdict,
          completedAt: parsed.completedAt,
          isCurrentUser:
            normalizedCurrentUserId !== null &&
            member === normalizedCurrentUserId,
        });
      }

      let currentPlayer: LeaderboardEntry | null = null;
      if (normalizedCurrentUserId !== null && totalPlayers > 0) {
        const onPage = entries.find((item) => item.isCurrentUser) ?? null;
        if (onPage) {
          currentPlayer = onPage;
        } else {
          const [ascRank, rawCurrent] = await Promise.all([
            client.zRank(lbKeys.scores, normalizedCurrentUserId),
            client.hGet(lbKeys.entries, normalizedCurrentUserId),
          ]);
          const parsedCurrent = parseStoredLeaderboardEntry(rawCurrent);
          if (ascRank !== undefined && parsedCurrent) {
            currentPlayer = {
              rank: totalPlayers - ascRank,
              displayName: parsedCurrent.displayName,
              totalScore: parsedCurrent.totalScore,
              grade: parsedCurrent.grade,
              verdict: parsedCurrent.verdict,
              completedAt: parsedCurrent.completedAt,
              isCurrentUser: true,
            };
          }
        }
      }

      return {
        totalPlayers,
        entries,
        currentPlayer,
        hasMore: safeOffset + safeLimit < totalPlayers,
      };
    },
  };
};
