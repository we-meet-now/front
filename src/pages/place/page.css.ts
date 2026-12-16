import { keyframes, style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme.css';

const spin = keyframes({
  from: { transform: 'rotate(0deg)' },
  to: { transform: 'rotate(360deg)' },
});

export const body = style({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  padding: '0 20px',
  overflowY: 'auto',
});

export const entryContent = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  padding: '0 20px',
  backgroundColor: vars.color.grey100,
});

export const featureCardBox = style({
  display: 'flex',
  flexDirection: 'row',
  marginTop: 24,
  gap: 12,
  overflowX: 'auto',
  paddingBottom: 8,
  paddingLeft: 'calc(50% - 163.5px)',
  paddingRight: 'calc(50% - 163.5px)',
  scrollSnapType: 'x mandatory',
  cursor: 'grab',
  userSelect: 'none',
  WebkitOverflowScrolling: 'touch',
  selectors: {
    '&::-webkit-scrollbar': { display: 'none' },
    '&:active': { cursor: 'grabbing' },
  },
});

export const featureCard = style({
  background: vars.color.white,
  width: 327,
  flexShrink: 0,
  padding: 16,
  borderRadius: 12,
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  scrollSnapAlign: 'center',
  transformOrigin: 'center',
  transition: 'transform 150ms ease-out, opacity 150ms ease-out',
  willChange: 'transform, opacity',
});

export const dotRow = style({
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: 6,
  marginTop: 12,
});

export const dot = style({
  width: 6,
  height: 6,
  borderRadius: '50%',
  backgroundColor: vars.color.grey200,
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  transition: 'background-color 150ms ease-out, transform 150ms ease-out',
});

export const dotActive = style({
  backgroundColor: vars.color.blue500,
  transform: 'scale(1.4)',
});

export const featureCardTitle = style({
  color: vars.color.grey900,
  fontWeight: vars.fontWeight.bold,
  fontSize: vars.fontSize.xl,
  letterSpacing: '-0.5px',
  textAlign: 'center',
});

export const featureCardImage = style({
  width: '100%',
  aspectRatio: '1 / 1',
  borderRadius: 8,
  overflow: 'hidden',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
});

export const footer = style({
  padding: '12px 20px 32px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: '8px',
});

export const entryFooter = style({
  marginTop: 24,
  padding: '0 0 32px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 12,
});

export const heroSection = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  padding: '28px 12px 0',
});

export const heroIcon = style({
  width: 72,
  height: 72,
  borderRadius: 24,
  backgroundColor: vars.color.blue50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: 24,
  fontSize: 32,
});

export const heroTitle = style({
  fontSize: vars.fontSize.xxl,
  fontWeight: vars.fontWeight.bold,
  letterSpacing: '-0.6px',
  lineHeight: 1.3,
  marginBottom: 12,
  color: vars.color.grey900,
});

export const heroDesc = style({
  fontSize: vars.fontSize.s,
  color: vars.color.grey500,
  lineHeight: 1.55,
});

export const guestBadge = style({
  display: 'inline-flex',
  alignItems: 'center',
  marginTop: 18,
  padding: '6px 14px',
  borderRadius: 18,
  border: `1px solid ${vars.color.grey200}`,
  backgroundColor: vars.color.white,
  fontSize: vars.fontSize.xs,
  color: vars.color.grey600,
  fontWeight: vars.fontWeight.medium,
});

export const primaryButton = style({
  width: '100%',
  height: 48,
  borderRadius: 8,
  backgroundColor: vars.color.blue500,
  color: vars.color.white,
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.medium,
  border: 'none',
  cursor: 'pointer',
  transition: 'opacity 120ms ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  selectors: {
    '&:hover': { opacity: 0.9 },
    '&:active': { opacity: 0.85 },
    '&:disabled': { opacity: 0.4, cursor: 'not-allowed' },
  },
});

