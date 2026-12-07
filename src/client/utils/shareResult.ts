import type {
  DetectiveGrade,
  FinalVerdictResult,
  VerdictOutcome,
} from '../../shared/types/session';

export type ShareResultInput = {
  caseTitle: string;
  totalScore: number;
  maxPossibleScore: number;
  grade: DetectiveGrade;
  verdict: VerdictOutcome;
  rank?: number | null | undefined;
  totalPlayers?: number | undefined;
};

export type NativeShareHandler = (opts: {
  title: string;
  text: string;
}) => Promise<void>;

export type ShareDeliveryMethod = 'devvit' | 'web-share' | 'clipboard' | 'none';

export type ShareResultOutcome =
  | {
      ok: true;
      method: Exclude<ShareDeliveryMethod, 'none'>;
      message: string;
    }
  | {
      ok: false;
      cancelled: boolean;
      method: ShareDeliveryMethod;
      message: string;
    };

export type ShareExecutionOptions = {
  title?: string | undefined;
  preferCopyOnly?: boolean | undefined;
  devvitShare?: NativeShareHandler | undefined;
  webShare?: NativeShareHandler | undefined;
  clipboardWrite?: ((text: string) => Promise<void>) | undefined;
  legacyCopy?: ((text: string) => boolean) | undefined;
};

/**
 * Generates a strictly spoiler-free shareable summary from verified server verdict data.
 * Never includes culprit name, accused suspect, evidence findings, or confidential case details.
 * Never fabricates rank when rank is unavailable.
 */
export const buildShareableResultText = (input: ShareResultInput): string => {
  const safeTitle = input.caseTitle.trim() || 'THE 9:17 CASE';
  const lines = [
    `CASE 24 — ${safeTitle}`,
    '',
    `Detective Score: ${input.totalScore}/${input.maxPossibleScore}`,
    `Grade: ${input.grade}`,
    `Case Status: ${input.verdict}`,
  ];

  if (
    typeof input.rank === 'number' &&
    Number.isInteger(input.rank) &&
    input.rank >= 1
  ) {
    const totalSuffix =
      typeof input.totalPlayers === 'number' &&
      Number.isInteger(input.totalPlayers) &&
      input.totalPlayers >= input.rank
        ? ` of ${input.totalPlayers}`
        : '';
    lines.push(`Detective Rank: #${input.rank}${totalSuffix}`);
  }

  lines.push('', 'Can you solve the mystery?');
  return lines.join('\n');
};

export const buildShareableResultFromVerdict = (
  caseTitle: string,
  verdict: FinalVerdictResult,
  overrideRank?: number | null | undefined,
  overrideTotalPlayers?: number | undefined
): string => {
  const resolvedRank =
    overrideRank !== undefined ? overrideRank : (verdict.rank ?? null);
  const resolvedTotal =
    overrideTotalPlayers !== undefined
      ? overrideTotalPlayers
      : verdict.totalRankedPlayers;

  return buildShareableResultText({
    caseTitle,
    totalScore: verdict.score.totalScore,
    maxPossibleScore: verdict.score.maxPossibleScore,
    grade: verdict.score.grade,
    verdict: verdict.score.verdict,
    rank: resolvedRank,
    totalPlayers: resolvedTotal,
  });
};

const defaultLegacyCopy = (text: string): boolean => {
  if (typeof document === 'undefined' || !document.body) {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  try {
    textarea.focus();
    textarea.select();
    const ok =
      typeof document.execCommand === 'function' &&
      document.execCommand('copy');
    return Boolean(ok);
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
};

const isAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === 'AbortError';

/**
 * Shares a verified result using the best capability supported in the active environment:
 * 1. Devvit native share sheet (when running in a Reddit Devvit post context)
 * 2. Browser Web Share API (when supported)
 * 3. Async Clipboard API (navigator.clipboard.writeText)
 * 4. Legacy hidden-textarea execCommand('copy') fallback
 */
export const shareDetectiveResult = async (
  text: string,
  options: ShareExecutionOptions = {}
): Promise<ShareResultOutcome> => {
  const title = options.title ?? 'CASE 24 — THE 9:17 CASE';

  if (!options.preferCopyOnly) {
    if (options.devvitShare) {
      try {
        await options.devvitShare({ title, text });
        return {
          ok: true,
          method: 'devvit',
          message: 'Result ready to share via Reddit.',
        };
      } catch (error) {
        if (isAbortError(error)) {
          return {
            ok: false,
            cancelled: true,
            method: 'devvit',
            message: 'Sharing was cancelled.',
          };
        }
        // Fall through to standard browser share / clipboard fallback.
      }
    }

    const webShareFn =
      options.webShare ??
      (typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
        ? (data: { title: string; text: string }) => navigator.share(data)
        : undefined);

    if (webShareFn) {
      try {
        await webShareFn({ title, text });
        return {
          ok: true,
          method: 'web-share',
          message: 'Result shared successfully.',
        };
      } catch (error) {
        if (isAbortError(error)) {
          return {
            ok: false,
            cancelled: true,
            method: 'web-share',
            message: 'Sharing was cancelled.',
          };
        }
        // Fall through to clipboard fallback.
      }
    }
  }

  const clipboardWriteFn =
    options.clipboardWrite ??
    (typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
      ? (value: string) => navigator.clipboard.writeText(value)
      : undefined);

  if (clipboardWriteFn) {
    try {
      await clipboardWriteFn(text);
      return {
        ok: true,
        method: 'clipboard',
        message: 'Result copied to clipboard.',
      };
    } catch {
      // Fall through to legacy copy fallback.
    }
  }

  const legacyCopyFn = options.legacyCopy ?? defaultLegacyCopy;
  if (legacyCopyFn(text)) {
    return {
      ok: true,
      method: 'clipboard',
      message: 'Result copied to clipboard.',
    };
  }

  return {
    ok: false,
    cancelled: false,
    method: 'none',
    message:
      'Unable to share or copy automatically in this browser. Copy the verified result text above manually.',
  };
};
