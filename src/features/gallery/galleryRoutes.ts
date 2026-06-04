import { Router } from 'express';
import { 
  getGalleryItems, 
  addGalleryItem, 
  updateGalleryItem, 
  deleteGalleryItem 
} from '../gallery/galleryController';
import { protect, restrictTo } from '../../middlewares/authMiddleware';
import { upload } from '../../middlewares/upload';

const router = Router();

// Public Discovery Route
router.get('/', getGalleryItems);

// Protected Admin Pipeline Matrices
router.use(protect, restrictTo('admin'));

router.post('/', upload.single('image'), addGalleryItem);
router.put('/:id', upload.single('image'), updateGalleryItem);
router.delete('/:id', deleteGalleryItem);

export default router;