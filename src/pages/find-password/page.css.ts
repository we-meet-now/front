import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

const ERROR_COLOR = '#ef4444';

export const container = style({
  padding: '32px 16px',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'flex-start',
});

export const card = style({
  width: '100%',
  maxWidth: 360,
  display: 'flex',
  flexDirection: 'column',
  paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
});

export const header = style({
  marginBottom: 32,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6,
  textAlign: 'center',
});

export const title = style({
  fontSize: vars.fontSize.xl,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.grey900,
});

export const description = style({
  fontSize: vars.fontSize.s,
  color: vars.color.grey500,
  lineHeight: 1.4,
});

export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
});

export const field = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
});

export const label = style({
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey900,
});

export const row = style({
  display: 'flex',
  gap: 8,
});

/** 입력창 안쪽 오른쪽에 재발송 버튼·남은 시간을 겹쳐 놓기 위한 래퍼 */
export const inputWrapper = style({
  position: 'relative',
  flex: 1,
  display: 'flex',
});

export const input = style({
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  height: 44,
  padding: '0 12px',
  borderRadius: 8,
  border: `1px solid ${vars.color.grey400}`,
  fontSize: vars.fontSize.m,
  color: vars.color.grey900,
  backgroundColor: vars.color.white,

  selectors: {
    '&::placeholder': {
      color: vars.color.grey400,
    },
    '&:focus': {
      outline: 'none',
      borderColor: vars.color.blue500,
    },
    '&:read-only': {
      backgroundColor: vars.color.grey100,
      borderColor: vars.color.grey200,
      color: vars.color.grey700,
    },
  },
});

/** 오른쪽에 겹친 요소만큼 글자가 가려지지 않게 비운다 */
export const inputWithTrailing = style({
  paddingRight: 96,
});

export const trailing = style({
  position: 'absolute',
  top: '50%',
  right: 8,
  transform: 'translateY(-50%)',
  display: 'flex',
  alignItems: 'center',
});

export const resendButton = style({
  height: 28,
  padding: '0 10px',
  borderRadius: 6,
  border: `1px solid ${vars.color.grey300}`,
  backgroundColor: vars.color.white,
  color: vars.color.grey800,
  fontSize: vars.fontSize.xs,
  whiteSpace: 'nowrap',
  cursor: 'pointer',

  selectors: {
    '&:disabled': {
      color: vars.color.grey400,
      cursor: 'not-allowed',
    },
  },
});

export const timer = style({
  fontSize: vars.fontSize.s,
  color: ERROR_COLOR,
  fontVariantNumeric: 'tabular-nums',
});

export const confirmButton = style({
  height: 44,
  padding: '0 16px',
  borderRadius: 8,
  border: `1px solid ${vars.color.grey300}`,
  backgroundColor: vars.color.white,
  color: vars.color.grey900,
  fontSize: vars.fontSize.s,
  whiteSpace: 'nowrap',
  cursor: 'pointer',

  selectors: {
    '&:disabled': {
      backgroundColor: vars.color.grey100,
      color: vars.color.grey400,
      cursor: 'not-allowed',
    },
  },
});

export const helperText = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,
});

export const noticeText = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.blue600,
  lineHeight: 1.4,
});

export const errorText = style({
  fontSize: vars.fontSize.xs,
  color: ERROR_COLOR,
  lineHeight: 1.4,
});

export const fullWidth = style({
  width: '100%',
  minWidth: 0,
});

export const submitButton = style({
  marginTop: 8,
});

export const done = style({
  height: '100%',
  padding: '0 16px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  textAlign: 'center',
});

export const doneIcon = style({
  width: 48,
  height: 48,
  marginBottom: 12,
  color: vars.color.blue500,
});

export const doneActions = style({
  width: '100%',
  maxWidth: 360,
  marginTop: 32,
});
