import express from 'express';
import * as path from 'path';
import authRoutes from './routes/auth';
import { createFileRoutes } from './routes/files';
import { CleanupService } from './services/CleanupService';
import { FileStorage } from './models/FileStorage';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Статические файлы (frontend)
app.use(express.static(path.join(__dirname, '../public')));

// Инициализация хранилища файлов
const fileStorage = new FileStorage();

// API routes
app.use('/api/files', createFileRoutes(fileStorage));
app.use('/api/auth', authRoutes);

// Инициализация сервиса очистки
const cleanupService = new CleanupService(fileStorage, 30, 24); // 30 дней, проверка каждые 24 часа
cleanupService.start();

// Обработка ошибок
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Default credentials: admin / admin123`);
});
