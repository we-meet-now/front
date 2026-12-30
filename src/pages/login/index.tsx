import { useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { startMemberSession } from '@/api/auth/guest-session';
import { useLoginMutation } from '@/api/query/auth';
import type { EmailLocationState } from '@/pages/find-password';
import { AppBar } from '@/ui/appbar/app-bar';
import { Button } from '@/ui/button/button';
import { PageLayout } from '@/ui/layout/page-layout';
import { Spacer } from '@/ui/spacer/spacer';
import { getSafeRedirect } from '@/utils/invite-link';
import { isLogin } from '@/utils/isLogin';

import * as styles from './page.css';

/** 로그인 후 기본 진입 화면(홈 지도). redirect 쿼리가 없을 때 이동한다 */
const MAIN_PATH = '/home';

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const loginMutation = useLoginMutation();

  // 비밀번호 찾기에서 돌아오면 그때 입력한 이메일을 채워 둔다
  const [email, setEmail] = useState(() => (location.state as EmailLocationState)?.email ?? '');
  const [password, setPassword] = useState('');

  const safeRedirect = getSafeRedirect(searchParams.get('redirect'));
  const redirectPath = safeRedirect ?? MAIN_PATH;
  const canSubmit = !!email && !!password && !loginMutation.isPending;

  const handleLogin = () => {
    if (!canSubmit) return;
    loginMutation.mutate(
      { email, password },
      {
        onSuccess: ({ data }) => {
          startMemberSession(data.accessToken, data.refreshToken);
          // 뒤로가기로 로그인 폼에 다시 돌아오지 않도록 히스토리를 교체한다
          navigate(redirectPath, { replace: true });
        },
      },
    );
  };

  // 이미 로그인한 사용자는 로그인 폼을 보여주지 않고 바로 보낸다
  if (isLogin()) return <Navigate replace to={redirectPath} />;

  return (
    <PageLayout
      className={styles.container}
      header={<AppBar title="로그인" showBackButton onBackClick={() => navigate(-1)} />}
    >
      <div className={styles.card}>
        {/* Header */}
        <div className={styles.header}>
          <h1 className={styles.title}>반가워요! 👋</h1>
          <p className={styles.description}>
            간단한 정보만 입력하면
            <br />
            바로 시작할 수 있어요
          </p>
        </div>

        {/* Form */}
        <div className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label}>이메일</label>
            <input
              className={styles.input}
              type="email"
              placeholder="example@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>비밀번호</label>
            <input
              className={styles.input}
              type="password"
              placeholder="비밀번호를 입력하세요"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {loginMutation.isError && (
            <span className={styles.errorText}>{loginMutation.error.message}</span>
          )}
        </div>

        <Spacer size={25} />
        <Button onClick={handleLogin} disabled={!canSubmit}>
          {loginMutation.isPending ? '로그인 중...' : '로그인'}
        </Button>

        <button
          type="button"
          className={styles.findPasswordButton}
          // 입력한 이메일은 비밀번호 찾기 화면에 자동 입력하고, redirect는 다시 로그인할 때까지 유지한다
          onClick={() =>
            navigate(
              safeRedirect
                ? `/find-password?redirect=${encodeURIComponent(safeRedirect)}`
                : '/find-password',
              { state: { email: email.trim() } },
            )
          }
        >
          비밀번호 찾기
        </button>

        {/* Signup */}
        <div className={styles.signupText}>
          아직 계정이 없으신가요?
          <button
            className={styles.signupButton}
            // 채팅방 등에서 넘어왔으면 가입 후에도 그 화면으로 돌아가도록 redirect를 넘긴다
            onClick={() =>
              navigate(
                safeRedirect
                  ? `/register?redirect=${encodeURIComponent(safeRedirect)}`
                  : '/register',
              )
            }
          >
            회원가입
          </button>
        </div>
      </div>
    </PageLayout>
  );
};
