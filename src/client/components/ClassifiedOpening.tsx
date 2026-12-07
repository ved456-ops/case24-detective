import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { PublicCaseData } from '../../shared/types/case';
import detectiveDeskBg from '../assets/detective-desk-bg.jpg';
import { SoundToggleButton } from './SoundToggleButton.tsx';

/**
 * Cinematic Classified Case Opening.
 *
 * Steps:
 *  idle      -> manila folder resting on a lamp-lit wooden desk (subtle idle motion)
 *  opening   -> front cover hinges open in 3D, inner document lifts
 *  document  -> case document revealed: THE 9:17 CASE + incident summary + ENTER INVESTIGATION
 *  exiting   -> scene fades out and hands control to the investigation workspace
 *
 * Pure CSS animation (no extra dependencies). Respects prefers-reduced-motion.
 * Shows only public briefing facts — never the culprit or unrevealed evidence.
 */
type OpeningStep = 'idle' | 'opening' | 'document' | 'exiting';

type ClassifiedOpeningProps = {
  caseData: PublicCaseData;
  isAuthenticated: boolean;
  onComplete: () => void;
};

export const OPENING_INCIDENT_SUMMARY =
  'At 9:17 PM, a $4.2M power cell was stolen from Vault Unit B inside Lab 4. Only three people were in the building. Everyone has an excuse. One of them is lying.';

const COVER_OPEN_MS = 950;
const EXIT_MS = 480;

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

const revealDelay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

