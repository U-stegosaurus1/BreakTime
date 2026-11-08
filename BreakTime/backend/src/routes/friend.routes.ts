import { Router } from 'express';
import {
  getFriends,
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  getPendingRequests,
} from '../controllers/friend.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
router.use(authenticate);

router.get('/', getFriends);
router.get('/pending', getPendingRequests);
router.post('/request', sendFriendRequest);
router.put('/:id/accept', acceptFriendRequest);
router.put('/:id/decline', declineFriendRequest);

export default router;
