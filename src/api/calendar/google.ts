import { apiClient } from '../client';
import { AUTH_URL } from '../config';

type Response<T> = { statusCode: string; data: T; message: string };
export type CalendarStatus = { connected: boolean; email: string | null };
export type CalendarEvent = {
  id: string;
  calendar: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  editable: boolean;
};
export type UpdateCalendarEvent = Pick<CalendarEvent, 'title' | 'start' | 'end' | 'allDay'>;
export type CreateCalendarEvent = UpdateCalendarEvent;

const options = { baseUrl: AUTH_URL, auth: true } as const;
export const getCalendarStatus = () =>
  apiClient<Response<CalendarStatus>>('/google-calendar/status', options);
export const authorizeCalendar = () =>
  apiClient<Response<{ url: string }>>('/google-calendar/authorize', {
    ...options,
    method: 'POST',
  });
export const connectCalendar = (code: string, state: string) =>
  apiClient<Response<CalendarStatus>>('/google-calendar/connect', {
    ...options,
    method: 'POST',
    body: { code, state },
  });
export const disconnectCalendar = () =>
  apiClient<Response<null>>('/google-calendar/connection', { ...options, method: 'DELETE' });
export const getCalendarEvents = (year: number, month: number, timezone: string) =>
  apiClient<Response<{ events: CalendarEvent[] }>>(
    `/google-calendar/events?${new URLSearchParams({ year: String(year), month: String(month), timezone })}`,
    options,
  );
export const createCalendarEvent = (event: CreateCalendarEvent) =>
  apiClient<Response<CalendarEvent>>('/google-calendar/events', {
    ...options,
    method: 'POST',
    body: event,
  });
export const updateCalendarEvent = (id: string, event: UpdateCalendarEvent) =>
  apiClient<Response<null>>(`/google-calendar/events/${encodeURIComponent(id)}`, {
    ...options,
    method: 'PATCH',
    body: event,
  });
export const deleteCalendarEvent = (id: string) =>
  apiClient<Response<null>>(`/google-calendar/events/${encodeURIComponent(id)}`, {
    ...options,
    method: 'DELETE',
  });
