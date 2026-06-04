import { Router } from 'express';
import { createInquiry, getAllInquiries } from './contactController';
import { protect } from '../../middlewares/authMiddleware';

const router = Router();

// Public submission path
router.post('/create', createInquiry);

// Protected management trail (Only logged-in farm managers can view historical customer queues)
router.get('/get', protect, getAllInquiries);

export default router;