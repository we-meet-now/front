import { useLocation, useNavigate } from 'react-router-dom';

import { useMyChatRoomsQuery } from '@/api/query/chat';
import CalendarIcon from '@/assets/icons/calendar.svg?react';
import ChatIcon from '@/assets/icons/chat.svg?react';
import GalleryIcon from '@/assets/icons/gallery.svg?react';
import HomeIcon from '@/assets/icons/home.svg?react';
import MypageIcon from '@/assets/icons/mypage.svg?react';

import { cx } from '../utils';

import * as styles from './gnb.css';

const MENUS = [
  { key: 'home', label: '홈', Icon: HomeIcon },
  { key: 'calendar', label: '캘린더', Icon: CalendarIcon },
  { key: 'chat', label: '채팅', Icon: ChatIcon },
  { key: 'gallery', label: '갤러리', Icon: GalleryIcon },
  { key: 'mypage', label: '마이', Icon: MypageIcon },
] as const;

export type GnbMenuKey = (typeof MENUS)[number]['key'];

type GNBProps = {
  /** 넘기면 탭 이동을 화면이 직접 처리한다 (예: 게스트가 채팅방을 벗어나기 전에 로그인 유도) */
  onMenuClick?: (key: GnbMenuKey) => void;
};

/**
 * 메인 탭은 특정 모임에 속하지 않으므로 roomId 없이 이동한다.
 * (마이페이지처럼 roomId가 없는 화면에서도 GNB가 /meeting/undefined로 가지 않도록)
 */
export const GNB = ({ onMenuClick }: GNBProps = {}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: rooms = [] } = useMyChatRoomsQuery();
  const unreadCount = rooms.reduce((sum, room) => sum + Math.max(0, room.isNotReadCount || 0), 0);

  // `/mypage/calendar-setting`에서 캘린더 탭까지 켜지지 않도록 문자열 포함이 아니라 경로 단위로 비교한다
  const segments = location.pathname.split('/');
  // 채팅방(/room/:roomId/*) 안의 하위 탭(ai·calendar 등)에서도 하단 탭은 채팅으로 표시한다
  const isChatRoomRoute = location.pathname.startsWith('/room/');

  return (
    <nav className={styles.container}>
      {MENUS.map((menu) => {
        const isActive = isChatRoomRoute ? menu.key === 'chat' : segments.includes(menu.key);

        return (
          <div
            key={menu.key}
            className={cx(styles.item, isActive && styles.activeItem)}
            onClick={() => (onMenuClick ? onMenuClick(menu.key) : navigate(`/${menu.key}`))}
          >
            <div className={styles.iconWrapper}>
              <menu.Icon className={styles.icon} />
              {menu.key === 'chat' && unreadCount > 0 && (
                <span className={styles.chatBadge} aria-label={`읽지 않은 채팅 ${unreadCount}건`}>
                  {unreadCount}
                </span>
              )}
            </div>
            <div className={styles.label}>{menu.label}</div>
            {isActive && <div className={styles.activeBar} />}
          </div>
        );
      })}
    </nav>
  );
};
