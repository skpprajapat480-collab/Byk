import JSZip from 'jszip';
import { CONFIG_FILES } from './filesConfig';
import { CORE_FILES } from './filesCore';
import { RESOURCE_FILES } from './filesResources';
import { SERVICE_FILES } from './filesServices';
import { UI_FILES } from './filesUi';
import { FileCategory, ProjectFile, ProjectStats } from './types';

export const BLOCK5H_FILES: ProjectFile[] = [
  ...CONFIG_FILES,
  ...CORE_FILES,
  ...SERVICE_FILES,
  ...UI_FILES,
  ...RESOURCE_FILES,
];

export const ALL_CATEGORIES: Array<'All' | FileCategory> = [
  'All',
  'Kotlin',
  'Gradle',
  'Manifest',
  'Resources',
  'Assets',
  'CI/CD',
  'Docs',
];

export function filterProjectFiles(
  files: ProjectFile[],
  query: string,
  category: 'All' | FileCategory
): ProjectFile[] {
  const normalized = query.trim().toLowerCase();
  return files.filter((file) => {
    if (category !== 'All' && file.category !== category) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    return (
      file.path.toLowerCase().includes(normalized) ||
      file.summary.toLowerCase().includes(normalized) ||
      file.category.toLowerCase().includes(normalized)
    );
  });
}

export function countProjectStats(files: ProjectFile[]): ProjectStats {
  const blocklist = files.find((f) => f.path.endsWith('adult_blocklist.txt'));
  const blocklistDomains = blocklist
    ? blocklist.content
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('#')).length
    : 0;

  return {
    totalFiles: files.length,
    kotlinFiles: files.filter((f) => f.category === 'Kotlin').length,
    resourceFiles: files.filter((f) => f.category === 'Resources' || f.category === 'Assets').length,
    blocklistDomains,
    totalLines: files.reduce((sum, f) => sum + f.content.split('\n').length, 0),
  };
}

export async function buildProjectZipUint8(files: ProjectFile[]): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  return zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export async function buildProjectZipBlob(files: ProjectFile[]): Promise<Blob> {
  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSingleFile(file: ProjectFile): void {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  const name = file.path.split('/').pop() || 'file.txt';
  downloadBlob(blob, name);
}
