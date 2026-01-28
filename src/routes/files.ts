import { Router, Request, Response } from 'express';
import multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { FileStorage } from '../models/FileStorage';
import { generateUniqueId } from '../utils/uuid';
import { requireAuth } from '../middleware/auth';

export function createFileRoutes(fileStorage: FileStorage): Router {
  const router = Router();

// Настройка multer для загрузки файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = fileStorage.getUploadsDir();
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueId = generateUniqueId();
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueId}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
});

// Загрузка файла (только для авторизованных)
router.post('/upload', requireAuth, upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  const fileId = path.parse(req.file.filename).name;
  const metadata = {
    id: fileId,
    originalName: req.file.originalname,
    fileName: req.file.filename,
    uploadDate: new Date(),
    lastDownloadDate: null,
    downloadCount: 0,
    size: req.file.size,
    mimeType: req.file.mimetype,
  };

  fileStorage.addFile(metadata);

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const downloadLink = `${baseUrl}/api/files/download/${fileId}`;

  res.json({
    success: true,
    fileId,
    downloadLink,
    fileName: req.file.originalname,
    size: req.file.size,
  });
});

// Скачивание файла
router.get('/download/:id', (req: Request, res: Response) => {
  const fileId = req.params.id;
  const fileMetadata = fileStorage.getFile(fileId);

  if (!fileMetadata) {
    res.status(404).json({ error: 'File not found' });
    return;
  }

  const filePath = path.join(fileStorage.getUploadsDir(), fileMetadata.fileName);

  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File not found on disk' });
    return;
  }

  // Обновляем информацию о скачивании
  fileStorage.updateDownloadInfo(fileId);

  res.download(filePath, fileMetadata.originalName, (err) => {
    if (err) {
      console.error('Error downloading file:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Error downloading file' });
      }
    }
  });
});

// Получение информации о файле
router.get('/info/:id', (req: Request, res: Response) => {
  const fileId = req.params.id;
  const fileMetadata = fileStorage.getFile(fileId);

  if (!fileMetadata) {
    res.status(404).json({ error: 'File not found' });
    return;
  }

  res.json(fileMetadata);
});

// Статистика по файлам
router.get('/stats', (req: Request, res: Response) => {
  const stats = fileStorage.getStats();
  res.json(stats);
});

  return router;
}
