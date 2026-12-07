import type {
  PublicCaseData,
  PublicEvidenceItem,
  PublicRevealedHint,
} from '../../shared/types/case';
import type { ApiErrorResponse } from '../../shared/types/health';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  FinalVerdictResult,
  InspectEvidenceRequest,
  InspectEvidenceResponse,
  LeaderboardEntry,
  LeaderboardResponse,
  PlayerProgress,
  ProgressResponse,
  RequestHintRequest,
  RequestHintResponse,
  SubmitAccusationRequest,
  SubmitAccusationResponse,
  SubmitContradictionRequest,
} from '../../shared/types/session';

export type FetchLike = (
  input: string | URL | Request,
  init?: RequestInit
) => Promise<Response>;

export type CaseApiRequestOptions = {
  signal?: AbortSignal | undefined;
};

export type CaseApiClient = {
  getCurrentCase(options?: CaseApiRequestOptions): Promise<CurrentCaseResponse>;
  getProgress(options?: CaseApiRequestOptions): Promise<ProgressResponse>;
  inspectEvidence(
    evidenceId: string,
    options?: CaseApiRequestOptions
  ): Promise<InspectEvidenceResponse>;
  submitContradiction(
    statementId: string,
    evidenceId: string,
    options?: CaseApiRequestOptions
  ): Promise<ContradictionEvaluationResponse>;
  submitAccusation(
    suspectId: string,
    evidenceIds: readonly [string, string],
    options?: CaseApiRequestOptions
  ): Promise<SubmitAccusationResponse>;
  requestHint(
    level?: number,
    options?: CaseApiRequestOptions
  ): Promise<RequestHintResponse>;
  getLeaderboard(
    params?: { offset?: number | undefined; limit?: number | undefined },
    options?: CaseApiRequestOptions
  ): Promise<LeaderboardResponse>;
};

export class CaseApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly isNetworkError: boolean;

  constructor(
    message: string,
    options: {
      status: number;
      code?: string | undefined;
      isNetworkError?: boolean | undefined;
    }
  ) {
    super(message);
    this.name = 'CaseApiError';
    this.status = options.status;
    this.code = options.code;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isValidProgress = (value: unknown): value is PlayerProgress => {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.caseId === 'string' &&
    isRecord(value.evidence) &&
    typeof value.evidence.inspectedCount === 'number' &&
    typeof value.evidence.totalCount === 'number' &&
    Array.isArray(value.evidence.inspectedIds) &&
    isRecord(value.contradictions) &&
    typeof value.contradictions.discoveredCount === 'number' &&
    typeof value.contradictions.totalCount === 'number' &&
    typeof value.contradictions.wrongAttempts === 'number' &&
    Array.isArray(value.contradictions.discoveredIds) &&
    typeof value.hintsUsedCount === 'number' &&
    typeof value.maxHints === 'number' &&
    typeof value.isLocked === 'boolean'
  );
};

const isValidPublicEvidence = (value: unknown): value is PublicEvidenceItem => {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.code === 'string' &&
    typeof value.title === 'string' &&
    typeof value.inspected === 'boolean'
  );
};

const isValidRevealedHint = (value: unknown): value is PublicRevealedHint => {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.order === 'number' &&
    typeof value.levelLabel === 'string' &&
    typeof value.title === 'string' &&
    typeof value.text === 'string' &&
    typeof value.revealedAt === 'string'
  );
};

const isValidPublicCaseData = (value: unknown): value is PublicCaseData => {
  if (!isRecord(value)) {
    return false;
  }
  return (
    isRecord(value.metadata) &&
    typeof value.metadata.id === 'string' &&
    typeof value.metadata.title === 'string' &&
    Array.isArray(value.incidentSummary) &&
    Array.isArray(value.suspects) &&
    Array.isArray(value.evidence) &&
    value.evidence.every(isValidPublicEvidence) &&
    Array.isArray(value.timeline) &&
    Array.isArray(value.discoveredContradictions) &&
    Array.isArray(value.revealedHints) &&
    value.revealedHints.every(isValidRevealedHint) &&
    typeof value.hintPenaltyPoints === 'number'
  );
};

const isValidLeaderboardEntry = (value: unknown): value is LeaderboardEntry => {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.rank === 'number' &&
    typeof value.displayName === 'string' &&
    typeof value.totalScore === 'number' &&
    (value.grade === 'S' ||
      value.grade === 'A' ||
      value.grade === 'B' ||
      value.grade === 'C') &&
    (value.verdict === 'SOLVED' || value.verdict === 'UNSOLVED') &&
    typeof value.completedAt === 'string' &&
    typeof value.isCurrentUser === 'boolean'
  );
};

