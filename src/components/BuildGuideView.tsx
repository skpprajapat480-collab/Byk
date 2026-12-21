import { useState } from 'react';
import { CheckSquare, Download, Square } from 'lucide-react';
import { downloadSingleFile } from '../data/project';
import { ProjectFile } from '../data/types';

interface BuildGuideViewProps {
  workflowFile: ProjectFile | undefined;
  onDownloadZip: () => void;
  isZipping: boolean;
}

interface BuildStep {
  id: string;
  title: string;
  detail: string;
  hindiNote: string;
}

const STEPS: BuildStep[] = [
  {
    id: 'zip',
    title: '01. Download Block5H-Android.zip',
    detail: 'Click Download ZIP above to save every Gradle file, AndroidManifest.xml, Kotlin file, icon resource, the 236-domain blocklist, and .github/workflows/build.yml in the exact folder layout.',
    hindiNote: 'ZIP file download karke apne phone ya computer par unzip karein.',
  },
  {
    id: 'repo',
    title: '02. Create a GitHub repository',
    detail: 'Open github.com, sign in, create a new repository named Block5H, and upload or push all files inside the unzipped Block5H folder to the main branch.',
    hindiNote: 'Make sure .github/workflows/build.yml bhi upload ho jaye.',
  },
  {
    id: 'actions',
    title: '03. Let GitHub Actions compile the APK',
    detail: 'Open the Actions tab in your repository. The workflow installs JDK 17, Android SDK, and Gradle 8.6, generates gradlew if missing, and runs ./gradlew assembleDebug automatically (~3 minutes).',
    hindiNote: 'Green checkmark aane tak 2-4 minute wait karein.',
  },
  {
    id: 'install',
    title: '04. Download and install app-debug.apk',
    detail: 'Open the finished workflow run, scroll to Artifacts, download Block5H-debug-apk, extract the zip on your Android phone, and tap app-debug.apk to install.',
    hindiNote: 'Install unknown apps allow karke install karein, phir Private DNS Off karein.',
  },
];

export function BuildGuideView({
  workflowFile,
  onDownloadZip,
  isZipping,
}: BuildGuideViewProps) {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  const toggleStep = (id: string) => {
    setCompleted((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const doneCount = STEPS.filter((s) => completed[s.id]).length;

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 dark:border-[#1E2A3A] dark:bg-[#10161F] sm:p-8 transition-colors">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              Build the APK on GitHub Actions
            </h2>
            <p className="text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              This workspace runs Node.js only and does not include Java, Gradle, or the Android SDK, so an{' '}
              <span className="font-mono text-[#0F172A] dark:text-[#E2E8F0]">.apk</span> binary cannot be compiled directly here.
              Upload the downloadable ZIP to GitHub and its cloud runner builds{' '}
              <span className="font-mono text-[#0F172A] dark:text-[#E2E8F0]">app-debug.apk</span> for free in about 3 minutes with no Android Studio.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={onDownloadZip}
              disabled={isZipping}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#059669] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#34D399]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{isZipping ? 'Preparing ZIP...' : 'Download Block5H-Android.zip'}</span>
            </button>
            {workflowFile && (
              <button
                type="button"
                onClick={() => downloadSingleFile(workflowFile)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-2.5 text-sm font-medium text-[#0F172A] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F1F5F9] dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#E2E8F0] dark:hover:border-[#33465E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Save build.yml</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E2A3A] dark:bg-[#10161F] overflow-hidden transition-colors">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E2A3A] px-6 py-4">
          <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Checklist</h3>
          <span className="font-mono text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
            {doneCount} / {STEPS.length} complete
          </span>
        </div>

        <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E2A3A]">
          {STEPS.map((step) => {
            const isChecked = Boolean(completed[step.id]);
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => toggleStep(step.id)}
                  className="flex w-full items-start gap-4 px-6 py-5 text-left transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#131B26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981]"
                >
                  {isChecked ? (
                    <CheckSquare
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#047857] dark:text-[#10B981]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#64748B]"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-1">
                    <p
                      className={`text-sm font-semibold ${
                        isChecked
                          ? 'text-[#64748B] line-through dark:text-[#94A3B8]'
                          : 'text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">{step.detail}</p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{step.hindiNote}</p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
