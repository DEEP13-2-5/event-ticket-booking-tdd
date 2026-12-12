import { Router } from 'express';
import { bookEvent } from '../controllers/bookingController';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
} from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.get('/search', authenticate, listEvents);
router.get('/', authenticate, listEvents);
router.get('/:id', authenticate, getEvent);
router.post('/', authenticate, requireAdmin, createEvent);
router.post('/:id/book', authenticate, bookEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, addEventSeats);
router.put('/:id', authenticate, requireAdmin, updateEvent);
router.patch('/:id', authenticate, requireAdmin, updateEvent);
router.delete('/:id', authenticate, requireAdmin, deleteEvent);

export default router;
