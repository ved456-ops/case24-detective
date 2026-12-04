import type { CaseApiClient } from '../api/caseApi.ts';
import {
  useInvestigation,
  type InvestigationController,
} from '../state/useInvestigation.ts';
import { BriefingView } from './BriefingView.tsx';
import { DossierSeal } from './DossierSeal.tsx';
import { EvidenceLockerView } from './EvidenceLockerView.tsx';
import { InvestigationBoardView } from './InvestigationBoardView.tsx';
import { InvestigationProgressBar } from './InvestigationProgressBar.tsx';
import { DesktopShellNav, MobileShellNav } from './ShellNav.tsx';
import { SuspectsView } from './SuspectsView.tsx';

export type CaseWorkspaceViewProps = {
  controller: InvestigationController;
  webViewMode?: string | undefined;
};

export const CaseWorkspaceView = ({
  controller,
  webViewMode = 'expanded',
}: CaseWorkspaceViewProps) => {
  const { state } = controller;
  const { caseData, progress, isAuthenticated } = state;

  const isLocked = progress?.isLocked ?? false;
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
      }
    : undefined;

  return (
    <div className="noir-shell">
      <header className="shrink-0 border-b border-noir-border bg-noir-surface px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <DossierSeal />
            <div className="min-w-0">
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-noir-gold truncate">
                CASE 24 · CASE {caseData?.metadata.caseNumber ?? '#01'}
              </p>
              <h1 className="font-display text-base sm:text-xl font-bold text-noir-ink truncate">
                {caseData?.metadata.title ?? 'THE 9:17 CASE'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[10px] shrink-0">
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
          onSyncProgress={controller.refreshProgress}
        />
      )}

      <DesktopShellNav
        activeSection={state.activeTab}
        badges={badges}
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

      <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 sm:px-6 sm:py-6">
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
            <>
              {state.activeTab === 'briefing' && (
                <BriefingView
                  caseData={caseData}
                  progress={progress}
                  isAuthenticated={isAuthenticated}
                  onStartInvestigation={() => controller.setActiveTab('evidence')}
                  onNavigateTab={controller.setActiveTab}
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
                  onSelectStatement={controller.selectBoardStatement}
                  onSelectEvidence={controller.selectBoardEvidence}
                  onSubmitContradiction={controller.submitSelectedContradiction}
                  onOpenEvidenceInLocker={(evidenceId) => {
                    controller.setActiveTab('evidence');
                    void controller.inspectEvidenceItem(evidenceId);
                  }}
                  onClearFeedback={controller.clearContradictionFeedback}
                />
              )}
            </>
          )}
        </div>
      </main>

      <MobileShellNav
        activeSection={state.activeTab}
        badges={badges}
        onSelect={controller.setActiveTab}
      />
    </div>
  );
};

export type CaseWorkspaceProps = {
  apiClient?: CaseApiClient | undefined;
  webViewMode?: string | undefined;
};

export const CaseWorkspace = ({
  apiClient,
  webViewMode,
}: CaseWorkspaceProps) => {
  const controller = useInvestigation(apiClient);
  return (
    <CaseWorkspaceView controller={controller} webViewMode={webViewMode} />
  );
};
