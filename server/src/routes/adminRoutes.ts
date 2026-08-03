import express from 'express';
import { authenticate, isAdmin } from '../middleware/authMiddleware';
import {
  createAdminUser,
  deleteCrop,
  deleteListing,
  deleteLivestock,
  deleteUser,
  getOverview,
  getReports,
  listContent,
  listUsers,
  updateOrderStatus,
  updateUser,
} from '../controllers/adminController';

const router = express.Router();

router.use(authenticate, isAdmin);

router.get('/overview', getOverview);
router.get('/reports', getReports);

router.get('/users', listUsers);
router.post('/users', createAdminUser);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

router.get('/content', listContent);
router.patch('/orders/:id', updateOrderStatus);
router.delete('/listings/:id', deleteListing);
router.delete('/crops/:id', deleteCrop);
router.delete('/livestock/:id', deleteLivestock);

export default router;
