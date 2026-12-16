import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

const slideUp = keyframes({
  from: { opacity: 0, transform: 'translate(-50%, 12px)' },
  to: { opacity: 1, transform: 'translate(-50%, 0)' },
});

export const toast = style({
  position: 'fixed',
  // 항상 화면 하단 가운데. 홈 인디케이터가 있는 기기는 안전 영역만큼 띄운다
  bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
  left: '50%',
  // 애니메이션이 끝난 뒤에도 가운데 정렬이 유지되도록 기본 transform을 둔다 (없으면 오른쪽으로 튄다)
  transform: 'translate(-50%, 0)',
  zIndex: 200,
  width: 'calc(100% - 40px)',
  maxWidth: 400,
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  padding: '12px 16px',
  borderRadius: 10,
  backgroundColor: vars.color.grey900,
  boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
  cursor: 'pointer',
  animation: `${slideUp} 0.2s ease`,
});

export const title = style({
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.white,
});

export const description = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.grey300,
  lineHeight: 1.45,
});
