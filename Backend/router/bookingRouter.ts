import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  getMyBookings,
} from '../controllers/bookingController';
import { authenticate } from '../middlewares/authMiddleware';

const router = Router();

router.post('/', authenticate, createBooking);
router.get('/me', authenticate, getMyBookings);
router.get('/my', authenticate, getMyBookings);
router.post('/:id/cancel', authenticate, cancelBooking);
router.patch('/:id/cancel', authenticate, cancelBooking);

export default router;
