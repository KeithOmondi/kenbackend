import { Router } from 'express';
import {
  getServices,
  createService,
  updateService,
  deleteService
} from './servicesController';
import { protect } from '../../middlewares/authMiddleware';

const router = Router();

router.get('/', getServices);                     // public
router.post('/', protect, createService);          // protected
router.patch('/:id', protect, updateService);      // protected
router.delete('/:id', protect, deleteService);     // protected

export default router;