import { SHELL_NAV_ITEMS, type ShellSectionId } from './shellNavConfig.ts';

type ShellNavBadges = Partial<Record<ShellSectionId, string>>;

type ShellNavProps = {
  activeSection: ShellSectionId;
  badges?: ShellNavBadges | undefined;
  onSelect: (section: ShellSectionId) => void;
};

export const DesktopShellNav = ({
  activeSection,
  badges,
  onSelect,
}: ShellNavProps) => (
  <nav
    aria-label="Investigation sections"
    className="hidden md:flex shrink-0 border-b border-noir-border bg-noir-surface/80 px-6"
  >
    <div className="mx-auto w-full max-w-4xl flex items-center gap-1">
      {SHELL_NAV_ITEMS.map((item) => {
        const isActive = item.id === activeSection;
        const badge = badges?.[item.id];
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[44px] px-4 py-2.5 font-mono text-xs uppercase tracking-wider border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              isActive
                ? 'border-noir-gold text-noir-gold-soft bg-noir-elevated/60'
                : 'border-transparent text-noir-muted hover:text-noir-ink hover:bg-noir-elevated/30'
            }`}
          >
            <span>{item.label}</span>
            {badge && (
              <span className="px-1.5 py-0.5 rounded-xs bg-noir-bg/70 border border-noir-border text-[10px] text-noir-ink">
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
  onSelect,
}: ShellNavProps) => (
  <nav
    aria-label="Investigation sections"
    className="md:hidden shrink-0 border-t border-noir-border bg-noir-surface px-1.5 py-1"
  >
    <div className="grid grid-cols-4 gap-1">
      {SHELL_NAV_ITEMS.map((item) => {
        const isActive = item.id === activeSection;
        const badge = badges?.[item.id];
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[44px] px-1 py-1.5 rounded-xs font-mono text-[10px] uppercase tracking-wide flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer min-w-0 ${
              isActive
                ? 'bg-noir-elevated text-noir-gold-soft border border-noir-gold/45'
                : 'text-noir-muted hover:text-noir-ink border border-transparent'
            }`}
          >
            <span className="truncate max-w-full">{item.shortLabel}</span>
            {badge && (
              <span className="text-[9px] text-noir-ink/80 leading-none">
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </nav>
);
