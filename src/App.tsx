/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AppPreviewView } from './components/AppPreviewView';
import { BuildGuideView } from './components/BuildGuideView';
import { FilesWorkspace } from './components/FilesWorkspace';
import { LimitationsView } from './components/LimitationsView';
import { ActiveTab, TopBar } from './components/TopBar';
import {
  BLOCK5H_FILES,
  buildProjectZipBlob,
  countProjectStats,
  downloadBlob,
} from './data/project';

const THEME_STORAGE_KEY = 'block5h-theme';

function readInitialTheme(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light') return false;
    if (saved === 'dark') return true;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return true;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('preview');
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(readInitialTheme);
  const [selectedPath, setSelectedPath] = useState<string>(
    'app/src/main/java/com/block5h/app/vpn/BlockVpnService.kt'
  );
  const [isZipping, setIsZipping] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDarkTheme ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [isDarkTheme]);

  const toggleTheme = () => setIsDarkTheme((prev) => !prev);

  const stats = useMemo(() => countProjectStats(BLOCK5H_FILES), []);
  const workflowFile = useMemo(
    () => BLOCK5H_FILES.find((f) => f.path === '.github/workflows/build.yml'),
    []
  );

  const handleDownloadZip = async () => {
    setIsZipping(true);
    setStatusMessage(null);
    try {
      const blob = await buildProjectZipBlob(BLOCK5H_FILES);
      downloadBlob(blob, 'Block5H-Android.zip');
      setStatusMessage(
        'Saved Block5H-Android.zip. Upload its contents to GitHub and open Actions to download app-debug.apk.'
      );
    } catch {
      setStatusMessage('Could not create the ZIP file. Try downloading individual files.');
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1016] dark:text-[#F1F5F9] transition-colors">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadZip={handleDownloadZip}
        isZipping={isZipping}
        isDarkTheme={isDarkTheme}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        <div
          role="tablist"
          aria-label="Mobile navigation"
          className="grid grid-cols-4 gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1 dark:border-[#1E2A3A] dark:bg-[#10161F] sm:hidden"
        >
          {(
            [
              { id: 'preview', label: 'Preview' },
              { id: 'files', label: 'Files' },
              { id: 'build', label: 'Build' },
              { id: 'limitations', label: 'Limits' },
            ] as const
          ).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[40px] rounded-md px-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#ECFDF5] text-[#047857] dark:bg-[#1D2B3B] dark:text-[#10B981]'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#E2E8F0]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <section className="flex flex-col gap-5 border-b border-[#E2E8F0] pb-6 dark:border-[#1E2A3A] lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] sm:text-3xl [text-wrap:balance]">
              Block5H Android project exporter
            </h1>
            <p className="text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              APK compilation requires Java, Gradle, and the Android SDK, which are not installed in this web environment. Download the complete project ZIP below and run the included GitHub Actions workflow to get{' '}
              <span className="font-mono text-[#0F172A] dark:text-[#E2E8F0] whitespace-nowrap">app-debug.apk</span> on your phone without Android Studio.
            </p>
            {statusMessage && (
              <p role="status" className="pt-1 text-sm font-medium text-[#047857] dark:text-[#10B981]">
                {statusMessage}
              </p>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4 shrink-0">
            <div>
              <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Project files</dt>
              <dd className="font-mono text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {stats.totalFiles}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Kotlin files</dt>
              <dd className="font-mono text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {stats.kotlinFiles}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Blocked domains</dt>
              <dd className="font-mono text-lg font-semibold text-[#047857] dark:text-[#10B981] tabular-nums">
                {stats.blocklistDomains}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Target SDK</dt>
              <dd className="font-mono text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                26–34
              </dd>
            </div>
          </dl>
        </section>

        {activeTab === 'preview' && (
          <AppPreviewView
            blocklistCount={stats.blocklistDomains}
            isDarkTheme={isDarkTheme}
            onToggleTheme={toggleTheme}
          />
        )}

        {activeTab === 'files' && (
          <FilesWorkspace
            files={BLOCK5H_FILES}
            selectedPath={selectedPath}
            onSelectPath={setSelectedPath}
          />
        )}

        {activeTab === 'build' && (
          <BuildGuideView
            workflowFile={workflowFile}
            onDownloadZip={handleDownloadZip}
            isZipping={isZipping}
          />
        )}

        {activeTab === 'limitations' && <LimitationsView />}
      </main>
    </div>
  );
}