export const ClassifiedOpening = ({
  caseData,
  isAuthenticated,
  onComplete,
}: ClassifiedOpeningProps) => {
  const [step, setStep] = useState<OpeningStep>('idle');
  const timersRef = useRef<number[]>([]);
  const enterButtonRef = useRef<HTMLButtonElement | null>(null);
  const completedRef = useRef(false);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (step === 'document') {
      const id = window.setTimeout(
        () => enterButtonRef.current?.focus({ preventScroll: true }),
        prefersReducedMotion() ? 0 : 1500
      );
      timersRef.current.push(id);
    }
  }, [step]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const complete = () => {
    if (completedRef.current) {
      return;
    }
    completedRef.current = true;
    onComplete();
  };

  const handleOpenFile = () => {
    if (step !== 'idle') {
      return;
    }
    clearTimers();
    if (prefersReducedMotion()) {
      setStep('document');
      return;
    }
    setStep('opening');
    schedule(() => setStep('document'), COVER_OPEN_MS);
  };

  const handleEnterInvestigation = () => {
    if (step === 'exiting') {
      return;
    }
    clearTimers();
    if (prefersReducedMotion()) {
      complete();
      return;
    }
    setStep('exiting');
    schedule(complete, EXIT_MS);
  };

  const { metadata } = caseData;
  const showFolder = step === 'idle' || step === 'opening';
  const isOpening = step === 'opening';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="classified-opening-title"
      data-opening-step={step}
      className={`noir-opening-screen c24-opening fixed inset-0 z-50 flex flex-col overflow-hidden ${
        step === 'exiting' ? 'noir-opening-screen--exiting' : ''
      }`}
    >
      {/* Atmospheric detective-office layers (Reference Images 2 & 3) */}
      <div
        aria-hidden="true"
        className="c24-desk-photo"
        style={{ backgroundImage: `url(${detectiveDeskBg})` }}
      />
      <div aria-hidden="true" className="c24-desk-scrim" />
      <div
        aria-hidden="true"
        className={`c24-lamp-cone ${step !== 'idle' ? 'c24-lamp-cone--bright' : ''}`}
      />
      <div aria-hidden="true" className="c24-dust" />
      <div aria-hidden="true" className="c24-grain" />

      {/* Top chrome */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-4 pt-3 sm:px-6 sm:pt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden="true" className="c24-rec-dot" />
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#c9a45c]/80 truncate">
            CASE 24 &middot; Night Desk &middot; {metadata.incidentTime}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <SoundToggleButton compact />
          <button
            type="button"
            onClick={handleEnterInvestigation}
            className="min-h-[44px] shrink-0 px-3 py-2 rounded-xs border border-[#3a2c1d] bg-black/40 font-mono text-[10px] uppercase tracking-[0.18em] text-[#b9a88a] hover:text-[#e0c385] hover:border-[#c9a45c]/60 cursor-pointer transition-colors"
          >
            Skip Intro
          </button>
        </div>
      </header>

      {/* Centre stage */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-4 py-4 sm:px-6 overflow-y-auto">
        {showFolder ? (
          <div className="flex flex-col items-center gap-6 sm:gap-8 w-full">
            <div className="c24-folder-wrap">
              <div aria-hidden="true" className="c24-folder-shadow" />
              <div
                className={`c24-folder ${isOpening ? 'c24-folder--opening' : ''}`}
                onClick={handleOpenFile}
              >
                {/* Rear manila panel + index tab */}
                <div aria-hidden="true" className="c24-folder-back" />
                <div aria-hidden="true" className="c24-folder-tab">
                  <span>FILE {metadata.caseNumber}</span>
                </div>

                {/* Document peeking from inside the folder */}
                <div aria-hidden="true" className="c24-folder-paper">
                  <p className="c24-paper-kicker">Meridian Research Institute</p>
                  <p className="c24-paper-title">{metadata.title}</p>
                  <div className="c24-paper-lines">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                </div>

                {/* Front cover (hinges open in 3D — Reference Image 3 styling) */}
                <div className="c24-folder-cover">
                  <div className="c24-cover-front">
                    {/* Black & Red Hazard Header Strip */}
                    <div className="c24-hazard-banner">
                      <div className="flex items-center gap-2.5">
                        <svg
                          viewBox="0 0 36 36"
                          className="w-8 h-8 shrink-0 text-[#c6392c]"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M18 5C11.4 5 6 10.4 6 17c0 3.2.8 6.4 2.1 9.1M18 9c-4.4 0-8 3.6-8 8 0 4.2 1.2 7.8 3.1 10.8M18 13c-2.2 0-4 1.8-4 4 0 4.5 1.7 8.4 4.1 11.4M18 17c0 3.8 1.5 7.2 3.8 9.8M22 17c0-2.2-1.8-4-4-4M26 17c0-4.4-3.6-8-8-8M30 17c0-6.6-5.4-12-12-12M25.5 24.5c1.8-2.3 2.5-4.9 2.5-7.5M22.2 27.6c2.5-2.7 3.8-6.4 3.8-10.6"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="min-w-0">
                          <p className="font-display text-xl sm:text-[22px] font-bold tracking-tight leading-none text-[#f6efe2]">
                            Classified File
                          </p>
                          <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#cbbda4] mt-1 truncate">
                            Secret Detective Case File · Tap to Open
                          </p>
                        </div>
                      </div>
                      <div aria-hidden="true" className="c24-hazard-stripes" />
                    </div>

                    {/* Center Distressed Circular Red Ink Stamp */}
                    <div className="flex-1 flex items-center justify-center px-4 py-2">
                      <div className="c24-circular-stamp">
                        <span className="font-mono text-[9px] uppercase tracking-[0.22em] opacity-80">
                          PRIORITY-1
                        </span>
                        <p className="font-display text-sm sm:text-[15px] font-bold uppercase tracking-[0.06em] leading-tight mt-0.5">
                          CLASSIFIED INVESTIGATION
                        </p>
                        <span className="font-mono text-[8px] uppercase tracking-[0.18em] opacity-75 mt-1">
                          AWAITING REVIEW
                        </span>
                      </div>
                    </div>

                    {/* Crisp White Case Sticker Label */}
                    <div className="c24-case-sticker">
                      <div className="flex items-center gap-2.5">
                        <div
                          aria-hidden="true"
                          className="w-11 h-11 rounded-xs bg-[#18130e] text-[#e6d5b2] flex flex-col items-center justify-center shrink-0 border border-[#5a452a]"
                        >
                          <span className="font-mono text-[8px] uppercase tracking-widest opacity-80">
                            CASE
                          </span>
                          <span className="font-display text-lg font-bold leading-none">
                            24
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8f231e]">
                              CASE 24
                            </p>
                            <span
                              aria-label="Difficulty 4 out of 5"
                              className="text-[10px] tracking-tight text-[#b8322c]"
                            >
                              ★★★★☆
                            </span>
                          </div>
                          <h1
                            id="classified-opening-title"
                            className="font-display text-base sm:text-lg font-bold leading-tight text-[#1a130c]"
                          >
                            CASE {metadata.caseNumber}
                          </h1>
                          <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-[#1f1710]/20 font-mono text-[9px] text-[#524332]">
                            <span className="truncate">Wing B · Lab 4</span>
                            <span className="shrink-0 font-semibold text-[#23190f]">
                              No. 24-0917
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div aria-hidden="true" className="c24-cover-inside" />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 w-full max-w-sm">
              <button
                type="button"
                disabled={isOpening}
                onClick={handleOpenFile}
                className="c24-primary-btn w-full sm:w-auto"
              >
                {isOpening ? 'Unsealing File…' : 'OPEN CLASSIFIED FILE'}
              </button>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#8f8270] text-center">
                {isOpening
                  ? 'Opening case file…'
                  : 'Three people. One liar. Every clue counts.'}
              </p>
            </div>
          </div>
        ) : (
          <article
            aria-labelledby="case-document-title"
            className="c24-document"
          >
            <span aria-hidden="true" className="c24-doc-clip" />
            <span aria-hidden="true" className="c24-doc-stamp">
              CLASSIFIED
            </span>

            <header className="c24-reveal border-b border-[#bfae8c] pb-3 pr-20" style={revealDelay(80)}>
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#6b5d47]">
                Meridian Research Institute &middot; Incident File
              </p>
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[#9e3b33] mt-1">
                CASE 24 &middot; CASE {metadata.caseNumber}
              </p>
            </header>

            <h2
              id="case-document-title"
              className="c24-reveal c24-doc-title"
              style={revealDelay(260)}
            >
              {metadata.title}
            </h2>
            <div aria-hidden="true" className="c24-doc-rule" style={revealDelay(420)} />

            <dl className="c24-reveal c24-doc-meta" style={revealDelay(560)}>
              <div>
                <dt>Date</dt>
                <dd>{metadata.date}</dd>
              </div>
              <div>
                <dt>Time of Incident</dt>
                <dd>{metadata.incidentTime}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt>Location</dt>
                <dd>{metadata.location}</dd>
              </div>
            </dl>

            <blockquote className="c24-reveal c24-doc-summary" style={revealDelay(760)}>
              <p className="c24-doc-summary-label">Incident Summary</p>
              <p>{OPENING_INCIDENT_SUMMARY}</p>
            </blockquote>

            <div className="c24-reveal flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1" style={revealDelay(980)}>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#6b5d47]">
                3 Suspects &middot; {metadata.totalEvidenceCount} Clues &middot; 1 Final Choice
              </p>
              <button
                ref={enterButtonRef}
                type="button"
                disabled={step === 'exiting'}
                onClick={handleEnterInvestigation}
                className="c24-enter-btn"
              >
                {step === 'exiting' ? 'Entering…' : 'ENTER INVESTIGATION →'}
              </button>
            </div>
          </article>
        )}
      </main>

      <footer className="relative z-10 w-full max-w-5xl mx-auto px-4 pb-4 sm:px-6 text-center">
        {!isAuthenticated ? (
          <p className="font-mono text-[11px] text-[#e3b2a8]/85">
            Guest Preview Mode — Sign in to Reddit to open clues and save your
            game.
          </p>
        ) : (
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#7d715f]">
            {metadata.date} &middot; Vault Unit B Containment File
          </p>
        )}
      </footer>
    </div>
  );
};
