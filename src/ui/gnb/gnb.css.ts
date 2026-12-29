import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

export const container = style({
  height: 70,
  display: 'flex',
  justifyContent: 'space-around',
  alignItems: 'center',

  backgroundColor: vars.color.white,
  borderTop: `1px solid ${vars.color.grey200}`,

  boxShadow: '0 -2px 8px rgba(0,0,0,0.04)',
});

export const item = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,

  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,

  cursor: 'pointer',
  transition: 'all 0.2s ease',
});

export const activeItem = style({
  color: vars.color.blue500,
  fontWeight: vars.fontWeight.medium,
});

export const activeBar = style({
  width: 20,
  height: 3,
  borderRadius: 2,
  backgroundColor: vars.color.blue500,
  marginTop: 2,
});

export const icon = style({
  width: 24,
  height: 24,
  color: 'inherit',
});

export const iconWrapper = style({
  position: 'relative',
  width: 24,
  height: 24,
});

export const chatBadge = style({
  position: 'absolute',
  top: -5,
  left: 16,
  minWidth: 16,
  height: 16,
  padding: '0 4px',
  boxSizing: 'border-box',
  borderRadius: 8,
  backgroundColor: vars.color.blue500,
  color: vars.color.white,
  fontSize: '10px',
  fontWeight: vars.fontWeight.bold,
  lineHeight: '16px',
  textAlign: 'center',
  whiteSpace: 'nowrap',
});

export const label = style({
  fontSize: vars.fontSize.xs,
});
