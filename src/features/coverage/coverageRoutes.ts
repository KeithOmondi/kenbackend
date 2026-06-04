import { Router } from 'express';
import {
  getCoverage,
  updateCoverageMain,
  createCounty,
  updateCounty,
  deleteCounty
} from './coverageController';
import { protect } from '../../middlewares/authMiddleware';

const router = Router();

router.get('/', getCoverage);                              // public
router.patch('/main', protect, updateCoverageMain);        // protected
router.post('/counties', protect, createCounty);           // protected
router.patch('/counties/:id', protect, updateCounty);      // protected
router.delete('/counties/:id', protect, deleteCounty);     // protected

export default router;