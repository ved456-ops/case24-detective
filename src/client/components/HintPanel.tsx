import { useState } from 'react';
import type { PublicCaseData } from '../../shared/types/case';
import type { PlayerProgress } from '../../shared/types/session';
import type { HintErrorState } from '../state/investigationState.ts';

type HintPanelProps = {
  caseData: PublicCaseData;
  progress: PlayerProgress | null;
  isAuthenticated: boolean;
  requestingHint: boolean;
  hintError: HintErrorState | null;
  lastUnlockedHintId: string | null;
  onRequestHint: () => Promise<void>;
  onClearHintError: () => void;
};

type HintTierMeta = {
  level: number;
  label: string;
  description: string;
};

const HINT_TIER_META: readonly HintTierMeta[] = [
  {
    level: 1,
    label: 'Gentle Nudge',
    description: 'Points you toward key starting checks.',
  },
  {
    level: 2,
    label: 'Investigative Direction',
    description: 'Connects routes, procedures, and motive leads.',
  },
  {
    level: 3,
    label: 'Strong Clue',
    description: 'Highlights decisive physical forensic proof.',
  },
];

const getTierLabel = (level: number): string =>
  HINT_TIER_META.find((item) => item.level === level)?.label ??
  `Level ${level}`;

export const HintPanel = ({
  caseData,
  progress,
  isAuthenticated,
  requestingHint,
  hintError,
  lastUnlockedHintId,
  onRequestHint,
  onClearHintError,
}: HintPanelProps) => {
  const [confirmingUnlock, setConfirmingUnlock] = useState(false);

  const isLocked = progress?.isLocked ?? false;
  const maxHints = progress?.maxHints ?? caseData.metadata.maxHints;
  const revealedHints = caseData.revealedHints;
  const currentLevel = revealedHints.length;
  const allHintsUnlocked = currentLevel >= maxHints;
  const nextLevel = allHintsUnlocked ? null : currentLevel + 1;
  const nextLevelLabel = nextLevel !== null ? getTierLabel(nextLevel) : null;
  const penaltyPoints = caseData.hintPenaltyPoints;
  const totalPenaltyIncurred = currentLevel * penaltyPoints;

  const canRequestHint =
    isAuthenticated && !isLocked && !allHintsUnlocked && !requestingHint;

  const handleConfirmRequest = async () => {
    setConfirmingUnlock(false);
    await onRequestHint();
  };

  return (
    <section
      id="field-hints-panel"
      aria-labelledby="hints-heading"
      className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-noir-border pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
            Step 5 · Progressive Detective Hints
          </p>
          <h3
            id="hints-heading"
            className="font-display text-lg sm:text-xl font-bold text-noir-ink mt-0.5"
          >
            Field Guidance
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span
            className={`px-2.5 py-1 rounded-xs uppercase border ${
              allHintsUnlocked
                ? 'border-noir-gold/60 bg-noir-elevated text-noir-gold-soft'
                : 'border-noir-border bg-noir-elevated text-noir-ink'
            }`}
          >
            Level {currentLevel} / {maxHints}
          </span>
          {totalPenaltyIncurred > 0 && (
            <span className="border border-noir-crimson/50 bg-[#1c1317] px-2.5 py-1 rounded-xs text-[#f3a1a1]">
              -{totalPenaltyIncurred} pts Precision
            </span>
          )}
        </div>
      </div>

      <div
        aria-label="Progressive hint levels"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2"
      >
        {HINT_TIER_META.slice(0, maxHints).map((tier) => {
          const isUnlocked = tier.level <= currentLevel;
          const isNext = nextLevel === tier.level;
          return (
            <div
              key={tier.level}
              data-hint-tier={tier.level}
              className={`rounded-xs border p-2.5 space-y-1 min-w-0 ${
                isUnlocked
                  ? 'border-noir-gold/55 bg-noir-elevated'
                  : isNext
                    ? 'border-noir-gold/30 bg-noir-surface'
                    : 'border-noir-border bg-noir-surface/50 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 font-mono text-[10px] uppercase">
                <span
                  className={
                    isUnlocked ? 'text-noir-gold-soft font-semibold' : 'text-noir-muted'
                  }
                >
                  Level {tier.level}
                </span>
                <span
                  className={
                    isUnlocked
                      ? 'text-noir-gold'
                      : isNext
                        ? 'text-noir-ink'
                        : 'text-noir-muted'
                  }
                >
                  {isUnlocked ? 'Unlocked' : isNext ? 'Next' : 'Sealed'}
                </span>
              </div>
              <p className="text-xs font-medium text-noir-ink break-words">
                {tier.label}
              </p>
              <p className="text-[11px] text-noir-muted leading-snug break-words">
                {tier.description}
              </p>
            </div>
          );
        })}
      </div>

      {!isAuthenticated && (
        <div
          role="note"
          className="rounded-xs border border-noir-crimson/45 bg-[#1c1317] p-3.5 space-y-1"
        >
          <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
            Guest Preview Mode · Hints Sealed
          </p>
          <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
            Sign in to Reddit to unlock progressive hints sequentially from the
            server. Future hint text remains sealed server-side until unlocked.
          </p>
        </div>
      )}

      {isLocked && !allHintsUnlocked && (
        <div
          role="status"
          className="rounded-xs border border-noir-crimson/55 bg-[#1c1317] p-3 font-mono text-xs text-[#f3a1a1]"
        >
          CASE LOCKED — Additional hints cannot be unlocked after submitting
          your final accusation.
        </div>
      )}

      {revealedHints.length === 0 ? (
        <div className="rounded-xs border border-dashed border-noir-border bg-noir-surface/60 p-4 space-y-1">
          <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
            No Hints Unlocked Yet (Level 0 / {maxHints})
          </p>
          <p className="text-xs sm:text-sm text-noir-muted leading-relaxed">
            Hints unlock strictly in order from Level 1 to Level {maxHints}.
            Each revealed hint deducts{' '}
            <strong className="text-noir-ink">-{penaltyPoints} points</strong>{' '}
            from your Precision score.
          </p>
        </div>
      ) : (
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2" aria-label="Unlocked detective hints">
          {revealedHints.map((hint, idx) => {
            const isNewest = lastUnlockedHintId === hint.id;
            const tiltClass =
              idx % 3 === 0
                ? 'md:-rotate-1'
                : idx % 3 === 1
                  ? 'md:rotate-[0.6deg]'
                  : 'md:-rotate-[0.5deg]';
            return (
              <li
                key={hint.id}
                data-hint-level={hint.order}
                style={{ animationDelay: `${idx * 80}ms` }}
                className={`c24-deal-card noir-sticky-note rounded-xs p-4 pt-5 space-y-2 transition-transform ${tiltClass} ${
                  isNewest ? 'ring-2 ring-noir-crimson/70' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="noir-red-pin c24-pin-drop absolute -top-2 left-1/2 -translate-x-1/2"
                />
                <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[10px] uppercase text-[#5c4823]">
                  <span className="font-bold">
                    Level {hint.order} · {hint.levelLabel}
                  </span>
                  <span className="font-semibold text-[#8c2720]">
                    -{penaltyPoints} pts
                  </span>
                </div>
                {isNewest && (
                  <span className="inline-block border border-[#8c2720]/50 bg-[#8c2720]/10 px-1.5 py-0.5 rounded-xs font-mono text-[9px] uppercase text-[#7d1f18]">
                    Newly Unlocked
                  </span>
                )}
                <p className="font-display text-sm sm:text-base font-bold text-[#221a0c] leading-snug">
                  {hint.title}
                </p>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#2c2210] break-words">
                  {hint.text}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      {hintError && (
        <div
          role="alert"
          className="rounded-xs border border-noir-crimson/60 bg-[#1c1317] p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
              Hint Request Failed
              {hintError.code ? ` · ${hintError.code}` : ''}
            </p>
            <button
              type="button"
              onClick={onClearHintError}
              className="min-h-[44px] min-w-[44px] px-2.5 font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
            {hintError.message}
          </p>
          {canRequestHint && (
            <button
              type="button"
              onClick={() => void onRequestHint()}
              className="min-h-[44px] px-4 py-2 rounded-xs border border-noir-gold/50 bg-noir-elevated font-mono text-xs uppercase text-noir-gold-soft hover:bg-noir-border/50 cursor-pointer"
            >
              Retry Level {nextLevel}
            </button>
          )}
        </div>
      )}

      {allHintsUnlocked ? (
        <div
          role="status"
          className="rounded-xs border border-noir-gold/45 bg-noir-elevated/80 p-3.5 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="space-y-0.5">
            <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
              All {maxHints} Progressive Hints Unlocked
            </p>
            <p className="text-xs text-noir-muted leading-relaxed">
              Every field guidance clue for this case has been revealed above.
            </p>
          </div>
          <span className="noir-gold-badge font-mono text-[10px] uppercase px-2 py-1 rounded-xs">
            Complete ({maxHints}/{maxHints})
          </span>
        </div>
      ) : (
        isAuthenticated &&
        !isLocked &&
        nextLevel !== null && (
          <div className="pt-1 space-y-3">
            {confirmingUnlock ? (
              <div
                role="region"
                aria-label="Confirm hint unlock"
                className="rounded-xs border border-noir-gold/60 bg-noir-elevated p-4 space-y-3"
              >
                <div className="space-y-1">
                  <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
                    Confirm Hint Reveal · Level {nextLevel} ({nextLevelLabel})
                  </p>
                  <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
                    Unlocking this hint permanently deducts{' '}
                    <strong className="text-[#f3a1a1]">
                      -{penaltyPoints} points
                    </strong>{' '}
                    from your Precision score ({currentLevel + 1} / {maxHints}{' '}
                    hints used). Continue?
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={requestingHint}
                    onClick={() => void handleConfirmRequest()}
                    className="min-h-[44px] px-4 py-2.5 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-noir-gold-soft disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Confirm &amp; Reveal Level {nextLevel} (-{penaltyPoints}{' '}
                    pts)
                  </button>
                  <button
                    type="button"
                    disabled={requestingHint}
                    onClick={() => setConfirmingUnlock(false)}
                    className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-border bg-noir-surface font-mono text-xs uppercase text-noir-muted hover:text-noir-ink cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  disabled={!canRequestHint}
                  onClick={() => {
                    onClearHintError();
                    setConfirmingUnlock(true);
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xs border border-noir-gold/65 bg-noir-elevated text-noir-gold-soft font-semibold text-xs uppercase tracking-wider cursor-pointer transition-colors hover:bg-noir-gold hover:text-[#0d0f14] disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {requestingHint
                    ? `Unlocking Level ${nextLevel} from Server...`
                    : `Request Hint · Level ${nextLevel} (${nextLevelLabel})`}
                </button>
                <p className="font-mono text-[11px] text-noir-muted">
                  Sequential unlock · -{penaltyPoints} pts precision penalty
                </p>
              </div>
            )}
          </div>
        )
      )}
    </section>
  );
};
