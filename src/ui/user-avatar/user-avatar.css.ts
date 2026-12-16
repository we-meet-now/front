import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

export const fallback = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  backgroundColor: vars.color.grey200,
});

export const icon = style({
  width: '100%',
  height: '100%',
  color: vars.color.grey500,
});
