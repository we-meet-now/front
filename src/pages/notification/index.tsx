import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { deleteChatNotification, getChatNotifications } from '@/api/chat/notifications';
import TrashIcon from '@/assets/icons/trash.svg?react';
import { ActionSheet } from '@/ui/action-sheet/action-sheet';
import { NotificationCard } from '@/ui/notification-card/notification-card';

import * as styles from './page.css';

const KEY = ['chat-notifications'];

export const NotificationPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const {
    data: notifications,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: KEY,
    queryFn: getChatNotifications,
  });
  const deletion = useMutation({
    mutationFn: deleteChatNotification,
    onSuccess: () => {
      setSelectedId(null);
      void queryClient.invalidateQueries({ queryKey: KEY });
    },
  });

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'CHAT_NOTIFICATION')
        void queryClient.invalidateQueries({ queryKey: KEY });
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [queryClient]);

  return (
    <>
      <div className={styles.list}>
        {isLoading && <p>알림을 불러오는 중이에요.</p>}
        {isError && (
          <div role="alert">
            알림을 불러오지 못했어요. <button onClick={() => void refetch()}>다시 시도</button>
          </div>
        )}
        {notifications?.length === 0 && <p>새 알림이 없어요.</p>}
        {notifications?.map((noti) => (
          <NotificationCard
            key={noti.id}
            type="채팅"
            roomName={noti.roomName}
            date={new Date(noti.createdAt).toLocaleString('ko-KR')}
            message={`${noti.senderName}: ${noti.message}`}
            onOpen={() => navigate(`/room/${noti.chatRoomId}/chat`)}
            onMoreClick={() => setSelectedId(noti.id)}
          />
        ))}
        {deletion.isError && <p role="alert">알림을 삭제하지 못했어요. 다시 시도해 주세요.</p>}
      </div>
      {selectedId !== null && (
        <ActionSheet
          items={[
            {
              icon: <TrashIcon width={22} height={22} />,
              label: '삭제하기',
              onClick: () => deletion.mutate(selectedId),
            },
          ]}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  );
};
