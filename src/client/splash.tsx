import './index.css';

import {
  context,
  requestExpandedMode,
  showToast,
} from '@devvit/web/client';
import {
  StrictMode,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import { createRoot } from 'react-dom/client';
import type { HealthResponse } from '../shared/types/health';
import corkboardBg from './assets/corkboard-bg.jpg';
import detectiveDeskBg from './assets/detective-desk-bg.jpg';
import labSceneBg from './assets/lab-scene-bg.jpg';
import { noirSoundtrack } from './audio/noirSoundtrack.ts';
import { SoundToggleButton } from './components/SoundToggleButton.tsx';
import { getSuspectPortraitByIndex } from './utils/suspectPortraits.ts';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: HealthResponse }
  | { status: 'error'; message: string };

type PublicSuspectPreview = {
  name: string;
  role: string;
  alibiTeaser: string;
  portraitIndex: number;
};

const SUSPECT_PREVIEWS: readonly PublicSuspectPreview[] = [
  {
    name: 'Dr. Arthur Miller',
    role: 'Head Scientist',
    alibiTeaser:
      'Says he locked the lab at 9:00 PM and stayed on a live video call downstairs.',
    portraitIndex: 0,
  },
  {
    name: 'Sarah Vance',
    role: 'Lab Assistant',
    alibiTeaser:
      'Says she went to the 2nd-floor Library at 8:55 PM and never stepped outside.',
    portraitIndex: 1,
  },
  {
    name: 'James Mercer',
    role: 'Security Guard',
    alibiTeaser:
      'Says he sat at the 1st-floor desk all night watching an empty hallway camera.',
    portraitIndex: 2,
  },
];

const CHAPTERS = [
  { id: 'act-1', code: '01', label: 'Title Menu', targetProgress: 0 },
  { id: 'act-2', code: '02', label: 'Corkboard', targetProgress: 0.45 },
  { id: 'act-3', code: '03', label: 'Crime Room', targetProgress: 0.75 },
  { id: 'act-4', code: '04', label: 'Enter Case', targetProgress: 0.98 },
] as const;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

const rangeProgress = (p: number, start: number, end: number): number =>
  clamp01((p - start) / Math.max(0.0001, end - start));

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

const getSafeContextUsername = (): string | null => {
  try {
    return context.username ?? null;
  } catch {
    return null;
  }
};

const isRunningInsideDevvitFrame = (): boolean => {
  try {
    return Boolean(context.postId);
  } catch {
    return false;
  }
};

