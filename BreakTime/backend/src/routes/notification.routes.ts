import { Router } from 'express';
import {
  getNotifications,
  markRead,
  markAllRead,
  createNotification,
  scheduleSedentary,
  cancelSedentary,
} from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth.middleware';
const router = Router();
router.use(authenticate);
router.get('/', getNotifications);
router.post('/', createNotification);
router.post('/schedule-sedentary', scheduleSedentary);
router.post('/cancel-sedentary', cancelSedentary);
router.put('/read-all', markAllRead);
router.put('/:id/read', markRead);
export default router;
