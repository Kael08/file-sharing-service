import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

// Простая база пользователей в памяти (в продакшене использовать БД)
const users = new Map<string, { password: string }>();

// Создаем тестового пользователя по умолчанию
const defaultUser = {
  username: 'admin',
  password: 'admin123',
};

users.set(defaultUser.username, {
  password: bcrypt.hashSync(defaultUser.password, 10),
});

export interface AuthRequest {
  username: string;
  password: string;
}

export function createUser(username: string, password: string): void {
  users.set(username, {
    password: bcrypt.hashSync(password, 10),
  });
}

export function verifyUser(username: string, password: string): boolean {
  const user = users.get(username);
  if (!user) {
    return false;
  }
  return bcrypt.compareSync(password, user.password);
}

export function generateToken(username: string): string {
  return jwt.sign({ username }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): { username: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { username: string };
    return decoded;
  } catch (error) {
    return null;
  }
}

export function authenticateToken(token: string | undefined): { username: string } | null {
  if (!token) {
    return null;
  }

  // Поддержка Bearer токена
  const actualToken = token.startsWith('Bearer ') ? token.slice(7) : token;
  return verifyToken(actualToken);
}
