type SystemMessage = {
  id: number;
  type: 'system';
  text: string;
};

type DateMessage = {
  id: number;
  type: 'date';
  text: string;
};

type ChatMessage = {
  id: number;
  type: 'other' | 'mine' | 'ai';
  sender: string;
  avatarColor: string;
  avatarText: string;
  text: string;
  time: string;
  unread?: number;
  showAvatar?: boolean;
  showName?: boolean;
};

type Message = SystemMessage | DateMessage | ChatMessage;
type NewMessage = Omit<SystemMessage, 'id'> | Omit<DateMessage, 'id'> | Omit<ChatMessage, 'id'>;

export type { Message };

let nextId = 200;
let messages: Message[] = [];
/** 지금 messages가 어느 방의 대화인지. 같은 방에 다시 들어왔을 때 이어서 보여줄지 판단한다 */
let roomId: number | null = null;
let listeners: (() => void)[] = [];

export const chatStore = {
  getMessages: () => messages,

  getRoomId: () => roomId,

  /** 대화가 아닌 안내 문구(입장 실패 등)는 이어 보여주면 안 되므로 roomId 없이 넣는다 */
  setMessages: (msgs: Message[], msgRoomId: number | null = null) => {
    messages = msgs;
    roomId = msgRoomId;
    listeners.forEach((fn) => fn());
  },

  addMessage: (msg: NewMessage) => {
    const newMsg: Message = { ...msg, id: nextId++ };
    messages = [...messages, newMsg];
    listeners.forEach((fn) => fn());
    return newMsg;
  },

  subscribe: (fn: () => void) => {
    listeners.push(fn);
    return () => {
      listeners = listeners.filter((l) => l !== fn);
    };
  },
};
