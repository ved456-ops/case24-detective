import type { PublicCaseData } from '../../shared/types/case';
import type { PlayerProgress } from '../../shared/types/session';
import { noirSoundtrack } from '../audio/noirSoundtrack.ts';
import type { InvestigationTab } from '../state/investigationState.ts';

type InvestigationProgressBarProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  isAuthenticated: boolean;
  isSyncing: boolean;
  activeTab?: InvestigationTab | undefined;
  onSyncProgress: () => Promise<void>;
  onOpenHints?: (() => void) | undefined;
  onNavigateTab?: ((tab: InvestigationTab) => void) | undefined;
};

type GuidePrompt = {
  stepLabel: string;
  message: string;
  ctaLabel: string;
  targetTab: InvestigationTab;
};

const getNextStepGuide = (
  inspectedCount: number,
  discoveredCount: number,
  totalContradictions: number,
  isLocked: boolean
): GuidePrompt => {
  if (isLocked) {
    return {
      stepLabel: 'CASE CLOSED',
      message: 'Check your final Detective Score, full story reveal, and rank!',
      ctaLabel: 'View Score →',
      targetTab: 'accuse',
    };
  }
  if (inspectedCount < 2) {
    return {
      stepLabel: 'QUEST 1 / 4',
      message:
        'Tap the speech bubble in the Scene, then open at least 2 Clue Envelopes!',
      ctaLabel: 'Open Clues →',
      targetTab: 'evidence',
    };
  }
  if (discoveredCount === 0) {
    return {
      stepLabel: 'QUEST 2 / 4',
      message:
        'Spot a lie! Pin a suspect quote + a clue on the Corkboard to catch them.',
      ctaLabel: 'Catch a Lie →',
      targetTab: 'board',
    };
  }
  if (discoveredCount < totalContradictions) {
    return {
      stepLabel: 'QUEST 3 / 4',
      message:
        'Nice catch! Find the other lies on the Corkboard, or name the thief now.',
      ctaLabel: 'Corkboard →',
      targetTab: 'board',
    };
  }
  return {
    stepLabel: 'FINAL QUEST',
    message:
      'All 3 lies caught! Pick the thief + 2 clues to win up to 1,000 pts!',
    ctaLabel: 'Accuse Thief →',
    targetTab: 'accuse',
  };
};

export const InvestigationProgressBar = ({
  caseData,
  progress,
  isAuthenticated,
  isSyncing,
  activeTab,
  onSyncProgress,
  onOpenHints,
  onNavigateTab,
}: InvestigationProgressBarProps) => {
  const inspectedCount = progress?.evidence.inspectedCount ?? 0;
  const totalEvidence =
    progress?.evidence.totalCount ?? caseData.metadata.totalEvidenceCount;
  const discoveredCount = progress?.contradictions.discoveredCount ?? 0;
  const totalContradictions =
    progress?.contradictions.totalCount ??
    caseData.metadata.totalContradictionCount;
  const hintsUsedCount =
    progress?.hintsUsedCount ?? caseData.revealedHints.length;
  const maxHints = progress?.maxHints ?? caseData.metadata.maxHints;
  const isLocked = progress?.isLocked ?? false;

  const totalMilestones = totalEvidence + totalContradictions;
  const completedMilestones = inspectedCount + discoveredCount;

  const guide = getNextStepGuide(
    inspectedCount,
    discoveredCount,
    totalContradictions,
    isLocked
  );
  const showGuideCta = onNavigateTab && activeTab !== guide.targetTab;

  return (
    <section
      aria-label="Investigation progress"
      className="shrink-0 border-b border-[#3f2e1c] bg-[#120d08]/95 px-3 py-2 sm:px-6"
    >
      <div className="mx-auto max-w-4xl flex flex-col gap-2">
        {/* Game HUD Stat Chips + Pinned Yellow Quest Note */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Game Pips for Clues & Lies */}
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xs border border-[#4a3723] bg-[#1b140d]">
              <span className="text-noir-gold-soft font-bold">
                🗂️ {inspectedCount}/{totalEvidence}
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-flex items-center gap-0.5"
              >
                {Array.from({ length: totalEvidence }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-2 h-2.5 rounded-[1px] ${
                      idx < inspectedCount
                        ? 'bg-noir-gold shadow-[0_0_6px_rgba(210,168,90,0.8)]'
                        : 'bg-[#332619]'
                    }`}
                  />
                ))}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xs border border-[#5a2622] bg-[#1d1110]">
              <span className="text-[#f5a39b] font-bold">
                ⚡ {discoveredCount}/{totalContradictions}
              </span>
              <span
                aria-hidden="true"
                className="inline-flex items-center gap-1 text-[10px]"
              >
                {Array.from({ length: totalContradictions }).map((_, idx) => (
                  <span
                    key={idx}
                    className={
                      idx < discoveredCount
                        ? 'text-[#ef473a] drop-shadow-[0_0_6px_rgba(239,71,58,0.9)]'
                        : 'text-[#4c2c29]'
                    }
                  >
                    ◆
                  </span>
                ))}
              </span>
            </div>

            {onOpenHints && (
              <button
                type="button"
                onClick={() => {
                  noirSoundtrack.playSfx('click');
                  onOpenHints();
                }}
                className="px-2.5 py-1 rounded-xs border border-[#5e4728] bg-[#22190f] text-noir-gold-soft hover:border-noir-gold hover:text-noir-ink font-bold cursor-pointer transition-colors"
              >
                💡 Hint ({hintsUsedCount}/{maxHints})
              </button>
            )}
          </div>

          {/* Right: Sync Pill */}
          <div className="flex items-center gap-2 font-mono text-[10px]">
            {!isAuthenticated && (
              <span className="text-noir-muted">Guest Preview</span>
            )}
            {isAuthenticated && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void onSyncProgress()}
                className="px-2 py-0.5 rounded-xs border border-noir-border bg-noir-elevated uppercase text-noir-muted hover:text-noir-ink cursor-pointer disabled:opacity-50"
              >
                {isSyncing ? 'Saving...' : 'Saved ✓'}
              </button>
            )}
          </div>
        </div>

        {/* Pinned Detective Sticky-Note Objective Banner */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 rounded-xs bg-gradient-to-r from-[#f2e2a2] via-[#ead68e] to-[#dfc677] border border-[#b5994d] px-3 py-1.5 text-[#1f170b] shadow-[0_6px_16px_rgba(0,0,0,0.55)]">
          <p className="text-xs font-semibold leading-snug min-w-0 flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded-xs bg-[#1f170b] text-[#f5df99] font-mono text-[9px] font-extrabold uppercase tracking-wider shrink-0">
              {guide.stepLabel}
            </span>
            <span>{guide.message}</span>
          </p>
          {showGuideCta && (
            <button
              type="button"
              onClick={() => {
                noirSoundtrack.playSfx('paper');
                onNavigateTab(guide.targetTab);
              }}
              className="shrink-0 px-2.5 py-1 rounded-xs bg-[#8f231e] text-[#fff6ec] font-mono text-[10px] font-extrabold uppercase tracking-wider hover:bg-[#ad2b25] cursor-pointer shadow-xs"
            >
              {guide.ctaLabel}
            </button>
          )}
        </div>

        {/* Accessibility progressbar preserved for screen readers & tests */}
        <div
          role="progressbar"
          aria-label="Overall case investigation progress"
          aria-valuemin={0}
          aria-valuemax={totalMilestones}
          aria-valuenow={completedMilestones}
          className="sr-only"
        />
      </div>
    </section>
  );
};
