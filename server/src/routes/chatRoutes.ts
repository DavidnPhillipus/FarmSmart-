import express from 'express';
import { authenticate } from '../middleware/authMiddleware';
import {
  getConversation,
  listConversations,
  openConversation,
  sendMessage,
} from '../controllers/chatController';

const router = express.Router();

router.use(authenticate);
router.get('/conversations', listConversations);
router.post('/conversations', openConversation);
router.get('/conversations/:id', getConversation);
router.post('/conversations/:id/messages', sendMessage);

export default router;