export const secondaryButton = style({
  width: '100%',
  height: 50,
  borderRadius: 8,
  backgroundColor: vars.color.grey100,
  color: vars.color.grey900,
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.bold,
  border: `1px solid ${vars.color.grey200}`,
  cursor: 'pointer',
  letterSpacing: '-0.3px',
  transition: 'opacity 120ms',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  selectors: {
    '&:active': { opacity: 0.85 },
  },
});

export const textButton = style({
  width: '100%',
  padding: '12px 0',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: vars.fontSize.s,
  color: vars.color.grey500,
  fontWeight: vars.fontWeight.medium,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

export const caption = style({
  textAlign: 'center',
  fontSize: vars.fontSize.xs,
  color: vars.color.grey400,
});

export const section = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  marginBottom: 24,
});

export const pageTitle = style({
  fontSize: 20,
  fontWeight: 800,
  letterSpacing: '-0.6px',
  lineHeight: 1.3,
  marginTop: 20,
  marginBottom: 6,
  color: vars.color.grey900,
});

export const sectionTitle = style({
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.bold,
  letterSpacing: '-0.3px',
  marginBottom: 12,
  marginTop: 24,
  color: vars.color.grey900,
});

export const label = style({
  display: 'block',
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.grey700,
  marginBottom: 7,
});

export const input = style({
  height: 50,
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 8,
  padding: '0 14px',
  fontSize: vars.fontSize.m,
  color: vars.color.grey900,
  backgroundColor: vars.color.white,
  outline: 'none',
  selectors: {
    '&:focus': {
      borderColor: vars.color.grey900,
      borderWidth: '1.5px',
    },
    '&::placeholder': {
      color: vars.color.grey400,
    },
  },
});

export const helperText = style({
  marginTop: 6,
  fontSize: vars.fontSize.xxs,
  color: vars.color.grey500,
  lineHeight: 1.45,
});

export const card = style({
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
  padding: 16,
  backgroundColor: vars.color.white,
  marginBottom: 10,
});

export const noticeBox = style({
  backgroundColor: vars.color.blue50,
  borderRadius: 8,
  padding: '12px 14px',
  fontSize: vars.fontSize.xs,
  color: vars.color.blue600,
  lineHeight: 1.5,
  fontWeight: vars.fontWeight.medium,
});

export const noticeBoxGrey = style({
  backgroundColor: vars.color.grey100,
  borderRadius: 8,
  padding: '12px 14px',
  fontSize: vars.fontSize.xs,
  color: vars.color.grey700,
  lineHeight: 1.5,
});

export const mockMap = style({
  height: 180,
  borderRadius: 12,
  border: `1px solid ${vars.color.grey200}`,
  backgroundColor: '#F3F6FA',
  position: 'relative',
  overflow: 'hidden',
  backgroundImage: `
    repeating-linear-gradient(0deg, #E9EDF2 0 1px, transparent 1px 26px),
    repeating-linear-gradient(90deg, #E9EDF2 0 1px, transparent 1px 26px)
  `,
  marginBottom: 16,
});

export const mapPin = style({
  position: 'absolute',
  left: '50%',
  top: '50%',
  transform: 'translate(-50%, -100%)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  zIndex: 2,
});

export const mapPinDot = style({
  width: 28,
  height: 28,
  borderRadius: '50%',
  backgroundColor: vars.color.blue500,
  border: '3px solid white',
  boxShadow: '0 3px 10px rgba(59,130,246,0.45)',
});

export const mapPinLabel = style({
  marginTop: 6,
  backgroundColor: vars.color.grey900,
  color: vars.color.white,
  fontSize: 11,
  fontWeight: vars.fontWeight.bold,
  padding: '4px 9px',
  borderRadius: 13,
  whiteSpace: 'nowrap',
});

export const mapMiniPin = style({
  position: 'absolute',
  width: 14,
  height: 14,
  borderRadius: '50%',
  backgroundColor: vars.color.grey400,
  border: '2px solid white',
});

