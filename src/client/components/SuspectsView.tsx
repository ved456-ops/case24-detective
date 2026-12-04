import { useState } from 'react';
import type { PublicCaseData, PublicSuspect } from '../../shared/types/case';

type SuspectsViewMode = 'dossier' | 'compare';

type SuspectsViewProps = {
  caseData: PublicCaseData;
  selectedSuspectId: string | null;
  boardStatementId: string | null;
  onSelectSuspect: (suspectId: string) => void;
  onChallengeStatement: (statementId: string) => void;
};

const countContradictedStatements = (suspect: PublicSuspect): number =>
  suspect.statements.filter((stmt) => stmt.contradicted).length;

export const SuspectsView = ({
  caseData,
  selectedSuspectId,
  boardStatementId,
  onSelectSuspect,
  onChallengeStatement,
}: SuspectsViewProps) => {
  const [viewMode, setViewMode] = useState<SuspectsViewMode>('dossier');

  const activeSuspect =
    caseData.suspects.find((s) => s.id === selectedSuspectId) ??
    caseData.suspects[0] ??
    null;

  return (
    <div className="space-y-4 min-w-0">
      <section className="noir-dossier-card rounded-sm p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
              Step 3 · Suspect Dossiers &amp; Interrogation
            </p>
            <h2 className="font-display text-xl font-bold text-noir-ink mt-0.5">
              Wing B Occupants ({caseData.suspects.length} Suspects &middot;{' '}
              {caseData.suspects.reduce(
                (acc, suspect) => acc + suspect.statements.length,
                0
              )}{' '}
              Statements)
            </h2>
          </div>

          <div
            role="group"
            aria-label="Suspect view layout"
            className="flex items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'dossier'}
              onClick={() => setViewMode('dossier')}
              className={`min-h-[44px] px-3 py-2 rounded-xs font-mono text-xs uppercase border cursor-pointer transition-colors ${
                viewMode === 'dossier'
                  ? 'border-noir-gold bg-noir-elevated text-noir-gold-soft'
                  : 'border-noir-border bg-noir-bg/50 text-noir-muted hover:text-noir-ink'
              }`}
            >
              Dossier
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'compare'}
              onClick={() => setViewMode('compare')}
              className={`min-h-[44px] px-3 py-2 rounded-xs font-mono text-xs uppercase border cursor-pointer transition-colors ${
                viewMode === 'compare'
                  ? 'border-noir-gold bg-noir-elevated text-noir-gold-soft'
                  : 'border-noir-border bg-noir-bg/50 text-noir-muted hover:text-noir-ink'
              }`}
            >
              Compare Alibis
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-noir-muted leading-relaxed">
          Review each occupant’s alibi and numbered statements. Select any
          statement to challenge it against inspected forensic evidence on the
          Investigation Board.
        </p>
      </section>

      {viewMode === 'compare' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {caseData.suspects.map((suspect) => {
            const contradictedCount = countContradictedStatements(suspect);
            return (
              <article
                key={suspect.id}
                className="noir-dossier-card rounded-sm p-4 flex flex-col justify-between gap-3 min-w-0"
              >
                <div className="space-y-3 min-w-0">
                  <div className="border-b border-noir-border pb-2.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <h3 className="font-display text-lg font-semibold text-noir-ink">
                        {suspect.name}
                      </h3>
                      {contradictedCount > 0 && (
                        <span className="noir-stamp font-mono text-[10px] uppercase px-2 py-0.5 rounded-xs">
                          {contradictedCount} Contradicted
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-noir-gold-soft">
                      {suspect.role}
                    </p>
                  </div>

                  <div className="noir-parchment rounded-xs p-3 space-y-1">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-noir-parchment-muted">
                      Stated Alibi
                    </p>
                    <p className="text-xs leading-relaxed text-noir-parchment-ink">
                      {suspect.statedAlibi}
                    </p>
                  </div>

                  <ul className="space-y-2">
                    {suspect.statements.map((stmt) => (
                      <li
                        key={stmt.id}
                        className={`rounded-xs border p-2.5 text-xs space-y-2 ${
                          stmt.contradicted
                            ? 'border-noir-crimson/55 bg-[#1b1216]'
                            : 'border-noir-border bg-noir-elevated/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] uppercase text-noir-gold-soft">
                            {stmt.id}
                          </span>
                          {stmt.contradicted && (
                            <span className="font-mono text-[10px] uppercase text-[#f3a1a1]">
                              Contradicted
                            </span>
                          )}
                        </div>
                        <p className="text-noir-ink/90 leading-relaxed">
                          &ldquo;{stmt.text}&rdquo;
                        </p>
                        <button
                          type="button"
                          onClick={() => onChallengeStatement(stmt.id)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xs border border-noir-border bg-noir-surface font-mono text-[11px] uppercase text-noir-ink hover:border-noir-gold/50 hover:text-noir-gold-soft cursor-pointer transition-colors"
                        >
                          {boardStatementId === stmt.id
                            ? 'Selected on Board'
                            : 'Challenge on Board'}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectSuspect(suspect.id);
                    setViewMode('dossier');
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-xs border border-noir-gold/40 bg-noir-elevated font-mono text-xs uppercase text-noir-gold-soft hover:bg-noir-border/50 cursor-pointer"
                >
                  Open Full Dossier
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Select suspect dossier"
            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
          >
            {caseData.suspects.map((suspect) => {
              const isSelected = activeSuspect?.id === suspect.id;
              const contradictedCount = countContradictedStatements(suspect);
              return (
                <button
                  key={suspect.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectSuspect(suspect.id)}
                  className={`min-h-[44px] text-left rounded-sm p-3.5 border cursor-pointer transition-colors min-w-0 ${
                    isSelected
                      ? 'bg-noir-elevated border-noir-gold text-noir-ink'
                      : 'bg-noir-surface border-noir-border text-noir-muted hover:text-noir-ink hover:border-noir-gold/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-semibold text-noir-ink truncate">
                      {suspect.name}
                    </span>
                    {contradictedCount > 0 && (
                      <span className="noir-stamp font-mono text-[10px] px-1.5 py-0.5 rounded-xs shrink-0">
                        {contradictedCount}
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[11px] text-noir-muted mt-0.5 truncate">
                    {suspect.role}
                  </p>
                </button>
              );
            })}
          </div>

          {activeSuspect && (
            <section
              aria-labelledby="suspect-dossier-heading"
              className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-5"
            >
              <div className="border-b border-noir-border pb-4 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-noir-gold">
                      PERSON OF INTEREST DOSSIER
                    </p>
                    <h3
                      id="suspect-dossier-heading"
                      className="font-display text-2xl font-bold text-noir-ink mt-0.5"
                    >
                      {activeSuspect.name}
                    </h3>
                    <p className="font-mono text-xs text-noir-gold-soft mt-0.5">
                      {activeSuspect.role}
                    </p>
                  </div>
                  {countContradictedStatements(activeSuspect) > 0 && (
                    <span className="noir-stamp font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs">
                      {countContradictedStatements(activeSuspect)} Contradiction
                      {countContradictedStatements(activeSuspect) === 1
                        ? ''
                        : 's'}{' '}
                      Verified
                    </span>
                  )}
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="rounded-xs bg-noir-elevated border border-noir-border p-3">
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-noir-gold">
                      Relationship to Aegis-7
                    </dt>
                    <dd className="mt-1 text-noir-ink/90 leading-relaxed">
                      {activeSuspect.relationshipToAsset}
                    </dd>
                  </div>
                  <div className="rounded-xs bg-noir-elevated border border-noir-border p-3">
                    <dt className="font-mono text-[10px] uppercase tracking-wider text-noir-gold">
                      Initial Investigator Note
                    </dt>
                    <dd className="mt-1 text-noir-ink/90 leading-relaxed">
                      {activeSuspect.initialNote}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="noir-parchment rounded-xs p-4 space-y-1.5">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-noir-parchment-muted">
                  Official Stated Alibi
                </p>
                <p className="text-sm leading-relaxed text-noir-parchment-ink">
                  {activeSuspect.statedAlibi}
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-mono text-xs uppercase tracking-[0.18em] text-noir-gold">
                  Recorded Testimony Statements ({activeSuspect.statements.length})
                </h4>

                <div className="space-y-3">
                  {activeSuspect.statements.map((stmt, index) => {
                    const isSelectedForBoard = boardStatementId === stmt.id;
                    return (
                      <article
                        key={stmt.id}
                        className={`rounded-sm border p-4 space-y-3 ${
                          stmt.contradicted
                            ? 'border-noir-crimson/55 bg-[#191217]'
                            : isSelectedForBoard
                              ? 'border-noir-gold bg-noir-elevated/80'
                              : 'border-noir-border bg-noir-elevated/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="noir-gold-badge font-mono text-[11px] px-2 py-0.5 rounded-xs">
                              {stmt.id}
                            </span>
                            <span className="font-mono text-[11px] uppercase text-noir-muted">
                              Statement {index + 1}
                            </span>
                          </div>
                          {stmt.contradicted && (
                            <span className="noir-stamp font-mono text-[10px] uppercase px-2 py-0.5 rounded-xs">
                              CONTRADICTION CONFIRMED
                            </span>
                          )}
                        </div>

                        <blockquote className="noir-parchment rounded-xs p-3.5 text-sm sm:text-[15px] leading-relaxed text-noir-parchment-ink m-0">
                          &ldquo;{stmt.text}&rdquo;
                        </blockquote>

                        {stmt.contradicted && stmt.confrontationResponse && (
                          <div
                            aria-label={`Confrontation log for ${stmt.id}`}
                            className="rounded-xs border border-noir-crimson/55 bg-[#211319] p-3.5 space-y-1.5"
                          >
                            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3a1a1]">
                              Unlocked Confrontation Response
                            </p>
                            <p className="text-sm text-noir-ink leading-relaxed italic">
                              {stmt.confrontationResponse}
                            </p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-noir-muted">
                            {stmt.contradicted
                              ? 'Verified on Investigation Board'
                              : isSelectedForBoard
                                ? 'Loaded as Side 1 on Investigation Board'
                                : 'Compare against inspected exhibits'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onChallengeStatement(stmt.id)}
                            className={`min-h-[44px] px-4 py-2 rounded-xs font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors ${
                              isSelectedForBoard
                                ? 'bg-noir-gold text-[#0d0f14] font-semibold'
                                : 'border border-noir-gold/45 bg-noir-surface text-noir-gold-soft hover:bg-noir-gold hover:text-[#0d0f14]'
                            }`}
                          >
                            {isSelectedForBoard
                              ? 'Open on Board →'
                              : 'Challenge on Board →'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
