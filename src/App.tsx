import { useEffect } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { syncChatPush } from './api/chat/notifications';
import { FRIENDS_KEY } from './api/query/auth/friends';
import { MY_CHAT_ROOMS_KEY } from './api/query/chat';
import { CHAT_NOTIFICATIONS_KEY } from './api/query/chat/notifications';
import {
  HOME_NOTIFICATIONS_KEY,
  HOME_NOTIFICATION_PREFERENCES_KEY,
} from './api/query/home/notifications';
import { Router } from './router';
import { MobileLayout } from './ui/layout/mobile-layout';
import { LOCAL_STORAGE } from './utils/isLogin';

import './reset.css';

const queryClient = new QueryClient();

function App() {
  useEffect(() => {
    const sync = () => {
      void syncChatPush().catch((error) => console.error('푸시 구독 동기화 실패:', error));
    };
    const handleSessionChanged = () => {
      void queryClient.resetQueries({ queryKey: CHAT_NOTIFICATIONS_KEY });
      void queryClient.resetQueries({ queryKey: MY_CHAT_ROOMS_KEY });
      void queryClient.resetQueries({ queryKey: FRIENDS_KEY });
      void queryClient.resetQueries({ queryKey: HOME_NOTIFICATIONS_KEY });
      void queryClient.resetQueries({ queryKey: HOME_NOTIFICATION_PREFERENCES_KEY });
      sync();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_STORAGE.ACCESS_TOKEN || event.key === null) handleSessionChanged();
    };
    const handlePush = (event: MessageEvent) => {
      if (event.data?.type === 'CHAT_NOTIFICATION') {
        void queryClient.invalidateQueries({ queryKey: CHAT_NOTIFICATIONS_KEY });
        void queryClient.invalidateQueries({ queryKey: MY_CHAT_ROOMS_KEY });
        void queryClient.invalidateQueries({ queryKey: HOME_NOTIFICATIONS_KEY });
      }
    };
    sync();
    window.addEventListener('wemeet:session-changed', handleSessionChanged);
    window.addEventListener('storage', handleStorage);
    navigator.serviceWorker?.addEventListener('message', handlePush);
    return () => {
      window.removeEventListener('wemeet:session-changed', handleSessionChanged);
      window.removeEventListener('storage', handleStorage);
      navigator.serviceWorker?.removeEventListener('message', handlePush);
    };
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <MobileLayout>
        <Router />
      </MobileLayout>
    </QueryClientProvider>
  );
}

export default App;
