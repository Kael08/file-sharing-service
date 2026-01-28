import { FileStorage } from '../models/FileStorage';

export class CleanupService {
  private fileStorage: FileStorage;
  private daysThreshold: number;
  private intervalId: NodeJS.Timeout | null = null;
  private intervalMs: number;

  constructor(fileStorage: FileStorage, daysThreshold: number = 30, checkIntervalHours: number = 24) {
    this.fileStorage = fileStorage;
    this.daysThreshold = daysThreshold;
    this.intervalMs = checkIntervalHours * 60 * 60 * 1000;
  }

  start(): void {
    // Запускаем очистку сразу при старте
    this.cleanup();

    // Затем запускаем периодическую очистку
    this.intervalId = setInterval(() => {
      this.cleanup();
    }, this.intervalMs);

    console.log(`Cleanup service started. Will check for old files every ${this.intervalMs / 1000 / 60 / 60} hours.`);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private cleanup(): void {
    const oldFiles = this.fileStorage.getOldFiles(this.daysThreshold);
    let deletedCount = 0;

    oldFiles.forEach((file) => {
      if (this.fileStorage.deleteFile(file.id)) {
        deletedCount++;
        console.log(`Deleted old file: ${file.originalName} (ID: ${file.id})`);
      }
    });

    if (deletedCount > 0) {
      console.log(`Cleanup completed. Deleted ${deletedCount} old file(s).`);
    }
  }
}
