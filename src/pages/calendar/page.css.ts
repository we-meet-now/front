import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

export const container = style({
  minHeight: '100%',
  padding: '18px 16px 112px',
  color: vars.color.grey900,
  background: 'linear-gradient(180deg, #f8fbff 0%, #ffffff 220px)',
});
export const message = style({ padding: 48, color: vars.color.grey500, textAlign: 'center' });
export const error = style({
  margin: '12px 0',
  padding: '12px 14px',
  borderRadius: 12,
  background: '#fff1f2',
  color: '#b42318',
  fontSize: vars.fontSize.s,
});
export const connect = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 16,
  maxWidth: 420,
  margin: '64px auto',
  padding: 28,
  border: `1px solid ${vars.color.grey100}`,
  borderRadius: 24,
  background: vars.color.white,
  boxShadow: '0 18px 50px rgba(39, 48, 68, 0.08)',
  textAlign: 'center',
  lineHeight: 1.6,
});
export const primaryButton = style({
  background: `linear-gradient(135deg, ${vars.color.blue500}, ${vars.color.blue600})`,
  color: vars.color.white,
  border: 0,
  borderRadius: 12,
  padding: '13px 20px',
  fontWeight: vars.fontWeight.bold,
  cursor: 'pointer',
  boxShadow: '0 6px 18px rgba(59, 130, 246, 0.22)',
});
export const account = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: 12,
  marginBottom: 14,
});
export const accountIdentity = style({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  minWidth: 0,
});
export const accountText = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
});
export const googleMark = style({
  display: 'grid',
  width: 34,
  height: 34,
  flex: '0 0 auto',
  placeItems: 'center',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 11,
  background: vars.color.white,
  color: vars.color.blue600,
  fontSize: 16,
  fontWeight: vars.fontWeight.bold,
  boxShadow: '0 4px 12px rgba(39, 48, 68, 0.06)',
});
export const textButton = style({
  flex: '0 0 auto',
  padding: '8px 10px',
  border: 0,
  borderRadius: 9,
  background: 'transparent',
  color: vars.color.grey500,
  fontSize: vars.fontSize.xs,
  cursor: 'pointer',
});
export const calendarCard = style({
  overflow: 'hidden',
  padding: '20px 12px 14px',
  border: `1px solid ${vars.color.grey100}`,
  borderRadius: 24,
  background: 'rgba(255, 255, 255, 0.96)',
  boxShadow: '0 18px 50px rgba(39, 48, 68, 0.08)',
});
export const monthNav = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '2px 6px 20px',
});
export const monthTitle = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 3,
});
export const navButton = style({
  display: 'grid',
  width: 38,
  height: 38,
  placeItems: 'center',
  border: `1px solid ${vars.color.grey100}`,
  borderRadius: 12,
  background: vars.color.white,
  color: vars.color.grey700,
  fontSize: 28,
  lineHeight: 1,
  cursor: 'pointer',
  transition: 'transform 140ms ease, background 140ms ease',
  selectors: {
    '&:active': { transform: 'scale(0.94)' },
    '&:disabled': { opacity: 0.35, cursor: 'default' },
  },
});
export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  gap: 5,
});
export const weekday = style({
  padding: '8px 0 10px',
  color: vars.color.grey400,
  fontSize: vars.fontSize.xxs,
  fontWeight: vars.fontWeight.bold,
  textAlign: 'center',
});
export const holidayText = style({ color: '#f05252' });
export const saturdayText = style({ color: vars.color.blue500 });
export const holidayNotice = style({
  margin: '0 8px 10px',
  color: vars.color.grey500,
  fontSize: vars.fontSize.xxs,
  textAlign: 'center',
});
export const emptyDay = style({ minHeight: 58 });
export const day = style({
  position: 'relative',
  minWidth: 0,
  minHeight: 58,
  padding: '7px 2px 6px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 7,
  border: 0,
  borderRadius: 14,
  background: 'transparent',
  color: vars.color.grey800,
  cursor: 'pointer',
  transition: 'background 140ms ease, color 140ms ease, transform 140ms ease',
  selectors: {
    '&:active': { transform: 'scale(0.96)' },
    '&:hover': { background: vars.color.grey100 },
    '&[aria-pressed="true"]': {
      background: `linear-gradient(145deg, ${vars.color.blue500}, ${vars.color.blue600})`,
      color: vars.color.white,
      boxShadow: '0 8px 20px rgba(59, 130, 246, 0.25)',
    },
  },
});
export const today = style({
  boxShadow: `inset 0 0 0 1.5px ${vars.color.blue300}`,
});
export const dayNumber = style({
  display: 'grid',
  width: 28,
  height: 28,
  placeItems: 'center',
  borderRadius: 9,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.medium,
});
export const eventDots = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 3,
  minHeight: 5,
});
export const details = style({
  marginTop: 18,
  padding: 20,
  border: `1px solid ${vars.color.grey100}`,
  borderRadius: 22,
  background: vars.color.white,
  boxShadow: '0 10px 34px rgba(39, 48, 68, 0.06)',
});
export const detailsHeader = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  marginBottom: 14,
});
export const addButton = style({
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  padding: '9px 12px',
  border: 0,
  borderRadius: 11,
  background: vars.color.blue50,
  color: vars.color.blue700,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.bold,
  cursor: 'pointer',
});
export const emptySchedule = style({
  padding: '26px 8px 18px',
  color: vars.color.grey500,
  textAlign: 'center',
});
export const event = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  marginTop: 10,
  padding: '14px 15px',
  borderLeft: `3px solid ${vars.color.blue400}`,
  borderRadius: '4px 14px 14px 4px',
  background: '#f8fbff',
});
export const eventMeta = style({ color: vars.color.grey500, fontSize: vars.fontSize.xs });
export const eventActions = style({
  display: 'flex',
  gap: 8,
});
export const editForm = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  marginTop: 18,
  paddingTop: 18,
  borderTop: `1px solid ${vars.color.grey100}`,
});
export const editLabel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  color: vars.color.grey600,
  fontSize: vars.fontSize.xs,
});

