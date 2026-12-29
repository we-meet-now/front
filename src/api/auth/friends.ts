import { apiClient } from '@/api/client';
import { AUTH_URL } from '@/api/config';

export type Friend = {
  friendId: number;
  friendName: string | null;
  friendNickname?: string | null;
  friendImgUrl: string | null;
  friendStatus: string | null;
};

type FriendListResponse = {
  statusCode: string;
  data: Friend[];
  message: string;
};

export const getFriends = async () =>
  (await apiClient<FriendListResponse>('/friends', { baseUrl: AUTH_URL, auth: true })).data;

export const friendDisplayName = (friend: Friend) =>
  friend.friendNickname?.trim() || friend.friendName?.trim() || '이름 없는 친구';

export const visibleFriends = (friends: Friend[]) =>
  friends
    .filter(
      (friend) => friend.friendStatus == null || ['NEW', 'FAVORITE'].includes(friend.friendStatus),
    )
    .sort((a, b) => friendDisplayName(a).localeCompare(friendDisplayName(b), 'ko'));
