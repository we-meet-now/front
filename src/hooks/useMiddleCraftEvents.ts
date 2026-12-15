import { useEffect } from 'react';

import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

import { AUTH_URL } from '@/api/config';
import { getAuthToken } from '@/utils/isLogin';

const MIDDLE_CRAFT_WS_URL = `${AUTH_URL}/users/no-login/middle-crafts/ws`;

type MiddleCraftEvent = {
  type: 'START_CREATED' | 'START_UPDATED' | 'START_DELETED';
  craftId: string;
  startId: string;
};

export const useMiddleCraftEvents = (craftId: string | null, onChanged: () => void) => {
  useEffect(() => {
    if (!craftId || !MIDDLE_CRAFT_WS_URL) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(MIDDLE_CRAFT_WS_URL),
      reconnectDelay: 3000,
      beforeConnect: () => {
        const token = getAuthToken();
        client.connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      },
      onConnect: () => {
        client.subscribe(`/topic/middle-crafts/${craftId}`, (frame) => {
          try {
            const event = JSON.parse(frame.body) as MiddleCraftEvent;
            if (event.craftId === craftId) onChanged();
          } catch {
            console.warn('[STOMP] 중간위치 이벤트를 해석하지 못했어요.', frame.body);
          }
        });
      },
      onStompError: (frame) => {
        console.error('[STOMP] 중간위치 이벤트 오류:', frame.headers['message']);
      },
    });

    client.activate();
    return () => {
      void client.deactivate();
    };
  }, [craftId, onChanged]);
};
