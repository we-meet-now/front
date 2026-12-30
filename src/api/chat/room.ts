import { isLogin } from '@/utils/isLogin';

import { type IssuedGuestSession, ensureGuestToken } from '../auth/guest-session';
import { ApiError, apiClient } from '../client';
import { CHAT_URL } from '../config';

export type CreateChatRoomRequest = {
  chatRoomNm: string;
  invitedUserIdList: number[];
};

export type CreateChatRoomResponse = {
  statusCode: string;
  data: {
    chatRoomId: number;
    enterCode: string;
  };
  message: string;
};

export type MyChatRoomListResponse = {
  statusCode: string;
  data: {
    loginedUserId: number;
    chatRoomList: {
      chatRoom: {
        chatRoomId: number;
        chatRoomNm: string;
      };
      isNotReadCount: number;
      participantCount: number;
      lastMessage: string | null;
      lastMessageTime: string | null;
      participantImgUrlList?: (string | null)[] | null;
    }[];
  };
  message: string;
};

export type ChatParticipantProfile = {
  userId: number;
  username: string | null;
  imgUrl: string | null;
};

export type ChatParticipantsResponse = {
  statusCode: string;
  data: {
    loginedUserId: number;
    userIdList: number[];
    userInfoList: ChatParticipantProfile[];
  };
  message: string;
};

/** 인증된 사용자가 참여 중인 채팅방과 방별 미확인 메시지 수를 조회한다 */
export const getMyChatRoomList = (): Promise<MyChatRoomListResponse> =>
  apiClient('/chat-rooms', {
    baseUrl: CHAT_URL,
    auth: true,
  });

/** 현재 사용자가 참여 중인 채팅방의 활성 참여자 정보를 입장 순서대로 조회한다 */
export const getChatParticipants = (roomId: number): Promise<ChatParticipantsResponse> =>
  apiClient(`/chat-participants/roomId=${roomId}`, {
    baseUrl: CHAT_URL,
    auth: true,
  });

/** 방장 회원 토큰으로만 호출한다. 참가자는 초대 링크(enterCode)로 이후에 들어온다 */
export const createChatRoom = (body: CreateChatRoomRequest): Promise<CreateChatRoomResponse> =>
  apiClient('/chat-rooms/create', {
    method: 'POST',
    baseUrl: CHAT_URL,
    body,
    auth: true,
  });

export type ChatRoom = {
  chatRoomId: number;
  chatRoomNm: string;
  /** 모임 생성 시 받지 않는 값이라 비어 있을 수 있다 */
  placeId: number | null;
  meetType: string | null;
  meetTime: string | null;
  enterCode: string;
  inpDate: string;
  mdfyDate: string;
  inpUserId: string;
  mdfyUserId: string;
};

export type MyChatRoomItem = {
  chatRoom: ChatRoom;
  isNotReadCount: number;
  /** 아래 값은 서버 버전에 따라 없을 수 있어 선택값으로 받는다 */
  participantCount?: number;
  lastMessage?: string | null;
  lastMessageTime?: string | null;
  participantImgUrlList?: (string | null)[] | null;
};

/** 다른 채팅 API와 같이 { statusCode, data, message }로 감싸서 내려온다 */
export type MyChatRoomsResponse = {
  statusCode: string;
  data: {
    loginedUserId: number;
    /** 참여 중인 방이 없을 때 빈 배열 대신 null이 올 수 있어 화면에서 함께 처리한다 */
    chatRoomList: MyChatRoomItem[] | null;
  } | null;
  message: string;
};

/** 회원·게스트 토큰 기준으로 서버가 본인이 참여 중인 방만 내려준다 (uuid query는 보내지 않는다) */
export const getMyChatRooms = (): Promise<MyChatRoomsResponse> =>
  apiClient('/chat-rooms', {
    baseUrl: CHAT_URL,
    auth: true,
  });

export type LeaveChatRoomResponse = {
  statusCode: string;
  data: unknown;
  message: string;
};

/**
 * 채팅방 퇴장. 서버 명세가 GET이고 경로에 `roomId=`가 문자 그대로 들어간다 (`leave-room/roomId=5`).
 * 실패를 HTTP 200 + statusCode로 내려줄 수도 있어 성공 코드(2xxx)가 아니면 오류로 본다.
 */
