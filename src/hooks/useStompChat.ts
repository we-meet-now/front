import { useCallback, useEffect, useRef, useState } from 'react';

import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

import { getRequestAuthToken } from '@/api/auth/guest-session';
import { WS_URL } from '@/api/config';

export type StompMessageType = 'CHAT' | 'ENTER' | 'LEAVE';

/** 서버가 내려주는 메시지 */
export type StompMessage = {
  /** 서버가 연결 인증(Principal)으로 확인한 작성자 ID (게스트 포함) */
  userId: number | null;
  message?: string;
  chatType: StompMessageType;
  chatRoomId?: number;
  /** 예전 게스트 메시지에만 남아 있을 수 있다 */
  uuId?: string | null;
  /** 서버가 내려주는 보낸 사람 이름 */
  username?: string | null;
};

/** 보내는 본문. 작성자는 서버가 연결 인증으로 정하므로 userId·uuId를 넣지 않는다 */
type StompSendBody = {
  chatRoomId: number;
  message: string;
  chatType: StompMessageType;
};

type UseStompChatOptions = {
  roomId: number;
  /** 입장 API가 끝나기 전에는 연결하지 않는다 */
  enabled?: boolean;
  /**
   * 연결될 때 입장 알림(ENTER)을 보낼지. 이미 입장한 방이면 false를 돌려줘 탭 이동·재연결마다 쌓이지 않게 한다.
   * 넘기지 않으면 처음 연결될 때 한 번 보낸다.
   */
  shouldAnnounceEnter?: () => boolean;
  /** 입장 알림을 보낸 뒤 호출된다 (보낸 방을 기록하는 데 쓴다) */
  onEnterAnnounced?: () => void;
};

/** stompjs debug는 CONNECT 프레임 헤더까지 찍으므로 토큰은 가리고, 개발 환경에서만 남긴다 */
const debugStomp = import.meta.env.DEV
  ? (str: string) =>
      console.debug('[STOMP]', str.replace(/(Authorization:\s*Bearer\s+)\S+/gi, '$1***'))
  : () => {};

export const useStompChat = ({
  roomId,
  enabled = true,
  shouldAnnounceEnter,
  onEnterAnnounced,
}: UseStompChatOptions) => {
  const clientRef = useRef<Client | null>(null);
  // 콜백이 바뀔 때마다 다시 연결하지 않도록 최신 값만 ref로 들고 있는다
  const shouldAnnounceEnterRef = useRef(shouldAnnounceEnter);
  const onEnterAnnouncedRef = useRef(onEnterAnnounced);
  useEffect(() => {
    shouldAnnounceEnterRef.current = shouldAnnounceEnter;
    onEnterAnnouncedRef.current = onEnterAnnounced;
  });
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<StompMessage[]>([]);

  const addMessage = useCallback((msg: StompMessage) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const sendMessage = useCallback(
    (content: string) => {
      if (!clientRef.current?.connected || !content.trim()) return false;

      clientRef.current.publish({
        destination: '/api/chat/v1/message/app/chat.sendMessage',
        body: JSON.stringify({
          chatRoomId: roomId,
          message: content,
          chatType: 'CHAT',
        } satisfies StompSendBody),
      });
      return true;
    },
    [roomId],
  );

  const disconnect = useCallback(() => {
    const client = clientRef.current;
    if (!client?.connected) return;

    client.publish({
      destination: '/api/chat/v1/message/app/chat.addUser',
      body: JSON.stringify({
        chatRoomId: roomId,
        message: '',
        chatType: 'LEAVE',
      } satisfies StompSendBody),
    });
    client.deactivate();
  }, [roomId]);

  useEffect(() => {
    if (!enabled) return;

    if (!WS_URL) {
      console.error(
        '[STOMP] WS_URL이 비어 있어 연결을 시도하지 않습니다. VITE_WS_URL 설정을 확인하세요.',
      );
      setIsConnected(false);
      return;
    }

    // 같은 화면에서 끊겼다 다시 연결(reconnectDelay)돼도 입장 알림은 한 번만 보낸다
    let hasAnnouncedEnter = false;

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 3000,
      debug: debugStomp,
      // 서버는 연결 시 받은 토큰으로 사용자를 인증한다. 재연결 때도 최신 토큰을 쓰도록 매번 다시 읽고,
      // 게스트 토큰이 만료됐으면 먼저 갱신한다
      beforeConnect: async () => {
        const token = await getRequestAuthToken();
        client.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      },
      onConnect: () => {
        console.log('[STOMP] 연결 성공 — room:', roomId);
        setIsConnected(true);
        // api/chat/v1/message 고정
        client.subscribe(`/api/chat/v1/message/topic/public`, (frame) => {
          try {
            const msg: StompMessage = JSON.parse(frame.body);
            console.log('[STOMP] 수신:', msg);
            // topic이 모든 방 공용이라 다른 방 메시지도 들어오므로 현재 방 것만 남긴다
            if (msg.chatRoomId != null && Number(msg.chatRoomId) !== roomId) return;
            addMessage(msg);
          } catch {
            // 파싱 실패한 메시지는 무시
            console.warn('[STOMP] 수신 메시지 파싱 실패:', frame.body);
          }
        });

        if (hasAnnouncedEnter || shouldAnnounceEnterRef.current?.() === false) return;
        client.publish({
          destination: '/api/chat/v1/message/app/chat.addUser',
          body: JSON.stringify({
            chatRoomId: roomId,
            message: '',
            chatType: 'ENTER',
          } satisfies StompSendBody),
        });
        hasAnnouncedEnter = true;
        onEnterAnnouncedRef.current?.();
      },
      onDisconnect: () => {
        console.warn('[STOMP] 연결 끊김');
        setIsConnected(false);
      },
      onWebSocketClose: () => setIsConnected(false),
      onWebSocketError: (event) => {
        console.error('[STOMP] WebSocket 오류:', event);
        setIsConnected(false);
      },
      onStompError: (frame) => {
        console.error('[STOMP] STOMP 오류:', frame.headers['message'], frame.body);
        setIsConnected(false);
      },
    });

    clientRef.current = client;
    client.activate();

    return () => {
      // StrictMode 재마운트 포함, 항상 이 effect에서 생성한 client를 정리
      client.deactivate();
      setIsConnected(false);
    };
  }, [enabled, roomId, addMessage]);

  return { messages, isConnected, sendMessage, disconnect };
};
