import { Router } from 'express';
import {
  createBooking,
  getMyBookings,
  getBookingDashboard,
  getAdminBookings,
  getAdminBookingStats,
  getBookingById,
  cancelBooking,
} from '../controllers/bookingController.js';
import { protect, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(protect);

router.post('/', createBooking);
router.get('/my', getMyBookings);
router.get('/dashboard', getBookingDashboard);
router.get('/admin/stats', authorizeRoles('admin'), getAdminBookingStats);
router.get('/admin', authorizeRoles('admin'), getAdminBookings);
router.get('/:id', getBookingById);
router.patch('/:id/cancel', cancelBooking);

export default router;
