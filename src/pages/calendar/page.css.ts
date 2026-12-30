import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

export const container = style({ padding: '20px 16px', color: vars.color.grey900 });
export const message = style({ padding: 20, color: vars.color.grey500, textAlign: 'center' });
export const error = style({ color: '#b42318', fontSize: vars.fontSize.s });
export const connect = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 16,
  padding: '60px 0',
  textAlign: 'center',
});
export const primaryButton = style({
  background: vars.color.blue500,
  color: vars.color.white,
  border: 0,
  borderRadius: 8,
  padding: '12px 20px',
  cursor: 'pointer',
});
export const account = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  color: vars.color.grey500,
  fontSize: vars.fontSize.s,
  gap: 8,
});
export const monthNav = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '20px 8px',
  fontSize: vars.fontSize.l,
});
export const navButton = style({ border: 0, background: 'none', cursor: 'pointer', fontSize: 28 });
export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  gap: 2,
});
export const weekday = style({
  textAlign: 'center',
  color: vars.color.grey500,
  padding: '8px 0',
  fontSize: vars.fontSize.s,
});
export const holidayText = style({ color: '#ef4444' });
export const saturdayText = style({ color: vars.color.blue500 });
export const holidayNotice = style({ color: vars.color.grey500, fontSize: vars.fontSize.s });
export const day = style({
  minHeight: 54,
  padding: '6px 2px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 4,
  border: 0,
  borderRadius: 8,
  background: 'none',
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="true"]': { background: vars.color.blue50, color: vars.color.blue600 },
  },
});
export const eventCount = style({ fontSize: 10, color: vars.color.blue600 });
export const details = style({
  marginTop: 24,
  borderTop: `1px solid ${vars.color.grey200}`,
  paddingTop: 12,
  fontSize: vars.fontSize.s,
});
export const event = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  padding: '12px 0',
  borderBottom: `1px solid ${vars.color.grey100}`,
});
export const eventMeta = style({ color: vars.color.grey500 });
export const eventActions = style({ display: 'flex', gap: 8 });
export const editForm = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  padding: '16px 0',
});
export const editLabel = style({ display: 'flex', flexDirection: 'column', gap: 4 });
