import { type FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { PASSWORD_RESET_STATUS } from '@/api/auth/password-reset';
import { ApiError } from '@/api/client';
import {
  useResetPasswordMutation,
  useSendPasswordResetCodeMutation,
  useVerifyPasswordResetCodeMutation,
} from '@/api/query/auth';
import { AppBar } from '@/ui/appbar/app-bar';
import { Button } from '@/ui/button/button';
import { PageLayout } from '@/ui/layout/page-layout';
import { cx } from '@/ui/utils';
import { getSafeRedirect } from '@/utils/invite-link';

import * as styles from './page.css';

type Step = 'email' | 'code' | 'password' | 'done';

/** 로그인 화면과 입력한 이메일을 주고받는 history state */
export type EmailLocationState = { email?: string } | null;

/** 서버(PasswordResetService)와 같은 값 */
const CODE_TTL_MS = 5 * 60_000;
const RESEND_COOLDOWN_MS = 60_000;
const CODE_LENGTH = 6;
const MIN_PASSWORD_LENGTH = 6;

const STEP_HEADER: Record<Exclude<Step, 'done'>, { title: string; description: string }> = {
  email: {
    title: '비밀번호를 잊으셨나요?',
    description: '가입한 이메일로 인증번호를 보내 드려요',
  },
  code: {
    title: '인증번호를 입력해 주세요',
    description: '메일로 받은 6자리 숫자를 입력해요',
  },
  password: {
    title: '새 비밀번호를 입력해 주세요',
    description: '로그인할 때 사용할 비밀번호예요',
  },
};

const getStatusCode = (error: unknown) =>
  error instanceof ApiError
    ? (error.body as { statusCode?: unknown } | null)?.statusCode
    : undefined;

const formatRemaining = (ms: number) => {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
};

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" />
    <path
      d="M16 24.5l5.5 5.5L32 19"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * AU-05 비밀번호 찾기: 이메일 입력 → 인증번호 입력 → 새 비밀번호 입력 → 변경 완료.
 * 가입하지 않은 이메일도 같은 안내를 보여 준다 (서버도 가입 여부를 알려 주지 않는다).
 */
export const FindPasswordPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  // 로그인 화면에서 넘겨받은 redirect를 유지해, 비밀번호를 바꾸고 로그인한 뒤에도 원래 화면으로 돌아가게 한다
  const redirect = getSafeRedirect(searchParams.get('redirect'));
  const loginPath = redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login';

  const sendMutation = useSendPasswordResetCodeMutation();
  const verifyMutation = useVerifyPasswordResetCodeMutation();
  const resetMutation = useResetPasswordMutation();

  const [step, setStep] = useState<Step>('email');
  // AU-01에서 입력한 이메일이 있으면 자동 입력
  const [email, setEmail] = useState(() => (location.state as EmailLocationState)?.email ?? '');
  const [emailNotice, setEmailNotice] = useState('');
  const [sentAt, setSentAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [code, setCode] = useState('');
  const [locked, setLocked] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // 인증번호 단계에서만 남은 시간(유효시간·재발송 대기)을 1초마다 갱신한다
  useEffect(() => {
    if (step !== 'code') return;
    const timerId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [step]);

  const codeRemainingMs = Math.max(0, sentAt + CODE_TTL_MS - now);
  const resendRemainingMs = Math.max(0, sentAt + RESEND_COOLDOWN_MS - now);
  const codeExpired = codeRemainingMs === 0;

  /** 발송에 성공하면 유효시간·재발송 대기를 새로 시작하고 이전 인증번호 입력·오류는 지운다 */
  const startCodeTimer = () => {
    const sentTime = Date.now();
    setSentAt(sentTime);
    setNow(sentTime);
    setCode('');
    setLocked(false);
    verifyMutation.reset();
  };

  /** 새 비밀번호 단계에서 뒤로 가거나 인증이 만료되면 이메일 인증부터 다시 진행한다 */
  const restartFromEmail = (notice = '') => {
    setStep('email');
    setEmailNotice(notice);
    setCode('');
    setLocked(false);
    setResetToken('');
    setPassword('');
    setPasswordConfirm('');
    setPasswordError('');
    sendMutation.reset();
    verifyMutation.reset();
    resetMutation.reset();
  };

  const handleBack = () => {
    if (step === 'password') {
      restartFromEmail();
      return;
    }
    navigate(loginPath, { replace: true, state: { email: email.trim() } });
  };

  const handleSendCode = (event: FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || sendMutation.isPending) return;
    setEmailNotice('');
    sendMutation.mutate(trimmedEmail, {
      onSuccess: () => {
        setEmail(trimmedEmail);
        startCodeTimer();
        setStep('code');
      },
    });
  };

  const handleResend = () => {
    if (resendRemainingMs > 0 || sendMutation.isPending) return;
    sendMutation.mutate(email, { onSuccess: startCodeTimer });
  };

  const canVerify =
    code.length === CODE_LENGTH && !codeExpired && !locked && !verifyMutation.isPending;

  const handleVerify = (event: FormEvent) => {
    event.preventDefault();
    if (!canVerify) return;
    verifyMutation.mutate(
      { email, code },
      {
        onSuccess: ({ data }) => {
          setResetToken(data.resetToken);
          setStep('password');
        },
        onError: (error) => {
          // 5회 틀리면 재발송으로 새 인증번호를 받을 때까지 [확인]을 막는다
          if (getStatusCode(error) === PASSWORD_RESET_STATUS.ATTEMPTS_EXCEEDED) setLocked(true);
        },
      },
    );
  };

  const canChangePassword = !!password && !!passwordConfirm && !resetMutation.isPending;

  const handleChangePassword = (event: FormEvent) => {
    event.preventDefault();
    if (!canChangePassword) return;
    if (password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError('최소 6자 이상 입력해 주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setPasswordError('비밀번호가 일치하지 않아요.');
      return;
    }
    setPasswordError('');
    resetMutation.mutate(
      { resetToken, newPassword: password, newPasswordConfirm: passwordConfirm },
      {
        onSuccess: () => {
          setPassword('');
          setPasswordConfirm('');
          setResetToken('');
          setStep('done');
        },
        onError: (error) => {
          // 재설정 토큰(10분)이 만료되면 인증부터 다시 받아야 한다
          if (getStatusCode(error) === PASSWORD_RESET_STATUS.TOKEN_INVALID) {
            restartFromEmail(error.message);
          }
        },
      },
    );
  };

  const handleGoLogin = () => {
    navigate(loginPath, { replace: true, state: { email } });
  };

  if (step === 'done') {
    return (
      <PageLayout>
        <div className={styles.done}>
          <CheckCircleIcon className={styles.doneIcon} />
          <h1 className={styles.title}>비밀번호를 변경했어요</h1>
          <p className={styles.description}>새 비밀번호로 로그인해 주세요</p>
          <div className={styles.doneActions}>
            <Button className={styles.fullWidth} onClick={handleGoLogin}>
              로그인하기
            </Button>
          </div>
        </div>
      </PageLayout>
    );
  }

  const header = STEP_HEADER[step];
  const codeError = locked
    ? '인증번호를 5회 잘못 입력했어요. [재발송]으로 새 인증번호를 받아 주세요.'
    : codeExpired
      ? '인증번호가 만료됐어요. [재발송]으로 새 인증번호를 받아 주세요.'
      : verifyMutation.isError
        ? verifyMutation.error.message
        : '';
  const resendLabel = sendMutation.isPending
    ? '발송 중...'
    : resendRemainingMs > 0
      ? `재발송 (${Math.ceil(resendRemainingMs / 1000)}초)`
      : '재발송';

  return (
    <PageLayout
      className={styles.container}
      header={<AppBar title="비밀번호 찾기" showBackButton onBackClick={handleBack} />}
    >
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>{header.title}</h1>
          <p className={styles.description}>{header.description}</p>
        </div>

        {step === 'email' && (
          <form className={styles.form} onSubmit={handleSendCode} noValidate>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="find-password-email">
                이메일
              </label>
              <input
                id="find-password-email"
                className={styles.input}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (sendMutation.isError) sendMutation.reset();
                }}
              />
              {emailNotice && <span className={styles.errorText}>{emailNotice}</span>}
              {sendMutation.isError && (
                <span className={styles.errorText}>{sendMutation.error.message}</span>
              )}
            </div>
            <Button
              type="submit"
              className={cx(styles.fullWidth, styles.submitButton)}
              disabled={!email.trim() || sendMutation.isPending}
            >
              {sendMutation.isPending ? '발송 중...' : '인증번호 발송'}
            </Button>
          </form>
        )}

        {step === 'code' && (
          <form className={styles.form} onSubmit={handleVerify} noValidate>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="find-password-sent-email">
                이메일
              </label>
              <div className={styles.inputWrapper}>
                <input
                  id="find-password-sent-email"
                  className={cx(styles.input, styles.inputWithTrailing)}
                  type="email"
                  value={email}
                  readOnly
                />
                <div className={styles.trailing}>
                  <button
                    type="button"
                    className={styles.resendButton}
                    onClick={handleResend}
                    disabled={resendRemainingMs > 0 || sendMutation.isPending}
                  >
                    {resendLabel}
                  </button>
                </div>
              </div>
              <span className={styles.noticeText}>
                가입된 이메일이면 인증번호가 도착해요. 메일함을 확인해 주세요.
              </span>
              {sendMutation.isError && (
                <span className={styles.errorText}>{sendMutation.error.message}</span>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="find-password-code">
                인증번호
              </label>
              <div className={styles.row}>
                <div className={styles.inputWrapper}>
                  <input
                    id="find-password-code"
                    className={cx(styles.input, styles.inputWithTrailing)}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6자리 입력"
                    maxLength={CODE_LENGTH}
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value.replace(/\D/g, '').slice(0, CODE_LENGTH));
                      if (verifyMutation.isError && !locked) verifyMutation.reset();
                    }}
                  />
                  <div className={styles.trailing}>
                    <span className={styles.timer}>{formatRemaining(codeRemainingMs)}</span>
                  </div>
                </div>
                <button type="submit" className={styles.confirmButton} disabled={!canVerify}>
                  {verifyMutation.isPending ? '확인 중...' : '확인'}
                </button>
              </div>
              {codeError && <span className={styles.errorText}>{codeError}</span>}
            </div>
          </form>
        )}

        {step === 'password' && (
          <form className={styles.form} onSubmit={handleChangePassword} noValidate>
            {/* 비밀번호 관리자가 어느 계정의 비밀번호인지 알 수 있도록 이메일을 숨겨서 함께 둔다 */}
            <input
              type="email"
              autoComplete="username"
              value={email}
              readOnly
              style={{ display: 'none' }}
            />
            <div className={styles.field}>
              <label className={styles.label} htmlFor="find-password-new">
                새 비밀번호
              </label>
              <input
                id="find-password-new"
                className={styles.input}
                type="password"
                autoComplete="new-password"
                placeholder="새 비밀번호 입력"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setPasswordError('');
                }}
              />
              <span className={styles.helperText}>최소 6자 이상 입력해 주세요</span>
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="find-password-confirm">
                새 비밀번호 확인
              </label>
              <input
                id="find-password-confirm"
                className={styles.input}
                type="password"
                autoComplete="new-password"
                placeholder="새 비밀번호 다시 입력"
                value={passwordConfirm}
                onChange={(e) => {
                  setPasswordConfirm(e.target.value);
                  setPasswordError('');
                }}
              />
              {(passwordError || resetMutation.isError) && (
                <span className={styles.errorText}>
                  {passwordError || resetMutation.error?.message}
                </span>
              )}
            </div>
            <Button
              type="submit"
              className={cx(styles.fullWidth, styles.submitButton)}
              disabled={!canChangePassword}
            >
              {resetMutation.isPending ? '변경 중...' : '비밀번호 변경'}
            </Button>
          </form>
        )}
      </div>
    </PageLayout>
  );
};
