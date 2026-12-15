import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useMyChatRoomListQuery } from '@/api/query/chat';
import { UserAvatar } from '@/ui/user-avatar/user-avatar';
import { cx } from '@/ui/utils';
import { isLogin } from '@/utils/isLogin';

import * as styles from './page.css';

const CHAT_TABS = [
  { key: 'friends', label: '친구' },
  { key: 'chat', label: '채팅' },
];

type AvatarPosition = {
  top: number;
  left: number;
  size: number;
};

const getAvatarPositions = (participantCount: number): AvatarPosition[] => {
  if (participantCount === 2) {
    return [{ top: 10, left: 10, size: 32 }];
  }
  if (participantCount === 3) {
    return [
      { top: 0, left: 24, size: 28 },
      { top: 24, left: 0, size: 28 },
    ];
  }
  if (participantCount === 4) {
    return [
      { top: 0, left: 14, size: 24 },
      { top: 28, left: 0, size: 24 },
      { top: 28, left: 28, size: 24 },
    ];
  }
  if (participantCount >= 5) {
    return [
      { top: 0, left: 0, size: 24 },
      { top: 0, left: 28, size: 24 },
      { top: 28, left: 0, size: 24 },
      { top: 28, left: 28, size: 24 },
    ];
  }
  return [];
};

const formatLastMessageTime = (timestamp: string | null) => {
  if (!timestamp) return null;

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;

  const elapsedMs = Date.now() - date.getTime();
  if (elapsedMs >= 24 * 60 * 60 * 1000) {
    return `${date.getMonth() + 1}월 ${date.getDate()}일`;
  }

  const hour = date.getHours();
  const period = hour < 12 ? '오전' : '오후';
  return `${period} ${hour % 12 || 12}시 ${date.getMinutes()}분`;
};

export const ChatPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('chat');
  const isLoggedIn = !!isLogin();
  const chatRoomListQuery = useMyChatRoomListQuery();

  const handleRoomClick = (roomId: number) => {
    navigate(`/room/${roomId}/chat`);
  };

  return (
    <>
      {/* ── 친구 / 채팅 탭 ── */}
      <div className={styles.tabBar}>
        {CHAT_TABS.map((tab) => (
          <div
            key={tab.key}
            className={cx(styles.tab, activeTab === tab.key && styles.activeTab)}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </div>
        ))}
      </div>

      {activeTab === 'friends' && <div className={styles.emptyState}>향후 오픈 예정이에요.</div>}

      {activeTab === 'chat' && (
        <div className={styles.chatList}>
          {!isLoggedIn ? (
            <div className={styles.emptyState}>로그인 후 채팅방 목록을 확인할 수 있어요.</div>
          ) : chatRoomListQuery.isLoading ? (
            <div className={styles.emptyState}>채팅방을 불러오는 중이에요.</div>
          ) : chatRoomListQuery.isError ? (
            <div className={styles.emptyState}>{chatRoomListQuery.error.message}</div>
          ) : chatRoomListQuery.data?.data.chatRoomList.length ? (
            chatRoomListQuery.data.data.chatRoomList.map(
              ({
                chatRoom,
                isNotReadCount,
                participantCount,
                lastMessage,
                lastMessageTime,
                participantImgUrlList,
              }) => {
                const formattedTime = formatLastMessageTime(lastMessageTime);
                const avatarPositions = getAvatarPositions(participantCount);
                const participantImageUrls = participantImgUrlList ?? [];

                return (
                  <div
                    key={chatRoom.chatRoomId}
                    className={styles.chatItem}
                    onClick={() => handleRoomClick(chatRoom.chatRoomId)}
                  >
                    <div className={styles.avatarGroup}>
                      {participantImageUrls
                        .slice(0, avatarPositions.length)
                        .map((imgUrl, index) => {
                          const position = avatarPositions[index]!;
                          const style = {
                            top: position.top,
                            left: position.left,
                            width: position.size,
                            height: position.size,
                          };

                          return (
                            <UserAvatar
                              key={`${chatRoom.chatRoomId}-${index}`}
                              imageUrl={imgUrl}
                              alt={`${chatRoom.chatRoomNm} 참여자`}
                              className={styles.avatarImage}
                              style={style}
                            />
                          );
                        })}
                    </div>
                    <div className={styles.chatInfo}>
                      <div className={styles.chatNameRow}>
                        <div className={styles.chatName}>{chatRoom.chatRoomNm}</div>
                        {participantCount >= 3 && (
                          <span className={styles.chatParticipantCount}>{participantCount}</span>
                        )}
                      </div>
                      <div className={styles.chatPreview}>
                        {lastMessage ?? '아직 메시지가 없어요.'}
                      </div>
                    </div>
                    <div className={styles.chatMeta}>
                      {formattedTime && <span className={styles.chatTime}>{formattedTime}</span>}
                      {isNotReadCount > 0 && (
                        <span className={styles.unreadCount}>{isNotReadCount}</span>
                      )}
                    </div>
                  </div>
                );
              },
            )
          ) : (
            <div className={styles.emptyState}>참여 중인 채팅방이 없어요.</div>
          )}
        </div>
      )}
    </>
  );
};
