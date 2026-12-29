import { useQuery } from '@tanstack/react-query';

import { getUnreadChatNotificationCount } from '@/api/chat/notifications';
import { isLogin } from '@/utils/isLogin';

export const CHAT_NOTIFICATIONS_KEY = ['chat-notifications'] as const;
export const CHAT_NOTIFICATION_LIST_KEY = [...CHAT_NOTIFICATIONS_KEY, 'list'] as const;
export const CHAT_NOTIFICATION_UNREAD_KEY = [...CHAT_NOTIFICATIONS_KEY, 'unread-count'] as const;

export const useUnreadChatNotificationCount = () =>
  useQuery({
    queryKey: CHAT_NOTIFICATION_UNREAD_KEY,
    queryFn: getUnreadChatNotificationCount,
    enabled: !!isLogin(),
    refetchInterval: 15000,
  });