export const mapEmptyText = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '0 32px',
  textAlign: 'center',
  fontSize: vars.fontSize.xs,
  color: vars.color.grey400,
  lineHeight: 1.5,
});

export const mapExpandButton = style({
  position: 'absolute',
  right: 12,
  bottom: 12,
  width: 40,
  height: 40,
  border: 'none',
  borderRadius: '50%',
  backgroundColor: vars.color.white,
  color: vars.color.grey900,
  fontSize: 24,
  lineHeight: 1,
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.18)',
  cursor: 'pointer',
  zIndex: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  selectors: {
    '&:active': {
      transform: 'scale(0.94)',
    },
  },
});

export const mapControlSvg = style({
  width: 20,
  height: 20,
  display: 'block',
  flexShrink: 0,
  overflow: 'visible',
});

export const mapControlLine = style({
  fill: 'none',
  stroke: vars.color.grey900,
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const expandedMapOverlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 100,
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: vars.color.white,
});

export const expandedMapHeader = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  padding: '18px 20px 14px',
  borderBottom: `1px solid ${vars.color.grey100}`,
});

export const expandedMapTitle = style({
  fontSize: vars.fontSize.l,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.grey900,
});

export const expandedMapSubtitle = style({
  marginTop: 4,
  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,
});

export const expandedMapLegend = style({
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  flexShrink: 0,
  fontSize: vars.fontSize.xxs,
  color: vars.color.grey600,
});

export const expandedMapLegendDot = style({
  width: 9,
  height: 9,
  borderRadius: '50%',
  backgroundColor: vars.color.blue500,
  boxShadow: '0 0 0 3px rgba(59,130,246,0.16)',
});

export const expandedMapCanvas = style({
  position: 'relative',
  flex: 1,
  minHeight: 0,
  backgroundColor: '#F3F6FA',
});

export const expandedMapHost = style({
  position: 'absolute',
  inset: 0,
});

export const mapSearchBox = style({
  position: 'absolute',
  top: 16,
  left: 16,
  right: 16,
  zIndex: 4,
  display: 'flex',
  gap: 8,
  padding: 6,
  borderRadius: 12,
  backgroundColor: vars.color.white,
  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.18)',
});

export const mapSearchInput = style({
  minWidth: 0,
  flex: 1,
  height: 36,
  padding: '0 10px',
  border: 'none',
  outline: 'none',
  color: vars.color.grey900,
  fontSize: vars.fontSize.s,
});

export const mapSearchSubmit = style({
  height: 36,
  padding: '0 14px',
  border: 'none',
  borderRadius: 8,
  backgroundColor: vars.color.blue500,
  color: vars.color.white,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.bold,
  cursor: 'pointer',
});

export const mapSearchResults = style({
  position: 'absolute',
  top: 72,
  left: 16,
  right: 16,
  zIndex: 4,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  borderRadius: 10,
  backgroundColor: vars.color.white,
  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.16)',
});

export const mapSearchResultButton = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 3,
  width: '100%',
  padding: '10px 14px',
  border: 'none',
  borderBottom: `1px solid ${vars.color.grey100}`,
  backgroundColor: vars.color.white,
  color: vars.color.grey900,
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:last-child': {
      borderBottom: 'none',
    },
    '&:hover': {
      backgroundColor: vars.color.grey100,
    },
  },
});

export const mapSearchResultTitle = style({
  fontSize: vars.fontSize.xs,
});

export const mapSearchResultAddress = style({
  overflow: 'hidden',
  width: '100%',
  color: vars.color.grey500,
  fontSize: vars.fontSize.xxs,
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const mapSearchMessage = style({
  position: 'absolute',
  top: 72,
  left: 16,
  right: 16,
  zIndex: 4,
  padding: '12px 14px',
  borderRadius: 10,
  backgroundColor: vars.color.white,
  color: vars.color.grey600,
  fontSize: vars.fontSize.xs,
  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.16)',
});

export const expandedMapMemberList = style({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  flexWrap: 'wrap',
  padding: '12px 20px 18px',
  borderTop: `1px solid ${vars.color.grey100}`,
});

export const expandedMapMember = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  fontSize: vars.fontSize.xxs,
  color: vars.color.grey700,
});

