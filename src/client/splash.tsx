import './index.css';

import {
  context,
  requestExpandedMode,
  showToast,
} from '@devvit/web/client';
import { StrictMode, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { HealthResponse } from '../shared/types/health';
import { DossierSeal } from './components/DossierSeal';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: HealthResponse }
  | { status: 'error'; message: string };

const getSafeContextUsername = (): string | null => {
  try {
    return context.username ?? null;
  } catch {
    return null;
  }
};

export const Splash = () => {
  const [health, setHealth] = useState<LoadState>({ status: 'loading' });
  const fallbackUsername = getSafeContextUsername();

  useEffect(() => {
    let active = true;
    const loadHealth = async () => {
      try {
        const res = await fetch('/api/health');
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as HealthResponse;
        if (active) {
          setHealth({ status: 'ready', data });
        }
      } catch (error) {
        if (active) {
          setHealth({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Unable to reach case server',
          });
        }
      }
    };

    void loadHealth();
    return () => {
      active = false;
    };
  }, []);

  const isAuthenticated =
    health.status === 'ready'
      ? health.data.isAuthenticated
      : Boolean(fallbackUsername);
  const detectiveName =
    health.status === 'ready' ? health.data.username : fallbackUsername;

  const handleOpenCase = (event: MouseEvent<HTMLButtonElement>) => {
    try {
      const maybePromise = requestExpandedMode(event.nativeEvent, 'game');
      void Promise.resolve(maybePromise).catch(() => {
        showToast('Unable to open expanded case view.');
      });
    } catch {
      showToast('Unable to open expanded case view.');
    }
  };

  return (
    <main className="noir-shell justify-between p-4 sm:p-6">
      <header className="flex items-center justify-between gap-2 border-b border-noir-border pb-3">
        <div className="flex items-center gap-3">
          <DossierSeal />
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-noir-gold">
              CASE 24 · DAILY DETECTIVE
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-noir-ink leading-tight">
              THE 9:17 CASE
            </h1>
          </div>
        </div>
        <span className="noir-stamp font-mono text-[10px] uppercase px-2.5 py-1 rounded-xs shrink-0">
          FILE #01
        </span>
      </header>

      <section className="noir-dossier-card rounded-sm p-4 sm:p-5 my-3 flex-1 flex flex-col justify-center gap-3">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-noir-muted">
          <span className="noir-gold-badge px-2 py-0.5 rounded-xs uppercase">
            21:17:04 · LAB 4
          </span>
          <span>Meridian Research Institute · Wing B</span>
        </div>

        <p className="text-sm sm:text-[15px] leading-relaxed text-noir-ink/90">
          An experimental cryogenic prototype vanished from Vault Unit B at
          exactly <span className="font-mono text-noir-gold">9:17 PM</span>.
          Three occupants were inside the building. All three have alibis—one of
          them is lying.
        </p>

        <div className="border-t border-noir-border/80 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          {health.status === 'loading' && (
            <span className="text-noir-muted">
              Connecting to case server...
            </span>
          )}
          {health.status === 'error' && (
            <span className="text-noir-crimson">
              Server check failed ({health.message})
            </span>
          )}
          {health.status === 'ready' && isAuthenticated && (
            <span className="text-noir-gold-soft">
              Detective: u/{detectiveName ?? 'redditor'}
            </span>
          )}
          {health.status === 'ready' && !isAuthenticated && (
            <span className="text-noir-muted">
              Guest Preview — Sign in to Reddit to inspect forensic reports,
              save progress, and submit your verdict.
            </span>
          )}
        </div>
      </section>

      <footer className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-noir-muted">
          Every clue matters. One final accusation.
        </p>
        <button
          type="button"
          onClick={handleOpenCase}
          className="min-h-[44px] px-5 py-2.5 rounded-xs bg-noir-gold text-[#0d0f14] font-semibold text-sm tracking-wide uppercase cursor-pointer transition-colors hover:bg-noir-gold-soft active:opacity-90"
        >
          {isAuthenticated
            ? 'Open Case File'
            : 'Preview Case File (Guest Mode)'}
        </button>
      </footer>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
