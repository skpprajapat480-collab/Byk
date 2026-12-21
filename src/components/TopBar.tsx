import { Download, Loader2, Moon, Sun } from 'lucide-react';

export type ActiveTab = 'preview' | 'files' | 'build' | 'limitations';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onDownloadZip: () => void;
  isZipping: boolean;
  isDarkTheme: boolean;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'preview', label: 'App Preview' },
  { id: 'files', label: 'Project Files' },
  { id: 'build', label: 'Build APK' },
  { id: 'limitations', label: 'Limitations' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onDownloadZip,
  isZipping,
  isDarkTheme,
  onToggleTheme,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm dark:border-[#1E2A3A] dark:bg-[#0B1016]/95 transition-colors">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:gap-8 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('preview')}
          className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981] rounded"
        >
          Block5H
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden sm:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981] rounded ${
                  isActive
                    ? 'text-[#0F172A] dark:text-[#F1F5F9]'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#E2E8F0]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[16px] h-0.5 bg-[#059669] dark:bg-[#10B981]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'}
            data-testid="theme-toggle"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9] dark:border-[#243244] dark:bg-[#10161F] dark:text-[#E2E8F0] dark:hover:bg-[#182230] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981]"
          >
            {isDarkTheme ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isZipping}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#059669] px-3.5 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#34D399] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B1016] sm:px-4"
          >
            {isZipping ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isZipping ? 'Zipping...' : 'Download ZIP'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
