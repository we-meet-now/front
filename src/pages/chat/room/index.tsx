import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { useQueryClient } from '@tanstack/react-query';

import type { EnterRoomResponse } from '@/api/chat/room';
import { ApiError } from '@/api/client';
import { useGuestUsernameQuery, useUserInfoQuery } from '@/api/query/auth';
import {
  MY_CHAT_ROOMS_KEY,
  useEnterRoomQuery,
  useLeaveChatRoomMutation,
  useMyChatRoomsQuery,
} from '@/api/query/chat';
import { type StompMessage, useStompChat } from '@/hooks/useStompChat';
import { type Message, chatStore } from '@/store/chat-store';
import { ActionSheet } from '@/ui/action-sheet/action-sheet';
import { AppBar } from '@/ui/appbar/app-bar';
import { ConfirmPopup } from '@/ui/confirm-popup/confirm-popup';
import { GNB } from '@/ui/gnb/gnb';
import { PageLayout } from '@/ui/layout/page-layout';
import { LoginPromptSheet } from '@/ui/login-prompt-sheet/login-prompt-sheet';
import { Toast } from '@/ui/toast/toast';
import { cx } from '@/ui/utils';
import { buildInviteLink } from '@/utils/invite-link';
import { isLogin } from '@/utils/isLogin';
import { clearEnterAnnounced, hasAnnouncedEnter, markEnterAnnounced } from '@/utils/room-entry';

import { useGuestLoginPrompt } from '../useGuestLoginPrompt';

import * as styles from './page.css';

const TABS = [
  { key: 'chat', label: '채팅' },
  { key: 'ai', label: 'AI 매니저' },
  { key: 'calendar', label: '캘린더' },
  { key: 'poll', label: '투표', badge: 3 },
  { key: 'settlement', label: '정산' },
];

const MY_USERNAME = '도희';
const AVATAR_COLOR_MAP: Record<string, string> = {
  도희: '#3B82F6',
  민지: '#e53935',
  수현: '#fb8c00',
  지원: '#7c3aed',
  예은: '#ec4899',
};

const getAvatarColor = (name: string) =>
  AVATAR_COLOR_MAP[name] ??
  `hsl(${[...name].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360},60%,50%)`;

/** 보낸 사람 구분. 예전 게스트 메시지는 userId 없이 uuId만 있어서 uuId를 먼저 본다 */
const getSenderKey = (stomp: Pick<StompMessage, 'userId' | 'uuId'>) =>
  stomp.uuId ?? String(stomp.userId);

/**
 * 입장·퇴장 순서대로 지금 방에 있는 사람을 따라가며, 이미 입장해 있는 사람의 ENTER는 중복으로 본다.
 * 예전에는 연결할 때마다 ENTER를 보내 서버 내역에 같은 사람의 입장 메시지가 여러 번 쌓여 있다.
 * 퇴장(LEAVE) 뒤 다시 들어온 ENTER는 중복이 아니다.
 */
const isRepeatedEnter = (
  stomp: Pick<StompMessage, 'userId' | 'uuId' | 'chatType'>,
  presentSenders: Set<string>,
) => {
  const key = getSenderKey(stomp);
  if (stomp.chatType === 'ENTER') {
    if (presentSenders.has(key)) return true;
    presentSenders.add(key);
    return false;
  }
  if (stomp.chatType === 'LEAVE') presentSenders.delete(key);
  return false;
};

/**
 * 이 방에 이미 입장해 있는지. 서버 내역에 내 입장·퇴장 기록이 있으면 마지막 기록을 따르고,
 * 내역을 받지 못하는 게스트 등은 이 브라우저에 남긴 입장 기록으로 판단한다.
 */
const hasEnteredBefore = (
  roomId: number,
  userId: number | null,
  chatList: EnterRoomResponse['chatList'],
) => {
  if (userId == null) return false;
  const lastPresence = (chatList ?? [])
    .filter((chat) => chat.chatType !== 'CHAT' && Number(chat.userId) === userId)
    .at(-1);
  if (lastPresence) return lastPresence.chatType === 'ENTER';
  return hasAnnouncedEnter(roomId, userId);
};

/** 화면에 보여줄 보낸 사람 이름. 서버가 username을 주지 않으면 식별자로 대신한다 */
const getSenderName = (stomp: Pick<StompMessage, 'userId' | 'uuId' | 'username'>) =>
  stomp.username || getSenderKey(stomp);

type ChatIdentity = { userId: number | null; username: string | null };

