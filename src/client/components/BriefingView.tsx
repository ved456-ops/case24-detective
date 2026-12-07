import type { PublicCaseData } from '../../shared/types/case';
import type { PlayerProgress } from '../../shared/types/session';
import type { InvestigationTab } from '../state/investigationState.ts';
import { CrimeSceneStage } from './CrimeSceneStage.tsx';

type BriefingViewProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  isAuthenticated: boolean;
  onStartInvestigation: () => void;
  onNavigateTab: (tab: InvestigationTab) => void;
  onReplayOpening?: (() => void) | undefined;
  onInspectEvidence?: ((evidenceId: string) => void) | undefined;
  onChallengeStatement?: ((statementId: string) => void) | undefined;
};

export const BriefingView = ({
  caseData,
  progress,
  isAuthenticated,
  onStartInvestigation,
  onNavigateTab,
  onReplayOpening,
  onInspectEvidence,
  onChallengeStatement,
}: BriefingViewProps) => {
  const { metadata, incidentSummary, floorplan, transitBenchmarks, suspects } =
    caseData;
  const inspectedCount = progress?.evidence.inspectedCount ?? 0;
  const discoveredCount = progress?.contradictions.discoveredCount ?? 0;
  const hintsUsedCount = progress?.hintsUsedCount ?? 0;
  const isLocked = progress?.isLocked ?? false;
  const hasStarted =
    inspectedCount > 0 || discoveredCount > 0 || hintsUsedCount > 0;

  return (
    <div className="space-y-5 min-w-0 noir-dossier-reveal">
      <CrimeSceneStage
        caseData={caseData}
        onInspectEvidence={onInspectEvidence}
        onChallengeStatement={onChallengeStatement}
        onStartInvestigation={onStartInvestigation}
      />

      <section
        aria-labelledby="briefing-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-noir-border pb-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-noir-gold">
              CASE {metadata.caseNumber} &middot; PRIORITY-1 CONTAINMENT BREACH
            </p>
            <h2
              id="briefing-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-noir-ink mt-1 leading-tight break-words"
            >
              {metadata.title}
            </h2>
            <p className="font-mono text-xs text-noir-muted mt-1 break-words">
              {metadata.date} &middot; {metadata.incidentTime}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="noir-stamp font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs">
              {isLocked ? 'CASE CLOSED' : 'ACTIVE INVESTIGATION'}
            </span>
            {onReplayOpening && (
              <button
                type="button"
                onClick={onReplayOpening}
                className="min-h-[44px] px-3 py-1.5 rounded-xs border border-noir-border bg-noir-elevated font-mono text-[10px] uppercase tracking-wider text-noir-muted hover:text-noir-gold-soft hover:border-noir-gold/50 cursor-pointer transition-colors"
              >
                Replay Opening
              </button>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xs bg-noir-elevated border border-noir-border p-3 min-w-0">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-noir-gold">
              Incident Location
            </dt>
            <dd className="mt-1 text-noir-ink leading-relaxed break-words">
              {metadata.location}
            </dd>
          </div>
          <div className="rounded-xs bg-noir-elevated border border-noir-border p-3 min-w-0">
            <dt className="font-mono text-[10px] uppercase tracking-wider text-noir-gold">
              Missing Asset
            </dt>
            <dd className="mt-1 text-noir-ink leading-relaxed break-words">
              {metadata.missingAsset}
            </dd>
          </div>
        </dl>

        <article
          aria-label="Official incident report"
          className="noir-parchment rounded-xs p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-parchment-edge pb-2">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-noir-parchment-muted">
              Incident Briefing &middot; Wing B Containment Report
            </h3>
            <span className="font-mono text-[10px] uppercase text-noir-parchment-muted">
              {metadata.incidentTime}
            </span>
          </div>
          {incidentSummary.map((paragraph, index) => (
            <p
              key={index}
              className="text-sm sm:text-[15px] leading-relaxed text-noir-parchment-ink"
            >
              {paragraph}
            </p>
          ))}
        </article>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
          <div className="rounded-xs bg-noir-elevated border border-noir-border p-2.5 sm:p-3">
            <p className="font-mono text-lg sm:text-xl font-semibold text-noir-gold-soft">
              {suspects.length}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-noir-muted mt-0.5">
              Suspects
            </p>
          </div>
          <div className="rounded-xs bg-noir-elevated border border-noir-border p-2.5 sm:p-3">
            <p className="font-mono text-lg sm:text-xl font-semibold text-noir-gold-soft">
              {metadata.totalEvidenceCount}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-noir-muted mt-0.5">
              Exhibits
            </p>
          </div>
          <div className="rounded-xs bg-noir-elevated border border-noir-border p-2.5 sm:p-3">
            <p className="font-mono text-lg sm:text-xl font-semibold text-[#f3a1a1]">
              {metadata.totalContradictionCount}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-noir-muted mt-0.5">
              Contradictions
            </p>
          </div>
        </div>

        {!isAuthenticated && (
          <div
            role="note"
            className="rounded-xs border border-noir-crimson/45 bg-[#1c1317] p-3.5 space-y-1.5"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
              Guest Preview Mode Active
            </p>
            <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
              You can read this case briefing, browse the evidence catalog
              summaries, and inspect suspect alibis. Sign in to Reddit to unseal
              full forensic reports, link contradictions on the board, and save
              your progress.
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          {isLocked ? (
            <button
              type="button"
              onClick={() => onNavigateTab('accuse')}
              className="c24-game-btn-gold min-h-[46px] px-5 py-2.5 text-xs sm:text-sm"
            >
              View Case Report &amp; Score
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartInvestigation}
              className="c24-game-btn-gold min-h-[46px] px-5 py-2.5 text-xs sm:text-sm"
            >
              {hasStarted ? '🗂️ Continue Investigation' : '🗂️ OPEN CASE FILE'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('suspects')}
            className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-border bg-noir-elevated text-noir-ink font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors hover:border-noir-gold/50 hover:text-noir-gold-soft"
          >
            Review Suspects ({suspects.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab(isLocked ? 'leaderboard' : 'board')}
            className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-crimson/45 bg-noir-elevated text-[#f3a1a1] font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors hover:border-noir-crimson"
          >
            {isLocked ? 'View Leaderboard' : 'Open Red-String Board'}
          </button>
        </div>
      </section>

      <details className="noir-dossier-card rounded-sm group">
        <summary
          id="objectives-heading"
          className="cursor-pointer list-none px-4 py-3.5 sm:px-5 flex items-center justify-between gap-2 font-mono text-xs uppercase tracking-[0.16em] text-noir-gold hover:text-noir-gold-soft"
        >
          <span>How to Play · 4 Simple Steps</span>
          <span className="text-[10px] text-noir-muted group-open:hidden">
            Show ▾
          </span>
          <span className="text-[10px] text-noir-muted hidden group-open:inline">
            Hide ▴
          </span>
        </summary>
        <div className="px-4 pb-4 sm:px-5 sm:pb-5 border-t border-noir-border pt-3">
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-noir-ink/90">
            <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
              <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
                1. Inspect Clues (E1–E6)
              </p>
              <p className="text-noir-muted leading-relaxed">
                Tap glowing hotspots in the scene or open the Clues tab to
                reveal forensic facts.
              </p>
            </li>
            <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
              <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
                2. Read What They Say
              </p>
              <p className="text-noir-muted leading-relaxed">
                Tap through the suspect dialogue above or compare alibis in the
                Suspects tab.
              </p>
            </li>
            <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
              <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
                3. Catch the Lies
              </p>
              <p className="text-noir-muted leading-relaxed">
                On the Match Lies board, pair a suspect’s quote with a clue that
                proves they lied.
              </p>
            </li>
            <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
              <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
                4. Accuse the Culprit
              </p>
              <p className="text-noir-muted leading-relaxed">
                Pick who stole Aegis-7 and attach your 2 strongest clues to get
                your Detective Score.
              </p>
            </li>
          </ol>
        </div>
      </details>

      <details className="noir-dossier-card rounded-sm group">
        <summary
          id="floorplan-heading"
          className="cursor-pointer list-none px-4 py-3.5 sm:px-5 flex items-center justify-between gap-2 font-mono text-xs uppercase tracking-[0.16em] text-noir-gold hover:text-noir-gold-soft"
        >
          <span>Building Map &amp; Walking Times (Optional Reference)</span>
          <span className="text-[10px] text-noir-muted group-open:hidden">
            Show ▾
          </span>
          <span className="text-[10px] text-noir-muted hidden group-open:inline">
            Hide ▴
          </span>
        </summary>
        <div className="px-4 pb-4 sm:px-5 sm:pb-5 border-t border-noir-border pt-3 space-y-3">
          <div className="space-y-2.5">
            {floorplan.map((level) => (
              <div
                key={level.floor}
                className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="noir-gold-badge font-mono text-[10px] uppercase px-2 py-0.5 rounded-xs">
                    {level.floor}
                  </span>
                  <p className="font-medium text-xs sm:text-sm text-noir-ink">
                    {level.label}
                  </p>
                </div>
                <p className="text-xs text-noir-muted leading-relaxed">
                  {level.description}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t border-noir-border pt-3 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-noir-gold">
              Minimum Building Transit Benchmarks
            </p>
            <ul className="space-y-1.5 text-xs">
              {transitBenchmarks.map((item) => (
                <li
                  key={item.route}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 rounded-xs bg-noir-elevated/70 border border-noir-border/80 px-3 py-2"
                >
                  <span className="text-noir-ink/90">{item.route}</span>
                  <span className="font-mono text-noir-gold-soft shrink-0">
                    {item.minimumTime}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </div>
  );
};
