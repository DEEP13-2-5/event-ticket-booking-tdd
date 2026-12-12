import type {
  AuthResponse,
  BookingRecord,
  EventPayload,
  EventRecord,
  EventSearchFilters,
  User,
} from '../types';

export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, signal } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(
      0,
      `Could not reach the API at ${API_URL}. Check that the backend is running and VITE_API_URL is configured correctly.`,
    );
  }

  const raw = await response.text();
  let payload: unknown = null;
  if (raw) {
    try {
      payload = JSON.parse(raw);
    } catch {
      payload = raw;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('rang:auth-expired'));
    }
    const message =
      payload &&
      typeof payload === 'object' &&
      'message' in payload &&
      typeof payload.message === 'string'
        ? payload.message
        : `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

export const api = {
  register(input: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', { method: 'POST', body: input });
  },

  login(input: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', { method: 'POST', body: input });
  },

  listEvents(token: string, signal?: AbortSignal): Promise<EventRecord[]> {
    return request<EventRecord[]>('/events', { token, signal });
  },

  searchEvents(
    token: string,
    filters: Partial<EventSearchFilters>,
    signal?: AbortSignal,
  ): Promise<EventRecord[]> {
    const params = new URLSearchParams();
    (Object.entries(filters) as [string, string | undefined][]).forEach(([key, value]) => {
      const trimmed = value?.trim();
      if (trimmed) params.set(key, trimmed);
    });
    const query = params.toString();
    return request<EventRecord[]>(`/events/search${query ? `?${query}` : ''}`, {
      token,
      signal,
    });
  },

  getEvent(id: string, token: string, signal?: AbortSignal): Promise<EventRecord> {
    return request<EventRecord>(`/events/${encodeURIComponent(id)}`, { token, signal });
  },

  createEvent(token: string, payload: EventPayload): Promise<EventRecord> {
    return request<EventRecord>('/events', { method: 'POST', body: payload, token });
  },

  updateEvent(
    token: string,
    id: string,
    payload: Partial<EventPayload>,
  ): Promise<EventRecord> {
    return request<EventRecord>(`/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      token,
    });
  },

  deleteEvent(token: string, id: string): Promise<{ message: string }> {
    return request<{ message: string }>(`/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      token,
    });
  },

  addSeats(token: string, id: string, seats: number): Promise<EventRecord> {
    return request<EventRecord>(`/events/${encodeURIComponent(id)}/add-seats`, {
      method: 'POST',
      body: { seats },
      token,
    });
  },

  bookEvent(token: string, eventId: string, tickets: number): Promise<BookingRecord> {
    return request<BookingRecord>(`/events/${encodeURIComponent(eventId)}/book`, {
      method: 'POST',
      body: { tickets },
      token,
    });
  },

  myBookings(token: string, signal?: AbortSignal): Promise<BookingRecord[]> {
    return request<BookingRecord[]>('/bookings/me', { token, signal });
  },

  cancelBooking(token: string, bookingId: string): Promise<BookingRecord> {
    return request<BookingRecord>(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'POST',
      token,
    });
  },
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}

export function isAuthUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.role === 'user' || candidate.role === 'admin')
  );
}
