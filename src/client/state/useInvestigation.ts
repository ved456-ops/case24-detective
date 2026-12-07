import { useCallback, useEffect, useReducer, useRef } from 'react';
import {
  CaseApiError,
  defaultCaseApiClient,
  type CaseApiClient,
} from '../api/caseApi.ts';
import {
  createInitialInvestigationState,
  findExistingDiscoveredPair,
  investigationReducer,
  type InvestigationState,
  type InvestigationTab,
} from './investigationState.ts';

export type InvestigationController = {
  state: InvestigationState;
  reloadCase: () => Promise<void>;
  refreshProgress: () => Promise<void>;
  setActiveTab: (tab: InvestigationTab) => void;
  selectEvidence: (evidenceId: string | null) => void;
  inspectEvidenceItem: (evidenceId: string) => Promise<void>;
  selectSuspect: (suspectId: string) => void;
  selectBoardStatement: (statementId: string | null) => void;
  selectBoardEvidence: (evidenceId: string | null) => void;
  challengeStatementOnBoard: (statementId: string) => void;
  useEvidenceOnBoard: (evidenceId: string) => void;
  submitSelectedContradiction: () => Promise<void>;
  clearInspectError: () => void;
  clearContradictionFeedback: () => void;
  requestNextHint: () => Promise<void>;
  clearHintError: () => void;
  selectAccuseSuspect: (suspectId: string | null) => void;
  toggleAccuseEvidence: (evidenceId: string) => void;
  submitFinalAccusation: () => Promise<void>;
  clearAccusationError: () => void;
  loadLeaderboard: (offset?: number) => Promise<void>;
  refreshLeaderboard: () => Promise<void>;
};

const toErrorDetails = (
  error: unknown,
  fallbackMessage: string
): { status: number; code: string | undefined; message: string } => {
  if (error instanceof CaseApiError) {
    return {
      status: error.status,
      code: error.code,
      message: error.message,
    };
  }
  return {
    status: 0,
    code: 'UNEXPECTED_ERROR',
    message: error instanceof Error ? error.message : fallbackMessage,
  };
};

