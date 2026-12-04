import type {
  PublicCaseData,
  PublicEvidenceItem,
  PublicSuspectStatement,
} from '../../shared/types/case';
import type { PlayerProgress } from '../../shared/types/session';
import {
  findExistingDiscoveredPair,
  type ContradictionFeedback,
} from '../state/investigationState.ts';

type InvestigationBoardViewProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  isAuthenticated: boolean;
  selectedStatementId: string | null;
  selectedEvidenceId: string | null;
  submittingContradiction: boolean;
  contradictionFeedback: ContradictionFeedback | null;
  onSelectStatement: (statementId: string | null) => void;
  onSelectEvidence: (evidenceId: string | null) => void;
  onSubmitContradiction: () => Promise<void>;
  onOpenEvidenceInLocker: (evidenceId: string) => void;
  onClearFeedback: () => void;
};

type StatementWithSuspect = {
  statement: PublicSuspectStatement;
  suspectName: string;
};

export const InvestigationBoardView = ({
  caseData,
  progress,
  isAuthenticated,
  selectedStatementId,
  selectedEvidenceId,
  submittingContradiction,
  contradictionFeedback,
  onSelectStatement,
  onSelectEvidence,
  onSubmitContradiction,
  onOpenEvidenceInLocker,
  onClearFeedback,
}: InvestigationBoardViewProps) => {
  const isLocked = progress?.isLocked ?? false;
  const discoveredCount =
    progress?.contradictions.discoveredCount ??
    caseData.discoveredContradictions.length;
  const totalContradictions =
    progress?.contradictions.totalCount ??
    caseData.metadata.totalContradictionCount;
  const wrongAttempts = progress?.contradictions.wrongAttempts ?? 0;

  const statementLookup = new Map<string, StatementWithSuspect>();
  for (const suspect of caseData.suspects) {
    for (const statement of suspect.statements) {
      statementLookup.set(statement.id, {
        statement,
        suspectName: suspect.name,
      });
    }
  }

  const evidenceLookup = new Map<string, PublicEvidenceItem>();
  for (const item of caseData.evidence) {
    evidenceLookup.set(item.id, item);
  }

  const selectedStatementEntry = selectedStatementId
    ? (statementLookup.get(selectedStatementId) ?? null)
    : null;
  const selectedEvidence = selectedEvidenceId
    ? (evidenceLookup.get(selectedEvidenceId) ?? null)
    : null;

  const duplicateDiscovered = findExistingDiscoveredPair(
    caseData,
    selectedStatementId,
    selectedEvidenceId
  );

  const canSubmit =
    isAuthenticated &&
    !isLocked &&
    !submittingContradiction &&
    Boolean(selectedStatementEntry) &&
    Boolean(selectedEvidence) &&
    duplicateDiscovered === null;

  return (
    <div className="space-y-5 min-w-0">
      <section
        aria-labelledby="board-heading"
        className="noir-board-surface rounded-sm p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-noir-border pb-3.5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
              Step 4 · Red-String Contradiction Engine
            </p>
            <h2
              id="board-heading"
              className="font-display text-xl sm:text-2xl font-bold text-noir-ink mt-0.5"
            >
              Investigation Board
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="noir-stamp px-2.5 py-1 rounded-xs uppercase">
              {discoveredCount} / {totalContradictions} Linked
            </span>
            {isAuthenticated && wrongAttempts > 0 && (
              <span className="border border-noir-border bg-noir-elevated px-2.5 py-1 rounded-xs text-noir-muted">
                Mismatches: {wrongAttempts}
              </span>
            )}
          </div>
        </div>

        {!isAuthenticated && (
          <div
            role="note"
            className="rounded-xs border border-noir-crimson/45 bg-[#1c1317] p-3.5 space-y-1"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
              Guest Preview Mode · Read-Only Board
            </p>
            <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
              You can review the suspect statements, evidence catalog, and
              baseline timeline below. Sign in to Reddit to inspect exhibits and
              submit contradiction links to the server.
            </p>
          </div>
        )}

        {isLocked && (
          <div
            role="status"
            className="rounded-xs border border-noir-crimson/55 bg-[#1c1317] p-3.5 font-mono text-xs text-[#f3a1a1]"
          >
            CASE LOCKED — This investigation is locked and new contradiction
            submissions cannot be recorded.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
          <div className="rounded-xs bg-noir-surface border border-noir-border p-3.5 space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-noir-gold">
                Side 1 · Suspect Statement
              </span>
              {selectedStatementEntry && (
                <button
                  type="button"
                  onClick={() => onSelectStatement(null)}
                  className="min-h-[44px] min-w-[44px] px-2.5 font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            {selectedStatementEntry ? (
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="noir-gold-badge font-mono text-[10px] px-1.5 py-0.5 rounded-xs">
                    {selectedStatementEntry.statement.id}
                  </span>
                  <span className="font-mono text-xs text-noir-ink truncate">
                    {selectedStatementEntry.suspectName}
                  </span>
                </div>
                <p className="text-xs text-noir-ink/90 leading-relaxed break-words">
                  &ldquo;{selectedStatementEntry.statement.text}&rdquo;
                </p>
              </div>
            ) : (
              <p className="text-xs text-noir-muted leading-relaxed">
                Choose a suspect testimony statement below to pin to the board.
              </p>
            )}
          </div>

          <div
            aria-hidden="true"
            className="flex md:flex-col items-center justify-center gap-1.5 py-1 md:px-2"
          >
            <span className="noir-red-pin" />
            <svg
              viewBox="0 0 64 16"
              className="w-16 h-4 md:hidden"
              fill="none"
            >
              <path
                d="M2 8 Q 32 14 62 8"
                stroke="#c93b3b"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={
                  selectedStatementEntry && selectedEvidence ? undefined : '4 4'
                }
              />
            </svg>
            <svg
              viewBox="0 0 16 56"
              className="hidden md:block w-4 h-14"
              fill="none"
            >
              <path
                d="M8 2 Q 13 28 8 54"
                stroke="#c93b3b"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={
                  selectedStatementEntry && selectedEvidence ? undefined : '4 4'
                }
              />
            </svg>
            <span className="noir-red-pin" />
          </div>

          <div className="rounded-xs bg-noir-surface border border-noir-border p-3.5 space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-noir-gold">
                Side 2 · Forensic Evidence
              </span>
              {selectedEvidence && (
                <button
                  type="button"
                  onClick={() => onSelectEvidence(null)}
                  className="min-h-[44px] min-w-[44px] px-2.5 font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            {selectedEvidence ? (
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="noir-gold-badge font-mono text-[10px] px-1.5 py-0.5 rounded-xs">
                    {selectedEvidence.code}
                  </span>
                  <span className="font-mono text-[10px] uppercase text-noir-muted">
                    {selectedEvidence.inspected ? 'Inspected' : 'Uninspected'}
                  </span>
                </div>
                <p className="text-xs font-medium text-noir-ink break-words">
                  {selectedEvidence.title}
                </p>
                {!selectedEvidence.inspected && (
                  <p className="font-mono text-[11px] text-[#f3a1a1] leading-snug">
                    Uninspected exhibit — inspect in Evidence Locker before
                    challenging statements.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-noir-muted leading-relaxed">
                Choose an inspected exhibit below to test against the selected
                statement.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => void onSubmitContradiction()}
              className="min-h-[44px] px-5 py-2.5 rounded-xs bg-noir-crimson text-noir-ink font-semibold text-xs uppercase tracking-wider cursor-pointer transition-colors hover:bg-[#dc4a4a] disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {submittingContradiction
                ? 'Verifying with Server...'
                : duplicateDiscovered
                  ? 'Already Verified on Board'
                  : 'Link Contradiction'}
            </button>

            {selectedEvidence && !selectedEvidence.inspected && (
              <button
                type="button"
                onClick={() => onOpenEvidenceInLocker(selectedEvidence.id)}
                className="min-h-[44px] px-4 py-2 rounded-xs border border-noir-gold/50 bg-noir-elevated font-mono text-xs uppercase text-noir-gold-soft hover:bg-noir-border/50 cursor-pointer"
              >
                Inspect {selectedEvidence.code} in Locker
              </button>
            )}
          </div>

          <p className="font-mono text-[11px] text-noir-muted">
            {duplicateDiscovered
              ? 'This pair is already pinned below.'
              : 'All contradiction checks are verified strictly server-side.'}
          </p>
        </div>

        {contradictionFeedback && (
          <div
            role={contradictionFeedback.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`rounded-xs border p-4 space-y-2.5 ${
              contradictionFeedback.kind === 'matched'
                ? 'border-noir-crimson/70 bg-[#221218]'
                : contradictionFeedback.kind === 'error'
                  ? 'border-noir-crimson/55 bg-[#1c1317]'
                  : 'border-noir-border bg-noir-elevated'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={`font-mono text-xs uppercase tracking-wider ${
                  contradictionFeedback.kind === 'matched'
                    ? 'text-[#f3a1a1]'
                    : contradictionFeedback.kind === 'error'
                      ? 'text-[#f3a1a1]'
                      : 'text-noir-gold-soft'
                }`}
              >
                {contradictionFeedback.kind === 'matched'
                  ? contradictionFeedback.alreadyDiscovered
                    ? 'Contradiction Already Recorded'
                    : 'Contradiction Verified & Pinned'
                  : contradictionFeedback.kind === 'error'
                    ? `Verification Blocked${
                        contradictionFeedback.code
                          ? ` · ${contradictionFeedback.code}`
                          : ''
                      }`
                    : 'No Direct Contradiction Established'}
              </p>
              <button
                type="button"
                onClick={onClearFeedback}
                className="min-h-[44px] min-w-[44px] px-2.5 font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
              >
                Dismiss
              </button>
            </div>

            {contradictionFeedback.kind === 'matched' && (
              <div className="space-y-2.5">
                <p className="text-xs font-mono text-noir-gold-soft">
                  {contradictionFeedback.feedback}
                </p>
                <div className="noir-parchment rounded-xs p-3 text-xs sm:text-sm leading-relaxed text-noir-parchment-ink">
                  {contradictionFeedback.deductionSummary}
                </div>
                {contradictionFeedback.confrontationResponse && (
                  <p className="text-xs sm:text-sm italic text-noir-ink/95 border-l-2 border-noir-crimson pl-3 leading-relaxed">
                    {contradictionFeedback.confrontationResponse}
                  </p>
                )}
              </div>
            )}

            {contradictionFeedback.kind === 'mismatch' && (
              <p className="text-sm text-noir-ink/90 leading-relaxed">
                {contradictionFeedback.feedback}
              </p>
            )}

            {contradictionFeedback.kind === 'error' && (
              <div className="space-y-2">
                <p className="text-sm text-noir-ink/90 leading-relaxed">
                  {contradictionFeedback.message}
                </p>
                {contradictionFeedback.code === 'EVIDENCE_NOT_INSPECTED' &&
                  selectedEvidence && (
                    <button
                      type="button"
                      onClick={() => onOpenEvidenceInLocker(selectedEvidence.id)}
                      className="min-h-[44px] px-3.5 py-2 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer"
                    >
                      Open {selectedEvidence.code} in Evidence Locker
                    </button>
                  )}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-noir-border">
          <fieldset className="space-y-3 min-w-0 border-0 p-0 m-0">
            <legend className="font-mono text-xs uppercase tracking-[0.16em] text-noir-gold pb-1">
              1. Select Suspect Statement (9 Statements)
            </legend>
            <div className="space-y-3">
              {caseData.suspects.map((suspect) => (
                <div key={suspect.id} className="space-y-1.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-noir-muted">
                    {suspect.name}
                  </p>
                  <div className="space-y-1.5">
                    {suspect.statements.map((stmt) => {
                      const isSelected = selectedStatementId === stmt.id;
                      return (
                        <button
                          key={stmt.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => onSelectStatement(stmt.id)}
                          className={`w-full min-h-[44px] text-left rounded-xs border p-3 transition-colors cursor-pointer space-y-1 min-w-0 ${
                            isSelected
                              ? 'border-noir-crimson bg-[#24151b] text-noir-ink'
                              : stmt.contradicted
                                ? 'border-noir-crimson/45 bg-noir-surface/90 text-noir-ink hover:border-noir-crimson'
                                : 'border-noir-border bg-noir-surface text-noir-ink/90 hover:border-noir-gold/50'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px] uppercase">
                            <span className="text-noir-gold-soft">
                              {stmt.id}
                            </span>
                            {stmt.contradicted && (
                              <span className="text-[#f3a1a1]">
                                Contradicted
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed break-words">
                            &ldquo;{stmt.text}&rdquo;
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-3 min-w-0 border-0 p-0 m-0">
            <legend className="font-mono text-xs uppercase tracking-[0.16em] text-noir-gold pb-1">
              2. Select Forensic Exhibit (E1–E6)
            </legend>
            <div className="space-y-2">
              {caseData.evidence.map((item) => {
                const isSelected = selectedEvidenceId === item.id;
                const isLinked = caseData.discoveredContradictions.some(
                  (entry) => entry.evidenceId === item.id
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectEvidence(item.id)}
                    className={`w-full min-h-[44px] text-left rounded-xs border p-3 transition-colors cursor-pointer space-y-1.5 min-w-0 ${
                      isSelected
                        ? 'border-noir-crimson bg-[#24151b] text-noir-ink'
                        : item.inspected
                          ? 'border-noir-gold/40 bg-noir-surface text-noir-ink hover:border-noir-gold'
                          : 'border-noir-border bg-noir-surface/60 text-noir-muted hover:border-noir-border'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px] uppercase">
                      <span className="noir-gold-badge px-1.5 py-0.5 rounded-xs">
                        {item.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isLinked && (
                          <span className="text-[#f3a1a1]">Linked</span>
                        )}
                        <span
                          className={
                            item.inspected
                              ? 'text-noir-gold-soft'
                              : 'text-noir-muted'
                          }
                        >
                          {item.inspected ? 'Inspected' : 'Uninspected'}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-noir-ink break-words">
                      {item.title}
                    </p>
                    {item.inspected ? (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {item.factTags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="font-mono text-[10px] text-noir-muted bg-noir-elevated border border-noir-border px-1.5 py-0.5 rounded-xs break-words"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-noir-muted break-words">
                        {item.teaser}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>
      </section>

      <section
        aria-labelledby="verified-links-heading"
        className="noir-board-surface rounded-sm p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-border pb-3">
          <h3
            id="verified-links-heading"
            className="font-mono text-xs uppercase tracking-[0.18em] text-[#f3a1a1]"
          >
            Pinned Red-String Contradictions (
            {caseData.discoveredContradictions.length} / {totalContradictions})
          </h3>
          <span className="font-mono text-[11px] text-noir-muted">
            Persisted Server-Side
          </span>
        </div>

        {caseData.discoveredContradictions.length === 0 ? (
          <div className="rounded-xs border border-dashed border-noir-border bg-noir-surface/60 p-5 text-center space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
              No Red-String Links Verified Yet
            </p>
            <p className="text-xs sm:text-sm text-noir-muted max-w-md mx-auto leading-relaxed">
              Inspect forensic reports in the Evidence Locker, then pair a
              suspect statement with contradicting evidence above to pin
              verified lies here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {caseData.discoveredContradictions.map((link) => {
              const stmtInfo = statementLookup.get(link.statementId);
              const evInfo = evidenceLookup.get(link.evidenceId);
              return (
                <article
                  key={link.id}
                  data-contradiction-id={link.id}
                  className="rounded-sm border border-noir-crimson/55 bg-noir-surface p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_72px_1fr] gap-2.5 items-center">
                    <div className="rounded-xs bg-noir-elevated border border-noir-border p-3 space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase text-noir-gold-soft">
                          {stmtInfo?.suspectName ?? link.suspectId} &middot;{' '}
                          {link.statementId}
                        </span>
                        <span className="noir-red-pin shrink-0" aria-hidden="true" />
                      </div>
                      <p className="text-xs text-noir-ink leading-relaxed break-words">
                        &ldquo;{stmtInfo?.statement.text ?? link.statementId}
                        &rdquo;
                      </p>
                    </div>

                    <div
                      aria-hidden="true"
                      className="flex items-center justify-center"
                    >
                      <svg
                        viewBox="0 0 72 20"
                        className="hidden md:block w-[72px] h-5"
                        fill="none"
                      >
                        <line
                          x1="2"
                          y1="10"
                          x2="70"
                          y2="10"
                          stroke="#c93b3b"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle cx="36" cy="10" r="3" fill="#e0c385" />
                      </svg>
                      <svg
                        viewBox="0 0 20 28"
                        className="md:hidden w-5 h-7"
                        fill="none"
                      >
                        <line
                          x1="10"
                          y1="2"
                          x2="10"
                          y2="26"
                          stroke="#c93b3b"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle cx="10" cy="14" r="3" fill="#e0c385" />
                      </svg>
                    </div>

                    <div className="rounded-xs bg-noir-elevated border border-noir-gold/45 p-3 space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="noir-red-pin shrink-0" aria-hidden="true" />
                        <span className="noir-gold-badge font-mono text-[10px] px-1.5 py-0.5 rounded-xs">
                          {evInfo?.code ?? link.evidenceId}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-noir-ink break-words">
                        {evInfo?.title ?? link.evidenceId}
                      </p>
                    </div>
                  </div>

                  <div className="noir-parchment rounded-xs p-3.5 text-xs sm:text-sm leading-relaxed text-noir-parchment-ink">
                    {link.deductionSummary}
                  </div>

                  <div className="rounded-xs border-l-2 border-noir-crimson bg-[#1d1217] px-3.5 py-2.5 space-y-1">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#f3a1a1]">
                      Unlocked Confrontation Response
                    </p>
                    <p className="text-xs sm:text-sm italic text-noir-ink/95 leading-relaxed">
                      {link.confrontationResponse}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section
        aria-labelledby="timeline-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-border pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
              Step 5 · Chronological Case Reconstruction
            </p>
            <h3
              id="timeline-heading"
              className="font-display text-lg sm:text-xl font-bold text-noir-ink mt-0.5"
            >
              Server-Unlocked Incident Timeline ({caseData.timeline.length}{' '}
              Events)
            </h3>
          </div>
          <span className="font-mono text-[11px] text-noir-muted">
            Unlocks as Exhibits E1–E6 Are Inspected
          </span>
        </div>

        <ol className="space-y-2.5 border-l border-noir-border pl-3.5 sm:pl-4">
          {caseData.timeline.map((event) => (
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
                <span
                  className={
                    event.sourceEvidenceCode
                      ? 'noir-gold-badge text-[10px] uppercase px-1.5 py-0.5 rounded-xs'
                      : 'border border-noir-border text-noir-muted text-[10px] uppercase px-1.5 py-0.5 rounded-xs'
                  }
                >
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

      <section
        aria-labelledby="hints-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-5 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-border pb-2.5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
              Step 5 · Progressive Detective Hints
            </p>
            <h3
              id="hints-heading"
              className="font-display text-base sm:text-lg font-semibold text-noir-ink"
            >
              Field Guidance ({progress?.hintsUsedCount ?? 0} /{' '}
              {caseData.metadata.maxHints} Used)
            </h3>
          </div>
          <span className="border border-noir-border bg-noir-elevated font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs text-noir-muted">
            UNAVAILABLE · API DEPENDENCY
          </span>
        </div>

        <p className="text-xs sm:text-sm text-noir-muted leading-relaxed">
          Progressive hint text remains sealed server-side. While the Phase 3
          Redis store tracks revealed hint IDs, a public HTTP hint delivery
          endpoint (<code className="font-mono text-noir-ink">POST /api/case/hint</code>)
          is not yet exposed by the authorized server API, so interactive hint
          unlocking is currently unavailable rather than simulated client-side.
        </p>
      </section>
    </div>
  );
};
