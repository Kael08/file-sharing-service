import { Router, Request, Response } from 'express';
import { verifyUser, generateToken } from '../utils/auth';

const router = Router();

// Логин
router.post('/login', (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required' });
    return;
  }

  if (verifyUser(username, password)) {
    const token = generateToken(username);
    res.json({
      success: true,
      token,
      username,
    });
  } else {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

export default router;
