import { useEffect, useMemo, useRef, useState } from 'react';
import type { PublicCaseData } from '../../shared/types/case';
import labSceneBg from '../assets/lab-scene-bg.jpg';
import { noirSoundtrack } from '../audio/noirSoundtrack.ts';
import { getSuspectPortraitByIndex } from '../utils/suspectPortraits.ts';

type CrimeSceneStageProps = {
  caseData: PublicCaseData;
  onInspectEvidence?: ((evidenceId: string) => void) | undefined;
  onChallengeStatement?: ((statementId: string) => void) | undefined;
  onStartInvestigation: () => void;
};

type StoryBeat =
  | {
      kind: 'narrator';
      id: string;
      badge: string;
      speakerName: string;
      speakerRole: string;
      text: string;
    }
  | {
      kind: 'suspect';
      id: string;
      suspectIndex: number;
      suspectId: string;
      speakerName: string;
      speakerRole: string;
      statementId: string;
      contradicted: boolean;
      text: string;
    };

type SceneHotspot = {
  code: string;
  label: string;
  leftPct: number;
  topPct: number;
};

const SCENE_HOTSPOTS: readonly SceneHotspot[] = [
  { code: 'E1', label: 'Badge Scanner', leftPct: 14, topPct: 50 },
  { code: 'E2', label: 'Airlock Door', leftPct: 22, topPct: 28 },
  { code: 'E3', label: 'Vault Unit B', leftPct: 50, topPct: 38 },
  { code: 'E4', label: 'Forensic Bench', leftPct: 71, topPct: 58 },
  { code: 'E5', label: 'Network Terminal', leftPct: 84, topPct: 44 },
  { code: 'E6', label: 'Ceiling CCTV', leftPct: 80, topPct: 15 },
];

