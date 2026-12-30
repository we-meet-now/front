import {
  LOCAL_STORAGE,
  clearGuestSession,
  getStoredGuestRefreshToken,
  getStoredGuestToken,
  isLogin,
  saveGuestSession,
} from '@/utils/isLogin';

import { AUTH_URL } from '../config';
import { ApiError } from '../error';

/**
 * 비로그인 게스트 세션(guestToken + refreshToken) 발급·갱신·폐기.
 * - uuId는 서버가 guestToken에서 확인하므로 저장하지도, Chat API에 보내지도 않는다.
 * - apiClient의 401 재시도가 이 모듈을 부르므로, 순환 호출을 피하려고 apiClient 대신 fetch를 직접 쓴다.
 * - 응답 본문에 토큰이 있으므로 로그·분석 도구·오류 추적에 남기지 않는다.
 */

type GuestSessionResponse = {
  statusCode: string;
  data: {
    uuId: string;
    guestToken: string;
    refreshToken: string;
    guestTokenExpiresInSeconds: number;
    refreshTokenExpiresAt: string;
  };
  message: string;
};

export type IssuedGuestSession = { guestToken: string; refreshToken: string };

/** 새 게스트 세션을 받아 오는 방법. 어디서 발급받아야 하는지는 호출하는 화면이 정한다 */
export type GuestSessionIssuer = () => Promise<IssuedGuestSession>;

const GUEST_SESSION_PATH = '/users/no-login/guest-sessions';
const LOCK_NAME = 'wemeet:guest-session';

