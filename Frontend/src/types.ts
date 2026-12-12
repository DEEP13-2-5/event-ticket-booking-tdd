export type Role = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'other',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventRecord {
  _id: string;
  eventCode: string;
  title: string;
  name?: string;
  description?: string;
  venue: string;
  category: EventCategory;
  date: string;
  price: number;
  ticketPrice?: number;
  totalSeats: number;
  availableSeats: number;
  createdAt?: string;
  updatedAt?: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingRecord {
  _id: string;
  user: string;
  event: string | EventRecord;
  tickets: number;
  seats?: number;
  totalAmount: number;
  bookedAt: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EventSearchFilters {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
}

export interface EventPayload {
  eventCode: string;
  name: string;
  description?: string;
  venue: string;
  category: EventCategory;
  date: string;
  price: number;
  totalSeats: number;
}

export interface Feedback {
  kind: 'success' | 'error';
  message: string;
}
