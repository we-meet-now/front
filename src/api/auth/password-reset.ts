import { apiClient } from '../client';
import { AUTH_URL } from '../config';

/**
 * 비밀번호 찾기(AU-05). 비로그인으로 호출한다.
 * auth-service PasswordResetController(/api/auth/v1/password-reset/*) 기준
 */

/** 오류 응답 statusCode. 화면 안내를 고를 때 쓴다 */
export const PASSWORD_RESET_STATUS = {
  /** 60초 안에 다시 발송 요청 (429) */
  SEND_COOLDOWN: '4290',
  /** 인증번호 불일치 (400) */
  CODE_INVALID: '4002',
  /** 인증번호 유효시간(5분) 초과 (400) */
  CODE_EXPIRED: '4003',
  /** 5회 실패로 재발송 전까지 확인 불가 (429) */
  ATTEMPTS_EXCEEDED: '4291',
  /** 재설정 토큰(10분) 만료·재사용 — 처음부터 다시 진행 (400) */
  TOKEN_INVALID: '4004',
} as const;

type PasswordResetResponse<T> = {
  statusCode: string;
  data: T;
  message: string;
};

/** 가입 여부와 관계없이 같은 성공 응답이 온다. 메일은 가입된 이메일에만 발송된다 */
export const sendPasswordResetCode = (email: string): Promise<PasswordResetResponse<null>> =>
  apiClient('/password-reset/send', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body: { email },
  });

/** 인증번호가 맞으면 새 비밀번호 저장에 쓰는 1회용 resetToken(10분 유효)을 준다 */
export const verifyPasswordResetCode = (
  email: string,
  code: string,
): Promise<PasswordResetResponse<{ resetToken: string }>> =>
  apiClient('/password-reset/verify', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body: { email, code },
  });

export type ResetPasswordRequest = {
  resetToken: string;
  newPassword: string;
  newPasswordConfirm: string;
};

/** 저장하면 서버가 기존에 로그인돼 있던 모든 기기의 회원 토큰을 무효화한다 */
export const resetPassword = (body: ResetPasswordRequest): Promise<PasswordResetResponse<null>> =>
  apiClient('/password-reset/confirm', {
    method: 'POST',
    baseUrl: AUTH_URL,
    body,
  });
