import type { PublicCaseData } from '../../shared/types/case';
import type {
  FinalVerdictResult,
  LeaderboardEntry,
  LeaderboardResponse,
} from '../../shared/types/session';

type LeaderboardViewProps = {
  caseData: PublicCaseData;
  isAuthenticated: boolean;
  finalVerdict: FinalVerdictResult | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  leaderboard: LeaderboardResponse | null;
  error: string | null;
  onRefresh: () => Promise<void>;
  onLoadPage: (offset: number) => Promise<void>;
  onGoToAccusation: () => void;
};

const gradeBadgeClass = (grade: LeaderboardEntry['grade']): string => {
  switch (grade) {
    case 'S':
      return 'border-noir-gold bg-noir-elevated text-noir-gold-soft';
    case 'A':
      return 'border-noir-gold/55 bg-noir-surface text-noir-gold-soft';
    case 'B':
      return 'border-noir-border bg-noir-surface text-noir-ink';
    case 'C':
      return 'border-noir-crimson/55 bg-[#211319] text-[#f3a1a1]';
  }
};

export const LeaderboardView = ({
  caseData,
  isAuthenticated,
  finalVerdict,
  status,
  leaderboard,
  error,
  onRefresh,
  onLoadPage,
  onGoToAccusation,
}: LeaderboardViewProps) => {
  const isLoading = status === 'loading';
  const entries = leaderboard?.entries ?? [];
  const totalPlayers = leaderboard?.totalPlayers ?? 0;
  const offset = leaderboard?.offset ?? 0;
  const limit = leaderboard?.limit ?? 20;
  const hasMore = leaderboard?.hasMore ?? false;
  const currentPlayer = leaderboard?.currentPlayer ?? null;

  const rangeStart = entries.length > 0 ? offset + 1 : 0;
  const rangeEnd = offset + entries.length;

  return (
    <div className="space-y-5 min-w-0">
      <section
        aria-labelledby="leaderboard-heading"
        className="noir-dossier-card rounded-sm p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-noir-border pb-3.5">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold">
              Server-Authoritative Rankings &middot; {caseData.metadata.caseNumber}
            </p>
            <h2
              id="leaderboard-heading"
              className="font-display text-xl sm:text-2xl font-bold text-noir-ink mt-0.5"
            >
              {caseData.metadata.title} · Leaderboard
            </h2>
            <p className="text-xs text-noir-muted mt-1 leading-relaxed">
              Ranked by verified detective score (1,000 max), then earliest
              completion time. Only completed investigations appear here.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {leaderboard && (
              <span className="noir-gold-badge font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs">
                {totalPlayers} {totalPlayers === 1 ? 'Detective' : 'Detectives'}
              </span>
            )}
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void onRefresh()}
              className="min-h-[44px] px-3.5 py-2 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-ink hover:border-noir-gold/55 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {!isAuthenticated ? (
          <div
            role="note"
            className="rounded-xs border border-noir-crimson/45 bg-[#1c1317] p-3.5 space-y-1"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
              Guest Preview Mode · Read-Only Leaderboard
            </p>
            <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
              Sign in to Reddit and complete THE 9:17 CASE to record your
              verified score and appear on the leaderboard.
            </p>
          </div>
        ) : currentPlayer ? (
          <div
            aria-label="Your leaderboard position"
            className="rounded-xs border border-noir-gold/70 bg-noir-elevated p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-noir-gold">
                Your Verified Position
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-xl sm:text-2xl font-bold text-noir-gold-soft">
                  #{currentPlayer.rank}
                </span>
                <span className="font-mono text-xs text-noir-muted">
                  of {totalPlayers}
                </span>
                <span className="font-mono text-xs text-noir-ink font-semibold truncate">
                  {currentPlayer.displayName}
                </span>
              </div>
              <p className="font-mono text-xs text-noir-muted">
                Score:{' '}
                <strong className="text-noir-ink">
                  {currentPlayer.totalScore}/1000
                </strong>{' '}
                &middot; Grade{' '}
                <strong className="text-noir-gold-soft">
                  {currentPlayer.grade}
                </strong>{' '}
                &middot; {currentPlayer.verdict}
              </p>
            </div>

            {finalVerdict && (
              <button
                type="button"
                onClick={onGoToAccusation}
                className="min-h-[44px] px-4 py-2 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-noir-gold-soft shrink-0"
              >
                View Report &amp; Share
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-xs border border-noir-border bg-noir-surface/80 p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
                Not Ranked Yet
              </p>
              <p className="text-xs text-noir-muted leading-relaxed">
                Submit your Final Accusation to lock in a server-verified score
                and claim your rank on the board.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToAccusation}
              className="min-h-[44px] px-4 py-2 rounded-xs border border-noir-gold/55 bg-noir-elevated font-mono text-xs uppercase text-noir-gold-soft hover:bg-noir-gold hover:text-[#0d0f14] cursor-pointer shrink-0"
            >
              Go to Final Accusation →
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xs border border-noir-crimson/60 bg-[#1c1317] p-4 space-y-2.5"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-[#f3a1a1]">
              Unable to Load Leaderboard
            </p>
            <p className="text-xs sm:text-sm text-noir-ink/90 leading-relaxed">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void onRefresh()}
              className="min-h-[44px] px-4 py-2 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-xs uppercase tracking-wider cursor-pointer hover:bg-noir-gold-soft"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && !leaderboard && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xs border border-noir-border bg-noir-surface/60 p-6 text-center space-y-2.5"
          >
            <div
              aria-hidden="true"
              className="mx-auto w-6 h-6 rounded-full border-2 border-noir-gold border-t-transparent animate-spin"
            />
            <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
              Loading Verified Standings...
            </p>
          </div>
        )}

        {!isLoading && !error && leaderboard && entries.length === 0 && (
          <div className="rounded-xs border border-dashed border-noir-border bg-noir-surface/60 p-6 text-center space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-wider text-noir-gold-soft">
              No Completed Cases Recorded Yet
            </p>
            <p className="text-xs sm:text-sm text-noir-muted max-w-md mx-auto leading-relaxed">
              No detectives have closed {caseData.metadata.title} yet. Complete
              your investigation and submit a Final Accusation to set the top
              score.
            </p>
          </div>
        )}

        {entries.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-noir-muted">
              <span>
                Showing #{rangeStart}–#{rangeEnd} of {totalPlayers}
              </span>
              <span>Sorted by Score &rarr; Completion Time</span>
            </div>

            <ol
              aria-label="Ranked detective standings"
              className="space-y-2"
            >
              {entries.map((entry) => (
                <li
                  key={`${entry.rank}-${entry.completedAt}-${entry.displayName}`}
                  data-leaderboard-rank={entry.rank}
                  data-current-user={entry.isCurrentUser ? 'true' : 'false'}
                  className={`rounded-xs border p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2.5 min-w-0 ${
                    entry.isCurrentUser
                      ? 'border-noir-gold bg-noir-elevated'
                      : 'border-noir-border bg-noir-surface'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono text-sm sm:text-base font-bold w-9 shrink-0 ${
                        entry.rank <= 3
                          ? 'text-noir-gold-soft'
                          : 'text-noir-muted'
                      }`}
                    >
                      #{entry.rank}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-mono text-xs sm:text-sm font-semibold text-noir-ink truncate">
                          {entry.displayName}
                        </span>
                        {entry.isCurrentUser && (
                          <span className="noir-gold-badge font-mono text-[9px] uppercase px-1.5 py-0.5 rounded-xs shrink-0">
                            You
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-[10px] uppercase text-noir-muted">
                        {entry.verdict}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 font-mono">
                    <span
                      className={`px-2 py-0.5 rounded-xs border text-xs font-bold ${gradeBadgeClass(
                        entry.grade
                      )}`}
                    >
                      Grade {entry.grade}
                    </span>
                    <div className="text-right min-w-[68px]">
                      <span className="text-sm sm:text-base font-bold text-noir-ink">
                        {entry.totalScore}
                      </span>
                      <span className="text-[10px] text-noir-muted">/1000</span>
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            {(offset > 0 || hasMore) && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-noir-border">
                <button
                  type="button"
                  disabled={isLoading || offset === 0}
                  onClick={() => void onLoadPage(Math.max(0, offset - limit))}
                  className="min-h-[44px] px-4 py-2 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-ink hover:border-noir-gold/55 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ← Previous
                </button>
                <span className="font-mono text-[11px] text-noir-muted">
                  Page {Math.floor(offset / limit) + 1} of{' '}
                  {Math.max(1, Math.ceil(totalPlayers / limit))}
                </span>
                <button
                  type="button"
                  disabled={isLoading || !hasMore}
                  onClick={() => void onLoadPage(offset + limit)}
                  className="min-h-[44px] px-4 py-2 rounded-xs border border-noir-border bg-noir-elevated font-mono text-xs uppercase text-noir-ink hover:border-noir-gold/55 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
