import { useEffect, useRef, useState } from 'react';
import type { CaseApiClient } from '../api/caseApi.ts';
import {
  useInvestigation,
  type InvestigationController,
} from '../state/useInvestigation.ts';
import type { NativeShareHandler } from '../utils/shareResult.ts';
import { AccusationView } from './AccusationView.tsx';
import { BriefingView } from './BriefingView.tsx';
import { ClassifiedOpening } from './ClassifiedOpening.tsx';
import { DossierSeal } from './DossierSeal.tsx';
import { EvidenceLockerView } from './EvidenceLockerView.tsx';
import { InvestigationBoardView } from './InvestigationBoardView.tsx';
import { InvestigationProgressBar } from './InvestigationProgressBar.tsx';
import { LeaderboardView } from './LeaderboardView.tsx';
import { DesktopShellNav, MobileShellNav } from './ShellNav.tsx';
import { SoundToggleButton } from './SoundToggleButton.tsx';
import { SuspectsView } from './SuspectsView.tsx';

export type CaseWorkspaceViewProps = {
  controller: InvestigationController;
  webViewMode?: string | undefined;
  onNativeShare?: NativeShareHandler | undefined;
};

const getOpeningSeenKey = (caseId: string): string =>
  `case24:opening-seen:${caseId}`;

const readOpeningSeen = (caseId: string | undefined): boolean => {
  if (!caseId || typeof window === 'undefined') {
    return false;
  }
  try {
    return window.sessionStorage.getItem(getOpeningSeenKey(caseId)) === '1';
  } catch {
    return false;
  }
};

const writeOpeningSeen = (caseId: string | undefined): void => {
  if (!caseId || typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(getOpeningSeenKey(caseId), '1');
  } catch {
    // Storage may be unavailable in restricted WebViews.
  }
};

