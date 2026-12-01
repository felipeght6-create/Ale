import React, { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { APP_THEMES, AppThemeId } from '../utils/themes';

interface ThemeSwitcherProps {
  currentTheme: AppThemeId;
  onSelectTheme: (themeId: AppThemeId) => void;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  currentTheme,
  onSelectTheme,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeTheme = APP_THEMES.find((t) => t.id === currentTheme) || APP_THEMES[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full bg-elevated border border-line-strong px-3.5 py-2 text-xs font-semibold text-white hover:bg-elevated-hover transition-colors cursor-pointer whitespace-nowrap shadow-xs"
        title="Mudar tema de cores do aplicativo"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Palette className="w-4 h-4 text-accent shrink-0" />
        <span>Temas</span>
        <span
          className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
          style={{ backgroundColor: activeTheme.accentColor }}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-64 rounded-xl bg-card border border-line-strong shadow-2xl p-2 z-50"
          role="menu"
          aria-label="Escolher tema de cores"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-line mb-1.5">
            Temas do Aplicativo
          </div>
          <div className="space-y-1">
            {APP_THEMES.map((theme) => {
              const isSelected = theme.id === currentTheme;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onSelectTheme(theme.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-elevated border border-accent/50 text-white'
                      : 'hover:bg-elevated/70 border border-transparent text-slate-300 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-7 h-7 rounded-md border border-white/20 flex items-center justify-center shrink-0 overflow-hidden"
                      style={{ backgroundColor: theme.canvasColor }}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-sm"
                        style={{ backgroundColor: theme.accentColor }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{theme.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{theme.subtitle}</div>
                    </div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
