import { Router } from 'express';
import { register, login, refreshToken, logout, getMe } from '../auth/authController';
import { protect } from '../../middlewares/authMiddleware';

const router = Router();

// --- Public Endpoints ---
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshToken);
router.post('/logout', logout);

router.get('/me', protect, getMe);

export default router;