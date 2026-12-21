import { apiClient } from '../client';
import { AUTH_URL } from '../config';

export type JoinRequest = {
  email?: string;
  password?: string;
  passwordCorrect?: string;
  username?: string;
  phoneNumber?: string;
  role: 'ROLE_USER';
};

export type JoinResponse = {
  statusCode: string;
  data: unknown;
  message: string;
};

export const joinUser = (body: Omit<JoinRequest, 'role'>): Promise<JoinResponse> =>
  apiClient('/users/join', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body: { ...body, role: 'ROLE_USER' },
  });

export type CheckEmailDuplicateResponse = {
  statusCode: string;
  data: {
    email: string;
    duplicate: boolean;
  };
  message: string;
};

/** 가입 이력이 있는 이메일인지 확인한다. 인증번호 발송 전에 호출해 가입 단계까지 가서야 실패하는 일을 막는다 */
export const checkEmailDuplicate = (email: string): Promise<CheckEmailDuplicateResponse> =>
  apiClient('/users/check-email-duplicate', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body: { email },
  });

export type LoginRequest = {
  email: string;
  password: string;
};

export type LoginResponse = {
  statusCode: string;
  data: {
    accessToken: string;
    refreshToken: string;
  };
  message: string;
};

export const loginUser = (body: LoginRequest): Promise<LoginResponse> =>
  apiClient('/users/login', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body,
  });

export const logoutUser = (accessToken: string, refreshToken: string): Promise<{ statusCode: string; message: string }> =>
  apiClient('/users/logout', {
    method: 'POST',
    baseUrl: AUTH_URL,
    auth: true,
    authToken: accessToken,
    body: { refreshToken },
  });

export type UserInfo = {
  userId: number;
  username: string | null;
  email: string;
  imgUrl: string;
  nickname: string;
  phoneNumber: string | null;
};

export type UserInfoResponse = {
  statusCode: string;
  data: UserInfo;
  message: string;
};

export type RandomNicknameResponse = {
  statusCode: string;
  data: {
    nickname: string;
  };
  message: string;
};

export const getRandomNickname = (): Promise<RandomNicknameResponse> =>
  apiClient('/users/create-random-username', {
    baseUrl: AUTH_URL,
  });

export type SetUsernameResponse = {
  statusCode: string;
  data: unknown;
  message: string;
};

/** 토큰으로 사용자를 찾아 username을 바꾼다 (게스트는 guestToken의 uuId 기준). 이미 쓰는 이름이면 실패한다 */
export const setUsername = (username: string): Promise<SetUsernameResponse> =>
  apiClient('/users/set-username', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body: { username },
    auth: true,
  });

export const getUserInfo = (): Promise<UserInfoResponse> =>
  apiClient('/users/get-user-info', {
    baseUrl: AUTH_URL,
    auth: true,
  });

export type GuestTokenResponse = {
  statusCode: string;
  data: {
    uuId: string;
    guestToken: string;
  };
  message: string;
};

/** 채팅방 없이 쓰는 비로그인 기능(중간장소 공유)용 게스트 토큰 발급. refreshToken은 주지 않는다 */
export const getGuestToken = (): Promise<GuestTokenResponse> =>
  apiClient('/users/no-login/get-guest-token', {
    baseUrl: AUTH_URL,
  });

export type UpdateUserInfoRequest = {
  nickname?: string;
  phoneNumber?: string;
  password?: string;
  imgUrl?: string;
};

export type UpdateUserInfoResponse = {
  statusCode: string;
  data: {
    userId: number;
    username: string;
    email: string;
    nickname: string;
    phoneNumber: string;
    imgUrl: string;
    mdfyDate: string;
  };
  message: string;
};

/** 바꿀 필드만 보낸다. 서버는 AccessToken으로 사용자를 찾는다 */
export const updateUserInfo = (body: UpdateUserInfoRequest): Promise<UpdateUserInfoResponse> =>
  apiClient('/users/update-user-info', {
    method: 'PUT',
    baseUrl: AUTH_URL,
    body,
    auth: true,
  });

export type VerifyPasswordResponse = {
  statusCode: string;
  data: {
    userId: number;
    email: string;
    passwordMatch: boolean;
  };
  message: string;
};

/** 정보 수정 전 본인 확인용. 일치 여부는 passwordMatch로 내려온다 */
export const verifyPassword = (password: string): Promise<VerifyPasswordResponse> =>
  apiClient('/users/verify-password', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body: { password },
    auth: true,
  });
