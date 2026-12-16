/**
 * 채팅방 입장 알림(ENTER)을 이미 보낸 방 기록.
 * STOMP는 화면에 들어올 때마다 다시 연결되므로, 기록이 없으면 탭을 오갈 때마다 "OO님이 입장하셨습니다"가 쌓인다.
 * 같은 브라우저에서 사용자(userId)별로 방 번호만 남긴다. 저장소를 쓸 수 없으면 기록 없이 동작한다.
 */
const STORAGE_KEY = 'announcedRoomEntries';
/** 오래된 기록부터 지워 저장 크기를 묶어 둔다 */
const MAX_ENTRIES = 200;

const toKey = (roomId: number, userId: number) => `${userId}:${roomId}`;

const readEntries = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
};

export const hasAnnouncedEnter = (roomId: number, userId: number) =>
  readEntries().includes(toKey(roomId, userId));

const writeEntries = (entries: string[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
  } catch {
    // 저장하지 못해도 채팅은 계속한다
  }
};

export const markEnterAnnounced = (roomId: number, userId: number) => {
  const key = toKey(roomId, userId);
  writeEntries([...readEntries().filter((entry) => entry !== key), key]);
};

/** 채팅방을 나가면 다음에 다시 들어올 때 입장 메시지를 남기도록 기록을 지운다 */
export const clearEnterAnnounced = (roomId: number, userId: number) => {
  const key = toKey(roomId, userId);
  writeEntries(readEntries().filter((entry) => entry !== key));
};
