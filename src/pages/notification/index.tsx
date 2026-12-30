import { useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { acceptFriendRequest, rejectFriendRequest } from '@/api/auth/friend-request-notifications';
import {
  type CombinedNotification,
  deleteCombinedNotification,
  getCombinedNotifications,
  markAllCombinedNotificationsRead,
  markCombinedNotificationRead,
} from '@/api/home/notifications';
import { FRIENDS_KEY } from '@/api/query/auth/friends';
import {
  HOME_NOTIFICATIONS_KEY,
  HOME_NOTIFICATION_LIST_KEY,
  useUnreadHomeNotificationCount,
} from '@/api/query/home/notifications';
import TrashIcon from '@/assets/icons/trash.svg?react';
import { ActionSheet } from '@/ui/action-sheet/action-sheet';
import { Button } from '@/ui/button/button';
import { NotificationCard } from '@/ui/notification-card/notification-card';
import { formatNotificationDate } from '@/utils/notification-date';

import * as styles from './page.css';

export const NotificationPage = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<CombinedNotification | null>(null);
  const {
    data: notifications,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: HOME_NOTIFICATION_LIST_KEY,
    queryFn: getCombinedNotifications,
    refetchInterval: 15000,
  });
  const { data: unreadCount = 0 } = useUnreadHomeNotificationCount();
  const invalidateNotifications = () =>
    queryClient.invalidateQueries({ queryKey: HOME_NOTIFICATIONS_KEY });
  const deletion = useMutation({
    mutationFn: deleteCombinedNotification,
    onSuccess: () => {
      setSelected(null);
      void invalidateNotifications();
    },
  });
  const markRead = useMutation({
    mutationFn: markCombinedNotificationRead,
    onSuccess: () => {
      void invalidateNotifications();
    },
  });
  const markAllRead = useMutation({
    mutationFn: markAllCombinedNotificationsRead,
    onSettled: () => void invalidateNotifications(),
  });
  const respond = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'accept' | 'reject' }) =>
      action === 'accept' ? acceptFriendRequest(id) : rejectFriendRequest(id),
    onSettled: () => {
      void invalidateNotifications();
      void queryClient.invalidateQueries({ queryKey: FRIENDS_KEY });
    },
  });

  return (
    <>
      <div className={styles.list}>
        <div className={styles.actions}>
          <Button
            size="xs"
            type="button"
            onClick={() => markAllRead.mutate()}
            disabled={
              unreadCount === 0 || markAllRead.isPending || markRead.isPending || respond.isPending
            }
          >
            모두 읽음
          </Button>
        </div>
        {isLoading && <p>알림을 불러오는 중이에요.</p>}
        {isError && (
          <div role="alert">
            알림을 불러오지 못했어요. <button onClick={() => void refetch()}>다시 시도</button>
          </div>
        )}
        {notifications?.length === 0 && <p>새 알림이 없어요.</p>}
        {notifications?.map((noti) => (
          <NotificationCard
            key={`${noti.source}:${noti.id}`}
            type={noti.category}
            roomName={noti.roomName}
            date={formatNotificationDate(noti.createdAt)}
            message={noti.message}
            isRead={noti.readAt !== null}
            disabled={markRead.isPending || markAllRead.isPending || respond.isPending}
            onOpen={() => markRead.mutate(noti)}
            onMoreClick={() => setSelected(noti)}
          >
            {noti.source === 'friend-request' && (
              <div className={styles.requestActions}>
                <Button
                  size="xs"
                  color="grey"
                  type="button"
                  disabled={respond.isPending || markRead.isPending || markAllRead.isPending}
                  onClick={() => respond.mutate({ id: noti.id, action: 'reject' })}
                >
                  거절
                </Button>
                <Button
                  size="xs"
                  type="button"
                  disabled={respond.isPending || markRead.isPending || markAllRead.isPending}
                  onClick={() => respond.mutate({ id: noti.id, action: 'accept' })}
                >
                  수락
                </Button>
              </div>
            )}
          </NotificationCard>
        ))}
        {deletion.isError && <p role="alert">알림을 삭제하지 못했어요. 다시 시도해 주세요.</p>}
        {(markRead.isError || markAllRead.isError) && (
          <p role="alert">읽음 처리하지 못했어요. 다시 시도해 주세요.</p>
        )}
        {respond.isError && <p role="alert">친구 요청을 처리하지 못했어요. 다시 확인해 주세요.</p>}
      </div>
      {selected !== null && (
        <ActionSheet
          items={[
            {
              icon: <TrashIcon width={22} height={22} />,
              label: '삭제하기',
              onClick: () => deletion.mutate(selected),
            },
          ]}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
};
