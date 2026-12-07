import { useState } from 'react';
import type { FinalVerdictResult } from '../../shared/types/session';
import {
  buildShareableResultFromVerdict,
  shareDetectiveResult,
  type NativeShareHandler,
  type ShareResultOutcome,
} from '../utils/shareResult.ts';

type ShareResultPanelProps = {
  caseTitle: string;
  finalVerdict: FinalVerdictResult;
  rank?: number | null | undefined;
  totalPlayers?: number | undefined;
  onNativeShare?: NativeShareHandler | undefined;
  onViewLeaderboard?: (() => void) | undefined;
};

export const ShareResultPanel = ({
  caseTitle,
  finalVerdict,
  rank,
  totalPlayers,
  onNativeShare,
  onViewLeaderboard,
}: ShareResultPanelProps) => {
  const [sharing, setSharing] = useState(false);
  const [feedback, setFeedback] = useState<ShareResultOutcome | null>(null);

  const shareText = buildShareableResultFromVerdict(
    caseTitle,
    finalVerdict,
    rank,
    totalPlayers
  );

  const handleShare = async (preferCopyOnly: boolean) => {
    if (sharing) {
      return;
    }
    setSharing(true);
    setFeedback(null);
    try {
      const outcome = await shareDetectiveResult(shareText, {
        title: `CASE 24 — ${caseTitle}`,
        preferCopyOnly,
        devvitShare: onNativeShare,
      });
      setFeedback(outcome);
    } finally {
      setSharing(false);
    }
  };

  return (
    <section
      aria-labelledby="share-result-heading"
      className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4 border border-noir-gold/45"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-noir-border pb-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
            Spoiler-Free Detective Dispatch
          </p>
          <h3
            id="share-result-heading"
            className="font-display text-lg sm:text-xl font-bold text-noir-ink mt-0.5"
          >
            Share Your Verified Result
          </h3>
        </div>
        <span className="border border-noir-border bg-noir-elevated font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs text-noir-muted">
          Zero Spoilers Included
        </span>
      </div>

      <pre
        aria-label="Spoiler-free shareable result preview"
        className="rounded-xs border border-noir-border bg-noir-bg/85 p-3.5 sm:p-4 font-mono text-xs sm:text-[13px] text-noir-ink whitespace-pre-wrap break-words leading-relaxed"
      >
        {shareText}
      </pre>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={sharing}
          onClick={() => void handleShare(false)}
          className="min-h-[44px] px-5 py-2.5 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-noir-gold-soft disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sharing ? 'Preparing Share...' : 'Share My Result'}
        </button>

        <button
          type="button"
          disabled={sharing}
          onClick={() => void handleShare(true)}
          className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-ink hover:border-noir-gold/55 cursor-pointer disabled:opacity-50"
        >
          Copy Result Text
        </button>

        {onViewLeaderboard && (
          <button
            type="button"
            onClick={onViewLeaderboard}
            className="min-h-[44px] px-4 py-2.5 rounded-xs border border-noir-gold/50 bg-noir-surface font-mono text-xs uppercase text-noir-gold-soft hover:bg-noir-elevated cursor-pointer"
          >
            View Leaderboard →
          </button>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.ok ? 'status' : 'alert'}
          aria-live="polite"
          className={`rounded-xs border px-3.5 py-2.5 font-mono text-xs flex flex-wrap items-center justify-between gap-2 ${
            feedback.ok
              ? 'border-noir-gold/55 bg-noir-elevated text-noir-gold-soft'
              : feedback.cancelled
                ? 'border-noir-border bg-noir-elevated text-noir-muted'
                : 'border-noir-crimson/55 bg-[#1c1317] text-[#f3a1a1]'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="min-h-[44px] min-w-[44px] px-2 font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </section>
  );
};
