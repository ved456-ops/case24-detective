import type {
  PublicCaseData,
  PublicDiscoveredContradiction,
  PublicTimelineEvent,
} from '../../shared/types/case';
import type {
  ContradictionEvaluationResponse,
  CurrentCaseResponse,
  InspectEvidenceResponse,
  PlayerProgress,
} from '../../shared/types/session';

export type InvestigationTab = 'briefing' | 'evidence' | 'suspects' | 'board';

export type InspectNotice = {
  evidenceId: string;
  evidenceCode: string;
  alreadyInspected: boolean;
  newlyUnlockedCount: number;
};

export type InspectErrorState = {
  evidenceId: string;
  message: string;
  status: number;
  code: string | undefined;
};

export type ContradictionFeedback =
  | {
      kind: 'matched';
      contradictionId: string;
      statementId: string;
      evidenceId: string;
      deductionSummary: string;
      confrontationResponse: string;
      feedback: string;
      alreadyDiscovered: boolean;
    }
  | {
      kind: 'mismatch';
      statementId: string;
      evidenceId: string;
      feedback: string;
    }
  | {
      kind: 'error';
      status: number;
      code: string | undefined;
      message: string;
    };

export type InvestigationState = {
  status: 'loading' | 'ready' | 'error';
  loadError: string | null;
  isAuthenticated: boolean;
  caseData: PublicCaseData | null;
  progress: PlayerProgress | null;
  activeTab: InvestigationTab;
  selectedEvidenceId: string | null;
  selectedSuspectId: string | null;
  boardStatementId: string | null;
  boardEvidenceId: string | null;
  inspectingEvidenceId: string | null;
  inspectError: InspectErrorState | null;
  lastInspectNotice: InspectNotice | null;
  submittingContradiction: boolean;
  contradictionFeedback: ContradictionFeedback | null;
  isSyncingProgress: boolean;
};

export type InvestigationAction =
  | { type: 'LOAD_START' }
  | { type: 'LOAD_SUCCESS'; payload: CurrentCaseResponse }
  | { type: 'LOAD_ERROR'; message: string }
  | { type: 'SYNC_PROGRESS_START' }
  | {
      type: 'SYNC_PROGRESS_SUCCESS';
      isAuthenticated: boolean;
      progress: PlayerProgress | null;
    }
  | { type: 'SYNC_PROGRESS_END' }
  | { type: 'SET_TAB'; tab: InvestigationTab }
  | { type: 'SELECT_EVIDENCE'; evidenceId: string | null }
  | { type: 'SELECT_SUSPECT'; suspectId: string }
  | { type: 'SELECT_BOARD_STATEMENT'; statementId: string | null }
  | { type: 'SELECT_BOARD_EVIDENCE'; evidenceId: string | null }
  | { type: 'CHALLENGE_STATEMENT_ON_BOARD'; statementId: string }
  | { type: 'USE_EVIDENCE_ON_BOARD'; evidenceId: string }
  | { type: 'INSPECT_START'; evidenceId: string }
  | { type: 'INSPECT_SUCCESS'; payload: InspectEvidenceResponse }
  | { type: 'INSPECT_ERROR'; error: InspectErrorState }
  | { type: 'CLEAR_INSPECT_ERROR' }
  | { type: 'CONTRADICT_START' }
  | { type: 'CONTRADICT_SUCCESS'; payload: ContradictionEvaluationResponse }
  | {
      type: 'CONTRADICT_ERROR';
      error: { status: number; code: string | undefined; message: string };
    }
  | { type: 'CLEAR_CONTRADICT_FEEDBACK' };

export const createInitialInvestigationState = (): InvestigationState => ({
  status: 'loading',
  loadError: null,
  isAuthenticated: false,
  caseData: null,
  progress: null,
  activeTab: 'briefing',
  selectedEvidenceId: null,
  selectedSuspectId: null,
  boardStatementId: null,
  boardEvidenceId: null,
  inspectingEvidenceId: null,
  inspectError: null,
  lastInspectNotice: null,
  submittingContradiction: false,
  contradictionFeedback: null,
  isSyncingProgress: false,
});

const parseClockToSeconds = (timestamp: string): number => {
  const match = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)/i.exec(timestamp);
  if (!match) {
    return Number.MAX_SAFE_INTEGER;
  }
  const rawHour = Number.parseInt(match[1] ?? '0', 10);
  const minute = Number.parseInt(match[2] ?? '0', 10);
  const second = Number.parseInt(match[3] ?? '0', 10);
  const meridiem = (match[4] ?? 'AM').toUpperCase();

  let hour24 = rawHour % 12;
  if (meridiem === 'PM') {
    hour24 += 12;
  }
  return hour24 * 3600 + minute * 60 + second;
};

