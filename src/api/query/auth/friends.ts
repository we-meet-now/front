import { useQuery } from '@tanstack/react-query';

import { getFriends, visibleFriends } from '@/api/auth/friends';
import { isLogin } from '@/utils/isLogin';

export const FRIENDS_KEY = ['friends'] as const;

export const useFriendsQuery = (enabled: boolean) =>
  useQuery({
    queryKey: FRIENDS_KEY,
    queryFn: getFriends,
    select: visibleFriends,
    enabled: enabled && !!isLogin(),
  });
