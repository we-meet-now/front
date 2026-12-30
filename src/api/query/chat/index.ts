import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type CreateChatRoomRequest,
  type CreateChatRoomResponse,
  type EnterRoomResponse,
  type LeaveChatRoomResponse,
  type MyChatRoomsResponse,
  createChatRoom,
  enterChatRoom,
  getChatParticipants,
  getMyChatRoomList,
  getMyChatRooms,
  leaveChatRoom,
} from '@/api/chat/room';
import { hasGuestSession, isLogin } from '@/utils/isLogin';

export const MY_CHAT_ROOMS_KEY = ['myChatRooms'] as const;

export const useChatParticipantsQuery = (roomId: number) => {
  return useQuery({
    queryKey: ['chatParticipants', roomId],
    queryFn: () => getChatParticipants(roomId),
    enabled: Number.isInteger(roomId) && roomId > 0 && !!isLogin(),
    retry: false,
  });
};

export const useMyChatRoomListQuery = () => {
  return useQuery({
    queryKey: ['myChatRoomList'],
    queryFn: getMyChatRoomList,
    enabled: !!isLogin(),
  });
};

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
    refetchInterval: 15000,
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
  const queryClient = useQueryClient();
  return useQuery({
    // 초대 코드는 같은 방에 대한 보조 값이라 키에 넣지 않는다 (목록 로딩 뒤 코드가 생겨도 다시 입장하지 않도록)
    queryKey: ['enterRoom', roomId],
    queryFn: async (): Promise<EnterRoomResponse> => {
      const body = { roomId, ...(enterCode ? { enterCode } : {}) };
      const roomsQuery = queryClient
        .getQueryCache()
        .find({ queryKey: MY_CHAT_ROOMS_KEY, exact: true });
      const roomsUpdateCount = roomsQuery?.state.dataUpdateCount;
      const entry = await enterChatRoom(body);
      if (entry.statusCode === '2000' && roomsQuery) {
        // 입장 이후 갱신된 목록에는 새 메시지가 포함될 수 있으므로 기존 캐시만 수정한다.
        await queryClient.cancelQueries({ queryKey: MY_CHAT_ROOMS_KEY, exact: true });
        if (
          queryClient.getQueryCache().find({ queryKey: MY_CHAT_ROOMS_KEY, exact: true }) ===
            roomsQuery &&
          roomsQuery.state.dataUpdateCount === roomsUpdateCount
        ) {
          queryClient.setQueryData<MyChatRoomsResponse>(MY_CHAT_ROOMS_KEY, (old) =>
            old?.data?.chatRoomList
              ? {
                  ...old,
                  data: {
                    ...old.data,
                    chatRoomList: old.data.chatRoomList.map((item) =>
                      item.chatRoom.chatRoomId === roomId ? { ...item, isNotReadCount: 0 } : item,
                    ),
                  },
                }
              : old,
          );
        }
      }
      return entry;
    },
    enabled: Number.isInteger(roomId) && roomId > 0,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
};
