self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let payload = {};
      try {
        payload = event.data?.json() ?? {};
      } catch (error) {
        console.warn('푸시 데이터를 읽지 못했습니다.', error);
      }
      await self.registration.showNotification(payload.title || '새 채팅이 도착했어요', {
        body: '알림 목록에서 확인해 주세요.',
        data: { url: '/notification' },
      });
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      windows.forEach((client) => client.postMessage({ type: 'CHAT_NOTIFICATION' }));
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const url = new URL('/notification', self.location.origin).href;
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (windows.length) {
        const client = await windows[0].navigate(url);
        if (client) await client.focus();
      } else {
        await self.clients.openWindow(url);
      }
    })(),
  );
});
