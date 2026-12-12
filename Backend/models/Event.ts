import mongoose, { Document, Model, Schema } from 'mongoose';

export const eventCategories = ['concert', 'conference', 'sports', 'theatre', 'other'] as const;
export type EventCategory = (typeof eventCategories)[number];

export interface IEvent {
  eventCode: string;
  title: string;
  description: string;
  venue: string;
  category: EventCategory;
  date: Date;
  price: number;
  totalSeats: number;
  availableSeats: number;
}

export interface IEventDocument extends IEvent, Document {}

const eventSchema = new Schema<IEventDocument>(
  {
    eventCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: eventCategories, default: 'other', required: true },
    date: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    totalSeats: { type: Number, required: true, min: 1, validate: Number.isInteger },
    availableSeats: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

eventSchema.virtual('name')
  .get(function () {
    return this.title;
  })
  .set(function (name: string) {
    this.title = name;
  });

eventSchema.virtual('ticketPrice')
  .get(function () {
    return this.price;
  })
  .set(function (price: number) {
    this.price = price;
  });

const Event =
  (mongoose.models.Event as Model<IEventDocument> | undefined) ??
  mongoose.model<IEventDocument>('Event', eventSchema);

export default Event;
