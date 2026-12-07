import { useEffect } from 'react';
import { noirSoundtrack } from '../audio/noirSoundtrack.ts';

type SoundToggleButtonProps = {
  compact?: boolean | undefined;
  className?: string | undefined;
};

/**
 * Always-on Noir Radio equalizer indicator.
 * Automatically starts and keeps the procedural detective soundtrack playing,
 * and clicking it triggers a subtle chord chime while ensuring AudioContext is awake.
 */
export const SoundToggleButton = ({
  compact = false,
  className = '',
}: SoundToggleButtonProps) => {
  useEffect(() => {
    noirSoundtrack.armAutoStart();
  }, []);

  return (
    <button
      type="button"
      data-sound-toggle="true"
      aria-label="Noir detective soundtrack active"
      onClick={() => {
        noirSoundtrack.start();
        noirSoundtrack.playSfx('reveal');
      }}
      className={`inline-flex items-center gap-2 rounded-xs border border-noir-gold/65 bg-[#22180e]/90 text-noir-gold-soft font-mono text-[10px] uppercase tracking-wider cursor-pointer hover:border-noir-gold transition-all shadow-[0_0_14px_rgba(210,168,90,0.2)] ${
        compact ? 'min-h-[36px] px-2.5 py-1' : 'min-h-[40px] px-3 py-1.5'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="inline-flex items-end gap-[2px] h-3"
      >
        <span className="c24-eq-bar w-[2px] bg-noir-gold rounded-full" />
        <span
          className="c24-eq-bar w-[2px] bg-noir-gold rounded-full"
          style={{ animationDelay: '180ms' }}
        />
        <span
          className="c24-eq-bar w-[2px] bg-noir-gold rounded-full"
          style={{ animationDelay: '340ms' }}
        />
        <span
          className="c24-eq-bar w-[2px] bg-noir-gold rounded-full"
          style={{ animationDelay: '90ms' }}
        />
      </span>
      <span className="hidden sm:inline">Noir FM</span>
      <span className="sm:hidden">♫</span>
    </button>
  );
};
