import type {
  DetectiveGrade,
  VerdictOutcome,
} from '../../shared/types/session';

/**
 * Epoch anchor (2025-01-01T00:00:00.000Z) and 126-year millisecond window
 * allowing exact composite score + inverted-timestamp encoding inside
 * IEEE 754 53-bit safe integers (max ~5.004e15 < Number.MAX_SAFE_INTEGER 9.007e15).
 *
 * Ranking rules:
 * 1. Higher totalScore (0..1000) ALWAYS produces a strictly higher composite score.
 * 2. For equal totalScore, earlier completedAt timestamp produces a strictly higher composite score.
 * 3. For equal totalScore and equal millisecond timestamp, Redis sorted-set member ordering
 *    provides the deterministic final tie-breaker on the stable player key.
 */
export const LEADERBOARD_EPOCH_MS = Date.UTC(2025, 0, 1, 0, 0, 0, 0);
export const LEADERBOARD_MAX_TIME_WINDOW_MS = 4_000_000_000_000;
export const LEADERBOARD_SCORE_MULTIPLIER = 5_000_000_000_000;

export const DEFAULT_LEADERBOARD_LIMIT = 20;
export const MAX_LEADERBOARD_LIMIT = 50;

export const computeLeaderboardCompositeScore = (
  totalScore: number,
  completedAtIso: string
): number => {
  const safeScore = Number.isFinite(totalScore)
    ? Math.max(0, Math.min(1000, Math.round(totalScore)))
    : 0;
  const parsedMs = Date.parse(completedAtIso);
  const offsetMs = Number.isFinite(parsedMs)
    ? Math.max(
        0,
        Math.min(LEADERBOARD_MAX_TIME_WINDOW_MS, parsedMs - LEADERBOARD_EPOCH_MS)
      )
    : LEADERBOARD_MAX_TIME_WINDOW_MS;
  const invertedTime = LEADERBOARD_MAX_TIME_WINDOW_MS - offsetMs;
  return safeScore * LEADERBOARD_SCORE_MULTIPLIER + invertedTime;
};

/**
 * Sanitizes a trusted Reddit username into a safe public display name.
 * Never exposes internal user IDs (e.g. t2_*), emails, or control characters.
 */
export const formatPublicDetectiveName = (
  rawUsername: string | undefined | null
): string => {
  if (typeof rawUsername !== 'string') {
    return 'Reddit Detective';
  }
  const stripped = rawUsername
    .trim()
    .replace(/^\/?u\//i, '')
    .replace(/[\r\n\t<>]/g, '')
    .trim();

  if (
    stripped.length === 0 ||
    /^t2_/i.test(stripped) ||
    stripped.includes('@') ||
    stripped.length > 32
  ) {
    return 'Reddit Detective';
  }

  return `u/${stripped}`;
};

export type StoredLeaderboardEntry = {
  displayName: string;
  totalScore: number;
  grade: DetectiveGrade;
  verdict: VerdictOutcome;
  completedAt: string;
};

export const serializeStoredLeaderboardEntry = (
  entry: StoredLeaderboardEntry
): string => JSON.stringify(entry);

export const parseStoredLeaderboardEntry = (
  raw: string | null | undefined
): StoredLeaderboardEntry | null => {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    const displayName =
      typeof obj.displayName === 'string' && obj.displayName.trim().length > 0
        ? obj.displayName.trim()
        : 'Reddit Detective';
    const totalScore =
      typeof obj.totalScore === 'number' &&
      Number.isFinite(obj.totalScore) &&
      obj.totalScore >= 0
        ? Math.min(1000, Math.round(obj.totalScore))
        : null;
    const grade = obj.grade;
    const verdict = obj.verdict;
    const completedAt =
      typeof obj.completedAt === 'string' &&
      Number.isFinite(Date.parse(obj.completedAt))
        ? obj.completedAt
        : null;

    if (
      totalScore === null ||
      (grade !== 'S' && grade !== 'A' && grade !== 'B' && grade !== 'C') ||
      (verdict !== 'SOLVED' && verdict !== 'UNSOLVED') ||
      completedAt === null
    ) {
      return null;
    }

    return {
      displayName,
      totalScore,
      grade,
      verdict,
      completedAt,
    };
  } catch {
    return null;
  }
};

export type LeaderboardPaginationResult =
  | { ok: true; offset: number; limit: number }
  | { ok: false; message: string };

export const parseLeaderboardPagination = (
  rawOffset: string | undefined,
  rawLimit: string | undefined
): LeaderboardPaginationResult => {
  let offset = 0;
  let limit = DEFAULT_LEADERBOARD_LIMIT;

  if (rawOffset !== undefined && rawOffset.trim().length > 0) {
    if (!/^\d+$/.test(rawOffset.trim())) {
      return {
        ok: false,
        message: 'offset must be a non-negative integer.',
      };
    }
    offset = Number.parseInt(rawOffset.trim(), 10);
  }

  if (rawLimit !== undefined && rawLimit.trim().length > 0) {
    if (!/^\d+$/.test(rawLimit.trim())) {
      return {
        ok: false,
        message: `limit must be an integer between 1 and ${MAX_LEADERBOARD_LIMIT}.`,
      };
    }
    limit = Number.parseInt(rawLimit.trim(), 10);
    if (limit < 1 || limit > MAX_LEADERBOARD_LIMIT) {
      return {
        ok: false,
        message: `limit must be an integer between 1 and ${MAX_LEADERBOARD_LIMIT}.`,
      };
    }
  }

  return { ok: true, offset, limit };
};
