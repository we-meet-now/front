import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

const fadeIn = keyframes({
  from: { opacity: 0 },
  to: { opacity: 1 },
});

const slideUp = keyframes({
  from: { transform: 'translateY(100%)' },
  to: { transform: 'translateY(0)' },
});

export const overlay = style({
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0,0,0,0.4)',
  zIndex: 100,
  display: 'flex',
  alignItems: 'flex-end',
  justifyContent: 'center',
  animation: `${fadeIn} 0.2s ease`,
});

export const sheet = style({
  width: '100%',
  maxWidth: 440,
  backgroundColor: vars.color.white,
  borderRadius: '16px 16px 0 0',
  padding: '8px 20px 24px',
  animation: `${slideUp} 0.25s ease`,
  transition: 'transform 0.2s ease',
  // 시트를 끌어내릴 때 브라우저 스크롤·새로고침 제스처가 끼어들지 않도록 한다
  touchAction: 'none',
});

export const handle = style({
  width: 36,
  height: 4,
  margin: '0 auto 20px',
  borderRadius: 2,
  backgroundColor: vars.color.grey300,
});

export const title = style({
  margin: 0,
  fontSize: vars.fontSize.l,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.grey900,
  lineHeight: 1.4,
  wordBreak: 'keep-all',
});

export const subTitle = style({
  margin: '6px 0 0',
  fontSize: vars.fontSize.s,
  color: vars.color.grey500,
});

export const benefitList = style({
  listStyle: 'none',
  margin: '20px 0 0',
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});

export const benefitItem = style({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
});

export const benefitIcon = style({
  width: 40,
  height: 40,
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  backgroundColor: vars.color.grey100,
  fontSize: vars.fontSize.l,
});

export const benefitText = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  minWidth: 0,
});

export const benefitLabel = style({
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.grey900,
});

export const benefitDesc = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,
  wordBreak: 'keep-all',
});

export const notice = style({
  margin: '20px 0 0',
  padding: '12px 14px',
  borderRadius: 10,
  backgroundColor: vars.color.grey100,
  fontSize: vars.fontSize.xs,
  color: vars.color.grey600,
});

export const loginButton = style({
  width: '100%',
  marginTop: 16,
});

export const laterButton = style({
  display: 'block',
  margin: '12px auto 0',
  padding: '6px 12px',
  border: 'none',
  background: 'none',
  fontSize: vars.fontSize.s,
  color: vars.color.grey500,
  textDecoration: 'underline',
  cursor: 'pointer',
});
