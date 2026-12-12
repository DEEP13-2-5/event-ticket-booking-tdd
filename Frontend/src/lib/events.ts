import type { EventCategory, EventRecord } from '../types';

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  concert: 'Concert',
  conference: 'Conference',
  sports: 'Sports',
  theatre: 'Theatre',
  other: 'Other',
};

export const CATEGORY_THEMES: Record<EventCategory, string> = {
  concert: 'poster-concert',
  conference: 'poster-conference',
  sports: 'poster-sports',
  theatre: 'poster-theatre',
  other: 'poster-other',
};

export function eventName(event: EventRecord): string {
  return event.name?.trim() || event.title?.trim() || 'Untitled event';
}

export function eventPrice(event: EventRecord): number {
  return event.price ?? event.ticketPrice ?? 0;
}

export function categoryLabel(category: EventCategory): string {
  return CATEGORY_LABELS[category] ?? 'Other';
}

export function categoryTheme(category: EventCategory): string {
  return CATEGORY_THEMES[category] ?? CATEGORY_THEMES.other;
}

export function seatPercentage(event: EventRecord): number {
  if (!event.totalSeats) return 0;
  return Math.min(100, Math.max(0, (event.availableSeats / event.totalSeats) * 100));
}

export function eventCode(event: EventRecord): string {
  return event.eventCode || 'RANG';
}

export function firstLetter(event: EventRecord): string {
  return eventName(event).trim().charAt(0).toUpperCase() || 'R';
}
