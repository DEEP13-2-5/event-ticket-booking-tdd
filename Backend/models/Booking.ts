import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface IBooking {
  user: Types.ObjectId;
  event: Types.ObjectId;
  tickets: number;
  totalAmount: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface IBookingDocument extends IBooking, Document {}

const bookingSchema = new Schema<IBookingDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true, min: 1, validate: Number.isInteger },
    totalAmount: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.virtual('seats')
  .get(function () {
    return this.tickets;
  })
  .set(function (seats: number) {
    this.tickets = seats;
  });

const Booking =
  (mongoose.models.Booking as Model<IBookingDocument> | undefined) ??
  mongoose.model<IBookingDocument>('Booking', bookingSchema);

export default Booking;
