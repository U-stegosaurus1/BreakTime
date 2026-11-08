import { Router } from 'express';
import {
  logActivity,
  getActivityHistory,
  getTodaySummary,
  getActivityStats,
} from '../controllers/activity.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.post('/', logActivity);
router.get('/history', getActivityHistory);
router.get('/today', getTodaySummary);
// Fixes the frontend activityApi.getStats() 404 — was missing from routes
router.get('/stats', getActivityStats);

export default router;