const isValidFinalVerdict = (value: unknown): value is FinalVerdictResult => {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.caseId === 'string' &&
    typeof value.submittedAt === 'string' &&
    typeof value.accusedSuspectName === 'string' &&
    typeof value.isCorrect === 'boolean' &&
    Array.isArray(value.selectedEvidenceCodes) &&
    value.selectedEvidenceCodes.length === 2 &&
    isRecord(value.submission) &&
    typeof value.submission.suspectId === 'string' &&
    Array.isArray(value.submission.evidenceIds) &&
    value.submission.evidenceIds.length === 2 &&
    isRecord(value.score) &&
    typeof value.score.totalScore === 'number' &&
    typeof value.score.grade === 'string' &&
    typeof value.score.verdict === 'string' &&
    isRecord(value.score.components) &&
    isRecord(value.reveal) &&
    typeof value.reveal.actualSuspectId === 'string' &&
    typeof value.reveal.culpritName === 'string' &&
    typeof value.reveal.primaryMotive === 'string' &&
    Array.isArray(value.reveal.crimeReconstruction) &&
    Array.isArray(value.reveal.completeTimeline) &&
    Array.isArray(value.reveal.contradictionExposures) &&
    Array.isArray(value.reveal.innocenceClearances)
  );
};

const parseJsonSafe = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

const extractErrorDetails = (
  payload: unknown,
  fallbackMessage: string
): { message: string; code: string | undefined } => {
  if (isRecord(payload)) {
    const candidate = payload as Partial<ApiErrorResponse>;
    if (typeof candidate.message === 'string' && candidate.message.trim()) {
      return {
        message: candidate.message,
        code: typeof candidate.code === 'string' ? candidate.code : undefined,
      };
    }
  }
  return { message: fallbackMessage, code: undefined };
};

const defaultStatusMessage = (status: number): string => {
  switch (status) {
    case 400:
      return 'The request could not be processed. Check your selection and try again.';
    case 401:
      return 'Sign in to Reddit to inspect forensic files and link contradictions.';
    case 403:
      return 'Inspect this evidence item first before linking it to a statement.';
    case 404:
      return 'The requested case record could not be found.';
    case 409:
      return 'This investigation is locked and can no longer be modified.';
    default:
      return `Case server returned an unexpected response (HTTP ${status}).`;
  }
};

