import { useState } from 'react';
import type {
  PublicCaseData,
  PublicEvidenceItem,
} from '../../shared/types/case';
import type { PlayerProgress } from '../../shared/types/session';
import { noirSoundtrack } from '../audio/noirSoundtrack.ts';
import type {
  InspectErrorState,
  InspectNotice,
} from '../state/investigationState.ts';

const CLUE_ICONS: Record<string, string> = {
  E1: '📹',
  E2: '🚪',
  E3: '🔐',
  E4: '🔦',
  E5: '💻',
  E6: '☎️',
};

type EvidenceFilter = 'all' | 'uninspected' | 'inspected';

type EvidenceLockerViewProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  isAuthenticated: boolean;
  selectedEvidenceId: string | null;
  inspectingEvidenceId: string | null;
  inspectError: InspectErrorState | null;
  lastInspectNotice: InspectNotice | null;
  onSelectEvidence: (evidenceId: string | null) => void;
  onInspectEvidence: (evidenceId: string) => Promise<void>;
  onUseOnBoard: (evidenceId: string) => void;
  onClearInspectError: () => void;
};

export const EvidenceLockerView = ({
  caseData,
  progress,
  isAuthenticated,
  selectedEvidenceId,
  inspectingEvidenceId,
  inspectError,
  lastInspectNotice,
  onSelectEvidence,
  onInspectEvidence,
  onUseOnBoard,
  onClearInspectError,
}: EvidenceLockerViewProps) => {
  const [filter, setFilter] = useState<EvidenceFilter>('all');
  const isLocked = progress?.isLocked ?? false;

  const inspectedCount =
    progress?.evidence.inspectedCount ??
    caseData.evidence.filter((item) => item.inspected).length;
  const totalCount =
    progress?.evidence.totalCount ?? caseData.metadata.totalEvidenceCount;

  const selectedEvidence: PublicEvidenceItem | null =
    caseData.evidence.find((item) => item.id === selectedEvidenceId) ?? null;

  const filteredEvidence = caseData.evidence.filter((item) => {
    if (filter === 'inspected') {
      return item.inspected;
    }
    if (filter === 'uninspected') {
      return !item.inspected;
    }
    return true;
  });

  const handleCardClick = (item: PublicEvidenceItem) => {
    noirSoundtrack.playSfx(item.inspected ? 'paper' : 'reveal');
    if (item.inspected) {
      onSelectEvidence(item.id);
      return;
    }
    if (!isAuthenticated || isLocked) {
      onSelectEvidence(item.id);
      return;
    }
    void onInspectEvidence(item.id);
  };

  if (selectedEvidence) {
    const isCurrentlyLoading = inspectingEvidenceId === selectedEvidence.id;
    const errorForSelected =
      inspectError && inspectError.evidenceId === selectedEvidence.id
        ? inspectError
        : null;
    const noticeForSelected =
      lastInspectNotice && lastInspectNotice.evidenceId === selectedEvidence.id
        ? lastInspectNotice
        : null;
    const linkedTimeline = selectedEvidence.inspected
      ? caseData.timeline.filter(
          (event) => event.sourceEvidenceCode === selectedEvidence.code
        )
      : [];

    return (
      <div className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectEvidence(null)}
            className="min-h-[44px] px-3.5 py-2 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase tracking-wider text-noir-ink hover:border-noir-gold/50 hover:text-noir-gold-soft cursor-pointer transition-colors"
          >
            &larr; Back to Evidence Locker
          </button>

          <span className="font-mono text-xs text-noir-muted">
            {inspectedCount} / {totalCount} Exhibits Inspected
          </span>
        </div>

        <section
          aria-labelledby="inspector-heading"
          className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-noir-border pb-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="noir-gold-badge font-mono text-xs font-semibold uppercase px-2.5 py-0.5 rounded-xs">
                  {selectedEvidence.code}
                </span>
                <span className="font-mono text-[11px] uppercase text-noir-muted">
                  {selectedEvidence.category}
                </span>
              </div>
              <h2
                id="inspector-heading"
                className="font-display text-xl sm:text-2xl font-bold text-noir-ink leading-snug break-words"
              >
                {selectedEvidence.title}
              </h2>
              <p className="font-mono text-xs text-noir-muted">
                Recovered / Source: {selectedEvidence.location}
              </p>
            </div>

            {selectedEvidence.inspected ? (
              <span className="c24-stamp-slam noir-gold-badge font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs shrink-0">
                UNSEALED · INSPECTED
              </span>
            ) : (
              <span className="border border-noir-border bg-noir-elevated font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs text-noir-muted shrink-0">
                SEALED EXHIBIT
              </span>
            )}
          </div>

          <p className="text-sm text-noir-ink/90 leading-relaxed">
            {selectedEvidence.teaser}
          </p>

          {isCurrentlyLoading && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xs border border-noir-gold/40 bg-noir-elevated p-4 flex items-center gap-3"
            >
              <span
                aria-hidden="true"
                className="inline-block w-4 h-4 rounded-full border-2 border-noir-gold border-t-transparent animate-spin shrink-0"
              />
              <p className="font-mono text-xs text-noir-gold-soft">
                Unsealing forensic report {selectedEvidence.code} from case
                server...
              </p>
            </div>
          )}

          {errorForSelected && (
            <div
              role="alert"
              className="rounded-xs border border-noir-crimson/55 bg-[#1c1317] p-4 space-y-3"
            >
              <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
                Forensic Inspection Failed
                {errorForSelected.code ? ` · ${errorForSelected.code}` : ''}
              </p>
              <p className="text-sm text-noir-ink/90 leading-relaxed">
                {errorForSelected.message}
              </p>
              <div className="flex flex-wrap gap-2">
                {!isLocked && isAuthenticated && errorForSelected.status !== 409 && (
                  <button
                    type="button"
                    onClick={() => void onInspectEvidence(selectedEvidence.id)}
                    className="min-h-[44px] px-4 py-2 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Retry Inspection
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClearInspectError}
                  className="min-h-[44px] px-4 py-2 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {noticeForSelected && selectedEvidence.inspected && (
            <div
              role="status"
              className="rounded-xs border border-noir-gold/45 bg-noir-elevated px-4 py-3 font-mono text-xs text-noir-gold-soft"
            >
              {noticeForSelected.alreadyInspected
                ? `Exhibit ${noticeForSelected.evidenceCode} already logged in your case file.`
                : `Exhibit ${noticeForSelected.evidenceCode} unsealed and persisted.${
                    noticeForSelected.newlyUnlockedCount > 0
                      ? ` ${noticeForSelected.newlyUnlockedCount} timeline record${
                          noticeForSelected.newlyUnlockedCount === 1 ? '' : 's'
                        } unlocked.`
                      : ''
                  }`}
            </div>
          )}

          {selectedEvidence.inspected ? (
            <div className="space-y-4">
              <article
                aria-label={`Forensic findings for ${selectedEvidence.code}`}
                className="noir-parchment rounded-xs p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-noir-parchment-edge pb-2">
                  <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-noir-parchment-muted">
                    Verified Forensic Findings · {selectedEvidence.code}
                  </h3>
                  {selectedEvidence.inspectedAt && (
                    <span className="font-mono text-[10px] text-noir-parchment-muted">
                      Logged Server-Side
                    </span>
                  )}
                </div>
                <ul className="space-y-2.5 list-disc pl-5 text-sm leading-relaxed text-noir-parchment-ink">
                  {selectedEvidence.findings.map((finding, index) => (
                    <li key={index} className="break-words">
                      {finding}
                    </li>
                  ))}
                </ul>
              </article>

              <div className="space-y-2">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-noir-gold">
                  Extracted Key Fact Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedEvidence.factTags.map((tag) => (
                    <span
                      key={tag}
                      className="noir-gold-badge font-mono text-[11px] px-2.5 py-1 rounded-xs break-words"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-noir-border pt-4">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-noir-gold">
                  Linked Timeline Events ({linkedTimeline.length})
                </h3>
                {linkedTimeline.length > 0 ? (
                  <ul className="space-y-2">
                    {linkedTimeline.map((event) => (
                      <li
                        key={event.id}
                        className="rounded-xs bg-noir-elevated border border-noir-border p-3 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center gap-2 font-mono">
                          <span className="text-noir-gold-soft font-semibold">
                            {event.timestamp}
                          </span>
                          <span className="text-noir-muted">&middot;</span>
                          <span className="text-noir-ink">{event.actor}</span>
                        </div>
                        <p className="text-noir-ink/90 leading-relaxed">
                          {event.summary}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-mono text-xs text-noir-muted">
                    No additional timeline timestamps unlocked directly by{' '}
                    {selectedEvidence.code}.
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-noir-border">
                <button
                  type="button"
                  onClick={() => {
                    noirSoundtrack.playSfx('paper');
                    onUseOnBoard(selectedEvidence.id);
                  }}
                  className="c24-game-btn-gold min-h-[44px] px-4 py-2.5 text-xs"
                >
                  Use {selectedEvidence.code} on Investigation Board
                </button>
                <button
                  type="button"
                  onClick={() => onSelectEvidence(null)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-ink hover:border-noir-gold/50 cursor-pointer transition-colors"
                >
                  Inspect Another Exhibit
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xs border border-noir-border bg-noir-elevated p-4 space-y-3">
              {!isAuthenticated ? (
                <>
                  <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
                    Forensic Report Sealed · Guest Preview Mode
                  </p>
                  <p className="text-sm text-noir-muted leading-relaxed">
                    Full forensic findings and extracted fact tags for{' '}
                    <span className="font-mono text-noir-ink">
                      {selectedEvidence.code}
                    </span>{' '}
                    are gated server-side. Sign in to Reddit to unseal exhibits
                    and save your investigation progress.
                  </p>
                </>
              ) : isLocked ? (
                <>
                  <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
                    Case Investigation Locked
                  </p>
                  <p className="text-sm text-noir-muted leading-relaxed">
                    This case investigation is locked and new forensic
                    inspections cannot be recorded.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm text-noir-muted leading-relaxed">
                    This exhibit has not been unsealed yet. Request the full
                    forensic report from the server to examine its findings.
                  </p>
                  <button
                    type="button"
                    disabled={isCurrentlyLoading}
                    onClick={() => void onInspectEvidence(selectedEvidence.id)}
                    className="min-h-[44px] px-5 py-2.5 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-noir-gold-soft disabled:opacity-50"
                  >
                    {isCurrentlyLoading
                      ? 'Unsealing Report...'
                      : `Inspect ${selectedEvidence.code} Forensic Report`}
                  </button>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4 min-w-0">
      <section className="noir-dossier-card rounded-sm p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
              Step 2 · Forensic Evidence Locker
            </p>
            <h2 className="font-display text-xl font-bold text-noir-ink mt-0.5">
              Collected Exhibits (E1–E6)
            </h2>
          </div>
          <span className="noir-gold-badge font-mono text-xs px-2.5 py-1 rounded-xs">
            {inspectedCount} / {totalCount} Inspected
          </span>
        </div>

        <p className="text-xs sm:text-sm text-noir-muted leading-relaxed">
          {isAuthenticated
            ? 'Click any clue folder below to open it and read the key facts inside.'
            : 'Guest Preview shows short summaries only. Sign in to Reddit to open full clues and save your game.'}
        </p>

        <div
          role="group"
          aria-label="Filter evidence exhibits"
          className="flex flex-wrap gap-2 pt-1"
        >
          {(
            [
              { id: 'all', label: `All (${caseData.evidence.length})` },
              {
                id: 'uninspected',
                label: `Uninspected (${
                  caseData.evidence.filter((e) => !e.inspected).length
                })`,
              },
              {
                id: 'inspected',
                label: `Inspected (${
                  caseData.evidence.filter((e) => e.inspected).length
                })`,
              },
            ] as const
          ).map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(option.id)}
                className={`min-h-[44px] px-3 py-2 rounded-xs font-mono text-xs uppercase tracking-wider border cursor-pointer transition-colors ${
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

      {filteredEvidence.length === 0 ? (
        <section className="noir-dossier-card rounded-sm p-6 text-center space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-noir-gold">
            {filter === 'inspected'
              ? 'No Exhibits Inspected Yet'
              : 'All Exhibits Inspected'}
          </p>
          <p className="text-sm text-noir-muted">
            {filter === 'inspected'
              ? 'Switch to "All" or "Uninspected" and select an exhibit to examine its forensic report.'
              : 'You have unsealed every exhibit in Wing B. Compare your findings against suspect statements on the Investigation Board.'}
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="min-h-[44px] mt-2 px-4 py-2 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-ink hover:border-noir-gold/50 cursor-pointer"
          >
            Show All Exhibits
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {filteredEvidence.map((item, idx) => {
            const isLoadingItem = inspectingEvidenceId === item.id;
            const icon = CLUE_ICONS[item.code] ?? '🗂️';
            return (
              <button
                key={item.id}
                type="button"
                disabled={isLoadingItem}
                onClick={() => handleCardClick(item)}
                style={{ animationDelay: `${idx * 65}ms` }}
                className={`c24-deal-card c24-manila-envelope ${
                  item.inspected ? 'c24-manila-envelope--opened' : ''
                } text-left p-4 cursor-pointer flex flex-col justify-between gap-3 min-h-[150px] min-w-0 disabled:opacity-60`}
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-8 h-8 rounded-xs bg-[#1e150b] text-[#f5dca2] flex items-center justify-center text-base shrink-0 shadow-xs"
                      >
                        {icon}
                      </span>
                      <span className="px-2 py-0.5 rounded-xs bg-[#1e150b] text-[#f5dca2] font-mono text-xs font-extrabold shrink-0">
                        {item.code}
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase text-[#4d3921] truncate">
                        {item.category}
                      </span>
                    </div>
                    {item.inspected ? (
                      <span className="px-2 py-0.5 rounded-xs border border-[#2c5e2e] bg-[#2c5e2e]/15 font-mono text-[10px] font-extrabold uppercase text-[#1e4620] shrink-0">
                        ✓ Opened
                      </span>
                    ) : (
                      <span aria-hidden="true" className="c24-wax-seal">
                        SEAL
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-[#191108] leading-snug break-words">
                    {item.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#3d2e1c] leading-relaxed break-words">
                    {item.teaser}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#7a5d38]/35 pt-2.5 font-mono text-[11px]">
                  <span className="text-[#59442a] truncate">
                    📍 {item.location}
                  </span>
                  <span className="px-2.5 py-1 rounded-xs bg-[#1d140b] text-[#f4d794] font-bold uppercase tracking-wider shrink-0">
                    {isLoadingItem
                      ? 'Unsealing...'
                      : item.inspected
                        ? `Read (${item.factTags.length} Clues) →`
                        : isAuthenticated
                          ? 'Break Seal →'
                          : 'Preview →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
