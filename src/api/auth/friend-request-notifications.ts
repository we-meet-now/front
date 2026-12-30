import { apiClient } from '@/api/client';
import { AUTH_URL } from '@/api/config';

type Response<T> = { statusCode: string; data: T; message: string };

export type FriendRequestNotification = {
  id: number;
  senderId: number;
  senderName: string | null;
  senderNickname: string | null;
  createdAt: string;
  readAt: string | null;
};

export type FriendAcceptanceNotification = {
  id: number;
  accepterId: number;
  accepterName: string | null;
  accepterNickname: string | null;
  createdAt: string;
  readAt: string | null;
};

const request = <T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET') =>
  apiClient<Response<T>>(`/friend-request-notifications${path}`, {
    baseUrl: AUTH_URL,
    auth: true,
    method,
  });

export const getFriendRequestNotifications = async () =>
  (await request<FriendRequestNotification[]>('')).data;
export const getUnreadFriendRequestCount = async () =>
  (await request<{ count: number }>('/unread-count')).data.count;
export const markFriendRequestRead = (id: number) => request<void>(`/${id}/read`, 'PUT');
export const markAllFriendRequestsRead = () => request<void>('/read-all', 'PUT');
export const deleteFriendRequestNotification = (id: number) => request<void>(`/${id}`, 'DELETE');
export const acceptFriendRequest = (id: number) => request<void>(`/${id}/accept`, 'POST');
export const rejectFriendRequest = (id: number) => request<void>(`/${id}/reject`, 'POST');
export const getFriendAcceptances = async () =>
  (await request<FriendAcceptanceNotification[]>('/acceptances')).data;
export const getUnreadFriendAcceptanceCount = async () =>
  (await request<{ count: number }>('/acceptances/unread-count')).data.count;
export const markFriendAcceptanceRead = (id: number) =>
  request<void>(`/acceptances/${id}/read`, 'PUT');
export const markAllFriendAcceptancesRead = () => request<void>('/acceptances/read-all', 'PUT');
export const deleteFriendAcceptance = (id: number) => request<void>(`/acceptances/${id}`, 'DELETE');
