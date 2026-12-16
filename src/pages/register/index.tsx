import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { startMemberSession } from '@/api/auth/guest-session';
import {
  useCheckEmailDuplicateMutation,
  useJoinMutation,
  useLoginMutation,
  useSendEmailMutation,
  useVerifyEmailMutation,
} from '@/api/query/auth';
import { AppBar } from '@/ui/appbar/app-bar';
import { Button } from '@/ui/button/button';
import { PageLayout } from '@/ui/layout/page-layout';
import { Markdown } from '@/ui/markdown/markdown';
import { Spacer } from '@/ui/spacer/spacer';
import { TermsAgreement, type TermsItem } from '@/ui/terms-agreement/terms-agreement';
import { isRequiredTermsAgreed } from '@/ui/terms-agreement/utils';
import { formatPhoneNumber } from '@/utils/formatPhoneNumber';
import { getSafeRedirect } from '@/utils/invite-link';

import locationTerms from './terms/location.md?raw';
import marketingTerms from './terms/marketing.md?raw';
import privacyPolicyTerms from './terms/privacy-policy.md?raw';
import privacyTerms from './terms/privacy.md?raw';
import serviceTerms from './terms/service.md?raw';

import * as styles from './page.css';

type SendStatus = 'idle' | 'loading' | 'sent' | 'duplicate' | 'error';
type VerifyStatus = 'idle' | 'loading' | 'success' | 'error';

