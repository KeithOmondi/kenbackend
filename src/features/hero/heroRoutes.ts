import { Router } from 'express';
import { getHeroContent, updateHeroContent, updateHeroImage } from '../hero/hero.controller';
import { protect } from '../../middlewares/authMiddleware';
import { upload } from '../../middlewares/upload';

const router = Router();

// Public
router.get('/get', getHeroContent);

// Protected
router.patch('/update',       protect, updateHeroContent);
router.patch('/image',  protect, upload.single('image'), updateHeroImage);

export default router;