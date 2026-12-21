export type FileCategory =
  | 'Gradle'
  | 'Manifest'
  | 'Kotlin'
  | 'Resources'
  | 'Assets'
  | 'CI/CD'
  | 'Docs';

export interface ProjectFile {
  path: string;
  category: FileCategory;
  language: 'kotlin' | 'xml' | 'yaml' | 'properties' | 'text' | 'markdown';
  summary: string;
  content: string;
}

export interface ProjectStats {
  totalFiles: number;
  kotlinFiles: number;
  resourceFiles: number;
  blocklistDomains: number;
  totalLines: number;
}
