import { isLogin } from '@/utils/isLogin';

import {
  getRequestAuthToken,
  handleRejectedMemberToken,
  refreshRejectedGuestToken,
} from './auth/guest-session';
import { API_MODE, BASE_URL } from './config';
import { ApiError } from './error';

export { ApiError };

type FastApiValidationItem = { loc?: (string | number)[]; msg?: string };

/** FastAPI 검증 오류의 loc(["body", "date"])에서 위치 접두어를 빼고 필드 이름만 뽑는다 */
const getInvalidFields = (detail: unknown): string[] => {
  if (!Array.isArray(detail)) return [];
  const fields = (detail as FastApiValidationItem[])
    .map((item) => item.loc?.filter((key) => !['body', 'query', 'path'].includes(String(key))))
    .filter((loc): loc is (string | number)[] => !!loc && loc.length > 0)
    .map((loc) => loc.join('.'));
  return [...new Set(fields)];
};

/**
 * 사내 백엔드는 message, 채팅 서버는 statusMsg, FastAPI는 detail로 사유를 내려준다.
 * FastAPI 422는 detail이 배열이라 그대로 보여줄 수 없으므로 문제 필드만 담아 안내한다.
 * 서버 내부 메시지(영문 검증 문구 등)는 화면에 그대로 노출하지 않는다.
 */
const getErrorMessage = (body: unknown, invalidFields: string[]) => {
  const { message, statusMsg, detail } = (body ?? {}) as {
    message?: unknown;
    statusMsg?: unknown;
    detail?: unknown;
  };
  if (typeof message === 'string' && message) return message;
  if (typeof statusMsg === 'string' && statusMsg) return statusMsg;
  if (typeof detail === 'string' && detail) return detail;
  if (invalidFields.length > 0) return `입력값이 올바르지 않아요 (${invalidFields.join(', ')})`;
  return '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
};

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  baseUrl?: string;
  auth?: boolean;
  authToken?: string;
};

export const apiClient = async <T>(url: string, options?: RequestOptions): Promise<T> => {
  if (API_MODE === 'server') {
    const send = (token: string | null) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      return fetch(`${options?.baseUrl ?? BASE_URL}${url}`, {
        method: options?.method ?? 'GET',
        headers,
        body: options?.body ? JSON.stringify(options.body) : undefined,
      });
    };

    // 회원 토큰이 우선이고, 초대 링크로 들어온 비회원은 게스트 토큰으로 호출한다
    const token = options?.auth ? (options.authToken ?? (await getRequestAuthToken())) : null;
    let res = await send(token);

    // 게스트 토큰이 거부되면 refreshToken으로 한 번만 갱신해서 다시 보낸다
    if (res.status === 401 && token && !options?.authToken && !isLogin()) {
      const nextToken = await refreshRejectedGuestToken(token);
      if (nextToken) res = await send(nextToken);
    }

    // 회원 토큰이 거부되면(다른 기기에서 비밀번호 변경 등) 정말 무효인지 확인해 로그아웃시킨다
    if (res.status === 401 && token && token === isLogin()) {
      void handleRejectedMemberToken(token);
    }

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const invalidFields = getInvalidFields(body?.detail);
      throw new ApiError(res.status, getErrorMessage(body, invalidFields), invalidFields, body);
    }

    return res.json();
  }

  throw new Error('Mock mode requires mock handler');
};
