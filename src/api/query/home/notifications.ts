import { useQuery } from '@tanstack/react-query';

import { getCombinedUnreadCount } from '@/api/home/notifications';
import { isLogin } from '@/utils/isLogin';

export const HOME_NOTIFICATIONS_KEY = ['home-notifications'] as const;
export const HOME_NOTIFICATION_LIST_KEY = [...HOME_NOTIFICATIONS_KEY, 'list'] as const;
export const HOME_NOTIFICATION_UNREAD_KEY = [...HOME_NOTIFICATIONS_KEY, 'unread-count'] as const;
export const HOME_NOTIFICATION_PREFERENCES_KEY = ['home-notification-preferences'] as const;

export const useUnreadHomeNotificationCount = () => {
  const query = useQuery({
    queryKey: HOME_NOTIFICATION_UNREAD_KEY,
    queryFn: getCombinedUnreadCount,
    enabled: !!isLogin(),
    refetchInterval: 15000,
  });
  return { ...query, data: query.isError ? undefined : query.data };
};