export const expandedMapMemberNumber = style({
  width: 20,
  height: 20,
  borderRadius: '50%',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: vars.color.white,
  fontSize: 10,
  fontWeight: vars.fontWeight.bold,
});

export const mapCollapseButton = style({
  position: 'absolute',
  right: 20,
  bottom: 74,
  width: 46,
  height: 46,
  border: 'none',
  borderRadius: '50%',
  backgroundColor: vars.color.white,
  color: vars.color.grey900,
  fontSize: 28,
  lineHeight: 1,
  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.22)',
  cursor: 'pointer',
  zIndex: 5,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  selectors: {
    '&:active': {
      transform: 'scale(0.94)',
    },
  },
});

export const mapNumberedPin = style({
  position: 'absolute',
  width: 24,
  height: 24,
  borderRadius: '50%',
  backgroundColor: vars.color.blue500,
  border: '3px solid white',
  boxShadow: '0 3px 10px rgba(59,130,246,0.45)',
  color: vars.color.white,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.bold,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transform: 'translate(-50%, -50%)',
});

export const memberRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '14px 0',
  borderBottom: `1px solid ${vars.color.grey100}`,
  selectors: {
    '&:last-child': {
      borderBottom: 'none',
    },
  },
});

export const avatar = style({
  width: 40,
  height: 40,
  borderRadius: 14,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: vars.color.white,
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.bold,
  flexShrink: 0,
});

export const memberInfo = style({
  flex: 1,
  minWidth: 0,
});

export const memberName = style({
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey900,
  display: 'flex',
  alignItems: 'center',
  gap: 5,
});

export const nicknameEditButton = style({
  padding: 0,
  border: 'none',
  background: 'none',
  color: vars.color.grey400,
  fontSize: 15,
  lineHeight: 1,
  transform: 'rotateY(180deg)',
  cursor: 'pointer',
  selectors: {
    '&:hover': {
      color: vars.color.grey600,
    },
  },
});

export const memberSub = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,
  marginTop: 2,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const memberActionButton = style({
  height: 32,
  padding: '0 12px',
  border: 'none',
  borderRadius: 16,
  backgroundColor: vars.color.blue500,
  color: vars.color.white,
  fontSize: vars.fontSize.xxs,
  fontWeight: vars.fontWeight.medium,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  selectors: {
    '&:hover': {
      backgroundColor: vars.color.blue600,
    },
  },
});

export const memberRemoveButton = style({
  height: 32,
  padding: '0 12px',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 16,
  backgroundColor: vars.color.white,
  color: vars.color.grey600,
  fontSize: vars.fontSize.xxs,
  fontWeight: vars.fontWeight.medium,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  selectors: {
    '&:hover': {
      borderColor: '#ef4444',
      color: '#ef4444',
    },
  },
});

export const memberRemoveActions = style({
  display: 'flex',
  width: '100%',
  gap: 8,
});

export const memberRemoveCancelButton = style({
  height: 44,
  flex: 1,
  padding: '0 16px',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
  backgroundColor: vars.color.white,
  color: vars.color.grey700,
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.medium,
  cursor: 'pointer',
  selectors: {
    '&:disabled': {
      opacity: 0.6,
      cursor: 'not-allowed',
    },
  },
});

export const memberRemoveConfirmButton = style({
  height: 44,
  flex: 1,
  padding: '0 16px',
  border: 'none',
  borderRadius: 12,
  backgroundColor: '#ef4444',
  color: vars.color.white,
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.bold,
  cursor: 'pointer',
  selectors: {
    '&:disabled': {
      opacity: 0.6,
      cursor: 'not-allowed',
    },
  },
});

