import { FileMetadata, FileStats } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class FileStorage {
  private metadataPath: string;
  private uploadsDir: string;

  constructor(uploadsDir: string = 'uploads', metadataPath: string = 'metadata.json') {
    this.uploadsDir = uploadsDir;
    this.metadataPath = metadataPath;
    this.ensureDirectories();
    this.loadMetadata();
  }

  private ensureDirectories(): void {
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  private metadata: Map<string, FileMetadata> = new Map();

  private loadMetadata(): void {
    if (fs.existsSync(this.metadataPath)) {
      try {
        const data = fs.readFileSync(this.metadataPath, 'utf-8');
        const parsed = JSON.parse(data);
        this.metadata = new Map(
          Object.entries(parsed).map(([id, meta]: [string, any]) => [
            id,
            {
              ...meta,
              uploadDate: new Date(meta.uploadDate),
              lastDownloadDate: meta.lastDownloadDate ? new Date(meta.lastDownloadDate) : null,
            },
          ])
        );
      } catch (error) {
        console.error('Error loading metadata:', error);
        this.metadata = new Map();
      }
    }
  }

  private saveMetadata(): void {
    const data = Object.fromEntries(this.metadata);
    fs.writeFileSync(this.metadataPath, JSON.stringify(data, null, 2));
  }

  addFile(metadata: FileMetadata): void {
    this.metadata.set(metadata.id, metadata);
    this.saveMetadata();
  }

  getFile(id: string): FileMetadata | undefined {
    return this.metadata.get(id);
  }

  getAllFiles(): FileMetadata[] {
    return Array.from(this.metadata.values());
  }

  updateDownloadInfo(id: string): void {
    const file = this.metadata.get(id);
    if (file) {
      file.lastDownloadDate = new Date();
      file.downloadCount++;
      this.saveMetadata();
    }
  }

  deleteFile(id: string): boolean {
    const file = this.metadata.get(id);
    if (file) {
      const filePath = path.join(this.uploadsDir, file.fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
      this.metadata.delete(id);
      this.saveMetadata();
      return true;
    }
    return false;
  }

  getStats(): FileStats {
    const files = this.getAllFiles();
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    const filesByType: Record<string, number> = {};
    const downloadCounts = files.map((file) => ({
      fileName: file.originalName,
      downloadCount: file.downloadCount,
    }));

    files.forEach((file) => {
      const ext = path.extname(file.originalName).toLowerCase() || 'unknown';
      filesByType[ext] = (filesByType[ext] || 0) + 1;
    });

    const mostDownloaded = downloadCounts
      .sort((a, b) => b.downloadCount - a.downloadCount)
      .slice(0, 10);

    return {
      totalFiles: files.length,
      totalSize,
      filesByType,
      mostDownloaded,
    };
  }

  getOldFiles(daysThreshold: number): FileMetadata[] {
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - daysThreshold);

    return this.getAllFiles().filter((file) => {
      if (!file.lastDownloadDate) {
        // Если файл никогда не скачивали, проверяем дату загрузки
        return file.uploadDate < thresholdDate;
      }
      return file.lastDownloadDate < thresholdDate;
    });
  }

  getUploadsDir(): string {
    return this.uploadsDir;
  }
}