/**
 * enter-room 실패 안내. 명세상 401은 토큰이 없거나 만료·무효, 403(statusCode 4030)은 이 방의 참여자가 아님이다.
 * 서버는 초대 코드(enterCode)로 참여자를 등록하는 API가 없어, 참여자가 아니면 프론트에서 입장시킬 방법이 없다.
 */
const getEnterRoomErrorText = (error: Error) => {
  if (error instanceof ApiError && error.status === 403) {
    return '이 채팅방의 참여자가 아니라서 입장할 수 없어요. 모임을 만든 사람에게 참여를 요청해 주세요.';
  }
  if (error instanceof ApiError && error.status === 401) {
    return isLogin()
      ? '로그인이 만료되었어요. 다시 로그인한 뒤 입장해 주세요.'
      : '게스트 인증이 만료되었어요. 초대 링크로 다시 들어와 주세요.';
  }
  // 없거나 삭제된 방. 랜딩 '모임 참여하기'에 잘못된 방 번호를 넣었을 때도 여기로 온다
  if (error instanceof ApiError && error.status === 404) {
    return '참여할 수 없는 모임이에요.';
  }
  return `채팅방 입장에 실패했어요. (${error.message})`;
};

/** 회원·게스트 모두 서버가 토큰으로 확인한 loginedUserId가 내 ID다 (UUID는 쓰지 않는다) */
const getMyIdentity = (enterData: EnterRoomResponse, guestUsername?: string): ChatIdentity => ({
  userId: enterData.loginedUserId ?? null,
  username: isLogin() ? null : (guestUsername ?? null),
});

/**
 * 서버는 메시지 작성자를 인증된 사용자 ID(userId)로 채운다.
 * 게스트는 userId 없이 저장된 예전 메시지가 있을 수 있어 username으로도 구분한다 (username은 서버에서 중복 불가).
 */
const isMyMessage = (stomp: Pick<StompMessage, 'userId' | 'username'>, me: ChatIdentity) =>
  (me.userId != null && stomp.userId != null && Number(stomp.userId) === me.userId) ||
  (me.username != null && stomp.username === me.username);

const stompMsgToMessage = (
  stomp: StompMessage,
  nextId: number,
  me: ChatIdentity,
  sentAt: Date = new Date(),
): Message | null => {
  // 내역 조회 응답에 inpDate가 빠져 있을 수 있어, 읽을 수 없는 시각은 비워 둔다
  const time = Number.isNaN(sentAt.getTime())
    ? ''
    : sentAt.toLocaleTimeString('ko-KR', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });

  const userId = getSenderName(stomp);

  if (stomp.chatType === 'ENTER' || stomp.chatType === 'LEAVE') {
    return {
      id: nextId,
      type: 'system',
      text:
        stomp.chatType === 'ENTER'
          ? `${userId}님이 입장하셨습니다`
          : `${userId}님이 퇴장하셨습니다`,
    };
  }

  if (stomp.chatType === 'CHAT' && stomp.message) {
    const isMine = isMyMessage(stomp, me);
    return {
      id: nextId,
      type: isMine ? 'mine' : 'other',
      sender: userId,
      avatarColor: getAvatarColor(userId),
      avatarText: userId[0],
      text: stomp.message,
      time,
      showAvatar: !isMine,
      showName: !isMine,
    };
  }

  return null;
};