export const CaseWorkspaceView = ({
  controller,
  webViewMode = 'expanded',
  onNativeShare,
}: CaseWorkspaceViewProps) => {
  const { state } = controller;
  const { caseData, progress, isAuthenticated } = state;

  // 'auto' shows the full-screen dark detective-office opening on first entry (0 progress);
  // 'replaying' forces it open when the player taps Replay Opening; 'dismissed' enters the briefing.
  const [openingPreference, setOpeningPreference] = useState<
    'auto' | 'replaying' | 'dismissed'
  >(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'leaderboard') {
        return 'dismissed';
      }
    }
    return 'auto';
  });
  const mainRef = useRef<HTMLElement | null>(null);
  const flashlightRef = useRef<HTMLDivElement | null>(null);
  const pendingHintScrollRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const onMove = (event: PointerEvent) => {
      if (flashlightRef.current) {
        flashlightRef.current.style.setProperty('--wmx', `${event.clientX}px`);
        flashlightRef.current.style.setProperty('--wmy', `${event.clientY}px`);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'leaderboard') {
      controller.setActiveTab('leaderboard');
      void controller.loadLeaderboard(0);
    }
    // Run only once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (pendingHintScrollRef.current) {
      pendingHintScrollRef.current = false;
      return;
    }
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [state.activeTab, state.finalVerdict]);

  const hasSavedProgress =
    (progress?.evidence.inspectedCount ?? 0) > 0 ||
    (progress?.contradictions.discoveredCount ?? 0) > 0 ||
    (progress?.hintsUsedCount ?? 0) > 0 ||
    Boolean(progress?.isLocked) ||
    state.finalVerdict !== null;

  const openingAlreadySeen = readOpeningSeen(caseData?.metadata.id);

  const showFullscreenOpening =
    state.status === 'ready' &&
    caseData !== null &&
    state.activeTab === 'briefing' &&
    (openingPreference === 'replaying' ||
      (openingPreference === 'auto' &&
        !hasSavedProgress &&
        !openingAlreadySeen));

  const isLocked = progress?.isLocked ?? false;
  const hasVerdict = state.finalVerdict !== null;
  const resolvedRank =
    state.leaderboard?.currentPlayer?.rank ?? state.finalVerdict?.rank ?? null;
  const resolvedTotalRanked =
    state.leaderboard?.totalPlayers ?? state.finalVerdict?.totalRankedPlayers;
  const badges = caseData
    ? {
        evidence: `${progress?.evidence.inspectedCount ?? 0}/${
          progress?.evidence.totalCount ?? caseData.metadata.totalEvidenceCount
        }`,
        suspects: `${caseData.suspects.length}`,
        board: `${progress?.contradictions.discoveredCount ?? 0}/${
          progress?.contradictions.totalCount ??
          caseData.metadata.totalContradictionCount
        }`,
        ...(state.finalVerdict ? { accuse: state.finalVerdict.score.grade } : {}),
        ...(typeof resolvedRank === 'number' && resolvedRank >= 1
          ? { leaderboard: `#${resolvedRank}` }
          : {}),
      }
    : undefined;

  if (showFullscreenOpening && caseData) {
    return (
      <ClassifiedOpening
        caseData={caseData}
        isAuthenticated={isAuthenticated}
        onComplete={() => {
          writeOpeningSeen(caseData.metadata.id);
          setOpeningPreference('dismissed');
        }}
      />
    );
  }

  return (
    <div className="noir-shell relative">
      {/* Ambient Detective Office Lamp Sway, Floating Dust & Cursor Flashlight */}
      <div aria-hidden="true" className="c24-workspace-lamp" />
      <div aria-hidden="true" className="c24-dust" />
      <div
        ref={flashlightRef}
        aria-hidden="true"
        className="c24-workspace-flashlight"
      />

      <header className="relative z-20 shrink-0 border-b border-[#4a3621] bg-[#100b07]/95 px-3 py-2 sm:px-6 sm:py-2.5 shadow-[0_6px_20px_rgba(0,0,0,0.65)]">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {webViewMode === 'standalone' && (
              <a
                href="/splash.html"
                aria-label="Back to Title Screen"
                className="min-h-[36px] px-2 sm:px-2.5 py-1 rounded-xs border border-[#4f3a23] bg-[#1d150d] font-mono text-[10px] font-bold uppercase tracking-wider text-noir-gold-soft hover:border-noir-gold flex items-center shrink-0"
              >
                <span>◀</span>
                <span className="hidden sm:inline ml-1">Title</span>
              </a>
            )}
            <DossierSeal />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-noir-gold truncate">
                CASE 24 · EPISODE {caseData?.metadata.caseNumber ?? '#01'}
              </p>
              <h1 className="font-display text-base sm:text-xl font-bold text-[#faf1e2] truncate">
                {caseData?.metadata.title ?? 'THE 9:17 CASE'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[10px] shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-1 rounded-xs border border-[#4c3720] bg-[#1a120a] text-[#e7c782]">
              <span aria-hidden="true" className="c24-rec-dot" />
              <span>21:17:04</span>
            </span>
            <SoundToggleButton compact />
            {state.status === 'ready' && (
              <span
                className={`px-2 py-1 rounded-xs uppercase border ${
                  isLocked
                    ? 'border-noir-crimson/55 bg-[#1c1317] text-[#f3a1a1]'
                    : isAuthenticated
                      ? 'border-noir-gold/40 bg-noir-elevated text-noir-gold-soft'
                      : 'border-noir-crimson/45 bg-[#1c1317] text-[#f3a1a1]'
                }`}
              >
                {isLocked ? 'LOCKED' : isAuthenticated ? 'ACTIVE' : 'GUEST'}
              </span>
            )}
            <span className="noir-gold-badge hidden sm:inline-block px-2 py-1 rounded-xs uppercase">
              {webViewMode}
            </span>
          </div>
        </div>
      </header>

      {state.status === 'ready' && caseData && (
        <InvestigationProgressBar
          caseData={caseData}
          progress={progress}
          isAuthenticated={isAuthenticated}
          isSyncing={state.isSyncingProgress}
          activeTab={state.activeTab}
          onSyncProgress={controller.refreshProgress}
          onNavigateTab={controller.setActiveTab}
          onOpenHints={() => {
            pendingHintScrollRef.current = true;
            controller.setActiveTab('board');
            if (typeof window !== 'undefined') {
              window.requestAnimationFrame(() => {
                document
                  .getElementById('field-hints-panel')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              });
            }
          }}
        />
      )}

      <DesktopShellNav
        activeSection={state.activeTab}
        badges={badges}
        hasVerdict={hasVerdict}
        onSelect={controller.setActiveTab}
      />

      {state.status === 'ready' && !isAuthenticated && (
        <div
          role="status"
          className="shrink-0 border-b border-noir-crimson/40 bg-[#1c1317] px-3 py-2 sm:px-6"
        >
          <p className="mx-auto max-w-4xl font-mono text-[11px] sm:text-xs text-[#f3b6b6] leading-snug">
            Guest Preview Mode — Sign in to Reddit to unseal forensic exhibits,
            link contradictions on the board, and persist your investigation.
          </p>
        </div>
      )}

      <main
        ref={mainRef}
        className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6"
      >
        <div className="mx-auto max-w-4xl min-w-0">
          {state.status === 'loading' && (
            <section
              role="status"
              aria-live="polite"
              className="noir-dossier-card rounded-sm p-6 sm:p-8 text-center space-y-3"
            >
              <div
                aria-hidden="true"
                className="mx-auto w-7 h-7 rounded-full border-2 border-noir-gold border-t-transparent animate-spin"
              />
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-noir-gold">
                Loading Case Dossier...
              </p>
              <p className="text-sm text-noir-muted">
                Retrieving sanitized case files and server progress for THE 9:17
                CASE.
              </p>
            </section>
          )}

          {state.status === 'error' && (
            <section
              role="alert"
              className="noir-dossier-card rounded-sm p-5 sm:p-6 border-noir-crimson/55 space-y-3"
            >
              <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
                Unable to Load Case File
              </p>
              <p className="text-sm text-noir-ink/90 leading-relaxed">
                {state.loadError ??
                  'An unexpected error occurred while contacting the case server.'}
              </p>
              <button
                type="button"
                onClick={() => void controller.reloadCase()}
                className="min-h-[44px] px-5 py-2.5 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-noir-gold-soft"
              >
                Retry Connection
              </button>
            </section>
          )}

          {state.status === 'ready' && caseData && (
            <div key={state.activeTab} className="c24-tab-transition">
              {state.activeTab === 'briefing' && (
                <BriefingView
                  caseData={caseData}
                  progress={progress}
                  isAuthenticated={isAuthenticated}
                  onStartInvestigation={() => controller.setActiveTab('evidence')}
                  onNavigateTab={controller.setActiveTab}
                  onReplayOpening={() => setOpeningPreference('replaying')}
                  onInspectEvidence={(evidenceId) => {
                    controller.setActiveTab('evidence');
                    if (!isAuthenticated || isLocked) {
                      controller.selectEvidence(evidenceId);
                    } else {
                      void controller.inspectEvidenceItem(evidenceId);
                    }
                  }}
                  onChallengeStatement={controller.challengeStatementOnBoard}
                />
              )}

              {state.activeTab === 'evidence' && (
                <EvidenceLockerView
                  caseData={caseData}
                  progress={progress}
                  isAuthenticated={isAuthenticated}
                  selectedEvidenceId={state.selectedEvidenceId}
                  inspectingEvidenceId={state.inspectingEvidenceId}
                  inspectError={state.inspectError}
                  lastInspectNotice={state.lastInspectNotice}
                  onSelectEvidence={controller.selectEvidence}
                  onInspectEvidence={controller.inspectEvidenceItem}
                  onUseOnBoard={controller.useEvidenceOnBoard}
                  onClearInspectError={controller.clearInspectError}
                />
              )}

              {state.activeTab === 'suspects' && (
                <SuspectsView
                  caseData={caseData}
                  selectedSuspectId={state.selectedSuspectId}
                  boardStatementId={state.boardStatementId}
                  onSelectSuspect={controller.selectSuspect}
                  onChallengeStatement={controller.challengeStatementOnBoard}
                />
              )}

              {state.activeTab === 'board' && (
                <InvestigationBoardView
                  caseData={caseData}
                  progress={progress}
                  isAuthenticated={isAuthenticated}
                  selectedStatementId={state.boardStatementId}
                  selectedEvidenceId={state.boardEvidenceId}
                  submittingContradiction={state.submittingContradiction}
                  contradictionFeedback={state.contradictionFeedback}
                  requestingHint={state.requestingHint}
                  hintError={state.hintError}
                  lastUnlockedHintId={state.lastUnlockedHintId}
                  onSelectStatement={controller.selectBoardStatement}
                  onSelectEvidence={controller.selectBoardEvidence}
                  onSubmitContradiction={controller.submitSelectedContradiction}
                  onRequestHint={controller.requestNextHint}
                  onClearHintError={controller.clearHintError}
                  onOpenEvidenceInLocker={(evidenceId) => {
                    controller.setActiveTab('evidence');
                    if (!isAuthenticated || isLocked) {
                      controller.selectEvidence(evidenceId);
                    } else {
                      void controller.inspectEvidenceItem(evidenceId);
                    }
                  }}
                  onProceedToAccusation={() => controller.setActiveTab('accuse')}
                  hasFinalVerdict={hasVerdict}
                  onClearFeedback={controller.clearContradictionFeedback}
                />
              )}

              {state.activeTab === 'accuse' && (
                <AccusationView
                  caseData={caseData}
                  progress={progress}
                  finalVerdict={state.finalVerdict}
                  isAuthenticated={isAuthenticated}
                  selectedSuspectId={state.accuseSuspectId}
                  selectedEvidenceIds={state.accuseEvidenceIds}
                  submitting={state.submittingAccusation}
                  error={state.accusationError}
                  playerRank={resolvedRank}
                  totalRankedPlayers={resolvedTotalRanked}
                  onSelectSuspect={controller.selectAccuseSuspect}
                  onToggleEvidence={controller.toggleAccuseEvidence}
                  onSubmitAccusation={controller.submitFinalAccusation}
                  onOpenEvidenceInLocker={(evidenceId) => {
                    controller.setActiveTab('evidence');
                    if (!isAuthenticated || isLocked) {
                      controller.selectEvidence(evidenceId);
                    } else {
                      void controller.inspectEvidenceItem(evidenceId);
                    }
                  }}
                  onClearError={controller.clearAccusationError}
                  onNativeShare={onNativeShare}
                  onViewLeaderboard={() => {
                    controller.setActiveTab('leaderboard');
                    void controller.loadLeaderboard(0);
                  }}
                />
              )}

              {state.activeTab === 'leaderboard' && (
                <LeaderboardView
                  caseData={caseData}
                  isAuthenticated={isAuthenticated}
                  finalVerdict={state.finalVerdict}
                  status={state.leaderboardStatus}
                  leaderboard={state.leaderboard}
                  error={state.leaderboardError}
                  onRefresh={controller.refreshLeaderboard}
                  onLoadPage={controller.loadLeaderboard}
                  onGoToAccusation={() => controller.setActiveTab('accuse')}
                />
              )}
            </div>
          )}
        </div>
      </main>

      <MobileShellNav
        activeSection={state.activeTab}
        badges={badges}
        hasVerdict={hasVerdict}
        onSelect={controller.setActiveTab}
      />
    </div>
  );
};

export type CaseWorkspaceProps = {
  apiClient?: CaseApiClient | undefined;
  webViewMode?: string | undefined;
  onNativeShare?: NativeShareHandler | undefined;
};

export const CaseWorkspace = ({
  apiClient,
  webViewMode,
  onNativeShare,
}: CaseWorkspaceProps) => {
  const controller = useInvestigation(apiClient);
  return (
    <CaseWorkspaceView
      controller={controller}
      webViewMode={webViewMode}
      onNativeShare={onNativeShare}
    />
  );
};
