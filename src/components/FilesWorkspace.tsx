import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import {
  ALL_CATEGORIES,
  downloadSingleFile,
  filterProjectFiles,
} from '../data/project';
import { FileCategory, ProjectFile } from '../data/types';

interface FilesWorkspaceProps {
  files: ProjectFile[];
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

export function FilesWorkspace({
  files,
  selectedPath,
  onSelectPath,
}: FilesWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<'All' | FileCategory>('All');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const filteredFiles = useMemo(
    () => filterProjectFiles(files, searchQuery, category),
    [files, searchQuery, category]
  );

  const activeFile = useMemo(() => {
    const exact = files.find((f) => f.path === selectedPath);
    if (exact) return exact;
    return filteredFiles[0] || files[0];
  }, [files, filteredFiles, selectedPath]);

  const codeLines = useMemo(() => activeFile.content.split('\n'), [activeFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => {
        setCopiedPath((prev) => (prev === activeFile.path ? null : prev));
      }, 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeFile.content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => {
        setCopiedPath((prev) => (prev === activeFile.path ? null : prev));
      }, 1800);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)] items-stretch">
      <aside className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E2A3A] dark:bg-[#10161F] overflow-hidden transition-colors">
        <div className="border-b border-[#E2E8F0] dark:border-[#1E2A3A] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Source tree</h2>
            <span className="font-mono text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
              {filteredFiles.length} / {files.length}
            </span>
          </div>

          <label className="relative block">
            <span className="sr-only">Filter project files</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files (e.g. Vpn, Manifest)"
              className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#059669] focus:outline-none dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#F1F5F9] dark:focus:border-[#10B981]"
            />
          </label>

          <div
            role="tablist"
            aria-label="File category filter"
            className="flex flex-wrap gap-1.5"
          >
            {ALL_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981] ${
                    active
                      ? 'bg-[#ECFDF5] text-[#047857] dark:bg-[#1D2B3B] dark:text-[#10B981]'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#17202C] dark:hover:text-[#E2E8F0]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <ul className="max-h-[420px] lg:max-h-[640px] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#182230]">
          {filteredFiles.length === 0 ? (
            <li className="p-6 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
              <p>No files match &ldquo;{searchQuery}&rdquo;.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategory('All');
                }}
                className="mt-3 text-xs font-medium text-[#047857] dark:text-[#10B981] hover:underline"
              >
                Reset filters
              </button>
            </li>
          ) : (
            filteredFiles.map((file) => {
              const isSelected = file.path === activeFile.path;
              const shortName = file.path.split('/').pop() || file.path;
              const dir = file.path.includes('/')
                ? file.path.slice(0, file.path.lastIndexOf('/'))
                : 'root';
              return (
                <li key={file.path}>
                  <button
                    type="button"
                    onClick={() => onSelectPath(file.path)}
                    className={`flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981] ${
                      isSelected
                        ? 'bg-[#ECFDF5] text-[#0F172A] dark:bg-[#162230] dark:text-[#F1F5F9]'
                        : 'text-[#334155] hover:bg-[#F8FAFC] dark:text-[#CBD5E1] dark:hover:bg-[#131B26]'
                    }`}
                  >
                    <FileCode2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isSelected
                          ? 'text-[#047857] dark:text-[#10B981]'
                          : 'text-[#64748B]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-xs font-medium">
                        {shortName}
                      </span>
                      <span className="block truncate text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {dir}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </aside>

      <section className="flex min-w-0 flex-col rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E2A3A] dark:bg-[#10161F] overflow-hidden transition-colors">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] dark:border-[#1E2A3A] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="truncate font-mono text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              {activeFile.path}
            </h2>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
              {activeFile.summary}{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono tabular-nums">{codeLines.length} lines</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F1F5F9] dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#E2E8F0] dark:hover:border-[#33465E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981]"
            >
              {copiedPath === activeFile.path ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#047857] dark:text-[#10B981]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy file</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadSingleFile(activeFile)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F1F5F9] dark:border-[#243244] dark:bg-[#0B1016] dark:text-[#E2E8F0] dark:hover:border-[#33465E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] dark:focus-visible:ring-[#10B981]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save file</span>
            </button>
          </div>
        </div>

        <div className="max-h-[640px] overflow-auto bg-[#F8FAFC] dark:bg-[#0B1016] p-4">
          <pre className="font-mono text-[12.5px] leading-relaxed text-[#1E293B] dark:text-[#E2E8F0]">
            <code>
              {codeLines.map((line, index) => (
                <div key={index} className="table-row">
                  <span className="table-cell select-none pr-4 text-right text-[#94A3B8] dark:text-[#64748B] tabular-nums">
                    {index + 1}
                  </span>
                  <span className="table-cell whitespace-pre">{line || ' '}</span>
                </div>
              ))}
            </code>
          </pre>
        </div>
      </section>
    </div>
  );
}
