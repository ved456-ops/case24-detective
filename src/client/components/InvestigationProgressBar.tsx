import type { PublicCaseData } from '../../shared/types/case';
import type { PlayerProgress } from '../../shared/types/session';

type InvestigationProgressBarProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  isAuthenticated: boolean;
  isSyncing: boolean;
  onSyncProgress: () => Promise<void>;
};

export const InvestigationProgressBar = ({
  caseData,
  progress,
  isAuthenticated,
  isSyncing,
  onSyncProgress,
}: InvestigationProgressBarProps) => {
  const inspectedCount = progress?.evidence.inspectedCount ?? 0;
  const totalEvidence =
    progress?.evidence.totalCount ?? caseData.metadata.totalEvidenceCount;
  const discoveredCount = progress?.contradictions.discoveredCount ?? 0;
  const totalContradictions =
    progress?.contradictions.totalCount ??
    caseData.metadata.totalContradictionCount;

  const totalMilestones = totalEvidence + totalContradictions;
  const completedMilestones = inspectedCount + discoveredCount;
  const progressPercent =
    totalMilestones > 0
      ? Math.min(100, Math.round((completedMilestones / totalMilestones) * 100))
      : 0;

  return (
    <section
      aria-label="Investigation progress"
      className="shrink-0 border-b border-noir-border bg-noir-surface/95 px-3 py-2 sm:px-6"
    >
      <div className="mx-auto max-w-4xl flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <span className="text-noir-gold-soft">
              Exhibits:{' '}
              <strong className="text-noir-ink">
                {inspectedCount}/{totalEvidence}
              </strong>
            </span>
            <span className="text-[#f3a1a1]">
              Contradictions:{' '}
              <strong className="text-noir-ink">
                {discoveredCount}/{totalContradictions}
              </strong>
            </span>
            <span className="text-noir-muted hidden sm:inline">
              Timeline:{' '}
              <strong className="text-noir-ink">
                {caseData.timeline.length}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-noir-muted">
              {isAuthenticated ? `${progressPercent}%` : 'Guest Preview'}
            </span>
            {isAuthenticated && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void onSyncProgress()}
                className="min-h-[44px] min-w-[44px] px-3 py-1 rounded-xs border border-noir-border bg-noir-elevated text-[10px] uppercase text-noir-muted hover:text-noir-ink hover:border-noir-gold/50 cursor-pointer disabled:opacity-50"
              >
                {isSyncing ? 'Syncing...' : 'Sync'}
              </button>
            )}
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Overall case investigation progress"
          aria-valuemin={0}
          aria-valuemax={totalMilestones}
          aria-valuenow={completedMilestones}
          className="h-1.5 w-full rounded-full bg-noir-elevated overflow-hidden"
        >
          <div
            className="h-full bg-gradient-to-r from-noir-gold to-noir-crimson transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
};
