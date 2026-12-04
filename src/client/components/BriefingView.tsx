import type { PublicCaseData } from '../../shared/types/case';
import type { PlayerProgress } from '../../shared/types/session';
import type { InvestigationTab } from '../state/investigationState.ts';

type BriefingViewProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  isAuthenticated: boolean;
  onStartInvestigation: () => void;
  onNavigateTab: (tab: InvestigationTab) => void;
};

export const BriefingView = ({
  caseData,
  progress,
  isAuthenticated,
  onStartInvestigation,
  onNavigateTab,
}: BriefingViewProps) => {
  const { metadata, incidentSummary, floorplan, transitBenchmarks, suspects } =
    caseData;
  const inspectedCount = progress?.evidence.inspectedCount ?? 0;
  const discoveredCount = progress?.contradictions.discoveredCount ?? 0;
  const hasStarted = inspectedCount > 0 || discoveredCount > 0;

  return (
    <div className="space-y-5 min-w-0">
      <section
        aria-labelledby="briefing-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-noir-border pb-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-noir-gold">
              CASE {metadata.caseNumber} · PRIORITY-1 CONTAINMENT BREACH
            </p>
            <h2
              id="briefing-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-noir-ink mt-1 leading-tight break-words"
            >
              {metadata.title}
            </h2>
            <p className="font-mono text-xs text-noir-muted mt-1 break-words">
              {metadata.date} · {metadata.incidentTime}
            </p>
          </div>
          <span className="noir-stamp font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs shrink-0">
            ACTIVE INVESTIGATION
          </span>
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
              Incident Briefing · Wing B Containment Report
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
          <button
            type="button"
            onClick={onStartInvestigation}
            className="min-h-[44px] px-5 py-2.5 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-sm uppercase tracking-wider cursor-pointer transition-colors hover:bg-noir-gold-soft active:opacity-90"
          >
            {hasStarted ? 'Continue Investigation' : 'Start Investigation'}
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('suspects')}
            className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-border bg-noir-elevated text-noir-ink font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors hover:border-noir-gold/50 hover:text-noir-gold-soft"
          >
            Review Suspects ({suspects.length})
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('board')}
            className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-crimson/45 bg-noir-elevated text-[#f3a1a1] font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors hover:border-noir-crimson"
          >
            Open Red-String Board
          </button>
        </div>
      </section>

      <section
        aria-labelledby="objectives-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-5 space-y-3"
      >
        <h3
          id="objectives-heading"
          className="font-mono text-xs uppercase tracking-[0.18em] text-noir-gold border-b border-noir-border pb-2"
        >
          Detective Objective &amp; Procedure
        </h3>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-noir-ink/90">
          <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
            <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
              1. Inspect Exhibits (E1–E6)
            </p>
            <p className="text-noir-muted leading-relaxed">
              Unseal forensic logs, telemetry dumps, and physical sweeps in the
              Evidence Locker to unlock findings and timeline records.
            </p>
          </li>
          <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
            <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
              2. Examine Suspect Testimony
            </p>
            <p className="text-noir-muted leading-relaxed">
              Compare the stated alibis and nine numbered statements across Dr.
              Arthur Miller, Sarah Vance, and James Mercer.
            </p>
          </li>
          <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
            <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
              3. Expose Contradictions
            </p>
            <p className="text-noir-muted leading-relaxed">
              Pair a suspect statement with an inspected exhibit on the
              Investigation Board to verify lies and unlock confrontation logs.
            </p>
          </li>
          <li className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1">
            <p className="font-mono text-[11px] uppercase text-noir-gold-soft">
              4. Reconstruct the 9:17 PM Sequence
            </p>
            <p className="text-noir-muted leading-relaxed">
              Cross-check unlocked timeline entries against Wing B’s floorplan
              and transit times to separate innocent alibis from deception.
            </p>
          </li>
        </ol>
      </section>

      <section
        aria-labelledby="floorplan-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-5 space-y-3"
      >
        <h3
          id="floorplan-heading"
          className="font-mono text-xs uppercase tracking-[0.18em] text-noir-gold border-b border-noir-border pb-2"
        >
          Public Reference · Wing B Floorplan &amp; Transit Times
        </h3>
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
      </section>
    </div>
  );
};
