import { Router } from 'express';
import {
  getStoryContent,
  updateOriginContent,
  createTimelineEntry,
  updateTimelineEntry,
  deleteTimelineEntry
} from './storyController';
import { protect } from '../../middlewares/authMiddleware';

const router = Router();

// Public
router.get('/', getStoryContent);

// Protected (admin only)
router.patch('/origin', protect, updateOriginContent);
router.post('/timeline', protect, createTimelineEntry);
router.patch('/timeline/:id', protect, updateTimelineEntry);
router.delete('/timeline/:id', protect, deleteTimelineEntry);

export default router;