export const chipRow = style({
  display: 'flex',
  gap: 8,
  flexWrap: 'wrap',
  marginBottom: 16,
});

export const chip = style({
  height: 36,
  padding: '0 14px',
  borderRadius: 18,
  border: `1px solid ${vars.color.grey200}`,
  backgroundColor: vars.color.white,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey700,
  cursor: 'pointer',
  transition: '120ms',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
});

export const chipActive = style({
  backgroundColor: vars.color.grey900,
  borderColor: vars.color.grey900,
  color: vars.color.white,
});

export const placeCard = style({
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
  padding: 14,
  marginBottom: 10,
  cursor: 'pointer',
  transition: '120ms',
  selectors: {
    '&:hover': {
      borderColor: vars.color.grey300,
    },
  },
});

export const placeCardSelected = style({
  borderColor: vars.color.blue500,
  borderWidth: 1.5,
  backgroundColor: vars.color.blue50,
});

export const placeName = style({
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.bold,
  letterSpacing: '-0.3px',
  color: vars.color.grey900,
  marginBottom: 4,
});

export const placeMeta = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,
  marginTop: 3,
});

export const placeReason = style({
  display: 'inline-block',
  marginTop: 7,
  fontSize: vars.fontSize.xxs,
  color: vars.color.blue600,
  backgroundColor: vars.color.blue50,
  borderRadius: 4,
  padding: '4px 7px',
  fontWeight: vars.fontWeight.medium,
});

/* 추천 장소 캐러셀 — featureCardBox는 랜딩 전용 폭(327px)에 맞춰져 있어 별도로 둔다 */
export const placeCarousel = style({
  display: 'flex',
  gap: 12,
  margin: '0 -20px',
  padding: '4px 20px 12px',
  overflowX: 'auto',
  scrollSnapType: 'x mandatory',
  cursor: 'grab',
  userSelect: 'none',
  WebkitOverflowScrolling: 'touch',
  selectors: {
    '&::-webkit-scrollbar': { display: 'none' },
    '&:active': { cursor: 'grabbing' },
  },
});

export const placeSlide = style({
  width: 'calc(100% - 48px)',
  flexShrink: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  padding: 16,
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
  backgroundColor: vars.color.white,
  scrollSnapAlign: 'center',
  transformOrigin: 'center',
  transition: 'transform 150ms ease-out, opacity 150ms ease-out, border-color 120ms',
  willChange: 'transform, opacity',
});

export const placeSlideSelected = style({
  borderColor: vars.color.blue500,
  borderWidth: 1.5,
  backgroundColor: vars.color.blue50,
});

export const placeSlideTop = style({
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: 8,
});

export const placeIndexBadge = style({
  flexShrink: 0,
  fontSize: vars.fontSize.xs,
  color: vars.color.grey400,
  fontWeight: vars.fontWeight.medium,
});

export const placeRatingRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  fontSize: vars.fontSize.xs,
  color: vars.color.grey600,
});

export const placeActions = style({
  display: 'flex',
  gap: 8,
  marginTop: 10,
});

export const placeActionButton = style({
  flex: 1,
  height: 38,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
  borderRadius: 8,
  border: `1px solid ${vars.color.grey200}`,
  backgroundColor: vars.color.white,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey700,
  cursor: 'pointer',
  textDecoration: 'none',
  selectors: {
    '&:active': { backgroundColor: vars.color.grey100 },
  },
});

export const placeActionButtonActive = style({
  backgroundColor: vars.color.grey900,
  borderColor: vars.color.grey900,
  color: vars.color.white,
});

export const selectedChipRemove = style({
  border: 'none',
  background: 'none',
  color: 'inherit',
  fontSize: 11,
  cursor: 'pointer',
  padding: 0,
  lineHeight: 1,
});

