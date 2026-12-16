import { clearGuestSession, isLogin, saveGuestSession } from '@/utils/isLogin';

import { getRequestAuthToken } from './auth/guest-session';
import { getGuestToken } from './auth/user';
import { apiClient } from './client';
import { AUTH_URL } from './config';

export type MiddleStart = {
  startId: string;
  craftId: string;
  userNickname: string;
  userRoadAddress: string | null;
  userAddrCity?: string | null;
  userAddrGu?: string | null;
  travelTime?: number | null;
  mine: boolean;
};

export type MiddleStartInput = {
  userNickname: string;
  userRoadAddress: string;
  userAddrCity?: string;
  userAddrGu?: string;
};

export type MiddleCraft = {
  craftId: string;
  destName: string | null;
  destAddr: string | null;
  destLat: string | null;
  destLng: string | null;
  destPlaceUrl: string | null;
  isCreator: boolean;
};

export type MiddleCraftDetail = {
  craft: MiddleCraft;
  starts: MiddleStart[];
};

/**
 * 회원이면 그대로, 게스트 세션이 있으면(만료됐으면 refreshToken으로 갱신해) 같은 게스트로 이어 간다.
 * 세션이 없거나 갱신할 수 없을 때만 새 게스트 토큰을 발급받는다.
 */
export const ensureMiddleIdentity = async () => {
  if (isLogin()) return;
  if (await getRequestAuthToken()) return;
  const response = await getGuestToken();
  // 새 게스트는 새 identity라 이전 게스트의 이름 등도 함께 비운다
  clearGuestSession();
  saveGuestSession(response.data.guestToken);
};

type ApiResponse<T> = {
  statusCode: string;
  data: T;
  message: string;
};

const craftPath = '/users/no-login/middle-crafts';

export const createMiddleCraft = (): Promise<ApiResponse<MiddleCraftDetail>> =>
  apiClient(`${craftPath}`, {
    method: 'POST',
    baseUrl: AUTH_URL,
    auth: true,
  });

export const getMiddleCraft = (craftId: string): Promise<ApiResponse<MiddleCraftDetail>> =>
  apiClient(`${craftPath}/${encodeURIComponent(craftId)}`, {
    baseUrl: AUTH_URL,
    auth: true,
  });

export const createMiddleStart = (
  craftId: string,
  body: MiddleStartInput,
): Promise<ApiResponse<MiddleStart>> =>
  apiClient(`${craftPath}/${encodeURIComponent(craftId)}/starts`, {
    method: 'POST',
    baseUrl: AUTH_URL,
    body,
    auth: true,
  });

export const updateMiddleCraft = (
  craftId: string,
  body: Partial<
    Pick<MiddleCraft, 'destName' | 'destAddr' | 'destLat' | 'destLng' | 'destPlaceUrl'>
  >,
): Promise<ApiResponse<MiddleCraft>> =>
  apiClient(`${craftPath}/${encodeURIComponent(craftId)}`, {
    method: 'PUT',
    baseUrl: AUTH_URL,
    body,
    auth: true,
  });

export const deleteMiddleCraft = (craftId: string): Promise<ApiResponse<null>> =>
  apiClient(`${craftPath}/${encodeURIComponent(craftId)}`, {
    method: 'DELETE',
    baseUrl: AUTH_URL,
    auth: true,
  });

export const updateMiddleStart = (
  craftId: string,
  startId: string,
  body: MiddleStartInput,
): Promise<ApiResponse<MiddleStart>> =>
  apiClient(`${craftPath}/${encodeURIComponent(craftId)}/starts/${encodeURIComponent(startId)}`, {
    method: 'PUT',
    baseUrl: AUTH_URL,
    body,
    auth: true,
  });

export const deleteMiddleStart = (craftId: string, startId: string): Promise<ApiResponse<null>> =>
  apiClient(`${craftPath}/${encodeURIComponent(craftId)}/starts/${encodeURIComponent(startId)}`, {
    method: 'DELETE',
    baseUrl: AUTH_URL,
    auth: true,
  });
