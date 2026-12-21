import { useEffect } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { syncChatPush } from './api/chat/notifications';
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
      void queryClient.resetQueries({ queryKey: ['chat-notifications'] });
      sync();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === LOCAL_STORAGE.ACCESS_TOKEN || event.key === null) handleSessionChanged();
    };
    sync();
    window.addEventListener('wemeet:session-changed', handleSessionChanged);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('wemeet:session-changed', handleSessionChanged);
      window.removeEventListener('storage', handleStorage);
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
