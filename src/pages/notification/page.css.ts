import { style } from '@vanilla-extract/css';

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: '16px',
});

export const actions = style({
  display: 'flex',
  justifyContent: 'flex-end',
});

export const requestActions = style({
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 8,
  padding: '0 16px 14px',
});
