import express from 'express';
import cors from 'cors';
import authRoutes from './router/authRouter';
import bookingRoutes from './router/bookingRouter';
import eventRoutes from './router/eventRouter';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/events', eventRoutes);

export default app;