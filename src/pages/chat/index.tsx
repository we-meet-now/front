import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { friendDisplayName } from '@/api/auth/friends';
import type { MyChatRoomItem } from '@/api/chat/room';
import { useFriendsQuery } from '@/api/query/auth/friends';
import { useLeaveChatRoomMutation, useMyChatRoomsQuery } from '@/api/query/chat';
import { ActionSheet } from '@/ui/action-sheet/action-sheet';
import { ConfirmPopup } from '@/ui/confirm-popup/confirm-popup';
import { Toast } from '@/ui/toast/toast';
import { UserAvatar } from '@/ui/user-avatar/user-avatar';
import { cx } from '@/ui/utils';
import { getRoomPath } from '@/utils/invite-link';
import { formatCreatedDate, formatUnreadCount, getRoomAvatarColor } from '@/utils/room';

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

/** 나를 제외한 참여자 사진을 인원수에 맞춰 겹쳐 놓는다 (최대 4장) */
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

const formatLastMessageTime = (timestamp: string | null | undefined) => {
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
  const { data: rooms, isPending, isError } = useMyChatRoomsQuery();
  const friends = useFriendsQuery(activeTab === 'friends');
  const leaveMutation = useLeaveChatRoomMutation();
  // ⋮ 메뉴를 연 방 → 나가기 확인을 받는 방 순서로 넘어간다
  const [menuRoom, setMenuRoom] = useState<MyChatRoomItem | null>(null);
  const [leavingRoom, setLeavingRoom] = useState<MyChatRoomItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const goCreateMeeting = () => navigate('/create-meeting');

  const handleRoomClick = ({ chatRoom }: MyChatRoomItem) => {
    navigate(getRoomPath(String(chatRoom.chatRoomId), chatRoom.enterCode));
  };

  const openLeaveConfirm = () => {
    leaveMutation.reset();
    setLeavingRoom(menuRoom);
    setMenuRoom(null);
  };

  const handleLeave = () => {
    if (!leavingRoom || leaveMutation.isPending) return;
    leaveMutation.mutate(leavingRoom.chatRoom.chatRoomId, {
      onSuccess: () => {
        setLeavingRoom(null);
        setToastMessage('채팅방을 나갔어요');
      },
    });
  };

  const renderChatList = () => {
    if (isPending) return <div className={styles.emptyState}>불러오는 중이에요...</div>;
    if (isError) return <div className={styles.emptyState}>채팅 목록을 불러오지 못했어요.</div>;
    if (rooms.length === 0) {
      return (
        <div className={styles.emptyState}>
          아직 참여 중인 모임이 없어요.
          <br />
          아래 버튼으로 첫 모임을 만들어 보세요!
        </div>
      );
    }

    return (
      <div className={styles.chatList}>
        {rooms.map((item) => {
          const { chatRoom, isNotReadCount, participantCount = 0, lastMessage } = item;
          const unread = formatUnreadCount(isNotReadCount);
          const formattedTime = formatLastMessageTime(item.lastMessageTime);
          const detail =
            lastMessage ||
            [chatRoom.meetType, chatRoom.meetTime].filter(Boolean).join(' · ') ||
            formatCreatedDate(chatRoom.inpDate);
          // 참여자 사진 정보가 오면 참여자 아바타 묶음을, 없으면(혼자 있는 방 등) 방 이름 아바타를 보여준다
          const avatarPositions = getAvatarPositions(participantCount);
          const participantImageUrls = (item.participantImgUrlList ?? []).slice(
            0,
            avatarPositions.length,
          );

          return (
            <div
              key={chatRoom.chatRoomId}
              className={styles.chatItem}
              onClick={() => handleRoomClick(item)}
            >
              {participantImageUrls.length > 0 ? (
                <div className={styles.avatarGroup}>
                  {participantImageUrls.map((imgUrl, index) => {
                    const position = avatarPositions[index]!;
                    return (
                      <UserAvatar
                        key={`${chatRoom.chatRoomId}-${index}`}
                        imageUrl={imgUrl}
                        alt={`${chatRoom.chatRoomNm} 참여자`}
                        className={styles.avatarImage}
                        style={{
                          top: position.top,
                          left: position.left,
                          width: position.size,
                          height: position.size,
                        }}
                      />
                    );
                  })}
                </div>
              ) : (
                <div
                  className={styles.roomAvatar}
                  style={{ backgroundColor: getRoomAvatarColor(chatRoom.chatRoomNm) }}
                >
                  {chatRoom.chatRoomNm.charAt(0) || '모'}
                </div>
              )}

              <div className={styles.chatInfo}>
                <div className={styles.chatNameRow}>
                  <div className={styles.chatName}>{chatRoom.chatRoomNm}</div>
                  {participantCount >= 3 && (
                    <span className={styles.chatParticipantCount}>{participantCount}</span>
                  )}
                </div>
                {detail && <div className={styles.chatPreview}>{detail}</div>}
              </div>

              {(formattedTime || unread) && (
                <div className={styles.chatMeta}>
                  {formattedTime && <span className={styles.chatTime}>{formattedTime}</span>}
                  {unread && <span className={styles.unreadBadge}>{unread}</span>}
                </div>
              )}

              <button
                type="button"
                className={styles.moreButton}
                aria-label={`${chatRoom.chatRoomNm} 메뉴`}
                onClick={(e) => {
                  // 줄 전체 클릭(방 입장)으로 번지지 않게 막는다
                  e.stopPropagation();
                  setMenuRoom(item);
                }}
              >
                ⋮
              </button>
            </div>
          );
        })}
      </div>
    );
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

      {activeTab === 'friends' &&
        (friends.isPending ? (
          <div className={styles.emptyState}>친구 목록을 불러오는 중이에요.</div>
        ) : friends.isError ? (
          <div className={styles.emptyState} role="alert">
            친구 목록을 불러오지 못했어요.
            <button type="button" onClick={() => void friends.refetch()}>
              다시 시도
            </button>
          </div>
        ) : friends.data.length === 0 ? (
          <div className={styles.emptyState}>아직 친구가 없어요.</div>
        ) : (
          <ul className={styles.friendList}>
            {friends.data.map((friend) => {
              const name = friendDisplayName(friend);
              return (
                <li className={styles.friendItem} key={friend.friendId}>
                  <UserAvatar
                    imageUrl={friend.friendImgUrl}
                    alt={`${name} 프로필`}
                    className={styles.friendAvatar}
                  />
                  <span className={styles.chatName}>{name}</span>
                </li>
              );
            })}
          </ul>
        ))}

      {activeTab === 'chat' && (
        <>
          {renderChatList()}
          {/* 한 계정이 여러 모임을 만들 수 있어 목록 위에 항상 떠 있는 만들기 버튼을 둔다 */}
          <button type="button" className={styles.createFab} onClick={goCreateMeeting}>
            <span className={styles.createFabIcon} aria-hidden>
              ＋
            </span>
            모임 만들기
          </button>
        </>
      )}

      {menuRoom && (
        <ActionSheet
          items={[
            {
              icon: '🚪',
              label: '채팅방 나가기',
              desc: '내 채팅 목록에서 사라져요',
              onClick: openLeaveConfirm,
            },
          ]}
          onClose={() => setMenuRoom(null)}
        />
      )}

      {leavingRoom && (
        <ConfirmPopup
          title="채팅방을 나가시겠어요?"
          description={`'${leavingRoom.chatRoom.chatRoomNm}' 방이 목록에서 사라지고, 다시 들어오려면 초대 링크가 필요해요.`}
          confirmLabel="나가기"
          isPending={leaveMutation.isPending}
          errorMessage={leaveMutation.isError ? leaveMutation.error.message : null}
          onConfirm={handleLeave}
          onClose={() => setLeavingRoom(null)}
        />
      )}

      {toastMessage && <Toast title={toastMessage} onClose={() => setToastMessage(null)} />}
    </>
  );
};
