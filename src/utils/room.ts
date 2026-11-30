/** 방 이름마다 고정된 색을 쓰도록 이름에서 색상(hue)을 뽑는다 */
export const getRoomAvatarColor = (name: string) =>
  `hsl(${[...name].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360},60%,50%)`;

/** 읽지 않은 메시지가 없으면 배지를 숨기도록 null을 돌려준다 */
export const formatUnreadCount = (count: number) => {
  if (!count || count <= 0) return null;
  return count > 99 ? '99+' : String(count);
};

/**
 * 모임 종류·시간이 없을 때 같은 이름의 방을 구분하도록 생성일을 보여준다.
 * 서버가 시간대 없이(로컬 시각) 내려주므로 그대로 날짜만 읽는다.
 */
export const formatCreatedDate = (inpDate: string) => {
  const date = new Date(inpDate);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getMonth() + 1}월 ${date.getDate()}일 생성`;
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 모임 날짜. 아직 정해지지 않았으면 조율 중으로, 날짜로 읽을 수 없는 값이면 받은 그대로 보여준다 */
export const formatMeetDate = (meetTime: string | null) => {
  if (!meetTime) return '날짜 조율 중';
  const date = new Date(meetTime);
  if (Number.isNaN(date.getTime())) return meetTime;
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;
};

/** 최근 활동 순 정렬 기준. 마지막 메시지 시각을 주는 API가 없어 방 수정일(없으면 생성일)을 쓴다 */
export const getRoomActivityTime = ({
  mdfyDate,
  inpDate,
}: {
  mdfyDate: string;
  inpDate: string;
}) => {
  const time = new Date(mdfyDate || inpDate).getTime();
  return Number.isNaN(time) ? 0 : time;
};
