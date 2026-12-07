import { noirSoundtrack } from '../audio/noirSoundtrack.ts';
import { SHELL_NAV_ITEMS, type ShellSectionId } from './shellNavConfig.ts';

type ShellNavBadges = Partial<Record<ShellSectionId, string>>;

type ShellNavProps = {
  activeSection: ShellSectionId;
  badges?: ShellNavBadges | undefined;
  hasVerdict?: boolean | undefined;
  onSelect: (section: ShellSectionId) => void;
};

const NAV_ICONS: Record<ShellSectionId, string> = {
  briefing: '🎬',
  evidence: '🗂️',
  suspects: '🕵️',
  board: '📌',
  accuse: '⚖️',
  leaderboard: '🏆',
};

const getItemLabel = (
  id: ShellSectionId,
  defaultLabel: string,
  hasVerdict: boolean,
  short: boolean
): string => {
  if (id === 'accuse' && hasVerdict) {
    return short ? 'Report' : 'Case Report';
  }
  return defaultLabel;
};

export const DesktopShellNav = ({
  activeSection,
  badges,
  hasVerdict = false,
  onSelect,
}: ShellNavProps) => (
  <nav
    aria-label="Investigation sections"
    className="hidden md:flex shrink-0 border-b-2 border-[#4d3822] bg-[#110c08]/90 px-6 pt-2"
  >
    <div className="mx-auto w-full max-w-4xl flex items-end gap-1.5">
      {SHELL_NAV_ITEMS.map((item) => {
        const isActive = item.id === activeSection;
        const badge = badges?.[item.id];
        const label = getItemLabel(item.id, item.label, hasVerdict, false);
        const activeClass = isActive
          ? item.id === 'accuse'
            ? 'c24-dock-tab--accuse-active font-bold'
            : 'c24-dock-tab--active font-bold'
          : '';

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              noirSoundtrack.playSfx('paper');
              onSelect(item.id);
            }}
            aria-current={isActive ? 'page' : undefined}
            className={`c24-dock-tab min-h-[44px] px-3.5 py-2 font-mono text-xs uppercase tracking-wider cursor-pointer flex items-center gap-2 ${activeClass}`}
          >
            <span aria-hidden="true" className="text-sm leading-none">
              {NAV_ICONS[item.id]}
            </span>
            <span>{label}</span>
            {badge && (
              <span
                className={`px-1.5 py-0.5 rounded-xs font-mono text-[10px] font-bold ${
                  isActive
                    ? 'bg-black/25 text-current'
                    : 'bg-[#0e0a06] border border-[#443220] text-noir-gold-soft'
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </nav>
);

export const MobileShellNav = ({
  activeSection,
  badges,
  hasVerdict = false,
  onSelect,
}: ShellNavProps) => (
  <nav
    aria-label="Investigation sections"
    className="md:hidden shrink-0 border-t-2 border-[#4d3822] bg-[#120d08] px-1 py-1 shadow-[0_-8px_24px_rgba(0,0,0,0.75)]"
  >
    <div className="grid grid-cols-6 gap-1">
      {SHELL_NAV_ITEMS.map((item) => {
        const isActive = item.id === activeSection;
        const badge = badges?.[item.id];
        const shortLabel = getItemLabel(
          item.id,
          item.shortLabel,
          hasVerdict,
          true
        );
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              noirSoundtrack.playSfx('paper');
              onSelect(item.id);
            }}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[46px] px-0.5 py-1 rounded-xs font-mono text-[9px] uppercase tracking-tight flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer min-w-0 ${
              isActive
                ? item.id === 'accuse'
                  ? 'bg-[#9c221b] text-[#fff6f0] border border-[#f59c95] font-bold'
                  : 'bg-[#c99b52] text-[#171007] border border-[#f6dfa8] font-bold'
                : 'text-noir-muted hover:text-noir-ink border border-transparent'
            }`}
          >
            <span aria-hidden="true" className="text-xs leading-none">
              {NAV_ICONS[item.id]}
            </span>
            <span className="truncate max-w-full">{shortLabel}</span>
            {badge && (
              <span className="text-[8px] opacity-85 leading-none">{badge}</span>
            )}
          </button>
        );
      })}
    </div>
  </nav>
);
