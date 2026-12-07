import { useState } from 'react';
import type { PublicCaseData, PublicEvidenceItem } from '../../shared/types/case';
import type {
  FinalVerdictResult,
  PlayerProgress,
  SupportingEvidenceTier,
} from '../../shared/types/session';
import type { AccusationErrorState } from '../state/investigationState.ts';
import type { NativeShareHandler } from '../utils/shareResult.ts';
import { getSuspectPortraitByIndex } from '../utils/suspectPortraits.ts';
import { ShareResultPanel } from './ShareResultPanel.tsx';

type AccusationViewProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  finalVerdict: FinalVerdictResult | null;
  isAuthenticated: boolean;
  selectedSuspectId: string | null;
  selectedEvidenceIds: readonly string[];
  submitting: boolean;
  error: AccusationErrorState | null;
  playerRank?: number | null | undefined;
  totalRankedPlayers?: number | undefined;
  onSelectSuspect: (suspectId: string | null) => void;
  onToggleEvidence: (evidenceId: string) => void;
  onSubmitAccusation: () => Promise<void>;
  onOpenEvidenceInLocker: (evidenceId: string) => void;
  onClearError: () => void;
  onNativeShare?: NativeShareHandler | undefined;
  onViewLeaderboard?: (() => void) | undefined;
};

type ReportSectionFilter = 'all' | 'score' | 'reveal';

const TIER_LABELS: Record<SupportingEvidenceTier, string> = {
  FULL_PROOF: 'Full Proof (250 / 250)',
  CIRCUMSTANTIAL_PARTIAL: 'Partial Circumstantial Proof (125 / 250)',
  PHYSICAL_PARTIAL: 'Partial Physical Proof (125 / 250)',
  WEAK_CIRCUMSTANTIAL: 'Weak Circumstantial Pair (75 / 250)',
  NONE: 'Context-Only Pair (0 / 250)',
  INVALID_CULPRIT: 'Incorrect Suspect (0 / 250)',
};