export const leaveChatRoom = async (roomId: number): Promise<LeaveChatRoomResponse> => {
  const res = await apiClient<LeaveChatRoomResponse>(
    `/chat-rooms/leave-room/roomId=${encodeURIComponent(roomId)}`,
    { baseUrl: CHAT_URL, auth: true },
  );
  if (res.statusCode && !res.statusCode.startsWith('2')) {
    throw new Error(res.message || '채팅방을 나가지 못했어요.');
  }
  return res;
};

export type EnterRoomRequest = {
  roomId: number;
  /** 초대 링크로 처음 들어오는 회원은 아직 방 참여자가 아니라서 초대 코드로 참여를 확인받는다 */
  enterCode?: string;
};

export type ChatHistoryItem = {
  chatId: number;
  chatRoomId: number;
  userId: number | null;
  /** 예전 게스트 메시지에만 남아 있을 수 있다. 지금은 서버가 인증된 사용자 ID(userId)로 저장한다 */
  uuId?: string | null;
  /** 서버가 확인한 보낸 사람 이름 */
  username?: string | null;
  message: string;
  chatType: 'CHAT' | 'ENTER' | 'LEAVE';
  inpDate: string;
};

/** uuId도 함께 올 수 있지만 서버가 토큰에서 확인하므로 쓰지 않는다 */
export type EnterRoomResponse = {
  statusCode: string;
  statusMsg: string;
  markedReadCount: number;
  /** 서버가 토큰으로 확인한 내 사용자 ID (게스트 포함). 신규 게스트 발급 응답에는 없다 */
  loginedUserId?: number;
  /** 무인증 입장으로 신규 게스트가 발급될 때(statusCode 2030)만 온다 */
  guestToken?: string;
  /** 무인증 입장으로 신규 게스트가 발급될 때(statusCode 2030)만 온다 */
  refreshToken?: string;
  /** 대화 내역이 없으면(게스트 첫 입장 등) null로 온다 */
  chatList: ChatHistoryItem[] | null;
};

/** 회원·게스트 모두 Authorization 토큰으로 식별된다. 본문에 uuId·userId를 넣지 않는다 */
export const enterRoom = (body: EnterRoomRequest): Promise<EnterRoomResponse> =>
  apiClient('/chat-rooms/enter-room', {
    method: 'POST',
    baseUrl: CHAT_URL,
    body,
    auth: true,
  });

export type ChatHistoryResponse = {
  statusCode: string;
  data: {
    loginedUserId?: number;
    chatList: ChatHistoryItem[] | null;
  } | null;
  message: string;
};

/**
 * 채팅 내역 조회 (GET, 경로에 `roomId=`가 문자 그대로 들어간다).
 * 참여자로 등록된 사용자만 해당 방의 내역을 받는다.
 */
export const getChatHistory = (roomId: number): Promise<ChatHistoryResponse> =>
  apiClient(`/chat-rooms/roomId=${encodeURIComponent(roomId)}`, {
    baseUrl: CHAT_URL,
    auth: true,
  });

export type NewGuestEntry = {
  session: IssuedGuestSession;
  /** 발급 응답(statusCode 2030). 채팅 내역·loginedUserId는 없다 */
  entry: EnterRoomResponse;
};

/**
 * 처음 오는 게스트용 자격증명 발급. 방 참여자로 등록하려면 이 토큰과 초대 코드로 enter-room을 다시 호출해야 한다.
 */
export const enterRoomAsNewGuest = async (roomId: number): Promise<NewGuestEntry> => {
  const res = await apiClient<EnterRoomResponse>('/chat-rooms/enter-room', {
    method: 'POST',
    baseUrl: CHAT_URL,
    body: { roomId } satisfies EnterRoomRequest,
  });
  if (!res.guestToken || !res.refreshToken) {
    throw new ApiError(500, '게스트로 입장하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  return {
    session: { guestToken: res.guestToken, refreshToken: res.refreshToken },
    entry: { ...res, chatList: null },
  };
};

/** 게스트 세션 발급 후에도 초대 코드로 실제 방 참여 등록을 완료한다. */
export const enterChatRoom = async (body: EnterRoomRequest): Promise<EnterRoomResponse> => {
  if (!isLogin()) {
    await ensureGuestToken(async () => (await enterRoomAsNewGuest(body.roomId)).session);
  }
  return enterRoom(body);
};
