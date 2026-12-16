import { globalStyle, style } from '@vanilla-extract/css';

/**
 * MobileLayout(높이 100dvh, flex column)을 꽉 채우고 그 이상 늘어나지 않는다.
 * 100vh를 쓰면 iOS Safari 등에서 주소창 높이만큼 화면보다 커져 페이지 전체가 스크롤된다.
 */
export const wrapper = style({
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
});

/* 헤더·푸터는 줄어들지 않고, 남는 공간이 부족하면 본문만 스크롤된다 */
globalStyle(`${wrapper} > *`, {
  flexShrink: 0,
});

export const content = style({
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
});

globalStyle(`${wrapper} > ${content}`, {
  flexShrink: 1,
});