export const Splash = () => {
  const [health, setHealth] = useState<LoadState>({ status: 'loading' });
  const [progress, setProgress] = useState(0);
  const [cursorNorm, setCursorNorm] = useState({ x: 0, y: 0 });
  const [launching, setLaunching] = useState(false);

  const fallbackUsername = getSafeContextUsername();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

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

  // Keyboard shortcut: press Enter on Title Screen to launch game
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === 'Enter' &&
        document.activeElement === document.body &&
        !isRunningInsideDevvitFrame()
      ) {
        noirSoundtrack.playSfx('stamp');
        setLaunching(true);
        window.setTimeout(() => {
          window.location.assign('/game.html');
        }, 420);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // 60fps Lerped Scroll Scrubbing + 3D Mouse Cursor Tracking
  useEffect(() => {
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl || typeof window === 'undefined') {
      return;
    }

    let targetP = 0;
    let smoothP = 0;
    let targetNx = 0;
    let targetNy = 0;
    let smoothNx = 0;
    let smoothNy = 0;
    let targetMouseX = window.innerWidth * 0.5;
    let targetMouseY = window.innerHeight * 0.4;
    let ringX = targetMouseX;
    let ringY = targetMouseY;
    let rafId = 0;

    const readTargetScroll = () => {
      const maxScroll = Math.max(
        1,
        scrollEl.scrollHeight - scrollEl.clientHeight
      );
      targetP = clamp01(scrollEl.scrollTop / maxScroll);
    };

    const tick = () => {
      let keepRunning = false;

      const dp = targetP - smoothP;
      if (Math.abs(dp) > 0.0004) {
        smoothP += dp * 0.14;
        setProgress(smoothP);
        keepRunning = true;
      } else if (smoothP !== targetP) {
        smoothP = targetP;
        setProgress(smoothP);
      }

      const dnx = targetNx - smoothNx;
      const dny = targetNy - smoothNy;
      if (Math.abs(dnx) > 0.002 || Math.abs(dny) > 0.002) {
        smoothNx += dnx * 0.14;
        smoothNy += dny * 0.14;
        setCursorNorm({ x: smoothNx, y: smoothNy });
        keepRunning = true;
      }

      const drx = targetMouseX - ringX;
      const dry = targetMouseY - ringY;
      if (Math.abs(drx) > 0.3 || Math.abs(dry) > 0.3) {
        ringX += drx * 0.2;
        ringY += dry * 0.2;
        if (ringRef.current) {
          const half = ringRef.current.classList.contains(
            'c24-cursor-ring--active'
          )
            ? 28
            : 18;
          ringRef.current.style.transform = `translate3d(${(ringX - half).toFixed(1)}px, ${(ringY - half).toFixed(1)}px, 0)`;
        }
        keepRunning = true;
      }

      rafId = keepRunning ? window.requestAnimationFrame(tick) : 0;
    };

    const kickLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => {
      readTargetScroll();
      kickLoop();
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetMouseX = event.clientX;
      targetMouseY = event.clientY;
      targetNx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetNy = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;

      if (spotlightRef.current) {
        spotlightRef.current.style.setProperty('--mx', `${targetMouseX}px`);
        spotlightRef.current.style.setProperty('--my', `${targetMouseY}px`);
      }

      if (ringRef.current) {
        const target = event.target as HTMLElement | null;
        const interactive = Boolean(
          target &&
            typeof target.closest === 'function' &&
            target.closest('button, a, [role="button"]')
        );
        ringRef.current.classList.toggle('c24-cursor-ring--active', interactive);
      }

      kickLoop();
    };

    readTargetScroll();
    setProgress(targetP);

    scrollEl.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });

    return () => {
      scrollEl.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const scrollToProgress = (target: number) => {
    noirSoundtrack.playSfx('paper');
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl) {
      return;
    }
    const maxScroll = Math.max(
      1,
      scrollEl.scrollHeight - scrollEl.clientHeight
    );
    scrollEl.scrollTo({
      top: clamp01(target) * maxScroll,
      behavior: 'smooth',
    });
  };

  const isAuthenticated =
    health.status === 'ready'
      ? health.data.isAuthenticated
      : Boolean(fallbackUsername);
  const detectiveName =
    health.status === 'ready' ? health.data.username : fallbackUsername;

  const launchToUrl = (event: MouseEvent<HTMLElement>, url: string) => {
    if (launching) {
      return;
    }
    noirSoundtrack.playSfx('stamp');

    if (isRunningInsideDevvitFrame()) {
      try {
        const maybePromise = requestExpandedMode(event.nativeEvent, 'game');
        void Promise.resolve(maybePromise).catch(() => {
          showToast('Unable to open expanded case view.');
        });
        return;
      } catch {
        // Fall through to standalone shutter navigation
      }
    }

    setLaunching(true);
    window.setTimeout(() => {
      window.location.assign(url);
    }, 420);
  };

  // 4-Act Scroll Choreography Math
  const act1Scrub = rangeProgress(progress, 0, 0.26);
  const act1FadeOut = 1 - rangeProgress(progress, 0.24, 0.34);
  const folderCoverAngle =
    -easeOutCubic(rangeProgress(progress, 0.04, 0.24)) * 132;
  const folderZoom = 1 + easeOutCubic(act1Scrub) * 0.22;
  const folderShiftX = -easeOutCubic(act1Scrub) * 44;

  const act2Enter = easeOutCubic(rangeProgress(progress, 0.23, 0.35));
  const act2Exit = rangeProgress(progress, 0.6, 0.7);
  const act2Opacity = clamp01(act2Enter * (1 - act2Exit));
  const act2DiagonalInset = (1 - act2Enter) * 100;
  const redStringProgress = easeOutCubic(rangeProgress(progress, 0.36, 0.56));

  const act3Enter = easeOutCubic(rangeProgress(progress, 0.58, 0.72));
  const act3Exit = rangeProgress(progress, 0.85, 0.93);
  const act3CircleRadius = act3Enter * 135;
  const act3CamScale = 1.24 - act3Enter * 0.2 + act3Exit * 0.14;

  const act4Enter = easeOutCubic(rangeProgress(progress, 0.84, 0.95));

  const activeActIndex =
    progress < 0.26 ? 0 : progress < 0.6 ? 1 : progress < 0.85 ? 2 : 3;

  const cursorTiltX = (-cursorNorm.y * 12).toFixed(2);
  const cursorTiltY = (cursorNorm.x * 15).toFixed(2);
  const cursorPanX = (-cursorNorm.x * 22).toFixed(1);
  const cursorPanY = (-cursorNorm.y * 16).toFixed(1);
  const sheenX = Math.round((cursorNorm.x * 0.5 + 0.5) * 100);
  const sheenY = Math.round((cursorNorm.y * 0.5 + 0.5) * 100);

  return (
    <div
      ref={scrollContainerRef}
      className="c24-landing-scroll text-noir-ink select-none"
    >
      {/* Top Glowing Crimson-Gold Scroll Thread */}
      <div
        aria-hidden="true"
        className="c24-scroll-thread"
        style={{ transform: `scaleX(${progress.toFixed(4)})` }}
      />

      {/* Mouse-Cursor Detective Flashlight + Trailing Gold Reticle */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="c24-cursor-spotlight"
      />
      <div ref={ringRef} aria-hidden="true" className="c24-cursor-ring" />

      {/* Iris Launch Shutter */}
      <div
        aria-hidden="true"
        className={`c24-launch-shutter ${
          launching ? 'c24-launch-shutter--closing' : ''
        }`}
      />

      <div className="relative h-[420vh] w-full">
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#080604]">
          {/* Top Game Corner HUD (Audio + Player Badge ONLY — zero website navbar feel!) */}
          <div className="absolute top-3.5 left-4 right-4 sm:left-6 sm:right-6 z-50 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-sm border border-[#5a4429]/80 bg-[#120c07]/85 backdrop-blur-xs shadow-[0_6px_18px_rgba(0,0,0,0.7)]">
              <span aria-hidden="true" className="c24-rec-dot" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-noir-gold-soft">
                {isAuthenticated
                  ? `DETECTIVE u/${detectiveName ?? 'PLAYER'}`
                  : 'GUEST DETECTIVE'}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <SoundToggleButton compact />
            </div>
          </div>

          {/* Right-Edge Game Scene Selector */}
          <nav
            aria-label="Game preview scenes"
            className="hidden sm:flex fixed right-4 top-1/2 -translate-y-1/2 z-50 flex-col gap-2.5"
          >
            {CHAPTERS.map((chap, idx) => {
              const isActive = idx === activeActIndex;
              return (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => scrollToProgress(chap.targetProgress)}
                  className={`group flex items-center justify-end gap-2 cursor-pointer transition-all ${
                    isActive ? 'opacity-100' : 'opacity-55 hover:opacity-95'
                  }`}
                >
                  <span
                    className={`font-mono text-[9px] uppercase tracking-[0.18em] px-2 py-0.5 rounded-xs border transition-all ${
                      isActive
                        ? 'border-noir-gold/80 bg-[#1a120a]/90 text-noir-gold-soft'
                        : 'border-transparent text-noir-muted group-hover:text-noir-ink'
                    }`}
                  >
                    {chap.code} {chap.label}
                  </span>
                  <span
                    className={`rounded-full transition-all ${
                      isActive
                        ? 'w-3 h-3 bg-noir-gold shadow-[0_0_12px_rgba(210,168,90,0.9)]'
                        : 'w-2 h-2 bg-noir-border group-hover:bg-noir-gold-soft'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* ===============================================================
              ACT 1 (0% -> 28%): VIDEO GAME TITLE SCREEN & 3D DESK DIORAMA
              =============================================================== */}
          <section
            aria-label="CASE 24 Title Screen"
            style={{
              opacity: act1FadeOut,
              pointerEvents: progress < 0.3 ? 'auto' : 'none',
            }}
            className="absolute inset-0 z-10 flex items-center justify-center px-4 sm:px-8 pt-14 pb-14"
          >
            <div
              aria-hidden="true"
              className="c24-desk-photo"
              style={{
                backgroundImage: `url(${detectiveDeskBg})`,
                transform: `translate3d(${cursorPanX}px, ${cursorPanY}px, 0) scale(${(
                  1.07 +
                  act1Scrub * 0.22
                ).toFixed(3)})`,
              }}
            />
            <div aria-hidden="true" className="c24-rain-layer" />
            <div aria-hidden="true" className="c24-desk-scrim" />
            <div aria-hidden="true" className="c24-lamp-cone" />
            <div aria-hidden="true" className="c24-dust" />

            <div className="relative z-10 mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 items-center">
              {/* Left: Authentic Video Game Logo Lockup + Main Menu Stack */}
              <div
                style={{
                  transform: `translate3d(${(-act1Scrub * 90).toFixed(1)}px, ${(-act1Scrub * 45).toFixed(1)}px, 0)`,
                  opacity: clamp01(1 - act1Scrub * 1.35),
                }}
                className="flex flex-col items-center lg:items-start text-center lg:text-left space-y-5"
              >
                {/* Crime-Tape Episode Ribbon */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xs bg-[#9e231c] border border-[#f28b82]/60 shadow-[0_6px_18px_rgba(0,0,0,0.7)] -rotate-1">
                  <span className="font-mono text-[10px] font-extrabold uppercase tracking-[0.24em] text-[#fff4ea]">
                    DAILY MYSTERY GAME · EPISODE #01
                  </span>
                </div>

                {/* Embossed Metallic Noir Game Title */}
                <div className="space-y-1">
                  <h1 className="font-display text-5xl sm:text-7xl font-bold tracking-tight leading-none bg-gradient-to-b from-[#fff5dc] via-[#e8c274] to-[#a87c34] bg-clip-text text-transparent drop-shadow-[0_10px_24px_rgba(0,0,0,0.95)]">
                    CASE 24
                  </h1>
                  <p className="font-mono text-sm sm:text-lg font-bold uppercase tracking-[0.34em] text-[#f3dfd0]">
                    THE 9:17 CASE
                  </p>
                </div>

                {/* Short Punchy Game Tagline */}
                <p className="text-xs sm:text-sm text-[#dfd2bc] max-w-md leading-relaxed bg-[#140e09]/75 border-l-2 border-noir-gold px-3.5 py-2 rounded-r-xs">
                  9:17 PM — Vault Unit B is empty. Three suspects are locked in
                  the building.{' '}
                  <strong className="text-[#f5a39b]">
                    Find the clues. Catch the liar.
                  </strong>
                </p>

                {/* Chunky Video-Game Main Menu Buttons */}
                <div className="w-full max-w-xs space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={(e) => launchToUrl(e, '/game.html')}
                    className="c24-game-btn-gold w-full min-h-[52px] px-6 py-3.5 text-xs sm:text-sm justify-between"
                  >
                    <span>▶ PLAY EPISODE #01</span>
                    <span className="px-1.5 py-0.5 rounded-xs bg-black/25 text-[9px] font-mono">
                      ENTER
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) =>
                      launchToUrl(e, '/game.html?tab=leaderboard')
                    }
                    className="w-full min-h-[46px] px-5 py-2.5 rounded-sm border-2 border-[#5c4428] bg-[#18110b]/90 hover:border-noir-gold hover:bg-[#231910] font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#ebd5ad] flex items-center justify-between cursor-pointer shadow-[0_6px_16px_rgba(0,0,0,0.65)] transition-all"
                  >
                    <span>★ DETECTIVE RANKS</span>
                    <span className="text-noir-gold">→</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToProgress(0.45)}
                    className="w-full min-h-[42px] px-5 py-2 rounded-sm border border-[#3e2e1c] bg-black/55 hover:border-noir-gold/60 font-mono text-[11px] uppercase tracking-[0.16em] text-noir-muted hover:text-noir-ink flex items-center justify-between cursor-pointer transition-all"
                  >
                    <span>↓ CASE TRAILER (SCROLL)</span>
                    <span>⌄</span>
                  </button>
                </div>
              </div>

              {/* Right: Interactive 3D Desk Diorama (Fanned Polaroids + Scroll-Opening Case Folder) */}
              <div className="c24-tilt-stage relative hidden sm:flex justify-center lg:justify-end">
                {/* Fanned Square Suspect Polaroids Peeking From Behind the Folder */}
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${(Number(cursorPanX) * -0.5).toFixed(1)}px, ${(Number(cursorPanY) * -0.5).toFixed(1)}px, 0) rotate(-13deg)`,
                  }}
                  className="hidden lg:block absolute left-2 top-3 w-28 noir-polaroid z-0"
                >
                  <span className="noir-red-pin absolute -top-2 left-1/2 -translate-x-1/2" />
                  <div className="w-full aspect-square overflow-hidden">
                    <img
                      src={getSuspectPortraitByIndex(0)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translate3d(${(Number(cursorPanX) * -0.4).toFixed(1)}px, ${(Number(cursorPanY) * -0.4).toFixed(1)}px, 0) rotate(-6deg)`,
                  }}
                  className="hidden lg:block absolute left-6 bottom-5 w-28 noir-polaroid z-0"
                >
                  <span className="noir-red-pin absolute -top-2 left-1/2 -translate-x-1/2" />
                  <div className="w-full aspect-square overflow-hidden">
                    <img
                      src={getSuspectPortraitByIndex(1)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* 3D Classified Folder */}
                <div
                  onClick={(e) => launchToUrl(e, '/game.html')}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      window.location.assign('/game.html');
                    }
                  }}
                  aria-label="Open Classified Case Folder"
                  style={
                    {
                      transform: `translate3d(${folderShiftX.toFixed(1)}px, 0, 0) scale(${folderZoom.toFixed(3)}) rotateX(${cursorTiltX}deg) rotateY(${cursorTiltY}deg)`,
                      '--sheen-x': `${sheenX}%`,
                      '--sheen-y': `${sheenY}%`,
                    } as CSSProperties
                  }
                  className="c24-tilt-folder relative z-10 w-[275px] sm:w-[320px] aspect-[4/4.65] cursor-pointer"
                >
                  {/* Inner Case File Sheet Revealed as You Scroll */}
                  <div className="absolute inset-0 rounded-sm bg-gradient-to-br from-[#a9824f] to-[#6f512c] border border-[#e7ca96]/45 shadow-[0_30px_70px_rgba(0,0,0,0.9)] p-3.5 flex flex-col justify-between">
                    <div className="h-full rounded-xs bg-[#efe4ce] border border-[#bfa882] p-4 flex flex-col justify-between text-[#1c150e] shadow-inner">
                      <div className="space-y-1.5">
                        <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#8f241e] font-bold">
                          EPISODE #01 · BRIEFING
                        </p>
                        <p className="font-display text-xl font-bold leading-tight">
                          THE 9:17 PM THEFT
                        </p>
                        <div className="h-0.5 w-14 bg-[#8f241e]" />
                        <p className="text-xs leading-relaxed text-[#3a2e20] pt-1">
                          At 9:17 PM, a $4.2M power cell vanished from Vault
                          Unit B. Keep scrolling to see the suspects on the
                          corkboard!
                        </p>
                      </div>
                      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#8f241e]">
                        ▶ CLICK FOLDER TO PLAY
                      </p>
                    </div>
                  </div>

                  {/* 3D Hinged Front Cover */}
                  <div
                    style={{
                      transformOrigin: 'left center',
                      transformStyle: 'preserve-3d',
                      transform: `rotateY(${folderCoverAngle.toFixed(1)}deg)`,
                    }}
                    className="absolute inset-0 rounded-sm overflow-hidden border border-[#f5ddb0]/60 bg-gradient-to-br from-[#d7b27b] via-[#c1975e] to-[#9b7442] shadow-[0_24px_50px_rgba(0,0,0,0.8)] flex flex-col justify-between"
                  >
                    <div aria-hidden="true" className="c24-tilt-sheen" />

                    <div className="c24-hazard-banner">
                      <div className="flex items-center gap-2.5">
                        <svg
                          viewBox="0 0 36 36"
                          className="w-7 h-7 shrink-0 text-[#c6392c]"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M18 5C11.4 5 6 10.4 6 17c0 3.2.8 6.4 2.1 9.1M18 9c-4.4 0-8 3.6-8 8 0 4.2 1.2 7.8 3.1 10.8M18 13c-2.2 0-4 1.8-4 4 0 4.5 1.7 8.4 4.1 11.4M18 17c0 3.8 1.5 7.2 3.8 9.8M22 17c0-2.2-1.8-4-4-4M26 17c0-4.4-3.6-8-8-8M30 17c0-6.6-5.4-12-12-12"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="min-w-0">
                          <p className="font-display text-lg font-bold leading-none text-[#f6efe2]">
                            Classified File
                          </p>
                          <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#cbbda4] mt-1 truncate">
                            Click to Play · Scroll to Open
                          </p>
                        </div>
                      </div>
                      <div aria-hidden="true" className="c24-hazard-stripes" />
                    </div>

                    <div className="py-4 flex items-center justify-center">
                      <div className="c24-circular-stamp">
                        <span className="font-mono text-[8px] uppercase tracking-[0.22em] opacity-80">
                          EPISODE #01
                        </span>
                        <p className="font-display text-sm font-bold uppercase tracking-[0.06em] leading-tight mt-0.5">
                          CLASSIFIED INVESTIGATION
                        </p>
                        <span className="font-mono text-[8px] uppercase tracking-[0.16em] opacity-75 mt-1">
                          CLICK TO START
                        </span>
                      </div>
                    </div>

                    <div className="pb-3.5">
                      <div className="c24-case-sticker">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-xs bg-[#18130e] text-[#e6d5b2] flex flex-col items-center justify-center shrink-0 border border-[#5a452a]">
                            <span className="font-mono text-[7px] uppercase tracking-widest opacity-80">
                              CASE
                            </span>
                            <span className="font-display text-base font-bold leading-none">
                              24
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#8f231e]">
                                CASE #01
                              </span>
                              <span className="text-[10px] text-[#b8322c]">
                                ★★★★☆
                              </span>
                            </div>
                            <p className="font-display text-sm font-bold text-[#1a130c] truncate">
                              THE 9:17 CASE
                            </p>
                            <p className="font-mono text-[9px] text-[#524332] truncate">
                              3 Suspects · 6 Clues · Rank S–C
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ===============================================================
              ACT 2 (25% -> 62%): PHYSICAL RED-STRING CORKBOARD & MUGSHOTS
              =============================================================== */}
          <section
            aria-label="Suspect Corkboard"
            style={{
              opacity: act2Opacity,
              clipPath: `inset(0% ${act2DiagonalInset.toFixed(1)}% 0% 0%)`,
              pointerEvents:
                progress >= 0.26 && progress < 0.62 ? 'auto' : 'none',
            }}
            className="absolute inset-0 z-20 flex items-center justify-center px-4 sm:px-8 pt-16 pb-14"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${corkboardBg})`,
                transform: `translate3d(${(Number(cursorPanX) * 0.7).toFixed(1)}px, ${(Number(cursorPanY) * 0.7).toFixed(1)}px, 0) scale(1.08)`,
                filter: 'brightness(0.58) contrast(1.08)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 border-[10px] sm:border-[16px] border-[#2c1b0e] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] pointer-events-none"
            />

            <div
              style={{
                transform: `perspective(1300px) rotateX(${(Number(cursorTiltX) * 0.45).toFixed(2)}deg) rotateY(${(Number(cursorTiltY) * 0.45).toFixed(2)}deg)`,
              }}
              className="relative z-10 mx-auto w-full max-w-5xl space-y-5"
            >
              <div className="text-center space-y-1.5">
                <span className="noir-sticky-note inline-block px-3.5 py-1 rounded-xs font-mono text-[10px] font-extrabold uppercase tracking-[0.2em] -rotate-1">
                  📌 WHO STOLE IT AT 9:17 PM?
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#fff5e4] drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
                  Three People. One Liar.
                </h2>
              </div>

              <div className="relative">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 900 110"
                  className="hidden md:block w-full h-14 overflow-visible pointer-events-none -mb-5 relative z-20"
                  fill="none"
                >
                  {[
                    'M 450 6 Q 300 54 150 92',
                    'M 450 6 Q 452 48 450 92',
                    'M 450 6 Q 600 54 750 92',
                  ].map((d, i) => (
                    <path
                      key={i}
                      d={d}
                      stroke="#df362b"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - redStringProgress}
                      style={{
                        filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.8))',
                      }}
                    />
                  ))}
                  <circle cx="450" cy="6" r="7" fill="#df362b" />
                </svg>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {SUSPECT_PREVIEWS.map((suspect, idx) => {
                    const cardProgress = easeOutCubic(
                      rangeProgress(
                        progress,
                        0.28 + idx * 0.06,
                        0.4 + idx * 0.06
                      )
                    );
                    const startX = idx === 0 ? -120 : idx === 2 ? 120 : 0;
                    const startRot = idx === 0 ? -14 : idx === 2 ? 14 : 6;
                    const restingRot =
                      idx === 0 ? -1.8 : idx === 2 ? 1.8 : 0.6;
                    const curX = (1 - cardProgress) * startX;
                    const curY = (1 - cardProgress) * 110;
                    const curRot =
                      (1 - cardProgress) * startRot +
                      cardProgress * restingRot;

                    return (
                      <article
                        key={suspect.name}
                        style={{
                          opacity: cardProgress,
                          transform: `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) rotate(${curRot.toFixed(2)}deg) scale(${(
                            0.84 +
                            cardProgress * 0.16
                          ).toFixed(3)})`,
                        }}
                        className="c24-cork-card p-4 space-y-3"
                      >
                        <span
                          aria-hidden="true"
                          className="noir-red-pin absolute -top-2 left-1/2 -translate-x-1/2"
                        />
                        <div className="flex items-start gap-3">
                          <figure className="noir-polaroid w-16 sm:w-20 shrink-0 m-0 bg-white">
                            <img
                              src={getSuspectPortraitByIndex(
                                suspect.portraitIndex
                              )}
                              alt={suspect.name}
                              className="w-full aspect-square object-cover block"
                            />
                          </figure>
                          <div className="min-w-0 pt-1">
                            <span className="inline-block px-1.5 py-0.5 rounded-xs bg-[#8f231e] text-[#fff5eb] font-mono text-[9px] font-bold uppercase">
                              SUSPECT 0{idx + 1}
                            </span>
                            <h3 className="font-display text-lg font-bold text-[#1a120a] leading-tight mt-1">
                              {suspect.name}
                            </h3>
                            <p className="font-mono text-[10px] text-[#5e4b34] mt-0.5">
                              {suspect.role}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-[#241a0f] leading-relaxed border-t border-[#bba47c] pt-2 font-medium">
                          &ldquo;{suspect.alibiTeaser}&rdquo;
                        </p>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* ===============================================================
              ACT 3 (58% -> 88%): POINT-AND-CLICK CRIME ROOM PORTAL
              =============================================================== */}
          <section
            aria-label="Inside the Crime Room"
            style={{
              clipPath: `circle(${act3CircleRadius.toFixed(2)}% at 50% 50%)`,
              opacity: 1 - act3Exit,
              pointerEvents:
                progress >= 0.62 && progress < 0.86 ? 'auto' : 'none',
            }}
            className="absolute inset-0 z-30 flex items-center justify-center px-4 sm:px-8 pt-16 pb-14 bg-[#080604]"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${labSceneBg})`,
                transform: `translate3d(${(Number(cursorPanX) * 1.1).toFixed(1)}px, ${(Number(cursorPanY) * 1.1).toFixed(1)}px, 0) scale(${act3CamScale.toFixed(3)})`,
                filter: 'brightness(0.75) contrast(1.08)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#090705] via-[#090705]/45 to-[#090705]/65"
            />

            <div className="relative z-10 mx-auto w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-8 items-center">
              <div className="space-y-3">
                <span className="inline-block px-3 py-1 rounded-xs bg-noir-gold text-[#160f06] font-mono text-[10px] font-extrabold uppercase tracking-[0.2em]">
                  🔍 POINT &amp; CLICK INVESTIGATION
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#fff6e6] leading-tight drop-shadow-[0_6px_20px_rgba(0,0,0,0.9)]">
                  Search the Lab. Catch the Lie.
                </h2>
                <p className="text-sm sm:text-base text-[#e8dcc7] leading-relaxed max-w-md">
                  Tap objects inside the room, click through character speech
                  bubbles, and pin the lie to your corkboard!
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    icon: '🗂️',
                    title: '1. Open 6 Clue Envelopes',
                    desc: 'Check camera logs, back-stairs door sensors, and UV light tests.',
                  },
                  {
                    icon: '⚡',
                    title: '2. Challenge Lies on the Board',
                    desc: 'Pin a suspect’s quote to the clue that proves they lied!',
                  },
                  {
                    icon: '🏆',
                    title: '3. Lock Your Final Verdict',
                    desc: 'Pick the thief + 2 clues to earn up to 1,000 pts (Rank S).',
                  },
                ].map((step, idx) => {
                  const stepP = easeOutCubic(
                    rangeProgress(
                      progress,
                      0.64 + idx * 0.05,
                      0.75 + idx * 0.05
                    )
                  );
                  return (
                    <div
                      key={step.title}
                      style={{
                        opacity: stepP,
                        transform: `translate3d(${((1 - stepP) * 90).toFixed(1)}px, 0, 0) scale(${(
                          0.92 +
                          stepP * 0.08
                        ).toFixed(3)})`,
                      }}
                      className="rounded-sm border-2 border-[#6e522e] bg-[#16100a]/92 p-3.5 flex items-center gap-3.5 shadow-[0_14px_32px_rgba(0,0,0,0.8)]"
                    >
                      <span
                        aria-hidden="true"
                        className="w-10 h-10 rounded-xs bg-[#261b10] border border-noir-gold/45 flex items-center justify-center text-lg shrink-0"
                      >
                        {step.icon}
                      </span>
                      <div className="space-y-0.5">
                        <p className="font-display text-base font-bold text-[#f9efe0]">
                          {step.title}
                        </p>
                        <p className="text-xs text-[#cbbba2] leading-snug">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ===============================================================
              ACT 4 (84% -> 100%): FINAL ARCADE LAUNCH SCREEN
              =============================================================== */}
          <section
            aria-label="Start Game"
            style={{
              opacity: act4Enter,
              transform: `scale(${(0.88 + act4Enter * 0.12).toFixed(3)})`,
              pointerEvents: progress >= 0.85 ? 'auto' : 'none',
            }}
            className="absolute inset-0 z-40 flex flex-col items-center justify-center text-center px-4 bg-[radial-gradient(circle_at_50%_45%,rgba(54,36,18,0.94)_0%,rgba(8,6,4,0.98)_70%)]"
          >
            <div className="max-w-xl space-y-5">
              <span className="noir-sticky-note inline-block px-3.5 py-1 rounded-xs font-mono text-[10px] font-extrabold uppercase tracking-[0.22em] rotate-1">
                🕵️ YOUR SHIFT STARTS NOW
              </span>
              <h2 className="font-display text-4xl sm:text-6xl font-bold text-[#fff6e6] leading-tight">
                Can You Find Who Lied?
              </h2>
              <p className="text-sm sm:text-base text-[#d2c3aa] leading-relaxed">
                Three suspects. Six simple clues. One chance to name the thief.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={(e) => launchToUrl(e, '/game.html')}
                  className="c24-game-btn-gold min-h-[54px] px-9 py-4 text-sm"
                >
                  ▶ ENTER CRIME SCENE
                </button>
                <button
                  type="button"
                  onClick={() => scrollToProgress(0)}
                  className="min-h-[48px] px-5 py-3 rounded-sm border border-[#523d26] bg-black/50 font-mono text-xs uppercase tracking-[0.16em] text-noir-muted hover:text-noir-ink cursor-pointer"
                >
                  ↑ Back to Title
                </button>
              </div>
            </div>
          </section>

          {/* Bottom Game HUD Status Bar */}
          <div className="absolute bottom-3 left-4 right-4 z-50 flex items-center justify-between gap-2 pointer-events-none">
            <div className="hidden md:flex items-center gap-3 px-3 py-1 rounded-xs bg-black/65 border border-[#3d2d1b] font-mono text-[10px] uppercase tracking-wider text-[#bda98a]">
              <span>3 Suspects</span>
              <span>·</span>
              <span>6 Clues</span>
              <span>·</span>
              <span>1,000 Max Score</span>
            </div>

            {progress < 0.9 && (
              <div className="mx-auto md:mx-0 flex items-center gap-2 px-3.5 py-1 rounded-full border border-noir-gold/45 bg-black/75 font-mono text-[10px] uppercase tracking-[0.18em] text-noir-gold-soft">
                <span className="w-3.5 h-5 rounded-full border border-noir-gold/75 flex items-start justify-center p-0.5">
                  <span className="c24-wheel-dot w-1 h-1.5 rounded-full bg-noir-gold" />
                </span>
                <span>Scroll Trailer · {Math.round(progress * 100)}%</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