const postGuestSession = async (path: '/refresh' | '/revoke', refreshToken: string) => {
  const res = await fetch(`${AUTH_URL}${GUEST_SESSION_PATH}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new ApiError(res.status, '게스트 인증에 실패했어요. 잠시 후 다시 시도해 주세요.');
  }
  return res;
};

/** refreshToken은 갱신마다 바뀌므로 성공 응답을 받은 뒤에만 두 값을 함께 교체한다 */
const refreshGuestSession = async (refreshToken: string) => {
  const res = await postGuestSession('/refresh', refreshToken);
  const { data } = (await res.json()) as GuestSessionResponse;
  saveGuestSession(data.guestToken, data.refreshToken);
  return data.guestToken;
};

const startNewGuestSession = async (issueNew: GuestSessionIssuer) => {
  const { guestToken, refreshToken } = await issueNew();
  // 새 게스트는 새 identity라 이전 게스트의 이름 등도 함께 비운다
  clearGuestSession();
  saveGuestSession(guestToken, refreshToken);
  return guestToken;
};

let fallbackQueue: Promise<unknown> = Promise.resolve();

/**
 * 갱신은 한 번에 하나만 실행한다. 동시에 갱신하면 하나만 성공하고 나머지는 이미 폐기된 refreshToken을 쓰게 된다.
 * Web Locks로 여러 탭까지 묶고, 지원하지 않는 브라우저에서는 이 탭 안에서만 순서대로 실행한다.
 */
const withGuestLock = <T>(fn: () => Promise<T>): Promise<T> => {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    // 콜백이 돌려준 Promise가 끝날 때까지 락을 잡는다
    return new Promise<T>((resolve, reject) => {
      navigator.locks.request(LOCK_NAME, () => fn().then(resolve, reject)).catch(reject);
    });
  }
  const run = fallbackQueue.then(fn, fn);
  fallbackQueue = run.catch(() => undefined);
  return run;
};

type ObtainOptions = {
  /** 서버가 401로 거부한 토큰. 저장된 토큰이 이 값이면 아직 갱신되지 않은 것이다 */
  rejectedToken?: string;
  /** 갱신할 수 없을 때 새 게스트 세션을 받아 오는 방법. 없으면 null을 돌려준다 */
  issueNew?: GuestSessionIssuer;
};

const obtainGuestToken = ({ rejectedToken, issueNew }: ObtainOptions) =>
  withGuestLock(async (): Promise<string | null> => {
    // 락을 기다리는 동안 다른 요청·탭이 이미 갱신했으면 그 토큰을 쓴다
    const current = getStoredGuestToken();
    if (current && current !== rejectedToken) return current;

    const refreshToken = getStoredGuestRefreshToken();
    if (refreshToken) {
      try {
        return await refreshGuestSession(refreshToken);
      } catch (error) {
        // 서버 장애·네트워크 오류면 세션을 지우지 않고 실패만 알린다 (다음 요청에서 다시 갱신)
        if (!(error instanceof ApiError) || error.status >= 500) throw error;
        // 만료·폐기된 refreshToken은 UUID로도 복구할 수 없으므로 버린다
        clearGuestSession();
      }
    } else if (current) {
      // refreshToken 없이 발급된 예전 토큰이 거부되면 갱신할 방법이 없다
      clearGuestSession();
    }

    return issueNew ? startNewGuestSession(issueNew) : null;
  });

/**
 * 게스트로 채팅방에 들어가기 직전에 부른다.
 * 유효한 토큰이 있으면 그대로, 만료됐으면 갱신하고, 갱신할 수 없으면 issueNew로 새 게스트 세션을 받는다.
 */
export const ensureGuestToken = async (issueNew: GuestSessionIssuer) => {
  const token = await obtainGuestToken({ issueNew });
  if (!token) throw new ApiError(401, '게스트 인증에 실패했어요. 잠시 후 다시 시도해 주세요.');
  return token;
};

/** API 요청에 실을 토큰. 회원 토큰이 우선이고, 게스트 토큰이 만료됐으면 갱신만 한다 (새 게스트는 만들지 않는다) */
export const getRequestAuthToken = async (): Promise<string | null> => {
  const memberToken = isLogin();
  if (memberToken) return memberToken;
  const guestToken = getStoredGuestToken();
  if (guestToken) return guestToken;
  if (!getStoredGuestRefreshToken()) return null;
  return obtainGuestToken({}).catch(() => null);
};

/** 서버가 게스트 토큰을 401로 거부했을 때 갱신한다. 갱신하지 못하면 null */
export const refreshRejectedGuestToken = (rejectedToken: string) =>
  obtainGuestToken({ rejectedToken }).catch(() => null);

/** 게스트 세션 폐기. 로컬 값은 바로 지우고, 서버 폐기 실패는 화면 흐름을 막지 않도록 무시한다 */
export const revokeGuestSession = async () => {
  const refreshToken = getStoredGuestRefreshToken();
  clearGuestSession();
  if (!refreshToken) return;
  await postGuestSession('/revoke', refreshToken).catch(() => undefined);
};

/**
 * 로그인(또는 가입 직후 자동 로그인) 성공 시 회원 토큰을 저장한다.
 * 회원으로 바뀌면 게스트 세션은 더 쓰지 않으므로 서버에서도 폐기한다 (실패해도 로그인은 진행)
 */
export const startMemberSession = (accessToken: string, refreshToken: string) => {
  localStorage.setItem(LOCAL_STORAGE.ACCESS_TOKEN, accessToken);
  localStorage.setItem(LOCAL_STORAGE.REFRESH_TOKEN, refreshToken);
  window.dispatchEvent(new Event('wemeet:session-changed'));
  void revokeGuestSession();
};

export const endMemberSession = () => {
  localStorage.removeItem(LOCAL_STORAGE.ACCESS_TOKEN);
  localStorage.removeItem(LOCAL_STORAGE.REFRESH_TOKEN);
  clearGuestSession();
  sessionStorage.clear();
  window.dispatchEvent(new Event('wemeet:session-changed'));
};

let memberTokenCheck: Promise<void> | null = null;

/**
 * 회원 토큰이 401로 거부됐을 때 호출한다. 다른 기기에서 비밀번호를 바꾸는 등으로 서버가 토큰을 무효화했으면
 * 이 기기도 로그아웃하고 로그인 화면으로 보낸다.
 * 서비스마다 401 사유가 달라 잘못 로그아웃시키지 않도록, auth-service가 같은 토큰을 401로 거부할 때만 세션을 끝낸다.
 */
export const handleRejectedMemberToken = (rejectedToken: string) => {
  if (memberTokenCheck) return memberTokenCheck;
  memberTokenCheck = (async () => {
    const res = await fetch(`${AUTH_URL}/users/get-user-info`, {
      headers: { Authorization: `Bearer ${rejectedToken}` },
    }).catch(() => null);
    // 확인하는 사이 다른 탭에서 다시 로그인했으면 새 세션은 건드리지 않는다
    if (res?.status !== 401 || localStorage.getItem(LOCAL_STORAGE.ACCESS_TOKEN) !== rejectedToken) {
      return;
    }
    endMemberSession();
    const { pathname, search } = window.location;
    if (pathname !== '/login') {
      window.location.replace(`/login?redirect=${encodeURIComponent(`${pathname}${search}`)}`);
    }
  })().finally(() => {
    memberTokenCheck = null;
  });
  return memberTokenCheck;
};
