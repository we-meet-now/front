import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

export const content = style({
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});

export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
});

export const input = style({
  width: '100%',
  boxSizing: 'border-box',
  border: `1px solid ${vars.color.grey300}`,
  borderRadius: 8,
  padding: 10,
  fontSize: vars.fontSize.m,
});

export const schedule = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  padding: 12,
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 8,
});