export const createCaseApiClient = (
  fetchImpl: FetchLike = (input, init) => globalThis.fetch(input, init),
  baseUrl = ''
): CaseApiClient => {
  const requestJson = async <T>(
    path: string,
    init: RequestInit,
    validate: (data: unknown) => data is T,
    invalidResponseMessage: string
  ): Promise<T> => {
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, init);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      throw new CaseApiError(
        'Unable to reach the case server. Check your connection and try again.',
        { status: 0, code: 'NETWORK_ERROR', isNetworkError: true }
      );
    }

    const payload = await parseJsonSafe(response);

    if (!response.ok) {
      const details = extractErrorDetails(
        payload,
        defaultStatusMessage(response.status)
      );
      throw new CaseApiError(details.message, {
        status: response.status,
        code: details.code,
      });
    }

    if (!validate(payload)) {
      throw new CaseApiError(invalidResponseMessage, {
        status: response.status,
        code: 'INVALID_SERVER_RESPONSE',
      });
    }

    return payload;
  };

  return {
    getCurrentCase(options) {
      const init: RequestInit = { method: 'GET' };
      if (options?.signal) {
        init.signal = options.signal;
      }
      return requestJson<CurrentCaseResponse>(
        '/api/case/current',
        init,
        (data): data is CurrentCaseResponse =>
          isRecord(data) &&
          typeof data.isAuthenticated === 'boolean' &&
          isValidPublicCaseData(data.caseData) &&
          (data.progress === null || isValidProgress(data.progress)) &&
          (data.finalVerdict === null ||
            data.finalVerdict === undefined ||
            isValidFinalVerdict(data.finalVerdict)),
        'Case server returned an invalid case dossier payload.'
      );
    },

    getProgress(options) {
      const init: RequestInit = { method: 'GET' };
      if (options?.signal) {
        init.signal = options.signal;
      }
      return requestJson<ProgressResponse>(
        '/api/case/progress',
        init,
        (data): data is ProgressResponse =>
          isRecord(data) &&
          typeof data.isAuthenticated === 'boolean' &&
          typeof data.caseId === 'string' &&
          (data.progress === null || isValidProgress(data.progress)),
        'Case server returned an invalid progress payload.'
      );
    },

    inspectEvidence(evidenceId, options) {
      const body: InspectEvidenceRequest = { evidenceId };
      const init: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      };
      if (options?.signal) {
        init.signal = options.signal;
      }
      return requestJson<InspectEvidenceResponse>(
        '/api/case/inspect',
        init,
        (data): data is InspectEvidenceResponse =>
          isRecord(data) &&
          typeof data.caseId === 'string' &&
          typeof data.alreadyInspected === 'boolean' &&
          isValidPublicEvidence(data.evidence) &&
          data.evidence.inspected === true &&
          Array.isArray(data.unlockedTimelineEvents) &&
          isValidProgress(data.progress),
        'Case server returned an invalid forensic inspection payload.'
      );
    },

    submitContradiction(statementId, evidenceId, options) {
      const body: SubmitContradictionRequest = { statementId, evidenceId };
      const init: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      };
      if (options?.signal) {
        init.signal = options.signal;
      }
      return requestJson<ContradictionEvaluationResponse>(
        '/api/case/contradict',
        init,
        (data): data is ContradictionEvaluationResponse =>
          isRecord(data) &&
          typeof data.caseId === 'string' &&
          typeof data.matched === 'boolean' &&
          typeof data.alreadyDiscovered === 'boolean' &&
          typeof data.statementId === 'string' &&
          typeof data.evidenceId === 'string' &&
          typeof data.feedback === 'string' &&
          isValidProgress(data.progress),
        'Case server returned an invalid contradiction evaluation payload.'
      );
    },

    submitAccusation(suspectId, evidenceIds, options) {
      const body: SubmitAccusationRequest = {
        suspectId,
        evidenceIds: [evidenceIds[0], evidenceIds[1]],
      };
      const init: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      };
      if (options?.signal) {
        init.signal = options.signal;
      }
      return requestJson<SubmitAccusationResponse>(
        '/api/case/accuse',
        init,
        (data): data is SubmitAccusationResponse =>
          isRecord(data) &&
          typeof data.caseId === 'string' &&
          isValidFinalVerdict(data.verdict) &&
          isValidProgress(data.progress),
        'Case server returned an invalid final accusation payload.'
      );
    },

    requestHint(level, options) {
      const body: RequestHintRequest =
        level !== undefined ? { level } : {};
      const init: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      };
      if (options?.signal) {
        init.signal = options.signal;
      }
      return requestJson<RequestHintResponse>(
        '/api/case/hint',
        init,
        (data): data is RequestHintResponse =>
          isRecord(data) &&
          typeof data.caseId === 'string' &&
          typeof data.alreadyUnlocked === 'boolean' &&
          isValidRevealedHint(data.hint) &&
          typeof data.currentLevel === 'number' &&
          typeof data.maxHints === 'number' &&
          (data.nextLevel === null || typeof data.nextLevel === 'number') &&
          typeof data.allHintsUnlocked === 'boolean' &&
          typeof data.hintPenaltyPoints === 'number' &&
          isValidProgress(data.progress),
        'Case server returned an invalid progressive hint payload.'
      );
    },

    getLeaderboard(params, options) {
      const search = new URLSearchParams();
      if (params?.offset !== undefined) {
        search.set('offset', String(params.offset));
      }
      if (params?.limit !== undefined) {
        search.set('limit', String(params.limit));
      }
      const query = search.toString();
      const path = query ? `/api/case/leaderboard?${query}` : '/api/case/leaderboard';
      const init: RequestInit = { method: 'GET' };
      if (options?.signal) {
        init.signal = options.signal;
      }
      return requestJson<LeaderboardResponse>(
        path,
        init,
        (data): data is LeaderboardResponse =>
          isRecord(data) &&
          typeof data.isAuthenticated === 'boolean' &&
          typeof data.caseId === 'string' &&
          typeof data.totalPlayers === 'number' &&
          typeof data.offset === 'number' &&
          typeof data.limit === 'number' &&
          typeof data.hasMore === 'boolean' &&
          Array.isArray(data.entries) &&
          data.entries.every(isValidLeaderboardEntry) &&
          (data.currentPlayer === null ||
            isValidLeaderboardEntry(data.currentPlayer)),
        'Case server returned an invalid leaderboard payload.'
      );
    },
  };
};

export const defaultCaseApiClient: CaseApiClient = createCaseApiClient();
