import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

export const preview = style({
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
  padding: 16,
  backgroundColor: vars.color.grey100,
});

export const previewText = style({
  fontSize: vars.fontSize.s,
  lineHeight: 1.6,
  color: vars.color.grey700,
  whiteSpace: 'pre-line',
});

export const hint = style({
  marginTop: 10,
  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,
  textAlign: 'center',
});

export const copyButton = style({
  width: '100%',
  height: 48,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  borderRadius: 8,
  border: 'none',
  backgroundColor: vars.color.blue500,
  color: vars.color.white,
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.medium,
  cursor: 'pointer',
  transition: 'opacity 120ms ease',
  selectors: {
    '&:hover': { opacity: 0.9 },
    '&:active': { opacity: 0.85 },
  },
});
