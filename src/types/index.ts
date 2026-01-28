export interface FileMetadata {
  id: string;
  originalName: string;
  fileName: string;
  uploadDate: Date;
  lastDownloadDate: Date | null;
  downloadCount: number;
  size: number;
  mimeType: string;
}

export interface FileStats {
  totalFiles: number;
  totalSize: number;
  filesByType: Record<string, number>;
  mostDownloaded: Array<{
    fileName: string;
    downloadCount: number;
  }>;
}