// 약관 본문은 ./terms/*.md 에 작성
const TERMS_ITEMS: TermsItem[] = [
  {
    id: 'service',
    label: '서비스 이용약관',
    required: true,
    content: <Markdown>{serviceTerms}</Markdown>,
  },
  {
    id: 'privacy',
    label: '개인정보 수집 및 이용 동의',
    required: true,
    content: <Markdown>{privacyTerms}</Markdown>,
  },
  {
    id: 'location',
    label: '위치기반 서비스 이용약관 동의',
    required: true,
    content: <Markdown>{locationTerms}</Markdown>,
  },
  {
    id: 'age',
    label: '개인정보처리방침',
    required: true,
    content: <Markdown>{privacyPolicyTerms}</Markdown>,
  },
  {
    id: 'marketing',
    label: '마케팅 정보 수신 동의',
    required: false,
    content: <Markdown>{marketingTerms}</Markdown>,
  },
];

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // 로그인 유도(채팅방 등)에서 넘어온 경우 가입 후 돌아갈 화면. 외부 주소는 허용하지 않는다
  const redirectPath = getSafeRedirect(searchParams.get('redirect'));
  const joinMutation = useJoinMutation();
  const loginMutation = useLoginMutation();
  const checkEmailDuplicateMutation = useCheckEmailDuplicateMutation();
  const sendEmailMutation = useSendEmailMutation();
  const verifyEmailMutation = useVerifyEmailMutation();

  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [passwordConfirmTouched, setPasswordConfirmTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sendStatus, setSendStatus] = useState<SendStatus>('idle');
  const [verifyStatus, setVerifyStatus] = useState<VerifyStatus>('idle');
  const [agreedTermIds, setAgreedTermIds] = useState<string[]>([]);

  const passwordMatched = passwordConfirm.length > 0 && password === passwordConfirm;
  const passwordMismatch = passwordConfirm.length > 0 && password !== passwordConfirm;
  const showPasswordMismatch = passwordConfirmTouched && passwordMismatch;
  const emailVerified = verifyStatus === 'success';
  const canSubmit =
    !!username &&
    emailVerified &&
    password.length >= 6 &&
    !passwordMismatch &&
    isRequiredTermsAgreed(TERMS_ITEMS, agreedTermIds) &&
    !joinMutation.isPending &&
    !loginMutation.isPending;

  const handleSubmit = () => {
    setPasswordConfirmTouched(true);
    if (!canSubmit) return;
    joinMutation.mutate(
      {
        email,
        password,
        passwordCorrect: passwordConfirm,
        username,
        phoneNumber: phoneNumber.replace(/-/g, ''),
      },
      {
        onSuccess: () => {
          if (!redirectPath) {
            navigate('/onboarding/complete');
            return;
          }
          // 가입 API는 토큰을 주지 않으므로, 돌아갈 화면이 있으면 같은 계정으로 바로 로그인해 그 화면으로 보낸다.
          // 가입 폼으로 뒤로가기 하지 않도록 히스토리를 교체한다
          loginMutation.mutate(
            { email, password },
            {
              onSuccess: ({ data }) => {
                startMemberSession(data.accessToken, data.refreshToken);
                navigate(redirectPath, { replace: true });
              },
              // 가입은 끝났으므로 자동 로그인만 실패하면 로그인 화면에서 이어 가게 한다
              onError: () =>
                navigate(`/login?redirect=${encodeURIComponent(redirectPath)}`, { replace: true }),
            },
          );
        },
      },
    );
  };

  /** 이메일을 바꾸면 이전 이메일로 받은 인증 상태·가입 오류는 더 이상 유효하지 않으므로 초기화한다 */
  const resetEmailVerification = () => {
    setSendStatus('idle');
    setVerifyStatus('idle');
    setCode('');
    checkEmailDuplicateMutation.reset();
    sendEmailMutation.reset();
    verifyEmailMutation.reset();
    joinMutation.reset();
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (sendStatus !== 'idle' || verifyStatus !== 'idle' || joinMutation.isError) {
      resetEmailVerification();
    }
  };

  const handleSendCode = async () => {
    if (!email || sendStatus === 'loading') return;
    setSendStatus('loading');
    setVerifyStatus('idle');
    setCode('');
    checkEmailDuplicateMutation.reset();
    sendEmailMutation.reset();
    try {
      // 이미 가입된 이메일은 인증·약관 동의까지 마친 뒤 가입 단계에서야 실패하므로 발송 전에 막는다
      const { data } = await checkEmailDuplicateMutation.mutateAsync(email);
      if (data.duplicate) {
        setSendStatus('duplicate');
        return;
      }
      await sendEmailMutation.mutateAsync(email);
      setSendStatus('sent');
    } catch {
      setSendStatus('error');
    }
  };

  const handleVerifyCode = async () => {
    if (!code || verifyStatus === 'loading') return;
    setVerifyStatus('loading');
    try {
      await verifyEmailMutation.mutateAsync({ email, code });
      setVerifyStatus('success');
    } catch {
      setVerifyStatus('error');
    }
  };

  const isSending = sendStatus === 'loading';

  const sendButtonLabel = isSending
    ? '발송 중...'
    : sendStatus === 'sent'
      ? '재발송'
      : '인증번호 발송';
  const sendButtonDisabled = isSending || !email;

  return (
    <PageLayout
      className={styles.container}
      header={<AppBar title="회원가입" showBackButton onBackClick={() => navigate(-1)} />}
    >
      <div className={styles.card}>
        {/* Header */}
        {/* <div className={styles.header}>
          <h1 className={styles.title}>회원가입 👋</h1>
          <p className={styles.description}>
            필요한 정보만 입력하면
            <br />
            바로 시작할 수 있어요
          </p>
        </div> */}

        {/* Form */}
        <div className={styles.form}>
          {/* 닉네임 */}
          <div className={styles.field}>
            <label className={styles.label}>닉네임</label>
            <input
              className={styles.input}
              placeholder="닉네임을 입력하세요"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          {/* 전화번호 */}
          <div className={styles.field}>
            <label className={styles.label}>전화번호</label>
            <input
              className={styles.input}
              placeholder="010-1234-5678"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(formatPhoneNumber(e.target.value))}
              maxLength={13}
            />
          </div>

          {/* 비밀번호 */}
          <div className={styles.field}>
            <label className={styles.label}>비밀번호</label>
            <input
              className={styles.input}
              type="password"
              placeholder="비밀번호 입력"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <span className={styles.helperText}>최소 6자 이상 입력해주세요</span>
          </div>

          {/* 비밀번호 확인 */}
          <div className={styles.field}>
            <label className={styles.label}>비밀번호 확인</label>
            <input
              className={styles.input}
              type="password"
              placeholder="비밀번호를 다시 입력하세요"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              onBlur={() => setPasswordConfirmTouched(true)}
            />
            {showPasswordMismatch && (
              <span className={styles.errorText}>비밀번호가 일치하지 않아요.</span>
            )}
            {passwordMatched && (
              <span className={styles.verifiedText}>
                <span>✔</span>
                <span>비밀번호가 일치해요</span>
              </span>
            )}
          </div>

          {/* 이메일 + 인증번호 발송 */}
          <div className={styles.field}>
            <label className={styles.label}>이메일</label>
            <div className={styles.inlineField}>
              <input
                className={styles.input}
                type="email"
                placeholder="example@email.com"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                disabled={emailVerified}
              />
              {emailVerified ? (
                // 인증 후 가입이 실패(이미 가입된 이메일 등)해도 다른 이메일로 바꿀 수 있도록 잠금을 푼다
                <button
                  type="button"
                  className={styles.verifyButtonActive}
                  onClick={resetEmailVerification}
                >
                  이메일 변경
                </button>
              ) : (
                <button
                  type="button"
                  className={
                    sendButtonDisabled ? styles.verifyButtonDisabled : styles.verifyButtonActive
                  }
                  onClick={handleSendCode}
                  disabled={sendButtonDisabled}
                >
                  {sendButtonLabel}
                </button>
              )}
            </div>
            {sendStatus === 'duplicate' && (
              <span className={styles.errorText}>
                이미 가입된 이메일입니다. 로그인하거나 다른 이메일을 입력해 주세요.
              </span>
            )}
            {sendStatus === 'error' && (
              <span className={styles.errorText}>
                {(checkEmailDuplicateMutation.error ?? sendEmailMutation.error)?.message ??
                  '인증번호 발송에 실패했어요. 다시 시도해 주세요.'}
              </span>
            )}
            {sendStatus === 'sent' && (
              <span className={styles.helperText}>
                인증번호가 발송됐어요. 이메일을 확인해 주세요.
              </span>
            )}
          </div>

          {/* 인증번호 입력 */}
          {sendStatus === 'sent' && !emailVerified && (
            <div className={styles.codeSection}>
              <label className={styles.label}>인증번호</label>
              <div className={styles.inlineField}>
                <input
                  className={styles.input}
                  placeholder="인증번호 6자리 입력"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={6}
                />
                <button
                  className={
                    verifyStatus === 'loading'
                      ? styles.verifyButtonDisabled
                      : styles.verifyButtonActive
                  }
                  onClick={handleVerifyCode}
                  disabled={verifyStatus === 'loading'}
                >
                  {verifyStatus === 'loading' ? '확인 중...' : '확인'}
                </button>
              </div>
              {verifyStatus === 'error' && (
                <span className={styles.errorText}>
                  {verifyEmailMutation.error?.message ??
                    '인증번호가 올바르지 않아요. 다시 입력해 주세요.'}
                </span>
              )}
            </div>
          )}

          {/* 인증 완료 */}
          {emailVerified && (
            <div className={styles.verifiedText}>
              <span>✔</span>
              <span>이메일 인증이 완료되었습니다</span>
            </div>
          )}

          {/* 약관 동의 */}
          <div className={styles.field}>
            <TermsAgreement
              items={TERMS_ITEMS}
              agreedIds={agreedTermIds}
              onChange={setAgreedTermIds}
            />
          </div>

          {joinMutation.isError && (
            <span className={styles.errorText}>{joinMutation.error.message}</span>
          )}
        </div>

        <Spacer size={28} />
        <Button onClick={handleSubmit} disabled={!canSubmit}>
          {joinMutation.isPending || loginMutation.isPending ? '가입 중...' : '회원가입'}
        </Button>
      </div>
    </PageLayout>
  );
};
