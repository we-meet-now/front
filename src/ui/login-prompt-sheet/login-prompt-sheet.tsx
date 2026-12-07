import { type PointerEvent, useEffect, useId, useRef, useState } from 'react';

import { Button } from '../button/button';

import * as styles from './login-prompt-sheet.css';

/** 바텀시트를 띄운 위치. 위치마다 제목과 맨 위에 보여줄 혜택이 다르다 */
export type LoginPromptEntry = 'back' | 'chat' | 'home' | 'mypage' | 'calendar' | 'gallery';

type BenefitKey = 'rooms' | 'alarm' | 'location';

const BENEFITS: Record<BenefitKey, { icon: string; label: string; desc: string }> = {
  rooms: {
    icon: '💬',
    label: '내 모임 목록',
    desc: '초대받은 모임을 모아 보고, 어느 기기에서든 이어서 대화해요',
  },
  alarm: {
    icon: '⏰',
    label: '약속 당일 출발 알림',
    desc: '내 이동 시간에 맞춰 출발할 때를 알려 드려요',
  },
  location: {
    icon: '📍',
    label: '출발 위치 저장',
    desc: '한 번 저장하면 모임마다 다시 입력하지 않아도 돼요',
  },
};

const BENEFIT_ORDER: BenefitKey[] = ['rooms', 'alarm', 'location'];

const ENTRY_CONTENT: Record<LoginPromptEntry, { title: string; topBenefit?: BenefitKey }> = {
  back: { title: '참여한 모임을 한곳에서 볼 수 있어요', topBenefit: 'rooms' },
  chat: { title: '참여한 모임을 한곳에서 볼 수 있어요', topBenefit: 'rooms' },
  home: { title: '약속 당일 출발 알림을 받아 보세요', topBenefit: 'alarm' },
  mypage: { title: '출발 위치를 저장해 두면 매번 입력하지 않아도 돼요', topBenefit: 'location' },
  calendar: { title: '로그인하고 더 많은 기능을 이용해 보세요' },
  gallery: { title: '로그인하고 더 많은 기능을 이용해 보세요' },
};

/** 진입 위치에 해당하는 혜택을 맨 위로 올리고, 나머지는 기본 순서를 지킨다 */
const getBenefitOrder = (topBenefit?: BenefitKey) =>
  topBenefit ? [topBenefit, ...BENEFIT_ORDER.filter((key) => key !== topBenefit)] : BENEFIT_ORDER;

/** 이만큼 아래로 끌어내리면 닫는다 */
const DRAG_CLOSE_THRESHOLD = 80;

type LoginPromptSheetProps = {
  entry: LoginPromptEntry;
  onLogin: () => void;
  /** 다음에 할게요·딤 탭·아래로 드래그·ESC. 채팅방은 그대로 유지한다 */
  onClose: () => void;
};

/** AU-04 로그인 유도 바텀시트. 비로그인 사용자가 채팅방 밖으로 나가려 할 때 띄운다 */
export const LoginPromptSheet = ({ entry, onLogin, onClose }: LoginPromptSheetProps) => {
  const titleId = useId();
  const { title, topBenefit } = ENTRY_CONTENT[entry];
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartYRef = useRef<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    // 버튼을 누를 때는 드래그로 보지 않는다
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    // 위로는 올라가지 않고 아래로만 따라 내려간다
    setDragOffset(Math.max(0, e.clientY - dragStartYRef.current));
  };

  const handlePointerEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffset > DRAG_CLOSE_THRESHOLD) {
      onClose();
      return;
    }
    setDragOffset(0);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={
          dragOffset ? { transform: `translateY(${dragOffset}px)`, transition: 'none' } : undefined
        }
        onClick={(e) => e.stopPropagation()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div className={styles.handle} aria-hidden="true" />

        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <p className={styles.subTitle}>로그인하면 이런 기능을 쓸 수 있어요</p>

        <ul className={styles.benefitList}>
          {getBenefitOrder(topBenefit).map((key) => {
            const benefit = BENEFITS[key];
            return (
              <li key={key} className={styles.benefitItem}>
                <span className={styles.benefitIcon} aria-hidden="true">
                  {benefit.icon}
                </span>
                <div className={styles.benefitText}>
                  <span className={styles.benefitLabel}>{benefit.label}</span>
                  <span className={styles.benefitDesc}>{benefit.desc}</span>
                </div>
              </li>
            );
          })}
        </ul>

        <p className={styles.notice}>지금 대화하던 채팅방은 로그인 후에도 그대로 이어져요</p>

        <Button size="l" className={styles.loginButton} onClick={onLogin}>
          로그인하고 계속하기
        </Button>
        <button type="button" className={styles.laterButton} onClick={onClose}>
          다음에 할게요
        </button>
      </div>
    </div>
  );
};
