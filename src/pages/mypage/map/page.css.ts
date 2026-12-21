import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

export const container = style({
  padding: '24px 20px',
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});
export const heading = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
});
export const title = style({
  fontSize: vars.fontSize.l,
  fontWeight: vars.fontWeight.bold,
  margin: 0,
});
export const hint = style({
  color: vars.color.grey500,
  fontSize: vars.fontSize.s,
  margin: '4px 0',
  overflowWrap: 'anywhere',
});
export const list = style({ display: 'flex', flexDirection: 'column', gap: 12 });
export const card = style({
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
});
export const cardHeader = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: 12,
});
export const cardSummary = style({
  flex: 1,
  minWidth: 0,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
});
export const editingCard = style({
  borderColor: vars.color.blue500,
  background: vars.color.blue50,
  color: vars.color.blue900,
  boxShadow: `0 0 0 1px ${vars.color.blue500}`,
});
export const placeName = style({ display: 'block', margin: '8px 0 0', overflowWrap: 'anywhere' });
export const cardAddress = style({ display: 'block' });
export const actions = style({ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 });
export const primary = style({
  border: 0,
  borderRadius: 8,
  padding: '10px 14px',
  color: vars.color.white,
  background: vars.color.blue500,
  cursor: 'pointer',
  ':disabled': { opacity: 0.5 },
});
export const secondary = style({
  border: `1px solid ${vars.color.grey300}`,
  borderRadius: 8,
  padding: '9px 12px',
  background: vars.color.white,
  color: vars.color.grey700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  ':disabled': { opacity: 0.5 },
});
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
  padding: 16,
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
});
export const inlineForm = style({
  padding: 0,
  border: 0,
  borderRadius: 0,
});
export const label = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.medium,
});
export const input = style({
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  padding: 10,
  border: `1px solid ${vars.color.grey300}`,
  borderRadius: 8,
  background: vars.color.white,
  fontSize: vars.fontSize.m,
});
export const search = style({ display: 'flex', gap: 8 });
export const results = style({
  display: 'flex',
  flexDirection: 'column',
  maxHeight: 240,
  overflowY: 'auto',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 8,
});
export const result = style({
  display: 'flex',
  flexDirection: 'column',
  textAlign: 'left',
  gap: 2,
  padding: 12,
  border: 0,
  borderBottom: `1px solid ${vars.color.grey100}`,
  background: vars.color.white,
  cursor: 'pointer',
});
export const error = style({ margin: 0, color: '#c62828', fontSize: vars.fontSize.s });