export const ChatRoomPage = () => {
  const navigate = useNavigate();
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const chatRoomId = Number(roomId);
  const enterRoomQuery = useEnterRoomQuery(chatRoomId, searchParams.get('code'));
  const enterData = enterRoomQuery.data;
  // 방 이름은 내 모임 목록에서 찾는다 (게스트도 게스트 토큰으로 목록을 받는다). 없으면 기본 이름을 보여준다
  const { data: myRooms } = useMyChatRoomsQuery();
  const myRoomItem = myRooms?.find(({ chatRoom }) => chatRoom.chatRoomId === chatRoomId);
  const myRoom = myRoomItem?.chatRoom;
  const roomName = myRoom?.chatRoomNm ?? '채팅방';
  // 서버가 지금 참여 중(useYn='Y')인 인원을 센 값. 목록에 방이 없거나 값이 빠지면 인원은 표시하지 않는다
  const participantCount = myRoomItem?.participantCount;
  // 초대 코드는 내 모임 목록 값을 우선 쓰고, 목록에 없으면 초대 링크로 들어온 주소의 code를 쓴다
  const enterCode = myRoom?.enterCode || searchParams.get('code');
  // 이름을 아직 받지 못했을 때 대신 보여줄 값
  const username = enterData?.loginedUserId != null ? String(enterData.loginedUserId) : MY_USERNAME;
  // 수신 effect 의존성으로 쓰므로 객체 대신 원시값으로 둔다
  const myIdentityUserId = enterData?.loginedUserId ?? null;
  // 마이페이지를 거치지 않고 바로 입장해도 이름이 있도록 채팅방에서 직접 조회한다 (회원/게스트 중 하나만 호출됨)
  const { data: userInfo } = useUserInfoQuery();
  const guestUsernameQuery = useGuestUsernameQuery(enterRoomQuery.isSuccess);
  const guestUsername = guestUsernameQuery.data;
  const myIdentityUsername = (!isLogin() && guestUsername) || null;
  const myDisplayName = (isLogin() ? userInfo?.data.username : guestUsername) ?? username;
  // 게스트는 username 등록이 끝난 뒤 연결해야 입장 메시지에 이름이 실린다. 등록에 실패해도 채팅은 연결한다
  const isGuestUsernameSettled =
    !!isLogin() || guestUsernameQuery.isSuccess || guestUsernameQuery.isError;
  const [activeTab, setActiveTab] = useState('chat');
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [isLeaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const leaveMutation = useLeaveChatRoomMutation();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const { promptEntry, guardLeave, handleGnbMenuClick, closePrompt, goToLogin } =
    useGuestLoginPrompt();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  // 맨 아래 근처가 화면에 보이는지. 위로 올려 보고 있을 때만 '맨 아래로' 버튼을 띄운다
  const bottomZoneRef = useRef<HTMLDivElement>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const nextIdRef = useRef(300);
  const queryClient = useQueryClient();

  const {
    messages: stompMessages,
    isConnected,
    sendMessage,
  } = useStompChat({
    roomId: chatRoomId,
    enabled: enterRoomQuery.isSuccess && isGuestUsernameSettled,
    // 처음 입장할 때만 "OO님이 입장하셨습니다"를 남긴다 (탭 이동·재연결마다 쌓이지 않도록)
    shouldAnnounceEnter: () =>
      !hasEnteredBefore(chatRoomId, myIdentityUserId, enterData?.chatList ?? null),
    onEnterAnnounced: () => {
      if (myIdentityUserId != null) markEnterAnnounced(chatRoomId, myIdentityUserId);
    },
  });
  // 지금 방에 입장해 있는 사람. 실시간으로 들어온 ENTER가 중복인지 판단한다
  const presentSendersRef = useRef<Set<string>>(new Set());

  // 입장 응답의 지난 대화로 store를 채운다
  useEffect(() => {
    if (enterRoomQuery.isError) {
      chatStore.setMessages([
        { id: 0, type: 'system', text: getEnterRoomErrorText(enterRoomQuery.error) },
      ]);
      return;
    }
    if (!enterData) return;

    // 게스트는 서버 내역(GET 조회)을 받지 못하면 chatList가 없다.
    // 상단 탭(AI 매니저·캘린더 등)을 다녀온 경우처럼 같은 방의 대화가 남아 있으면 비우지 않고 이어서 보여준다
    const isGuestWithoutHistory = !isLogin() && enterData.chatList == null;
    if (
      isGuestWithoutHistory &&
      chatStore.getRoomId() === chatRoomId &&
      chatStore.getMessages().length > 0
    ) {
      return;
    }

    const me = getMyIdentity(enterData, guestUsername);
    const presentSenders = new Set<string>();
    presentSendersRef.current = presentSenders;
    chatStore.setMessages(
      (enterData.chatList ?? [])
        .filter((chat) => !isRepeatedEnter(chat, presentSenders))
        // 실시간 메시지 id(양수)와 겹치지 않도록 지난 대화는 음수 id를 쓴다
        .map((chat, index) => stompMsgToMessage(chat, -(index + 1), me, new Date(chat.inpDate)))
        .filter((msg): msg is Message => msg !== null),
      chatRoomId,
    );
  }, [enterData, enterRoomQuery.isError, enterRoomQuery.error, guestUsername, chatRoomId]);

  useEffect(() => {
    return chatStore.subscribe(() => {
      setMessages([...chatStore.getMessages()]);
    });
  }, []);

  // 입장하면서 참여자로 등록될 수 있어, 입장 전에 받아 둔 목록의 참여 인원을 입장 후 다시 맞춘다
  useEffect(() => {
    if (enterRoomQuery.isSuccess) queryClient.invalidateQueries({ queryKey: MY_CHAT_ROOMS_KEY });
  }, [enterRoomQuery.isSuccess, queryClient]);

  // STOMP 수신 메시지 → store에 추가 (내 CHAT 메시지는 이미 로컬에 추가됐으므로 skip)
  useEffect(() => {
    if (stompMessages.length === 0) return;
    const latest = stompMessages[stompMessages.length - 1];
    if (isRepeatedEnter(latest, presentSendersRef.current)) return;
    // 누가 새로 들어오거나 나가면 참여 인원이 바뀌므로 목록을 다시 받는다
    if (latest.chatType === 'ENTER' || latest.chatType === 'LEAVE') {
      queryClient.invalidateQueries({ queryKey: MY_CHAT_ROOMS_KEY });
    }
    const me = { userId: myIdentityUserId, username: myIdentityUsername };
    if (latest.chatType === 'CHAT' && isMyMessage(latest, me)) return;
    const msg = stompMsgToMessage(latest, nextIdRef.current++, me);
    if (msg) chatStore.addMessage(msg);
  }, [stompMessages, myIdentityUserId, myIdentityUsername, queryClient]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 어느 요소가 스크롤되든 실제로 보이는지로 판단하도록 IntersectionObserver를 쓴다
  useEffect(() => {
    const zone = bottomZoneRef.current;
    if (!zone) return;
    const observer = new IntersectionObserver(([entry]) => setIsNearBottom(entry.isIntersecting));
    observer.observe(zone);
    return () => observer.disconnect();
  }, []);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  const handleSend = () => {
    const text = inputValue.trim();
    if (!text) return;

    chatStore.addMessage({
      type: 'mine',
      sender: myDisplayName,
      avatarColor: getAvatarColor(myDisplayName),
      avatarText: myDisplayName[0],
      text,
      time: new Date().toLocaleTimeString('ko-KR', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
      showAvatar: false,
      showName: false,
    });

    if (isConnected) {
      sendMessage(text);
    }

    setInputValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  // 나갔다가 다시 들어오려는 참여자(게스트 포함)에게 다시 보낼 수 있도록 방 안에서 초대 링크를 복사한다
  const handleCopyInviteLink = () => {
    setMenuOpen(false);
    if (!roomId || !enterCode) {
      setToastMessage('초대 코드가 없어 링크를 만들 수 없어요');
      return;
    }
    // clipboard API는 보안 컨텍스트(https/localhost)에서만 동작하므로 실패도 알린다
    navigator.clipboard
      .writeText(buildInviteLink(roomId, enterCode))
      .then(() => setToastMessage('초대 링크가 복사되었어요'))
      .catch(() => setToastMessage('링크를 복사하지 못했어요'));
  };

  const openLeaveConfirm = () => {
    leaveMutation.reset();
    setMenuOpen(false);
    setLeaveConfirmOpen(true);
  };

  const handleLeave = () => {
    if (leaveMutation.isPending) return;
    leaveMutation.mutate(chatRoomId, {
      onSuccess: () => {
        // 나갔다가 초대 링크로 다시 들어오면 입장 메시지를 다시 남기도록 입장 기록을 지운다
        if (myIdentityUserId != null) clearEnterAnnounced(chatRoomId, myIdentityUserId);
        // 나간 방으로 뒤로가기 하지 않도록 히스토리를 교체한다. 게스트는 돌아갈 목록이 없어 첫 화면으로 보낸다
        navigate(isLogin() ? '/chat' : '/', { replace: true });
      },
    });
  };

  const handleTabClick = (key: string) => {
    if (key === 'chat') {
      setActiveTab(key);
      return;
    }
    navigate(`/room/${roomId}/${key}`);
  };

  return (
    <PageLayout
      header={
        <>
          <AppBar
            title={roomName}
            subTitle={[
              participantCount != null && `${participantCount}명 참여 중`,
              isConnected ? '연결됨' : '오프라인',
            ]
              .filter(Boolean)
              .join(' · ')}
            showBackButton
            // 회원은 채팅 목록으로 돌아간다. 탭 이동·모임 생성 단계가 히스토리에 쌓여 있어 -1로는 엉뚱한 화면이 나온다.
            // 게스트는 나가면 대화를 이어갈 수 없으므로 로그인 유도 바텀시트를 띄운다
            onBackClick={() => {
              if (guardLeave('back')) return;
              navigate('/chat');
            }}
            rightSlot={
              <div className={styles.headerIcons}>
                <button className={styles.headerIconButton}>🔍</button>
                <button
                  type="button"
                  className={styles.headerIconButton}
                  aria-label="채팅방 메뉴"
                  onClick={() => setMenuOpen(true)}
                >
                  ☰
                </button>
              </div>
            }
          />
          {/* ── 탭 네비게이션 ── */}
          <div className={styles.tabBar}>
            {TABS.map((tab) => (
              <div
                key={tab.key}
                className={cx(styles.tab, activeTab === tab.key && styles.activeTab)}
                onClick={() => handleTabClick(tab.key)}
              >
                {tab.label}
                {tab.badge && <span className={styles.tabBadge}>{tab.badge}</span>}
              </div>
            ))}
          </div>
        </>
      }
      footer={
        /* ── 메시지 입력창 ── */
        <>
          <div className={styles.inputArea}>
            {!isNearBottom && (
              <button
                type="button"
                className={styles.scrollToBottomButton}
                aria-label="맨 아래로 이동"
                onClick={scrollToBottom}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
            <button className={styles.attachButton}>＋</button>
            <input
              className={styles.input}
              placeholder="메시지를 입력하세요"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button className={styles.sendButton} onClick={handleSend}>
              ↑
            </button>
          </div>
          <GNB onMenuClick={handleGnbMenuClick} />
        </>
      }
    >
      {/* ── 채팅 영역 ── */}
      <div className={styles.chatArea}>
        {messages.map((msg) => {
          // 날짜 구분선
          if (msg.type === 'date') {
            return (
              <div key={msg.id} className={styles.dateSeparator}>
                {msg.text}
              </div>
            );
          }

          // 시스템 메시지
          if (msg.type === 'system') {
            return (
              <div key={msg.id} className={styles.systemMessage}>
                {msg.text}
              </div>
            );
          }

          const isMine = msg.type === 'mine';

          return (
            <div key={msg.id} className={cx(styles.messageRow, isMine && styles.messageRowMine)}>
              {/* 아바타: 내 메시지는 숨김, 연속 메시지도 숨김 */}
              {!isMine && (
                <div
                  className={cx(styles.avatar, !msg.showAvatar && styles.avatarHidden)}
                  style={{ backgroundColor: msg.avatarColor }}
                >
                  {msg.avatarText}
                </div>
              )}

              <div className={styles.messageBody}>
                {/* 발신자 이름: 내 메시지는 숨김 */}
                {!isMine && msg.showName && <span className={styles.senderName}>{msg.sender}</span>}
                <div className={cx(styles.bubble, isMine && styles.bubbleMine)}>{msg.text}</div>
                <div className={cx(styles.messageFooter, isMine && styles.messageFooterMine)}>
                  {isMine && msg.unread && <span className={styles.unreadCount}>{msg.unread}</span>}
                  <span className={styles.messageTime}>{msg.time}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={chatEndRef} className={styles.chatEnd}>
          {/* 맨 아래에서 조금 올라간 정도는 아직 바닥으로 본다 */}
          <div ref={bottomZoneRef} className={styles.bottomZone} />
        </div>
      </div>

      {isMenuOpen && (
        <ActionSheet
          items={[
            // 링크 공유는 회원(방장·참여자)만 한다. 게스트는 메뉴에 노출하지 않는다
            ...(isLogin()
              ? [
                  {
                    icon: '🔗',
                    label: '초대 링크 복사',
                    desc: '나간 사람도 이 링크로 다시 들어올 수 있어요',
                    onClick: handleCopyInviteLink,
                  },
                ]
              : []),
            {
              icon: '🚪',
              label: '채팅방 나가기',
              desc: '내 채팅 목록에서 사라져요',
              onClick: openLeaveConfirm,
            },
          ]}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {isLeaveConfirmOpen && (
        <ConfirmPopup
          title="채팅방을 나가시겠어요?"
          description="다시 들어오려면 초대 링크가 필요해요."
          confirmLabel="나가기"
          isPending={leaveMutation.isPending}
          errorMessage={leaveMutation.isError ? leaveMutation.error.message : null}
          onConfirm={handleLeave}
          onClose={() => setLeaveConfirmOpen(false)}
        />
      )}

      {toastMessage && <Toast title={toastMessage} onClose={() => setToastMessage(null)} />}

      {promptEntry && (
        <LoginPromptSheet entry={promptEntry} onLogin={goToLogin} onClose={closePrompt} />
      )}
    </PageLayout>
  );
};