export const shareCard = style({
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 12,
  padding: 16,
  backgroundColor: vars.color.grey100,
  marginBottom: 16,
});

export const shareLink = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.blue500,
  marginTop: 10,
  wordBreak: 'break-all',
});

/** 장소 정보가 담긴 긴 공유 링크는 한 줄로 줄여 보여준다 (복사는 전체 링크로 된다) */
export const shareLinkTruncated = style([
  shareLink,
  {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
]);

export const smallButton = style({
  height: 36,
  padding: '0 14px',
  borderRadius: 8,
  border: `1px solid ${vars.color.grey200}`,
  backgroundColor: vars.color.white,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey700,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  transition: '120ms',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  selectors: {
    '&:active': { backgroundColor: vars.color.grey100 },
  },
});

export const outlineButton = style({
  width: '100%',
  height: 48,
  borderRadius: 8,
  border: `1px solid ${vars.color.grey200}`,
  backgroundColor: vars.color.white,
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey700,
  cursor: 'pointer',
  transition: 'opacity 120ms ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  selectors: {
    '&:hover': { opacity: 0.9 },
    '&:active': { backgroundColor: vars.color.grey100 },
    '&:disabled': { opacity: 0.4, cursor: 'not-allowed' },
  },
});

export const inputRow = style({
  display: 'flex',
  gap: 8,
  alignItems: 'flex-start',
  marginBottom: 12,
});

export const departureIndex = style({
  width: 18,
  flexShrink: 0,
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey500,
});

export const departureValue = style({
  flex: 1,
  height: 50,
  display: 'flex',
  alignItems: 'center',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 8,
  padding: '0 14px',
  fontSize: vars.fontSize.s,
  color: vars.color.grey900,
  backgroundColor: vars.color.white,
  textAlign: 'left',
  cursor: 'pointer',
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  selectors: {
    '&:hover': { borderColor: vars.color.grey300 },
  },
});

export const departureValueEmpty = style({
  color: vars.color.grey400,
});

export const removeButton = style({
  width: 36,
  height: 50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: 'none',
  backgroundColor: 'transparent',
  cursor: 'pointer',
  fontSize: 18,
  color: vars.color.grey400,
  flexShrink: 0,
  selectors: {
    '&:hover': { color: vars.color.grey700 },
  },
});

export const travelRow = style({
  display: 'flex',
  alignItems: 'center',
  padding: '14px 0',
  borderBottom: `1px solid ${vars.color.grey100}`,
  selectors: {
    '&:last-child': { borderBottom: 'none' },
  },
});

export const travelIndex = style({
  width: 20,
  height: 20,
  marginRight: 10,
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  backgroundColor: vars.color.grey100,
  color: vars.color.grey600,
  fontSize: vars.fontSize.xxs,
  fontWeight: vars.fontWeight.bold,
});

export const travelName = style({
  flex: 1,
  fontSize: vars.fontSize.s,
  color: vars.color.grey900,
});

export const travelTime = style({
  fontSize: vars.fontSize.s,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.grey900,
});

export const ctaBanner = style({
  border: `1.5px solid ${vars.color.blue500}`,
  borderRadius: 12,
  padding: 16,
  backgroundColor: vars.color.blue50,
  marginTop: 24,
  marginBottom: 8,
});

export const ctaTitle = style({
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.blue600,
  marginBottom: 6,
});

export const ctaDesc = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.blue500,
  lineHeight: 1.5,
  marginBottom: 12,
});

export const nickChips = style({
  display: 'flex',
  gap: 8,
  marginTop: 10,
  flexWrap: 'wrap',
});

export const nickChip = style({
  height: 34,
  padding: '0 14px',
  borderRadius: 18,
  border: `1px solid ${vars.color.grey200}`,
  backgroundColor: vars.color.white,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.medium,
  color: vars.color.grey700,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
});

