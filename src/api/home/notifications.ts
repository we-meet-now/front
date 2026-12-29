import {
  deleteFriendAcceptance,
  deleteFriendRequestNotification,
  getFriendAcceptances,
  getFriendRequestNotifications,
  getUnreadFriendAcceptanceCount,
  getUnreadFriendRequestCount,
  markAllFriendAcceptancesRead,
  markAllFriendRequestsRead,
  markFriendAcceptanceRead,
  markFriendRequestRead,
} from '@/api/auth/friend-request-notifications';
import { apiClient } from '@/api/client';
import { CHAT_URL } from '@/api/config';

type Response<T> = { statusCode: string; data: T; message: string };

export type HomeNotification = {
  id: number;
  roomId: number;
  roomName: string;
  category: '추가' | '수정' | '삭제' | '리마인드';
  message: string;
  createdAt: string;
  readAt: string | null;
};

export type CombinedNotification = {
  id: number;
  source: 'home' | 'friend-request' | 'friend-acceptance';
  roomName: string;
  category: HomeNotification['category'] | '친구';
  message: string;
  createdAt: string;
  readAt: string | null;
};

export type HomeNotificationPreferences = {
  remindPreAlert: boolean;
  remindD1: boolean;
  remindDday: boolean;
  scheduleChange: boolean;
  scheduleDelete: boolean;
  calendarCreate: boolean;
  calendarChange: boolean;
};

const request = <T>(path: string, method: 'GET' | 'PUT' | 'DELETE' = 'GET', body?: unknown) =>
  apiClient<Response<T>>(`/home-notifications${path}`, {
    baseUrl: CHAT_URL,
    auth: true,
    method,
    body,
  });

export const getHomeNotifications = async () => (await request<HomeNotification[]>('')).data;
export const getUnreadHomeNotificationCount = async () =>
  (await request<{ count: number }>('/unread-count')).data.count;
export const markHomeNotificationRead = (id: number) => request<void>(`/${id}/read`, 'PUT');
export const markAllHomeNotificationsRead = () => request<void>('/read-all', 'PUT');
export const deleteHomeNotification = (id: number) => request<void>(`/${id}`, 'DELETE');

export const getCombinedNotifications = async (): Promise<CombinedNotification[]> => {
  const [home, friends, acceptances] = await Promise.all([
    getHomeNotifications(),
    getFriendRequestNotifications(),
    getFriendAcceptances(),
  ]);
  return [
    ...home.map((item) => ({ ...item, source: 'home' as const })),
    ...friends.map((item) => ({
      id: item.id,
      source: 'friend-request' as const,
      roomName: item.senderNickname?.trim() || item.senderName?.trim() || '알 수 없는 사용자',
      category: '친구' as const,
      message: '친구 요청이 도착했어요.',
      createdAt: item.createdAt,
      readAt: item.readAt,
    })),
    ...acceptances.map((item) => ({
      id: item.id,
      source: 'friend-acceptance' as const,
      roomName: item.accepterNickname?.trim() || item.accepterName?.trim() || '알 수 없는 사용자',
      category: '친구' as const,
      message: '친구 요청을 수락했어요.',
      createdAt: item.createdAt,
      readAt: item.readAt,
    })),
  ]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);
};

export const getCombinedUnreadCount = async () => {
  const [home, friends, acceptances] = await Promise.all([
    getUnreadHomeNotificationCount(),
    getUnreadFriendRequestCount(),
    getUnreadFriendAcceptanceCount(),
  ]);
  return home + friends + acceptances;
};

export const markCombinedNotificationRead = (item: CombinedNotification) => {
  if (item.source === 'home') return markHomeNotificationRead(item.id);
  if (item.source === 'friend-request') return markFriendRequestRead(item.id);
  return markFriendAcceptanceRead(item.id);
};

export const deleteCombinedNotification = (item: CombinedNotification) => {
  if (item.source === 'home') return deleteHomeNotification(item.id);
  if (item.source === 'friend-request') return deleteFriendRequestNotification(item.id);
  return deleteFriendAcceptance(item.id);
};

export const markAllCombinedNotificationsRead = async () => {
  const results = await Promise.allSettled([
    markAllHomeNotificationsRead(),
    markAllFriendRequestsRead(),
    markAllFriendAcceptancesRead(),
  ]);
  if (results.some((result) => result.status === 'rejected')) throw new Error('읽음 처리 실패');
};

export const getHomeNotificationPreferences = async () =>
  (await request<HomeNotificationPreferences>('/preferences')).data;
export const saveHomeNotificationPreferences = async (value: HomeNotificationPreferences) =>
  (await request<HomeNotificationPreferences>('/preferences', 'PUT', value)).data;
