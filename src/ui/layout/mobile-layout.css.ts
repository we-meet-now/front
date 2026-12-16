import { style } from '@vanilla-extract/css';

import { vars } from '../theme.css';

export const mobileLayoutWrapper = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  // dvh 미지원 브라우저(iOS 15.4 미만 등)는 100vh로 대체
  height: ['100vh', '100dvh'],
  width: '100%',
  backgroundColor: vars.color.grey200,
});

export const mobileLayoutInner = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  maxWidth: 440,
  height: ['100vh', '100dvh'],
  backgroundColor: vars.color.white,
});
