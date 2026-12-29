import { apiClient } from '@/api/client';
import { CHAT_URL } from '@/api/config';

type Response<T> = { statusCode: string; data: T; message: string };
export type RoomSchedule = {
  scheduleId: number;
  roomId: number;
  scheduledAt: string | null;
  confirmed: boolean;
};

const route = (roomId: number) => `/chat-rooms/${encodeURIComponent(roomId)}/schedules`;

export const getRoomSchedules = async (roomId: number) =>
  (await apiClient<Response<RoomSchedule[]>>(route(roomId), { baseUrl: CHAT_URL, auth: true }))
    .data;

export const createConfirmedRoomSchedule = (roomId: number, scheduledAt: string) =>
  apiClient<Response<RoomSchedule>>(route(roomId), {
    baseUrl: CHAT_URL,
    auth: true,
    method: 'POST',
    body: { scheduledAt, confirmed: true },
  });

export const deleteRoomSchedule = (roomId: number, scheduleId: number) =>
  apiClient<Response<void>>(`${route(roomId)}/${encodeURIComponent(scheduleId)}`, {
    baseUrl: CHAT_URL,
    auth: true,
    method: 'DELETE',
  });
