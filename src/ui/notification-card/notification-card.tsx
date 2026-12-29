import type { ReactNode } from 'react';

import { cx } from '@/ui/utils';

import * as styles from './notification-card.css';

export type NotificationType = '수정' | '추가' | '리마인드' | '삭제' | '정산' | '채팅' | '친구';

const BADGE_COLORS: Record<NotificationType, string> = {
  리마인드: '#22c55e',
  추가: '#7c8cbf',
  수정: '#c0d4ec',
  삭제: '#e8a0a0',
  정산: '#f5e642',
  채팅: '#3b82f6',
  친구: '#7c8cbf',
};

const BADGE_TEXT_COLORS: Record<NotificationType, string> = {
  리마인드: '#ffffff',
  추가: '#ffffff',
  수정: '#333333',
  삭제: '#333333',
  정산: '#333333',
  채팅: '#ffffff',
  친구: '#ffffff',
};

export type NotificationCardProps = {
  type: NotificationType;
  roomName: string;
  date: string;
  message: string;
  isRead?: boolean;
  disabled?: boolean;
  onMoreClick?: () => void;
  onOpen?: () => void;
  children?: ReactNode;
};

export const NotificationCard = ({
  type,
  roomName,
  date,
  message,
  isRead = true,
  disabled = false,
  onMoreClick,
  onOpen,
  children,
}: NotificationCardProps) => {
  return (
    <div className={cx(styles.card, !isRead && styles.unreadCard)}>
      <button
        type="button"
        className={styles.openButton}
        onClick={onOpen}
        disabled={!onOpen || disabled}
        aria-label={`${isRead ? '읽은 알림' : '읽지 않은 알림'}, ${roomName}, ${date}, ${message}`}
      >
        <span className={styles.cardHeader}>
          <span
            className={styles.badge}
            style={{
              backgroundColor: BADGE_COLORS[type],
              color: BADGE_TEXT_COLORS[type],
            }}
          >
            {type}
          </span>
          <span className={styles.roomName} title={roomName}>
            {roomName}
          </span>
          <span className={styles.date}>{date}</span>
        </span>
        <span className={styles.message}>{message}</span>
      </button>
      {children}
      {onMoreClick && (
        <button
          type="button"
          className={styles.moreButton}
          onClick={onMoreClick}
          aria-label="알림 메뉴"
        >
          ⋮
        </button>
      )}
    </div>
  );
};