export const mergeTimelineEvents = (
  existing: readonly PublicTimelineEvent[],
  incoming: readonly PublicTimelineEvent[]
): readonly PublicTimelineEvent[] => {
  if (incoming.length === 0) {
    return existing;
  }

  const byId = new Map<string, PublicTimelineEvent>();
  for (const event of existing) {
    byId.set(event.id, event);
  }
  for (const event of incoming) {
    byId.set(event.id, event);
  }

  return Array.from(byId.values()).sort((a, b) => {
    const timeDiff =
      parseClockToSeconds(a.timestamp) - parseClockToSeconds(b.timestamp);
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return a.id.localeCompare(b.id);
  });
};

export const findExistingDiscoveredPair = (
  caseData: PublicCaseData | null,
  statementId: string | null,
  evidenceId: string | null
): PublicDiscoveredContradiction | null => {
  if (!caseData || !statementId || !evidenceId) {
    return null;
  }
  return (
    caseData.discoveredContradictions.find(
      (item) =>
        item.statementId === statementId && item.evidenceId === evidenceId
    ) ?? null
  );
};

export const investigationReducer = (
  state: InvestigationState,
  action: InvestigationAction
): InvestigationState => {
  switch (action.type) {
    case 'LOAD_START':
      return {
        ...state,
        status: state.caseData ? 'ready' : 'loading',
        loadError: null,
      };

    case 'LOAD_SUCCESS': {
      const { caseData, progress, isAuthenticated } = action.payload;
      const defaultSuspectId = caseData.suspects[0]?.id ?? null;
      const validSelectedSuspect =
        state.selectedSuspectId &&
        caseData.suspects.some((s) => s.id === state.selectedSuspectId)
          ? state.selectedSuspectId
          : defaultSuspectId;
      const validSelectedEvidence =
        state.selectedEvidenceId &&
        caseData.evidence.some((e) => e.id === state.selectedEvidenceId)
          ? state.selectedEvidenceId
          : null;

      return {
        ...state,
        status: 'ready',
        loadError: null,
        isAuthenticated,
        caseData,
        progress,
        selectedSuspectId: validSelectedSuspect,
        selectedEvidenceId: validSelectedEvidence,
      };
    }

    case 'LOAD_ERROR':
      return {
        ...state,
        status: state.caseData ? 'ready' : 'error',
        loadError: action.message,
      };

    case 'SYNC_PROGRESS_START':
      return { ...state, isSyncingProgress: true };

    case 'SYNC_PROGRESS_SUCCESS':
      return {
        ...state,
        isAuthenticated: action.isAuthenticated,
        progress: action.progress,
        isSyncingProgress: false,
      };

    case 'SYNC_PROGRESS_END':
      return { ...state, isSyncingProgress: false };

    case 'SET_TAB':
      return {
        ...state,
        activeTab: action.tab,
        inspectError: null,
      };

    case 'SELECT_EVIDENCE':
      return {
        ...state,
        selectedEvidenceId: action.evidenceId,
        inspectError: null,
        lastInspectNotice:
          action.evidenceId === state.lastInspectNotice?.evidenceId
            ? state.lastInspectNotice
            : null,
      };

    case 'SELECT_SUSPECT':
      return {
        ...state,
        selectedSuspectId: action.suspectId,
      };

    case 'SELECT_BOARD_STATEMENT':
      return {
        ...state,
        boardStatementId: action.statementId,
        contradictionFeedback: null,
      };

    case 'SELECT_BOARD_EVIDENCE':
      return {
        ...state,
        boardEvidenceId: action.evidenceId,
        contradictionFeedback: null,
      };

    case 'CHALLENGE_STATEMENT_ON_BOARD':
      return {
        ...state,
        boardStatementId: action.statementId,
        activeTab: 'board',
        contradictionFeedback: null,
      };

    case 'USE_EVIDENCE_ON_BOARD':
      return {
        ...state,
        boardEvidenceId: action.evidenceId,
        activeTab: 'board',
        contradictionFeedback: null,
      };

    case 'INSPECT_START':
      return {
        ...state,
        selectedEvidenceId: action.evidenceId,
        inspectingEvidenceId: action.evidenceId,
        inspectError: null,
      };

    case 'INSPECT_SUCCESS': {
      const { evidence, unlockedTimelineEvents, progress, alreadyInspected } =
        action.payload;

      if (!state.caseData) {
        return {
          ...state,
          inspectingEvidenceId: null,
          progress,
        };
      }

      const existingTimelineIds = new Set(
        state.caseData.timeline.map((event) => event.id)
      );
      const newlyUnlockedCount = unlockedTimelineEvents.filter(
        (event) => !existingTimelineIds.has(event.id)
      ).length;

      const updatedEvidence = state.caseData.evidence.map((item) =>
        item.id === evidence.id ? evidence : item
      );
      const updatedTimeline = mergeTimelineEvents(
        state.caseData.timeline,
        unlockedTimelineEvents
      );

      return {
        ...state,
        caseData: {
          ...state.caseData,
          evidence: updatedEvidence,
          timeline: updatedTimeline,
        },
        progress,
        inspectingEvidenceId: null,
        inspectError: null,
        lastInspectNotice: {
          evidenceId: evidence.id,
          evidenceCode: evidence.code,
          alreadyInspected,
          newlyUnlockedCount,
        },
      };
    }

    case 'INSPECT_ERROR':
      return {
        ...state,
        inspectingEvidenceId: null,
        inspectError: action.error,
        progress:
          action.error.status === 409 && state.progress
            ? { ...state.progress, isLocked: true }
            : state.progress,
      };

    case 'CLEAR_INSPECT_ERROR':
      return { ...state, inspectError: null };

    case 'CONTRADICT_START':
      return {
        ...state,
        submittingContradiction: true,
        contradictionFeedback: null,
      };

    case 'CONTRADICT_SUCCESS': {
      const res = action.payload;

      if (!res.matched) {
        return {
          ...state,
          submittingContradiction: false,
          progress: res.progress,
          contradictionFeedback: {
            kind: 'mismatch',
            statementId: res.statementId,
            evidenceId: res.evidenceId,
            feedback: res.feedback,
          },
        };
      }

      const contradictionId = res.contradictionId ?? '';
      const deductionSummary = res.deductionSummary ?? '';
      const confrontationResponse = res.confrontationResponse ?? '';

      let nextCaseData = state.caseData;
      if (state.caseData && contradictionId) {
        let matchedSuspectId = '';
        const updatedSuspects = state.caseData.suspects.map((suspect) => ({
          ...suspect,
          statements: suspect.statements.map((stmt) => {
            if (stmt.id !== res.statementId) {
              return stmt;
            }
            matchedSuspectId = suspect.id;
            return {
              ...stmt,
              contradicted: true,
              confrontationResponse,
            };
          }),
        }));

        const alreadyListed = state.caseData.discoveredContradictions.some(
          (entry) => entry.id === contradictionId
        );
        const discoveredAt =
          res.progress.contradictions.discoveredTimestamps[contradictionId] ??
          '';

        const updatedDiscovered: readonly PublicDiscoveredContradiction[] =
          alreadyListed
            ? state.caseData.discoveredContradictions
            : [
                ...state.caseData.discoveredContradictions,
                {
                  id: contradictionId,
                  statementId: res.statementId,
                  suspectId: matchedSuspectId,
                  evidenceId: res.evidenceId,
                  deductionSummary,
                  confrontationResponse,
                  discoveredAt,
                },
              ];

        nextCaseData = {
          ...state.caseData,
          suspects: updatedSuspects,
          discoveredContradictions: updatedDiscovered,
        };
      }

      return {
        ...state,
        caseData: nextCaseData,
        progress: res.progress,
        submittingContradiction: false,
        contradictionFeedback: {
          kind: 'matched',
          contradictionId,
          statementId: res.statementId,
          evidenceId: res.evidenceId,
          deductionSummary,
          confrontationResponse,
          feedback: res.feedback,
          alreadyDiscovered: res.alreadyDiscovered,
        },
      };
    }

    case 'CONTRADICT_ERROR':
      return {
        ...state,
        submittingContradiction: false,
        contradictionFeedback: {
          kind: 'error',
          status: action.error.status,
          code: action.error.code,
          message: action.error.message,
        },
        progress:
          action.error.status === 409 && state.progress
            ? { ...state.progress, isLocked: true }
            : state.progress,
      };

    case 'CLEAR_CONTRADICT_FEEDBACK':
      return { ...state, contradictionFeedback: null };
  }
};