export const AccusationView = ({
  caseData,
  progress,
  finalVerdict,
  isAuthenticated,
  selectedSuspectId,
  selectedEvidenceIds,
  submitting,
  error,
  playerRank,
  totalRankedPlayers,
  onSelectSuspect,
  onToggleEvidence,
  onSubmitAccusation,
  onOpenEvidenceInLocker,
  onClearError,
  onNativeShare,
  onViewLeaderboard,
}: AccusationViewProps) => {
  const [confirming, setConfirming] = useState(false);
  const [reportSection, setReportSection] =
    useState<ReportSectionFilter>('all');

  if (finalVerdict) {
    const { score, reveal } = finalVerdict;
    const { components } = score;
    const resolvedRank =
      playerRank !== undefined ? playerRank : (finalVerdict.rank ?? null);
    const resolvedTotalRanked =
      totalRankedPlayers !== undefined
        ? totalRankedPlayers
        : finalVerdict.totalRankedPlayers;
    const scorePercent = Math.min(
      100,
      Math.max(0, Math.round((score.totalScore / score.maxPossibleScore) * 100))
    );
    const showScore = reportSection === 'all' || reportSection === 'score';
    const showReveal = reportSection === 'all' || reportSection === 'reveal';

    return (
      <div className="space-y-5 min-w-0">
        <section
          aria-labelledby="verdict-heading"
          className={`noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4 border ${
            finalVerdict.isCorrect
              ? 'border-noir-gold/70'
              : 'border-noir-crimson/70'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-noir-border pb-4">
            <div className="space-y-1 min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-noir-gold">
                Official Verdict &middot; {caseData.metadata.title}
              </p>
              <h2
                id="verdict-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-noir-ink"
              >
                {finalVerdict.isCorrect ? 'CASE SOLVED' : 'CASE UNSOLVED'}
              </h2>
              <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
                {finalVerdict.isCorrect ? (
                  <>
                    You correctly identified{' '}
                    <strong className="text-noir-gold-soft">
                      {reveal.culpritName}
                    </strong>{' '}
                    with supporting exhibits{' '}
                    <span className="font-mono text-noir-gold-soft">
                      {finalVerdict.selectedEvidenceCodes[0]} +{' '}
                      {finalVerdict.selectedEvidenceCodes[1]}
                    </span>
                    .
                  </>
                ) : (
                  <>
                    You accused{' '}
                    <strong className="text-[#f3a1a1]">
                      {finalVerdict.accusedSuspectName}
                    </strong>{' '}
                    ({finalVerdict.selectedEvidenceCodes[0]} +{' '}
                    {finalVerdict.selectedEvidenceCodes[1]}). The actual culprit
                    was{' '}
                    <strong className="text-noir-gold-soft">
                      {reveal.culpritName}
                    </strong>
                    .
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div
                aria-label={`Detective Grade ${score.grade}`}
                className={`c24-stamp-slam w-14 h-14 sm:w-16 sm:h-16 rounded-xs border-2 flex flex-col items-center justify-center ${
                  finalVerdict.isCorrect
                    ? 'border-noir-gold bg-noir-elevated text-noir-gold-soft'
                    : 'border-noir-crimson bg-[#211319] text-[#f3a1a1]'
                }`}
              >
                <span className="font-mono text-[9px] uppercase tracking-widest opacity-80">
                  GRADE
                </span>
                <span className="font-display text-2xl sm:text-3xl font-bold leading-none">
                  {score.grade}
                </span>
              </div>
              <div className="text-right font-mono">
                <p className="text-xl sm:text-2xl font-bold text-noir-ink leading-none">
                  {score.totalScore}
                </p>
                <p className="text-[10px] uppercase text-noir-muted mt-1">
                  / {score.maxPossibleScore} PTS
                </p>
                {typeof resolvedRank === 'number' && resolvedRank >= 1 && (
                  <p className="text-[10px] uppercase text-noir-gold-soft mt-1">
                    Rank #{resolvedRank}
                    {typeof resolvedTotalRanked === 'number' &&
                    resolvedTotalRanked >= resolvedRank
                      ? ` / ${resolvedTotalRanked}`
                      : ''}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div
              role="progressbar"
              aria-label="Detective final score"
              aria-valuemin={0}
              aria-valuemax={score.maxPossibleScore}
              aria-valuenow={score.totalScore}
              className="h-2.5 w-full rounded-full bg-noir-elevated overflow-hidden"
            >
              <div
                className={`h-full transition-all duration-300 ${
                  finalVerdict.isCorrect
                    ? 'bg-gradient-to-r from-noir-gold to-noir-gold-soft'
                    : 'bg-noir-crimson'
                }`}
                style={{ width: `${scorePercent}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-noir-muted">
              <span>S: 900–1,000</span>
              <span>A: 750–899</span>
              <span>B: 600–749</span>
              <span>C: 0–599</span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Case report view filter"
            className="flex flex-wrap gap-2 pt-1"
          >
            {(
              [
                { id: 'all', label: 'Score & Case Reveal' },
                { id: 'score', label: 'Detective Score Breakdown' },
                { id: 'reveal', label: 'Full Case Reveal' },
              ] as const
            ).map((option) => {
              const active = reportSection === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setReportSection(option.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xs font-mono text-xs uppercase tracking-wider border cursor-pointer transition-colors ${
                    active
                      ? 'border-noir-gold bg-noir-elevated text-noir-gold-soft'
                      : 'border-noir-border bg-noir-bg/50 text-noir-muted hover:text-noir-ink'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        <ShareResultPanel
          caseTitle={caseData.metadata.title}
          finalVerdict={finalVerdict}
          rank={resolvedRank}
          totalPlayers={resolvedTotalRanked}
          onNativeShare={onNativeShare}
          onViewLeaderboard={onViewLeaderboard}
        />

        {showScore && (
          <section
            aria-labelledby="score-breakdown-heading"
            className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-border pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
                  Server-Authoritative Scoring Ledger
                </p>
                <h3
                  id="score-breakdown-heading"
                  className="font-display text-xl font-bold text-noir-ink mt-0.5"
                >
                  Detective Score Breakdown ({score.totalScore} / 1,000)
                </h3>
              </div>
              <span className="noir-gold-badge font-mono text-xs uppercase px-2.5 py-1 rounded-xs">
                Grade {score.grade}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <article className="rounded-xs bg-noir-elevated border border-noir-border p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="uppercase text-noir-gold">
                    A. Culprit Identification
                  </span>
                  <strong className="text-noir-ink">
                    {components.culpritIdentification.points} /{' '}
                    {components.culpritIdentification.maxPoints}
                  </strong>
                </div>
                <p className="text-xs text-noir-muted leading-relaxed">
                  {components.culpritIdentification.correct
                    ? `Correctly accused ${reveal.culpritName}.`
                    : `Accused ${finalVerdict.accusedSuspectName} (innocent). Incorrect culprit accusations award 0 culprit & 0 evidence points and cap total score at 250 (Grade C).`}
                </p>
              </article>

              <article className="rounded-xs bg-noir-elevated border border-noir-border p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="uppercase text-noir-gold">
                    B. Supporting Evidence (
                    {finalVerdict.selectedEvidenceCodes[0]} +{' '}
                    {finalVerdict.selectedEvidenceCodes[1]})
                  </span>
                  <strong className="text-noir-ink">
                    {components.supportingEvidence.points} /{' '}
                    {components.supportingEvidence.maxPoints}
                  </strong>
                </div>
                <p className="font-mono text-[11px] text-noir-gold-soft">
                  {TIER_LABELS[components.supportingEvidence.tier]}
                </p>
                <p className="text-xs text-noir-muted leading-relaxed">
                  {components.supportingEvidence.reasoning}
                </p>
              </article>

              <article className="rounded-xs bg-noir-elevated border border-noir-border p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="uppercase text-noir-gold">
                    C. Contradictions Exposed
                  </span>
                  <strong className="text-noir-ink">
                    {components.contradictionsExposed.points} /{' '}
                    {components.contradictionsExposed.maxPoints}
                  </strong>
                </div>
                <p className="text-xs text-noir-muted leading-relaxed">
                  Verified {components.contradictionsExposed.discoveredCount} of{' '}
                  {components.contradictionsExposed.totalCount} canonical
                  contradictions on the Investigation Board (50 pts each).
                </p>
              </article>

              <article className="rounded-xs bg-noir-elevated border border-noir-border p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="uppercase text-noir-gold">
                    D. Thoroughness &amp; Precision
                  </span>
                  <strong className="text-noir-ink">
                    {components.thoroughnessAndPrecision.points} /{' '}
                    {components.thoroughnessAndPrecision.maxPoints}
                  </strong>
                </div>
                <ul className="text-xs text-noir-muted space-y-1 font-mono">
                  <li>
                    Evidence Coverage:{' '}
                    <span className="text-noir-ink">
                      {
                        components.thoroughnessAndPrecision
                          .evidenceCoveragePoints
                      }{' '}
                      /{' '}
                      {
                        components.thoroughnessAndPrecision
                          .evidenceCoverageMaxPoints
                      }
                    </span>{' '}
                    ({components.thoroughnessAndPrecision.inspectedCount}/
                    {components.thoroughnessAndPrecision.totalEvidenceCount}{' '}
                    exhibits)
                  </li>
                  <li>
                    Precision:{' '}
                    <span className="text-noir-ink">
                      {components.thoroughnessAndPrecision.precisionPoints} /{' '}
                      {components.thoroughnessAndPrecision.precisionMaxPoints}
                    </span>{' '}
                    (Hints: -{components.thoroughnessAndPrecision.hintPenalty},
                    Wrong Links: -
                    {components.thoroughnessAndPrecision.wrongLinkPenalty})
                  </li>
                </ul>
              </article>
            </div>
          </section>
        )}

        {showReveal && (
          <div className="space-y-5">
            <section
              aria-labelledby="culprit-motive-heading"
              className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-border pb-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#f3a1a1]">
                    Complete Case Reveal &middot; Verified Server Record
                  </p>
                  <h3
                    id="culprit-motive-heading"
                    className="font-display text-xl sm:text-2xl font-bold text-noir-ink mt-0.5"
                  >
                    Culprit: {reveal.culpritName}
                  </h3>
                </div>
                <span className="c24-stamp-slam noir-stamp font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs">
                  VERIFIED TRUTH
                </span>
              </div>

              <div className="noir-parchment rounded-xs p-4 sm:p-5 space-y-3">
                <div className="space-y-1">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-noir-parchment-muted">
                    Primary Motive
                  </p>
                  <p className="text-sm leading-relaxed text-noir-parchment-ink">
                    {reveal.primaryMotive}
                  </p>
                </div>
                <div className="border-t border-noir-parchment-edge pt-2.5 space-y-1">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-noir-parchment-muted">
                    Secondary Resentment
                  </p>
                  <p className="text-sm leading-relaxed text-noir-parchment-ink">
                    {reveal.secondaryResentment}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-noir-gold">
                  How the Crime Was Committed
                </h4>
                <ol className="space-y-2.5">
                  {reveal.crimeReconstruction.map((step, index) => (
                    <li
                      key={index}
                      className="rounded-xs bg-noir-elevated border border-noir-border p-3.5 text-xs sm:text-sm text-noir-ink/90 leading-relaxed flex gap-3"
                    >
                      <span className="font-mono text-xs font-semibold text-noir-gold-soft shrink-0">
                        0{index + 1}.
                      </span>
                      <span className="break-words">{step}</span>
                    </li>
                  ))}
                </ol>
                <p className="rounded-xs border border-noir-gold/40 bg-noir-elevated/70 p-3.5 text-xs sm:text-sm text-noir-gold-soft leading-relaxed italic">
                  {reveal.epilogue}
                </p>
              </div>
            </section>

            <section
              aria-labelledby="lies-exposed-heading"
              className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
            >
              <div className="border-b border-noir-border pb-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#f3a1a1]">
                  Forensic Refutation
                </p>
                <h3
                  id="lies-exposed-heading"
                  className="font-display text-lg sm:text-xl font-bold text-noir-ink mt-0.5"
                >
                  How the Evidence Exposes the Culprit&rsquo;s Lies
                </h3>
              </div>

              <div className="space-y-3.5">
                {reveal.contradictionExposures.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-sm border border-noir-crimson/45 bg-noir-elevated/60 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="noir-gold-badge px-2 py-0.5 rounded-xs">
                          {item.statementId}
                        </span>
                        <span className="text-noir-muted">&harr;</span>
                        <span className="noir-gold-badge px-2 py-0.5 rounded-xs">
                          {item.evidenceCode}: {item.evidenceTitle}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] uppercase px-2 py-0.5 rounded-xs border ${
                          item.discoveredByPlayer
                            ? 'border-noir-gold/50 text-noir-gold-soft'
                            : 'border-noir-border text-noir-muted'
                        }`}
                      >
                        {item.discoveredByPlayer
                          ? 'Exposed by You'
                          : 'Missed in Investigation'}
                      </span>
                    </div>

                    <p className="text-xs text-noir-muted italic leading-relaxed">
                      {item.suspectName}: &ldquo;{item.statementText}&rdquo;
                    </p>

                    <div className="noir-parchment rounded-xs p-3 text-xs sm:text-sm leading-relaxed text-noir-parchment-ink">
                      {item.deductionSummary}
                    </div>

                    <p className="text-xs italic text-noir-ink/90 border-l-2 border-noir-crimson pl-3 leading-relaxed">
                      {item.confrontationResponse}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <section
              aria-labelledby="innocent-clearances-heading"
              className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
            >
              <div className="border-b border-noir-border pb-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
                  Affirmative Exonerations
                </p>
                <h3
                  id="innocent-clearances-heading"
                  className="font-display text-lg sm:text-xl font-bold text-noir-ink mt-0.5"
                >
                  Why the Other Two Suspects Are Innocent
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {reveal.innocenceClearances.map((clearance) => (
                  <article
                    key={clearance.suspectId}
                    className="rounded-xs bg-noir-elevated border border-noir-border p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-base font-semibold text-noir-ink">
                        {clearance.suspectName}
                      </h4>
                      <span className="noir-gold-badge font-mono text-[10px] uppercase px-2 py-0.5 rounded-xs">
                        CLEARED
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
                      {clearance.summary}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {clearance.clearingEvidenceCodes.map((code) => (
                        <span
                          key={code}
                          className="font-mono text-[10px] px-2 py-0.5 rounded-xs border border-noir-border bg-noir-surface text-noir-gold-soft"
                        >
                          {code}
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section
              aria-labelledby="complete-timeline-heading"
              className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
            >
              <div className="border-b border-noir-border pb-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
                  Verified Movement &amp; Telemetry Record
                </p>
                <h3
                  id="complete-timeline-heading"
                  className="font-display text-lg sm:text-xl font-bold text-noir-ink mt-0.5"
                >
                  Complete Verified Crime Timeline (
                  {reveal.completeTimeline.length} Events)
                </h3>
              </div>

              <ol className="space-y-2 border-l border-noir-border pl-3.5 sm:pl-4">
                {reveal.completeTimeline.map((event) => (
                  <li
                    key={event.id}
                    className="relative rounded-xs bg-noir-elevated/80 border border-noir-border p-3 space-y-1"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[21px] sm:-left-[23px] top-4 w-2.5 h-2.5 rounded-full border ${
                        event.sourceEvidenceCode
                          ? 'bg-noir-gold border-noir-bg'
                          : 'bg-noir-crimson border-noir-bg'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-noir-gold-soft font-semibold">
                          {event.timestamp}
                        </span>
                        <span className="text-noir-ink">{event.actor}</span>
                      </div>
                      <span className="border border-noir-border text-noir-muted text-[10px] uppercase px-1.5 py-0.5 rounded-xs">
                        {event.sourceEvidenceCode
                          ? `Source: ${event.sourceEvidenceCode}`
                          : 'Baseline'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed break-words">
                      {event.summary}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </div>
    );
  }

  const inspectedEvidence = caseData.evidence.filter((item) => item.inspected);
  const evidenceById = new Map<string, PublicEvidenceItem>(
    caseData.evidence.map((item) => [item.id, item])
  );
  const selectedSuspect =
    caseData.suspects.find((s) => s.id === selectedSuspectId) ?? null;
  const selectedEvidenceItems = selectedEvidenceIds
    .map((id) => evidenceById.get(id))
    .filter((item): item is PublicEvidenceItem => item !== undefined);

  const allSelectedAreInspected =
    selectedEvidenceItems.length === 2 &&
    selectedEvidenceItems.every((item) => item.inspected);

  const canProceedToConfirm =
    isAuthenticated &&
    !(progress?.isLocked ?? false) &&
    selectedSuspect !== null &&
    allSelectedAreInspected;

  if (confirming && selectedSuspect && selectedEvidenceItems.length === 2) {
    return (
      <div className="space-y-5 min-w-0">
        <section
          aria-labelledby="warrant-confirm-heading"
          className="noir-dossier-card rounded-sm p-4 sm:p-6 border-noir-crimson/65 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-noir-border pb-3.5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#f3a1a1]">
                Final Confirmation &middot; Irreversible Verdict Warrant
              </p>
              <h2
                id="warrant-confirm-heading"
                className="font-display text-2xl font-bold text-noir-ink mt-0.5"
              >
                Review Your Final Accusation
              </h2>
            </div>
            <span className="noir-stamp font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs">
              ONE ATTEMPT ONLY
            </span>
          </div>

          <div className="noir-parchment rounded-xs p-4 sm:p-5 space-y-4">
            <div className="space-y-1 border-b border-noir-parchment-edge pb-3">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-noir-parchment-muted">
                Accused Suspect
              </p>
              <p className="font-display text-xl font-bold text-noir-parchment-ink">
                {selectedSuspect.name}
              </p>
              <p className="font-mono text-xs text-noir-parchment-muted">
                {selectedSuspect.role}
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-noir-parchment-muted">
                Supporting Forensic Evidence (2 Exhibits)
              </p>
              <ul className="space-y-2">
                {selectedEvidenceItems.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xs border border-noir-parchment-edge bg-white/35 p-2.5 text-xs sm:text-sm text-noir-parchment-ink"
                  >
                    <strong className="font-mono">{item.code}</strong> &mdash;{' '}
                    {item.title}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xs border border-noir-crimson/55 bg-[#1c1317] p-3.5 space-y-1">
            <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
              Permanent Lock Warning
            </p>
            <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
              Submitting this warrant permanently locks your accusation, computes
              your authoritative 1,000-point Detective Score on the server, and
              unlocks the complete Case Reveal. You cannot revise your verdict
              afterward.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xs border border-noir-crimson bg-[#241218] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
                  Accusation Rejected
                  {error.code ? ` · ${error.code}` : ''}
                </p>
                <button
                  type="button"
                  onClick={onClearError}
                  className="min-h-[44px] px-2.5 font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <p className="text-sm text-noir-ink/90 leading-relaxed">
                {error.message}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void onSubmitAccusation()}
              className="c24-game-btn-crimson min-h-[48px] px-6 py-3 text-xs sm:text-sm"
            >
              {submitting
                ? 'Submitting Final Accusation...'
                : '⚖️ Confirm & Submit Final Accusation'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                onClearError();
                setConfirming(false);
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-ink hover:border-noir-gold/50 cursor-pointer disabled:opacity-50"
            >
              &larr; Go Back &amp; Edit
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5 min-w-0">
      <section
        aria-labelledby="accusation-builder-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-noir-border pb-3.5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#f3a1a1]">
              Final Accusation &middot; Case Resolution
            </p>
            <h2
              id="accusation-builder-heading"
              className="font-display text-xl sm:text-2xl font-bold text-noir-ink mt-0.5"
            >
              Name the Culprit &amp; Present Supporting Proof
            </h2>
          </div>
          <span className="noir-gold-badge font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs">
            Max 1,000 Pts
          </span>
        </div>

        <p className="text-xs sm:text-sm text-noir-muted leading-relaxed">
          Pick <strong className="text-noir-ink">1 thief</strong> and{' '}
          <strong className="text-noir-ink">2 opened clues</strong> that prove
          they did it. You can double-check your choice before locking it in.
        </p>

        {!isAuthenticated && (
          <div
            role="note"
            className="rounded-xs border border-noir-crimson/45 bg-[#1c1317] p-3.5 space-y-1"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
              Guest Preview Mode &middot; Sign In Required
            </p>
            <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
              Sign in to Reddit to inspect forensic reports, submit your final
              accusation, and receive your server-verified Detective Score and
              Case Reveal.
            </p>
          </div>
        )}

        {isAuthenticated && inspectedEvidence.length < 2 && (
          <div
            role="status"
            className="rounded-xs border border-noir-gold/45 bg-noir-elevated p-3.5 space-y-1"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
              Investigation Incomplete ({inspectedEvidence.length} / 2 Minimum
              Exhibits Inspected)
            </p>
            <p className="text-xs sm:text-sm text-noir-muted leading-relaxed">
              You must inspect at least two forensic exhibits in the Evidence
              Locker before submitting your final accusation.
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xs border border-noir-crimson bg-[#241218] p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
                Accusation Error{error.code ? ` · ${error.code}` : ''}
              </p>
              <button
                type="button"
                onClick={onClearError}
                className="min-h-[44px] px-2.5 font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            <p className="text-sm text-noir-ink/90 leading-relaxed">
              {error.message}
            </p>
          </div>
        )}

        <fieldset className="space-y-3 border-0 p-0 m-0">
          <legend className="font-mono text-xs uppercase tracking-[0.16em] text-noir-gold pb-1">
            1. Select One Suspect
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {caseData.suspects.map((suspect, suspectIndex) => {
              const isSelected = selectedSuspectId === suspect.id;
              const contradictedCount = suspect.statements.filter(
                (s) => s.contradicted
              ).length;
              const portraitSrc = getSuspectPortraitByIndex(suspectIndex);
              return (
                <button
                  key={suspect.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    onSelectSuspect(isSelected ? null : suspect.id)
                  }
                  style={{ animationDelay: `${suspectIndex * 75}ms` }}
                  className={`c24-deal-card min-h-[44px] text-left rounded-sm p-4 border transition-colors cursor-pointer space-y-2.5 min-w-0 ${
                    isSelected
                      ? 'border-noir-crimson bg-[#24151b] text-noir-ink'
                      : 'border-noir-border bg-noir-elevated/60 text-noir-ink/90 hover:border-noir-gold/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="noir-polaroid w-14 shrink-0">
                      <img
                        src={portraitSrc}
                        alt=""
                        aria-hidden="true"
                        className="w-full aspect-square object-cover block"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-semibold text-noir-ink leading-tight">
                          {suspect.name}
                        </span>
                        {isSelected && (
                          <span className="noir-stamp font-mono text-[9px] uppercase px-1.5 py-0.5 rounded-xs shrink-0">
                            SELECTED
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-noir-gold-soft">
                        {suspect.role}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-noir-muted leading-relaxed">
                    {suspect.statedAlibi}
                  </p>
                  {contradictedCount > 0 && (
                    <p className="font-mono text-[10px] uppercase text-[#f3a1a1]">
                      {contradictedCount} contradiction
                      {contradictedCount === 1 ? '' : 's'} verified
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3 border-0 p-0 m-0 pt-2 border-t border-noir-border">
          <legend className="font-mono text-xs uppercase tracking-[0.16em] text-noir-gold pb-1">
            2. Select Two Inspected Supporting Exhibits (
            {selectedEvidenceIds.length} / 2 Selected)
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {caseData.evidence.map((item) => {
              const isSelected = selectedEvidenceIds.includes(item.id);
              const selectionFull =
                selectedEvidenceIds.length >= 2 && !isSelected;

              if (!item.inspected) {
                return (
                  <div
                    key={item.id}
                    className="rounded-sm border border-noir-border/80 bg-noir-surface/60 p-3.5 flex flex-col justify-between gap-2.5 opacity-80"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                        <span className="border border-noir-border px-1.5 py-0.5 rounded-xs text-noir-muted">
                          {item.code}
                        </span>
                        <span className="text-noir-muted">
                          Uninspected &middot; Sealed
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-noir-muted">
                        {item.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenEvidenceInLocker(item.id)}
                      className="min-h-[44px] px-3 py-2 rounded-xs border border-noir-gold/40 bg-noir-elevated font-mono text-[11px] uppercase text-noir-gold-soft hover:border-noir-gold cursor-pointer"
                    >
                      Inspect {item.code} in Locker &rarr;
                    </button>
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={selectionFull}
                  onClick={() => onToggleEvidence(item.id)}
                  className={`min-h-[44px] text-left rounded-sm border p-3.5 transition-colors cursor-pointer space-y-1.5 min-w-0 ${
                    isSelected
                      ? 'border-noir-gold bg-[#231d14] text-noir-ink'
                      : 'border-noir-border bg-noir-elevated/60 text-noir-ink/90 hover:border-noir-gold/50'
                  } disabled:opacity-45 disabled:cursor-not-allowed`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                    <span className="noir-gold-badge px-1.5 py-0.5 rounded-xs">
                      {item.code}
                    </span>
                    <span
                      className={
                        isSelected ? 'text-noir-gold-soft' : 'text-noir-muted'
                      }
                    >
                      {isSelected ? 'Selected' : 'Inspected'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-noir-ink break-words">
                    {item.title}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {item.factTags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="font-mono text-[10px] text-noir-muted bg-noir-surface border border-noir-border px-1.5 py-0.5 rounded-xs break-words"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-noir-border">
          <p className="font-mono text-[11px] text-noir-muted">
            {selectedSuspect
              ? `Suspect: ${selectedSuspect.name}`
              : 'Select 1 suspect'}{' '}
            &middot;{' '}
            {selectedEvidenceItems.length === 2
              ? `Proof: ${selectedEvidenceItems[0]?.code} + ${selectedEvidenceItems[1]?.code}`
              : `${selectedEvidenceItems.length}/2 inspected exhibits selected`}
          </p>

          <button
            type="button"
            disabled={!canProceedToConfirm}
            onClick={() => {
              onClearError();
              setConfirming(true);
            }}
            className="c24-game-btn-gold min-h-[48px] px-6 py-2.5 text-xs sm:text-sm"
          >
            ⚖️ Review Final Accusation &rarr;
          </button>
        </div>
      </section>
    </div>
  );
};
