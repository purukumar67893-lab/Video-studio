import {
  AudioLines,
  BookOpen,
  History,
  Home,
  Languages,
  Library,
  Mic,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Wand2,
  X,
} from 'lucide-react';
import type { NavPage } from '../lib/voices';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  takeCount: number;
  voiceCount: number;
}

const PRIMARY_ITEMS: Array<{ id: NavPage; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'speech', label: 'Speech Studio', icon: AudioLines },
  { id: 'design', label: 'Voice Design', icon: Wand2 },
  { id: 'dub', label: 'Dubbing', icon: Languages },
  { id: 'transcribe', label: 'Transcribe', icon: Mic },
  { id: 'stories', label: 'Stories & Podcasts', icon: BookOpen },
];

const LIBRARY_ITEMS: Array<{ id: NavPage; label: string; icon: typeof Library }> = [
  { id: 'voices', label: 'Voice Library', icon: Library },
  { id: 'history', label: 'History', icon: History },
];

export function Sidebar({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  theme,
  onToggleTheme,
  takeCount,
  voiceCount,
}: SidebarProps) {
  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const renderContent = (isCompact: boolean, isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col bg-[var(--studio-sidebar)] text-[var(--studio-text)]">
      {/* Brand Header */}
      <div
        className={`flex h-14 shrink-0 items-center border-b border-[var(--studio-border)] ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex min-w-0 items-center gap-2.5 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-action)]"
          title="VoiceStudio Home"
        >
          <BrandMark className="h-6 w-6 shrink-0" />
          {!isCompact && (
            <span className="truncate font-display text-[15px] font-semibold tracking-tight whitespace-nowrap">
              VoiceStudio
            </span>
          )}
        </button>

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-[var(--studio-muted)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          !isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-2.5 py-4" aria-label="Workspace">
        <div className="space-y-1">
          {!isCompact && (
            <div className="px-2.5 pb-1.5 text-xs font-medium text-[var(--studio-subtle)]">
              Create
            </div>
          )}
          {PRIMARY_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                title={isCompact ? label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg transition-colors duration-150 ${
                  isCompact ? 'justify-center px-2 py-2.5' : 'px-2.5 py-2'
                } ${
                  active
                    ? 'bg-[var(--studio-action-soft)] text-[var(--studio-action-text)] font-medium'
                    : 'text-[var(--studio-muted)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCompact && <span className="truncate text-sm whitespace-nowrap">{label}</span>}
              </button>
            );
          })}
        </div>

        <div className="space-y-1 border-t border-[var(--studio-border)] pt-4">
          {!isCompact && (
            <div className="px-2.5 pb-1.5 text-xs font-medium text-[var(--studio-subtle)]">
              Library
            </div>
          )}
          {LIBRARY_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            const count = id === 'voices' ? voiceCount : takeCount;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                title={isCompact ? label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-lg transition-colors duration-150 ${
                  isCompact ? 'justify-center px-2 py-2.5' : 'px-2.5 py-2'
                } ${
                  active
                    ? 'bg-[var(--studio-action-soft)] text-[var(--studio-action-text)] font-medium'
                    : 'text-[var(--studio-muted)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!isCompact && <span className="truncate text-sm whitespace-nowrap">{label}</span>}
                </span>
                {!isCompact && (
                  <span className="studio-tabular font-mono text-xs text-[var(--studio-subtle)]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Footer Utilities */}
      <div className="shrink-0 space-y-1 border-t border-[var(--studio-border)] p-2.5">
        {isCompact && !isMobileDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="flex w-full items-center justify-center rounded-lg px-2 py-2 text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`flex w-full items-center gap-3 rounded-lg text-[var(--studio-muted)] transition-colors hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)] ${
            isCompact ? 'justify-center px-2 py-2' : 'px-2.5 py-2'
          }`}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
          {!isCompact && (
            <span className="truncate text-sm whitespace-nowrap">
              {theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--studio-border)] transition-[width] duration-200 md:block ${
          collapsed ? 'w-[60px]' : 'w-[248px]'
        }`}
      >
        {renderContent(collapsed, false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[82vw] border-r border-[var(--studio-border)] shadow-xl">
            {renderContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
