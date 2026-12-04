import type { PublicCaseData, PublicEvidenceItem } from '../../shared/types/case';
import type { ApiErrorResponse } from '../../shared/types/health';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  InspectEvidenceRequest,
  InspectEvidenceResponse,
  PlayerProgress,
  ProgressResponse,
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
    Array.isArray(value.discoveredContradictions)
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
          (data.progress === null || isValidProgress(data.progress)),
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
  };
};

export const defaultCaseApiClient: CaseApiClient = createCaseApiClient();