globalStyle(`${accountText} strong`, { fontSize: vars.fontSize.s });
globalStyle(`${accountText} small`, {
  overflow: 'hidden',
  color: vars.color.grey500,
  fontSize: vars.fontSize.xxs,
  textOverflow: 'ellipsis',
});
globalStyle(`${monthTitle} strong`, { fontSize: vars.fontSize.xl, letterSpacing: '-0.04em' });
globalStyle(`${monthTitle} span`, { color: vars.color.grey500, fontSize: vars.fontSize.xxs });
globalStyle(`${day}[aria-pressed="true"] span`, { color: vars.color.white });
globalStyle(`${eventDots} i`, {
  width: 4,
  height: 4,
  borderRadius: 999,
  background: vars.color.blue500,
});
globalStyle(`${day}[aria-pressed="true"] ${eventDots} i`, { background: vars.color.white });
globalStyle(`${detailsHeader} h2`, {
  margin: '3px 0 0',
  fontSize: vars.fontSize.l,
  letterSpacing: '-0.03em',
});
globalStyle(`${detailsHeader} h2 small`, {
  color: vars.color.grey500,
  fontSize: vars.fontSize.xs,
  fontWeight: 400,
});
globalStyle(`${emptySchedule} span`, {
  display: 'block',
  marginBottom: 8,
  color: vars.color.blue300,
  fontSize: 24,
});
globalStyle(`${emptySchedule} strong`, {
  display: 'block',
  color: vars.color.grey700,
  fontSize: vars.fontSize.s,
});
globalStyle(`${emptySchedule} p`, { margin: '5px 0 0', fontSize: vars.fontSize.xs });
globalStyle(`${event} > strong`, { fontSize: vars.fontSize.s });
globalStyle(`${eventActions} button`, {
  padding: '7px 10px',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 9,
  background: vars.color.white,
  color: vars.color.grey700,
  fontSize: vars.fontSize.xs,
  cursor: 'pointer',
});
globalStyle(`${eventActions} button:last-child`, { color: '#b42318' });
globalStyle(`${editForm} h3`, { margin: 0, fontSize: vars.fontSize.m });
globalStyle(`${editForm} p`, {
  margin: '-7px 0 0',
  color: vars.color.grey500,
  fontSize: vars.fontSize.xs,
});
globalStyle(`${editLabel} input`, {
  padding: '11px 12px',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 11,
  outline: 0,
  color: vars.color.grey900,
  background: vars.color.white,
  font: 'inherit',
});
globalStyle(`${editLabel} input:focus`, {
  borderColor: vars.color.blue500,
  boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
});
