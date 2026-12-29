import { apiClient } from '@/api/client';
import { CHAT_URL } from '@/api/config';
import { isLogin } from '@/utils/isLogin';

type Response<T> = { statusCode: string; data: T; message: string };
export type ChatNotification = {
  id: number;
  chatRoomId: number;
  roomName: string;
  senderName: string;
  message: string;
  createdAt: string;
  readAt: string | null;
};

const request = <T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  body?: unknown,
) =>
  apiClient<Response<T>>(`/notifications${path}`, { baseUrl: CHAT_URL, auth: true, method, body });

export const getChatNotifications = async () => (await request<ChatNotification[]>('')).data;
export const getUnreadChatNotificationCount = async () =>
  (await request<{ count: number }>('/unread-count')).data.count;
export const markChatNotificationRead = (id: number) => request<void>(`/${id}/read`, 'PUT');
export const markAllChatNotificationsRead = () => request<void>('/read-all', 'PUT');
export const deleteChatNotification = (id: number) => request<void>(`/${id}`, 'DELETE');

const ensureSupported = () => {
  if (
    !window.isSecureContext ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    throw new Error(
      '이 브라우저에서는 웹 푸시를 사용할 수 없어요. HTTPS 및 브라우저 설정을 확인해 주세요.',
    );
  }
};

const saveSubscription = async (subscription: PushSubscription) => {
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
    throw new Error('브라우저의 푸시 구독 정보를 확인할 수 없어요.');
  }
  await request<void>('/subscriptions', 'POST', {
    endpoint: json.endpoint,
    p256dh: json.keys.p256dh,
    auth: json.keys.auth,
  });
};

export const getPushSubscription = async () => {
  ensureSupported();
  const registration = await navigator.serviceWorker.getRegistration('/');
  return registration ? registration.pushManager.getSubscription() : null;
};

export const enableChatPush = async () => {
  ensureSupported();
  if (!isLogin()) throw new Error('채팅 알림을 받으려면 로그인해 주세요.');
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('브라우저 알림 권한이 필요해요.');
  const key = (await request<string>('/public-key')).data;
  await navigator.serviceWorker.register('/chat-push-sw.js');
  let timeout: ReturnType<typeof setTimeout>;
  const registration = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => {
      timeout = setTimeout(() => reject(new Error('푸시 서비스 준비 시간이 초과됐어요.')), 15000);
    }),
  ]).finally(() => clearTimeout(timeout));
  let subscription = await registration.pushManager.getSubscription();
  const keyBytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
    c.charCodeAt(0),
  );
  if (subscription) {
    const currentKey = subscription.options.applicationServerKey;
    if (
      !currentKey ||
      !new Uint8Array(currentKey).every((byte, index) => byte === keyBytes[index]) ||
      currentKey.byteLength !== keyBytes.byteLength
    ) {
      await request<void>('/subscriptions', 'DELETE', { endpoint: subscription.endpoint });
      await subscription.unsubscribe();
      subscription = null;
    }
  }
  const isNew = !subscription;
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes,
    });
  }
  try {
    await saveSubscription(subscription);
  } catch (error) {
    if (isNew) await subscription.unsubscribe();
    throw error;
  }
};

export const disableChatPush = async () => {
  const subscription = await getPushSubscription();
  if (!subscription) return;
  await request<void>('/subscriptions', 'DELETE', { endpoint: subscription.endpoint });
  if (!(await subscription.unsubscribe()))
    throw new Error('브라우저에서 푸시 구독을 해제하지 못했어요.');
};

export const syncChatPush = async () => {
  if (
    !isLogin() ||
    !window.isSecureContext ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  )
    return;
  const subscription = await getPushSubscription();
  if (subscription) await saveSubscription(subscription);
};