export const nickChipActive = style({
  backgroundColor: vars.color.blue50,
  borderColor: vars.color.blue500,
  color: vars.color.blue600,
});

export const nicknameInput = style({
  width: '100%',
  height: 46,
  boxSizing: 'border-box',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 10,
  padding: '0 14px',
  backgroundColor: vars.color.grey100,
  color: vars.color.grey900,
  fontSize: vars.fontSize.m,
  outline: 'none',
  selectors: {
    '&:focus': {
      borderColor: vars.color.blue400,
      backgroundColor: vars.color.white,
    },
    '&::placeholder': {
      color: vars.color.grey400,
    },
  },
});

export const nicknameRefreshChip = style({
  height: 34,
  padding: '0 14px',
  border: `1px solid ${vars.color.grey200}`,
  borderRadius: 18,
  backgroundColor: vars.color.blue500,
  borderColor: vars.color.blue500,
  color: vars.color.white,
  fontSize: vars.fontSize.xs,
  fontWeight: vars.fontWeight.medium,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  selectors: {
    '&:hover': {
      backgroundColor: vars.color.blue600,
      borderColor: vars.color.blue600,
    },
    '&:disabled': {
      opacity: 0.5,
      cursor: 'not-allowed',
    },
  },
});

export const stepIndicator = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 0,
  padding: '20px 0 4px',
});

export const stepCircle = style({
  width: 26,
  height: 26,
  borderRadius: '50%',
  backgroundColor: vars.color.grey200,
  color: vars.color.grey400,
  fontSize: vars.fontSize.xxs,
  fontWeight: vars.fontWeight.bold,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

export const stepCircleActive = style({
  backgroundColor: vars.color.blue500,
  color: vars.color.white,
});

export const stepCircleDone = style({
  backgroundColor: vars.color.green500,
  color: vars.color.white,
});

export const stepLine = style({
  width: 34,
  height: 2,
  backgroundColor: vars.color.grey200,
});

export const stepLineDone = style({
  backgroundColor: vars.color.green500,
});

export const loadingBox = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '80px 0',
  gap: 16,
});

export const spinner = style({
  width: 36,
  height: 36,
  border: `3px solid ${vars.color.grey200}`,
  borderTopColor: vars.color.blue500,
  borderRadius: '50%',
  animationName: spin,
  animationDuration: '0.7s',
  animationTimingFunction: 'linear',
  animationIterationCount: 'infinite',
});

export const loadingText = style({
  fontSize: vars.fontSize.m,
  fontWeight: vars.fontWeight.bold,
  color: vars.color.grey900,
});

export const loadingSubText = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.grey500,
  marginTop: -8,
});

export const errorIcon = style({
  width: 48,
  height: 48,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  backgroundColor: vars.color.grey100,
  fontSize: 22,
});

export const errorAction = style({
  width: 180,
  marginTop: 4,
});

export const divider = style({
  height: 8,
  backgroundColor: vars.color.grey100,
  margin: '24px -20px',
});

export const countText = style({
  fontSize: vars.fontSize.xs,
  color: vars.color.grey400,
  fontWeight: vars.fontWeight.medium,
});

export const selectedChips = style({
  display: 'flex',
  gap: 8,
  flexWrap: 'wrap',
  marginBottom: 10,
});

export const selectedChipItem = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  height: 32,
  padding: '0 12px',
  borderRadius: 16,
  backgroundColor: vars.color.blue500,
  color: vars.color.white,
  fontSize: vars.fontSize.xxs,
  fontWeight: vars.fontWeight.medium,
});

/* 참여자별 소요시간 칩 — 후보 장소 카드 안에 나열한다 */
export const travelChipRow = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
  marginTop: 6,
});

export const travelChip = style({
  fontSize: vars.fontSize.xxs,
  color: vars.color.grey600,
  backgroundColor: vars.color.grey100,
  borderRadius: 4,
  padding: '3px 6px',
  whiteSpace: 'nowrap',
});