export const useInvestigation = (
  apiClient: CaseApiClient = defaultCaseApiClient
): InvestigationController => {
  const [state, dispatch] = useReducer(
    investigationReducer,
    undefined,
    createInitialInvestigationState
  );

  // Monotonic sequence counters ensure stale network responses never overwrite newer state.
  const loadSeqRef = useRef(0);
  const progressSeqRef = useRef(0);
  const inspectSeqRef = useRef(0);
  const contradictSeqRef = useRef(0);
  const hintSeqRef = useRef(0);
  const accuseSeqRef = useRef(0);
  const leaderboardSeqRef = useRef(0);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const reloadCase = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    dispatch({ type: 'LOAD_START' });
    try {
      const payload = await apiClient.getCurrentCase();
      if (seq !== loadSeqRef.current) {
        return;
      }
      dispatch({ type: 'LOAD_SUCCESS', payload });
    } catch (error) {
      if (seq !== loadSeqRef.current) {
        return;
      }
      const details = toErrorDetails(
        error,
        'Unable to load case dossier from server.'
      );
      dispatch({ type: 'LOAD_ERROR', message: details.message });
    }
  }, [apiClient]);

  const refreshProgress = useCallback(async () => {
    const seq = ++progressSeqRef.current;
    dispatch({ type: 'SYNC_PROGRESS_START' });
    try {
      const response = await apiClient.getProgress();
      if (seq !== progressSeqRef.current) {
        return;
      }
      dispatch({
        type: 'SYNC_PROGRESS_SUCCESS',
        isAuthenticated: response.isAuthenticated,
        progress: response.progress,
      });
    } catch {
      if (seq !== progressSeqRef.current) {
        return;
      }
      dispatch({ type: 'SYNC_PROGRESS_END' });
    }
  }, [apiClient]);

  const loadLeaderboard = useCallback(
    async (offset?: number) => {
      const current = stateRef.current;
      const targetOffset =
        offset !== undefined ? Math.max(0, offset) : current.leaderboardOffset;
      const targetLimit = current.leaderboardLimit;

      const seq = ++leaderboardSeqRef.current;
      dispatch({ type: 'LEADERBOARD_LOAD_START', offset: targetOffset });

      try {
        const response = await apiClient.getLeaderboard({
          offset: targetOffset,
          limit: targetLimit,
        });
        if (seq !== leaderboardSeqRef.current) {
          return;
        }
        dispatch({ type: 'LEADERBOARD_LOAD_SUCCESS', payload: response });
      } catch (error) {
        if (seq !== leaderboardSeqRef.current) {
          return;
        }
        const details = toErrorDetails(
          error,
          'Unable to load the detective leaderboard from the server.'
        );
        dispatch({ type: 'LEADERBOARD_LOAD_ERROR', message: details.message });
      }
    },
    [apiClient]
  );

  const refreshLeaderboard = useCallback(async () => {
    await loadLeaderboard(stateRef.current.leaderboardOffset);
  }, [loadLeaderboard]);

  useEffect(() => {
    void reloadCase();
  }, [reloadCase]);

  useEffect(() => {
    if (
      state.activeTab === 'leaderboard' &&
      state.leaderboardStatus === 'idle'
    ) {
      void loadLeaderboard(0);
    }
  }, [state.activeTab, state.leaderboardStatus, loadLeaderboard]);

  const setActiveTab = useCallback((tab: InvestigationTab) => {
    dispatch({ type: 'SET_TAB', tab });
  }, []);

  const selectEvidence = useCallback((evidenceId: string | null) => {
    dispatch({ type: 'SELECT_EVIDENCE', evidenceId });
  }, []);

  const inspectEvidenceItem = useCallback(
    async (evidenceId: string) => {
      const current = stateRef.current;
      if (!current.isAuthenticated || current.progress?.isLocked) {
        dispatch({ type: 'SELECT_EVIDENCE', evidenceId });
        return;
      }
      if (current.inspectingEvidenceId === evidenceId) {
        return;
      }

      const seq = ++inspectSeqRef.current;
      dispatch({ type: 'INSPECT_START', evidenceId });

      try {
        const result = await apiClient.inspectEvidence(evidenceId);
        if (seq !== inspectSeqRef.current) {
          return;
        }
        dispatch({ type: 'INSPECT_SUCCESS', payload: result });
        // Refresh authoritative server progress after successful inspection.
        void refreshProgress();
      } catch (error) {
        if (seq !== inspectSeqRef.current) {
          return;
        }
        const details = toErrorDetails(
          error,
          'Unable to inspect this forensic report.'
        );
        dispatch({
          type: 'INSPECT_ERROR',
          error: {
            evidenceId,
            status: details.status,
            code: details.code,
            message: details.message,
          },
        });
      }
    },
    [apiClient, refreshProgress]
  );

  const selectSuspect = useCallback((suspectId: string) => {
    dispatch({ type: 'SELECT_SUSPECT', suspectId });
  }, []);

  const selectBoardStatement = useCallback((statementId: string | null) => {
    dispatch({ type: 'SELECT_BOARD_STATEMENT', statementId });
  }, []);

  const selectBoardEvidence = useCallback((evidenceId: string | null) => {
    dispatch({ type: 'SELECT_BOARD_EVIDENCE', evidenceId });
  }, []);

  const challengeStatementOnBoard = useCallback((statementId: string) => {
    dispatch({ type: 'CHALLENGE_STATEMENT_ON_BOARD', statementId });
  }, []);

  const useEvidenceOnBoard = useCallback((evidenceId: string) => {
    dispatch({ type: 'USE_EVIDENCE_ON_BOARD', evidenceId });
  }, []);

  const submitSelectedContradiction = useCallback(async () => {
    const current = stateRef.current;
    const { boardStatementId, boardEvidenceId } = current;
    if (!boardStatementId || !boardEvidenceId) {
      return;
    }
    if (current.submittingContradiction) {
      return;
    }

    // UI guard preventing accidental duplicate re-submission of a server-confirmed pair.
    const existing = findExistingDiscoveredPair(
      current.caseData,
      boardStatementId,
      boardEvidenceId
    );
    if (existing) {
      dispatch({
        type: 'CONTRADICT_SUCCESS',
        payload: {
          caseId: current.caseData?.metadata.id ?? 'case-01-917',
          matched: true,
          alreadyDiscovered: true,
          contradictionId: existing.id,
          statementId: existing.statementId,
          evidenceId: existing.evidenceId,
          deductionSummary: existing.deductionSummary,
          confrontationResponse: existing.confrontationResponse,
          feedback: 'Contradiction already recorded on your investigation board.',
          progress: current.progress ?? {
            caseId: current.caseData?.metadata.id ?? 'case-01-917',
            startedAt: null,
            updatedAt: null,
            evidence: {
              inspectedIds: [],
              inspectedTimestamps: {},
              inspectedCount: 0,
              totalCount: current.caseData?.metadata.totalEvidenceCount ?? 6,
            },
            contradictions: {
              discoveredIds: [existing.id],
              discoveredTimestamps: {},
              discoveredCount:
                current.caseData?.discoveredContradictions.length ?? 1,
              totalCount:
                current.caseData?.metadata.totalContradictionCount ?? 3,
              wrongAttempts: 0,
            },
            hintsUsedCount: 0,
            maxHints: current.caseData?.metadata.maxHints ?? 3,
            revealedHintIds: [],
            isLocked: false,
          },
        },
      });
      return;
    }

    const seq = ++contradictSeqRef.current;
    dispatch({ type: 'CONTRADICT_START' });

    try {
      const response = await apiClient.submitContradiction(
        boardStatementId,
        boardEvidenceId
      );
      if (seq !== contradictSeqRef.current) {
        return;
      }
      dispatch({ type: 'CONTRADICT_SUCCESS', payload: response });
      // Refresh authoritative server progress after contradiction evaluation.
      void refreshProgress();
    } catch (error) {
      if (seq !== contradictSeqRef.current) {
        return;
      }
      const details = toErrorDetails(
        error,
        'Unable to submit contradiction link to server.'
      );
      dispatch({ type: 'CONTRADICT_ERROR', error: details });
    }
  }, [apiClient, refreshProgress]);

  const clearInspectError = useCallback(() => {
    dispatch({ type: 'CLEAR_INSPECT_ERROR' });
  }, []);

  const clearContradictionFeedback = useCallback(() => {
    dispatch({ type: 'CLEAR_CONTRADICT_FEEDBACK' });
  }, []);

  const requestNextHint = useCallback(async () => {
    const current = stateRef.current;
    if (
      !current.isAuthenticated ||
      current.requestingHint ||
      current.progress?.isLocked
    ) {
      return;
    }

    const maxHints = current.caseData?.metadata.maxHints ?? 3;
    const currentLevel =
      current.caseData?.revealedHints.length ??
      current.progress?.hintsUsedCount ??
      0;
    const nextLevel = currentLevel + 1;
    if (nextLevel > maxHints) {
      return;
    }

    const seq = ++hintSeqRef.current;
    dispatch({ type: 'HINT_REQUEST_START' });

    try {
      const response = await apiClient.requestHint(nextLevel);
      if (seq !== hintSeqRef.current) {
        return;
      }
      dispatch({ type: 'HINT_REQUEST_SUCCESS', payload: response });
      void refreshProgress();
    } catch (error) {
      if (seq !== hintSeqRef.current) {
        return;
      }
      const details = toErrorDetails(
        error,
        'Unable to unlock the next detective hint from the server.'
      );
      dispatch({ type: 'HINT_REQUEST_ERROR', error: details });
      if (details.status === 409) {
        void reloadCase();
      }
    }
  }, [apiClient, refreshProgress, reloadCase]);

  const clearHintError = useCallback(() => {
    dispatch({ type: 'CLEAR_HINT_ERROR' });
  }, []);

  const selectAccuseSuspect = useCallback((suspectId: string | null) => {
    dispatch({ type: 'SELECT_ACCUSE_SUSPECT', suspectId });
  }, []);

  const toggleAccuseEvidence = useCallback((evidenceId: string) => {
    dispatch({ type: 'TOGGLE_ACCUSE_EVIDENCE', evidenceId });
  }, []);

  const submitFinalAccusation = useCallback(async () => {
    const current = stateRef.current;
    if (
      current.submittingAccusation ||
      current.finalVerdict !== null ||
      !current.accuseSuspectId ||
      current.accuseEvidenceIds.length !== 2
    ) {
      return;
    }

    const firstEvidence = current.accuseEvidenceIds[0];
    const secondEvidence = current.accuseEvidenceIds[1];
    if (!firstEvidence || !secondEvidence) {
      return;
    }

    const seq = ++accuseSeqRef.current;
    dispatch({ type: 'ACCUSE_START' });

    try {
      const response = await apiClient.submitAccusation(
        current.accuseSuspectId,
        [firstEvidence, secondEvidence]
      );
      if (seq !== accuseSeqRef.current) {
        return;
      }
      dispatch({ type: 'ACCUSE_SUCCESS', payload: response });
      void refreshProgress();
      void loadLeaderboard(0);
    } catch (error) {
      if (seq !== accuseSeqRef.current) {
        return;
      }
      const details = toErrorDetails(
        error,
        'Unable to submit your final accusation to the server.'
      );
      dispatch({ type: 'ACCUSE_ERROR', error: details });
      if (details.status === 409) {
        void reloadCase();
      }
    }
  }, [apiClient, loadLeaderboard, refreshProgress, reloadCase]);

  const clearAccusationError = useCallback(() => {
    dispatch({ type: 'CLEAR_ACCUSE_ERROR' });
  }, []);

  return {
    state,
    reloadCase,
    refreshProgress,
    setActiveTab,
    selectEvidence,
    inspectEvidenceItem,
    selectSuspect,
    selectBoardStatement,
    selectBoardEvidence,
    challengeStatementOnBoard,
    useEvidenceOnBoard,
    submitSelectedContradiction,
    clearInspectError,
    clearContradictionFeedback,
    requestNextHint,
    clearHintError,
    selectAccuseSuspect,
    toggleAccuseEvidence,
    submitFinalAccusation,
    clearAccusationError,
    loadLeaderboard,
    refreshLeaderboard,
  };
};
