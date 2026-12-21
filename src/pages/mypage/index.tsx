import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useQueryClient } from '@tanstack/react-query';

import { endMemberSession } from '@/api/auth/guest-session';
import { logoutUser } from '@/api/auth/user';
import { useUserInfoQuery } from '@/api/query/auth';
import { AppBar } from '@/ui/appbar/app-bar';
import { GNB } from '@/ui/gnb/gnb';
import { PageLayout } from '@/ui/layout/page-layout';
import { UserAvatar } from '@/ui/user-avatar/user-avatar';
import { LOCAL_STORAGE } from '@/utils/isLogin';

import * as styles from './page.css';

const MENU_ITEMS = [
  { label: '회원정보', path: '/mypage/detail' },
  { label: '지도 설정', path: '/mypage/map' },
  { label: '친구/채팅방 설정', path: '/mypage/friend' },
  { label: '알림/푸시 설정', path: '/mypage/notification-setting' },
  { label: '캘린더 설정', path: '/mypage/calendar-setting' },
];

export const MyPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: userInfo } = useUserInfoQuery();
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    setLogoutBusy(true);
    setLogoutError('');
    try {
      const accessToken = localStorage.getItem(LOCAL_STORAGE.ACCESS_TOKEN);
      const refreshToken = localStorage.getItem(LOCAL_STORAGE.REFRESH_TOKEN);
      if (!accessToken || !refreshToken) throw new Error('로그아웃에 필요한 인증 정보가 없습니다.');
      await logoutUser(accessToken, refreshToken);
      const currentToken = localStorage.getItem(LOCAL_STORAGE.ACCESS_TOKEN);
      if (currentToken && currentToken !== accessToken) {
        throw new Error('다른 계정으로 로그인되어 현재 세션을 유지합니다.');
      }
      queryClient.clear();
      endMemberSession();
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : '로그아웃에 실패했습니다.');
      setLogoutBusy(false);
    }
  };

  return (
    <PageLayout
      header={<AppBar title="마이 페이지" showBackButton onBackClick={() => navigate(-1)} />}
      footer={<GNB />}
    >
      {/* 프로필 영역 */}
      <div className={styles.profileSection}>
        <div className={styles.avatarWrapper}>
          <UserAvatar
            imageUrl={userInfo?.data.imgUrl}
            alt="프로필 이미지"
            className={styles.avatarImage}
          />
          <div className={styles.editBadge}>✏️</div>
        </div>
        <div className={styles.userName}>{userInfo?.data.username ?? '-'}</div>
        <div className={styles.userPhone}>{userInfo?.data.phoneNumber ?? '-'}</div>
        <button className={styles.logoutButton} disabled={logoutBusy} onClick={() => void handleLogout()}>
          {logoutBusy ? '로그아웃 중...' : '로그아웃'}
        </button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </div>

      {/* 메뉴 리스트 */}
      <div className={styles.menuSection}>
        {MENU_ITEMS.map((item) => (
          <div key={item.label} className={styles.menuItem} onClick={() => navigate(item.path)}>
            <span>{item.label}</span>
            <span className={styles.menuArrow}>›</span>
          </div>
        ))}
      </div>

      {/* 하이라이트 메뉴 */}
      <div className={styles.highlightItem} onClick={() => navigate('/create-meeting')}>
        <span>🎉 모임 주최하러가기</span>
        <span className={styles.menuArrow}>›</span>
      </div>
    </PageLayout>
  );
};
