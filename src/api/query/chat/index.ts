import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ensureGuestToken } from '@/api/auth/guest-session';
import {
  type CreateChatRoomRequest,
  type CreateChatRoomResponse,
  type EnterRoomResponse,
  type LeaveChatRoomResponse,
  type MyChatRoomsResponse,
  createChatRoom,
  enterRoom,
  enterRoomAsNewGuest,
  getMyChatRooms,
  leaveChatRoom,
} from '@/api/chat/room';
import { ApiError } from '@/api/client';
import { hasGuestSession, isLogin } from '@/utils/isLogin';

export const MY_CHAT_ROOMS_KEY = ['myChatRooms'] as const;

export const useCreateChatRoomMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<CreateChatRoomResponse, Error, CreateChatRoomRequest>({
    mutationFn: createChatRoom,
    // 홈으로 돌아왔을 때 새로 만든 모임이 바로 보이도록 목록을 다시 받는다
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MY_CHAT_ROOMS_KEY }),
  });
};

/**
 * 내 모임(채팅방) 목록. 회원 토큰 또는 게스트 토큰으로 본인이 참여한 방만 받는다.
 * 채팅방에서 돌아오면 다시 받아 읽지 않은 수를 갱신한다 (기본 staleTime 0).
 */
export const useMyChatRoomsQuery = () => {
  return useQuery({
    queryKey: MY_CHAT_ROOMS_KEY,
    queryFn: getMyChatRooms,
    select: (res) => res.data?.chatRoomList ?? [],
    enabled: !!isLogin() || hasGuestSession(),
  });
};

/**
 * 채팅방 나가기. 성공하면 목록에서 바로 빼고(다시 받기 전 깜빡임 방지) 서버 목록으로 맞춘다.
 * 입장 캐시는 지우지 않는다: 채팅방 안에서 나가면 아직 마운트된 화면이 enter-room을 다시 부를 수 있고,
 * 입장 쿼리는 gcTime 0이라 화면을 벗어나면 저절로 정리된다.
 */
export const useLeaveChatRoomMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<LeaveChatRoomResponse, Error, number>({
    mutationFn: leaveChatRoom,
    onSuccess: (_res, roomId) => {
      queryClient.setQueryData<MyChatRoomsResponse>(MY_CHAT_ROOMS_KEY, (old) =>
        old?.data
          ? {
              ...old,
              data: {
                ...old.data,
                chatRoomList: (old.data.chatRoomList ?? []).filter(
                  ({ chatRoom }) => chatRoom.chatRoomId !== roomId,
                ),
              },
            }
          : old,
      );
      return queryClient.invalidateQueries({ queryKey: MY_CHAT_ROOMS_KEY });
    },
  });
};

/**
 * 입장은 POST지만 방에 들어올 때 한 번만 호출해야 하므로 useQuery로 중복 호출을 막는다
 * (StrictMode 재마운트·리렌더에도 같은 roomId면 재요청하지 않음).
 */
export const useEnterRoomQuery = (roomId: number, enterCode?: string | null) => {
  return useQuery({
    // 초대 코드는 같은 방에 대한 보조 값이라 키에 넣지 않는다 (목록 로딩 뒤 코드가 생겨도 다시 입장하지 않도록)
    queryKey: ['enterRoom', roomId],
    queryFn: async (): Promise<EnterRoomResponse> => {
      const body = { roomId, ...(enterCode ? { enterCode } : {}) };
      if (isLogin()) return enterRoom(body);

      // 게스트는 입장 전에 세션을 확인한다: 유효하면 그대로, 만료됐으면 갱신,
      // 세션이 없거나 갱신할 수 없으면 무인증 입장으로 새 게스트를 발급받는다
      const issued: { entry?: EnterRoomResponse } = {};
      await ensureGuestToken(async () => {
        const { session, entry } = await enterRoomAsNewGuest(roomId);
        issued.entry = entry;
        return session;
      });
      // 새로 발급받았으면 발급 응답이 곧 입장 결과다 (이 토큰으로 다시 부르면 참여자가 아니라 403)
      if (issued.entry) return issued.entry;

      try {
        return await enterRoom(body);
      } catch (error) {
        // 서버에 게스트를 방 참여자로 등록하는 API가 없어, 참여자가 아닌 게스트는 항상 403이다.
        // 지난 대화는 참여자만 받을 수 있으므로 내역 없이 입장시킨다 (메시지 송수신은 STOMP로 가능)
        if (error instanceof ApiError && error.status === 403) {
          const denied = (error.body ?? {}) as Partial<EnterRoomResponse>;
          return {
            statusCode: denied.statusCode ?? '4030',
            statusMsg: denied.statusMsg ?? '',
            markedReadCount: 0,
            loginedUserId: denied.loginedUserId,
            chatList: null,
          };
        }
        throw error;
      }
    },
    enabled: Number.isInteger(roomId) && roomId > 0,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
};