export const CrimeSceneStage = ({
  caseData,
  onInspectEvidence,
  onChallengeStatement,
  onStartInvestigation,
}: CrimeSceneStageProps) => {
  const [beatIndex, setBeatIndex] = useState(0);
  const [activeHotspotCode, setActiveHotspotCode] = useState<string | null>(
    null
  );

  // Build interwoven conversational beats across all 3 suspects using strictly public statements.
  const beats = useMemo<StoryBeat[]>(() => {
    const list: StoryBeat[] = [
      {
        kind: 'narrator',
        id: 'beat-scene-intro',
        badge: '9:17 PM · THE CRIME SCENE',
        speakerName: 'Cleanroom Lab 4 · 3rd Floor',
        speakerRole: 'Vault Unit B Is Empty',
        text: 'Vault Unit B is wide open and the cold Aegis-7 power cell is missing! Only three people were in the building. Tap this box to read what each person says.',
      },
    ];

    const maxStatements = Math.max(
      0,
      ...caseData.suspects.map((s) => s.statements.length)
    );

    for (let round = 0; round < maxStatements; round++) {
      for (let sIdx = 0; sIdx < caseData.suspects.length; sIdx++) {
        const suspect = caseData.suspects[sIdx];
        const stmt = suspect?.statements[round];
        if (!suspect || !stmt) {
          continue;
        }
        list.push({
          kind: 'suspect',
          id: `beat-${stmt.id}`,
          suspectIndex: sIdx,
          suspectId: suspect.id,
          speakerName: suspect.name,
          speakerRole: suspect.role,
          statementId: stmt.id,
          contradicted: stmt.contradicted,
          text: stmt.text,
        });
      }
    }

    return list;
  }, [caseData.suspects]);

  const currentBeat = beats[beatIndex] ?? beats[0];
  const isLastBeat = beatIndex >= beats.length - 1;
  const fullLineText = currentBeat
    ? currentBeat.kind === 'suspect'
      ? `“${currentBeat.text}”`
      : currentBeat.text
    : '';

  // SSR-safe RPG typewriter: initial render shows full text; subsequent beat changes type smoothly!
  const [typedLength, setTypedLength] = useState<number>(fullLineText.length);
  const firstRenderRef = useRef(true);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      setTypedLength(fullLineText.length);
      return;
    }
    setTypedLength(0);
    const total = fullLineText.length;
    const timer = window.setInterval(() => {
      setTypedLength((prev) => {
        if (prev >= total) {
          window.clearInterval(timer);
          return total;
        }
        return Math.min(total, prev + 3);
      });
    }, 16);
    return () => window.clearInterval(timer);
  }, [beatIndex, fullLineText]);

  const isTyping = typedLength < fullLineText.length;

  const evidenceByCode = useMemo(() => {
    const map = new Map(caseData.evidence.map((ev) => [ev.code, ev]));
    return map;
  }, [caseData.evidence]);

  const activeHotspotItem = activeHotspotCode
    ? (evidenceByCode.get(activeHotspotCode) ?? null)
    : null;

  const handleNext = () => {
    noirSoundtrack.playSfx('click');
    setActiveHotspotCode(null);
    if (isTyping) {
      setTypedLength(fullLineText.length);
      return;
    }
    setBeatIndex((prev) => (prev + 1) % beats.length);
  };

  const handlePrev = () => {
    noirSoundtrack.playSfx('click');
    setActiveHotspotCode(null);
    setBeatIndex((prev) => (prev - 1 + beats.length) % beats.length);
  };

  const handleJumpToSuspect = (suspectIndex: number) => {
    noirSoundtrack.playSfx('paper');
    setActiveHotspotCode(null);
    // If already on this suspect, jump to their next statement; otherwise their first statement.
    const matchingIndices = beats
      .map((b, idx) =>
        b.kind === 'suspect' && b.suspectIndex === suspectIndex ? idx : -1
      )
      .filter((idx) => idx >= 0);

    if (matchingIndices.length === 0) {
      return;
    }
    const currentPos = matchingIndices.indexOf(beatIndex);
    const nextIdx =
      currentPos >= 0
        ? matchingIndices[(currentPos + 1) % matchingIndices.length]
        : matchingIndices[0];
    if (typeof nextIdx === 'number') {
      setBeatIndex(nextIdx);
    }
  };

  // Horizontal alignment of the speech bubble & downward pointer arrow over Left (0), Center (1), Right (2).
  const activeSuspectIndex =
    currentBeat?.kind === 'suspect' ? currentBeat.suspectIndex : null;

  const bubbleAlignClass =
    activeSuspectIndex === 0
      ? 'mr-auto'
      : activeSuspectIndex === 2
        ? 'ml-auto'
        : 'mx-auto';

  const tailLeftClass =
    activeSuspectIndex === 0
      ? 'left-[16.5%]'
      : activeSuspectIndex === 2
        ? 'left-[83.5%]'
        : 'left-1/2';

  return (
    <section
      aria-labelledby="crime-scene-stage-heading"
      className="noir-dossier-card rounded-sm overflow-hidden border border-noir-gold/40"
    >
      {/* Top Stage Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#120d09] border-b border-noir-border">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden="true" className="c24-rec-dot" />
          <h2
            id="crime-scene-stage-heading"
            className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-noir-gold truncate"
          >
            Interactive Crime Scene · Cleanroom Lab 4
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-noir-muted shrink-0">
          <span>
            Dialogue {beatIndex + 1} / {beats.length}
          </span>
          <span className="hidden sm:inline text-noir-gold-soft">
            · Tap dialogue box or any suspect
          </span>
        </div>
      </div>

      {/* Visual Crime Scene Canvas */}
      <div className="c24-scene-stage relative w-full overflow-hidden select-none">
        {/* Background Lab Illustration */}
        <div
          aria-hidden="true"
          className="c24-scene-bg"
          style={{ backgroundImage: `url(${labSceneBg})` }}
        />
        <div aria-hidden="true" className="c24-cryo-mist" />
        <div aria-hidden="true" className="c24-dust" />
        <div aria-hidden="true" className="c24-scene-scrim" />

        {/* Interactive Evidence Hotspots Pinned in the Room */}
        <div
          aria-label="Crime scene evidence objects"
          className="relative z-10 w-full h-[180px] sm:h-[235px]"
        >
          {SCENE_HOTSPOTS.map((spot) => {
            const ev = evidenceByCode.get(spot.code);
            const isSelected = activeHotspotCode === spot.code;
            const isInspected = ev?.inspected ?? false;
            return (
              <button
                key={spot.code}
                type="button"
                aria-label={`Inspect scene object ${spot.code}: ${spot.label}`}
                aria-pressed={isSelected}
                onClick={() => {
                  noirSoundtrack.playSfx('click');
                  setActiveHotspotCode((prev) =>
                    prev === spot.code ? null : spot.code
                  );
                }}
                style={{ left: `${spot.leftPct}%`, top: `${spot.topPct}%` }}
                className={`c24-hotspot ${isSelected ? 'c24-hotspot--active' : ''} ${
                  isInspected ? 'c24-hotspot--inspected' : ''
                }`}
              >
                <span className="c24-hotspot-ring" aria-hidden="true" />
                <span aria-hidden="true" className="text-[10px]">
                  🔍
                </span>
                <span className="c24-hotspot-badge">{spot.code}</span>
                <span className="hidden sm:inline c24-hotspot-tip">
                  {spot.label}
                </span>
              </button>
            );
          })}

          {/* Selected Room Object Quick-Inspect Card */}
          {activeHotspotItem && (
            <div
              role="region"
              aria-label={`Evidence object ${activeHotspotItem.code}`}
              className="c24-hotspot-card absolute left-3 right-3 sm:left-auto sm:right-4 bottom-2 z-30 sm:w-80 rounded-xs border border-noir-gold/70 bg-[#15100b]/95 p-3 shadow-[0_14px_32px_rgba(0,0,0,0.8)] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="noir-gold-badge font-mono text-[10px] px-1.5 py-0.5 rounded-xs shrink-0">
                    {activeHotspotItem.code}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-noir-ink truncate">
                    {activeHotspotItem.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveHotspotCode(null)}
                  className="font-mono text-[10px] uppercase text-noir-muted hover:text-noir-ink px-1.5 py-0.5 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-noir-muted leading-snug">
                {activeHotspotItem.teaser}
              </p>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="font-mono text-[10px] uppercase text-noir-gold-soft">
                  {activeHotspotItem.inspected ? 'Inspected' : 'Sealed Exhibit'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (onInspectEvidence) {
                      onInspectEvidence(activeHotspotItem.id);
                    } else {
                      onStartInvestigation();
                    }
                  }}
                  className="px-2.5 py-1 rounded-xs bg-noir-gold text-[#140e08] font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-noir-gold-soft cursor-pointer"
                >
                  {activeHotspotItem.inspected
                    ? `View ${activeHotspotItem.code} →`
                    : `Inspect ${activeHotspotItem.code} →`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Dialogue Layer: Speech Box ABOVE the Speaking Character */}
        <div className="relative z-20 px-3 sm:px-5 pb-4 pt-1 space-y-3">
          {currentBeat && (
            <div className="relative w-full">
              <div
                key={currentBeat.id}
                role="button"
                tabIndex={0}
                aria-label="Advance to next character dialogue"
                onClick={handleNext}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleNext();
                  }
                }}
                className={`c24-dialogue-bubble ${bubbleAlignClass} w-full sm:max-w-[82%] md:max-w-[74%] rounded-sm p-3.5 sm:p-4 cursor-pointer transition-all`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs bg-[#1e160e] text-[#e8ca85] border border-[#5a4326]">
                      {currentBeat.kind === 'suspect'
                        ? currentBeat.statementId
                        : currentBeat.badge}
                    </span>
                    <span className="font-display text-sm sm:text-base font-bold text-[#1d150c] truncate">
                      {currentBeat.speakerName}
                    </span>
                    <span className="hidden sm:inline font-mono text-[10px] text-[#5e4d37] truncate">
                      · {currentBeat.speakerRole}
                    </span>
                  </div>
                  {currentBeat.kind === 'suspect' &&
                    currentBeat.contradicted && (
                      <span className="noir-stamp font-mono text-[9px] uppercase px-1.5 py-0.5 rounded-xs">
                        Contradicted
                      </span>
                    )}
                </div>

                <p className="text-xs sm:text-[15px] leading-relaxed text-[#21180e] font-medium min-h-[3.2rem]">
                  {fullLineText.slice(0, typedLength)}
                  {isTyping && (
                    <span
                      aria-hidden="true"
                      className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#8f231e] animate-pulse align-middle"
                    />
                  )}
                </p>

                <div className="mt-2.5 pt-2 border-t border-[#9f8963]/35 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6e5637] flex items-center gap-1.5">
                    <span aria-hidden="true" className="c24-blink-next text-[#b8322c]">
                      ▼
                    </span>
                    {isTyping
                      ? 'Tap to finish line'
                      : isLastBeat
                        ? 'Tap box to restart story'
                        : 'Tap box for next person →'}
                  </span>
                  {currentBeat.kind === 'suspect' && onChallengeStatement && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChallengeStatement(currentBeat.statementId);
                      }}
                      className="px-2.5 py-1 rounded-xs border border-[#8f2822]/55 bg-[#8f2822]/10 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7d1f18] hover:bg-[#8f2822] hover:text-[#f8efe2] cursor-pointer transition-colors"
                    >
                      Challenge on Board →
                    </button>
                  )}
                </div>

                {/* Speech Bubble Pointer Tail Aimed at the Speaking Character */}
                {activeSuspectIndex !== null && (
                  <span
                    aria-hidden="true"
                    className={`c24-dialogue-tail ${tailLeftClass}`}
                  />
                )}
              </div>
            </div>
          )}

          {/* Three Suspects Standing in the Scene */}
          <div
            role="group"
            aria-label="Suspects in Cleanroom Lab 4"
            className="grid grid-cols-3 gap-2 sm:gap-4 pt-1 items-end"
          >
            {caseData.suspects.map((suspect, index) => {
              const isSpeaking = activeSuspectIndex === index;
              const portraitSrc = getSuspectPortraitByIndex(index);
              const contradictedCount = suspect.statements.filter(
                (s) => s.contradicted
              ).length;
              return (
                <button
                  key={suspect.id}
                  type="button"
                  aria-pressed={isSpeaking}
                  onClick={() => handleJumpToSuspect(index)}
                  style={{ animationDelay: `${index * 450}ms` }}
                  className={`c24-character-slot group relative flex flex-col items-center text-center rounded-sm p-2 sm:p-2.5 border cursor-pointer transition-all min-w-0 ${
                    isSpeaking
                      ? 'c24-character-slot--speaking border-noir-gold bg-[#1e160f]/95'
                      : 'c24-char-idle border-noir-border/75 bg-[#120d09]/80 opacity-80 hover:opacity-100 hover:border-noir-gold/45'
                  }`}
                >
                  {isSpeaking && (
                    <span className="font-mono text-[8px] sm:text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded-xs bg-noir-gold text-[#140e08] font-bold mb-1.5">
                      Speaking
                    </span>
                  )}
                  <div
                    className={`relative w-16 h-16 sm:w-24 sm:h-24 rounded-xs overflow-hidden border-2 transition-transform ${
                      isSpeaking
                        ? 'border-noir-gold shadow-[0_0_24px_rgba(210,168,90,0.45)] scale-105'
                        : 'border-[#c8baa0]/50'
                    }`}
                  >
                    <img
                      src={portraitSrc}
                      alt={suspect.name}
                      className="w-full h-full object-cover block"
                    />
                  </div>
                  <p className="font-display text-xs sm:text-sm font-bold text-noir-ink mt-1.5 leading-tight truncate w-full">
                    {suspect.name}
                  </p>
                  <p className="hidden sm:block font-mono text-[9px] text-noir-gold-soft truncate w-full">
                    {suspect.role}
                  </p>
                  {contradictedCount > 0 && (
                    <span className="mt-1 font-mono text-[8px] sm:text-[9px] uppercase text-[#f3a1a1]">
                      {contradictedCount} lie
                      {contradictedCount === 1 ? '' : 's'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Story Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#120d09] border-t border-noir-border">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="min-h-[38px] px-3 py-1.5 rounded-xs border border-noir-border bg-noir-elevated font-mono text-[10px] uppercase tracking-wider text-noir-ink hover:border-noir-gold/60 cursor-pointer"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xs bg-noir-gold text-[#140e08] font-mono text-[10px] font-bold uppercase tracking-wider hover:bg-noir-gold-soft cursor-pointer"
          >
            {isLastBeat ? 'Replay Story ↻' : 'Next Dialogue →'}
          </button>
        </div>

        {/* Progress Dots */}
        <div
          aria-label="Story dialogue progress"
          className="flex items-center gap-1"
        >
          {beats.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              aria-label={`Go to dialogue ${idx + 1}`}
              onClick={() => {
                setActiveHotspotCode(null);
                setBeatIndex(idx);
              }}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === beatIndex
                  ? 'w-5 bg-noir-gold'
                  : 'w-2 bg-noir-border hover:bg-noir-muted'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
