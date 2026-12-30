import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type EmailApiResponse, sendEmailCode, verifyEmailCode } from '@/api/auth/email';
import {
  type ResetPasswordRequest,
  resetPassword,
  sendPasswordResetCode,
  verifyPasswordResetCode,
} from '@/api/auth/password-reset';
import {
  type CheckEmailDuplicateResponse,
  type JoinRequest,
  type JoinResponse,
  type LoginRequest,
  type LoginResponse,
  type SetUsernameResponse,
  type UpdateUserInfoResponse,
  checkEmailDuplicate,
  getRandomNickname,
  getUserInfo,
  joinUser,
  loginUser,
  setUsername,
  updateUserInfo,
  verifyPassword,
} from '@/api/auth/user';
import { ApiError } from '@/api/client';
import { getStoredGuestUsername, isLogin, saveGuestUsername } from '@/utils/isLogin';

export const useJoinMutation = () => {
  return useMutation<JoinResponse, Error, Omit<JoinRequest, 'role'>>({
    mutationFn: joinUser,
  });
};

export const useLoginMutation = () => {
  return useMutation<LoginResponse, Error, LoginRequest>({
    mutationFn: loginUser,
  });
};

const USER_INFO_KEY = ['userInfo'] as const;

export const useUserInfoQuery = () => {
  return useQuery({
    queryKey: USER_INFO_KEY,
    queryFn: getUserInfo,
    enabled: !!isLogin(),
  });
};

/** 회원 닉네임(username) 변경. 이미 쓰는 이름이면 409로 실패한다 */
export const useUpdateUsernameMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<SetUsernameResponse, Error, string>({
    mutationFn: setUsername,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USER_INFO_KEY }),
  });
};

/** 회원 연락처 변경. 바꾸는 필드만 보낸다 */
export const useUpdatePhoneNumberMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<UpdateUserInfoResponse, Error, string>({
    mutationFn: (phoneNumber) => updateUserInfo({ phoneNumber }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USER_INFO_KEY }),
  });
};

/**
 * 비밀번호 변경: 현재 비밀번호로 본인 확인을 한 뒤에만 새 비밀번호를 저장한다.
 * 불일치는 오류 응답이 아니라 passwordMatch: false로 올 수 있어 직접 오류로 바꾼다.
 */
export const useChangePasswordMutation = () => {
  return useMutation<
    UpdateUserInfoResponse,
    Error,
    { currentPassword: string; newPassword: string }
  >({
    mutationFn: async ({ currentPassword, newPassword }) => {
      const { data } = await verifyPassword(currentPassword);
      if (!data?.passwordMatch) {
        throw new ApiError(400, '현재 비밀번호가 일치하지 않아요.');
      }
      return updateUserInfo({ password: newPassword });
    },
  });
};

const SET_USERNAME_MAX_ATTEMPTS = 3;

/**
 * 게스트 이름: 랜덤 이름을 받아 set-username으로 서버에 등록하고, 등록에 성공한 이름만 저장한다.
 * 저장된 이름이 있으면 이미 등록된 게스트이므로 다시 호출하지 않는다.
 * set-username은 게스트 토큰으로 사용자를 찾으므로 입장(게스트 세션 발급) 뒤(enabled)에 호출한다.
 * 회원은 username을 쓰므로 호출하지 않는다.
 */
export const useGuestUsernameQuery = (enabled: boolean) => {
  return useQuery({
    queryKey: ['guestUsername'],
    queryFn: async () => {
      const stored = getStoredGuestUsername();
      if (stored) return stored;

      // 이미 쓰는 이름이면 등록이 실패하므로 새 랜덤 이름으로 몇 번 다시 시도한다
      let lastError: unknown;
      for (let attempt = 0; attempt < SET_USERNAME_MAX_ATTEMPTS; attempt++) {
        const { data } = await getRandomNickname();
        try {
          await setUsername(data.nickname);
          saveGuestUsername(data.nickname);
          return data.nickname;
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError;
    },
    enabled: enabled && !isLogin(),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });
};

/**
 * API는 호출당 닉네임 1개를 주므로 count만큼 병렬 호출한다.
 * 같은 값이 겹칠 수 있어 중복은 제거한다.
 */
export const useRandomNicknames = (count: number) => {
  return useQuery({
    queryKey: ['randomNicknames', count],
    queryFn: async () => {
      const responses = await Promise.all(Array.from({ length: count }, getRandomNickname));
      return [...new Set(responses.map(({ data }) => data.nickname))];
    },
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: 1,
  });
};

export const useSendEmailMutation = () => {
  return useMutation<EmailApiResponse, Error, string>({
    mutationFn: sendEmailCode,
  });
};

export const useVerifyEmailMutation = () => {
  return useMutation<EmailApiResponse, Error, { email: string; code: string }>({
    mutationFn: ({ email, code }) => verifyEmailCode(email, code),
  });
};

/** 비밀번호 찾기: 인증번호 발송. 가입 여부와 관계없이 같은 응답이 온다 */
export const useSendPasswordResetCodeMutation = () => {
  return useMutation({ mutationFn: sendPasswordResetCode });
};

/** 비밀번호 찾기: 인증번호 확인. 성공하면 data.resetToken을 준다 */
export const useVerifyPasswordResetCodeMutation = () => {
  return useMutation({
    mutationFn: ({ email, code }: { email: string; code: string }) =>
      verifyPasswordResetCode(email, code),
  });
};

/** 비밀번호 찾기: 새 비밀번호 저장 */
export const useResetPasswordMutation = () => {
  return useMutation({
    mutationFn: (body: ResetPasswordRequest) => resetPassword(body),
  });
};

export const useCheckEmailDuplicateMutation = () => {
  return useMutation<CheckEmailDuplicateResponse, Error, string>({
    mutationFn: checkEmailDuplicate,
  });
};
