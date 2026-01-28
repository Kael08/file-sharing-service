import { Request, Response, NextFunction } from 'express';
import { authenticateToken } from '../utils/auth';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = req.headers.authorization || req.query.token as string;
  const user = authenticateToken(token);

  if (!user) {
    res.status(401).json({ error: 'Unauthorized. Please provide a valid token.' });
    return;
  }

  (req as any).user = user;
  next();
}
