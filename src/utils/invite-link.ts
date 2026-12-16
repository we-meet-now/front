/** enterCode는 채팅방 입장 API를 붙일 때 쓰도록 채팅방 경로까지 그대로 넘긴다 */
export const getRoomPath = (roomId: string, enterCode?: string | null) => {
  const path = `/room/${encodeURIComponent(roomId)}/chat`;
  return enterCode ? `${path}?code=${encodeURIComponent(enterCode)}` : path;
};

/** 초대 링크는 모두 이 함수로 만든다. 진입 후 회원/게스트 분기는 InvitePage가 맡는다 */
export const buildInviteLink = (roomId: string, enterCode: string) =>
  `${window.location.origin}/invite/${encodeURIComponent(roomId)}?code=${encodeURIComponent(enterCode)}`;

/**
 * redirect 쿼리는 외부에서 조작할 수 있으므로 앱 내부 경로만 허용한다.
 * `//evil.com`, `/\evil.com`처럼 프로토콜 상대 URL로 해석되는 값은 막는다.
 */
export const getSafeRedirect = (redirect: string | null) => {
  if (!redirect || !redirect.startsWith('/')) return null;
  if (redirect.startsWith('//') || redirect.startsWith('/\\')) return null;
  return redirect;
};

export type InviteTarget = { roomId: string; enterCode: string };

/** 초대 링크의 경로 끝부분. 앞에 도메인·배포 경로가 붙어 있어도 마지막 `/invite/{roomId}`만 본다 */
const INVITE_PATH = /(?:^|\/)invite\/(\d+)\/?$/;

/**
 * 사용자가 붙여 넣은 초대 링크에서 방 번호와 초대 코드를 꺼낸다. 형식이 맞지 않으면 null.
 * - `https://도메인/invite/12?code=abc`, `도메인/invite/12?code=abc`, `/invite/12?code=abc` 모두 허용한다.
 * - 입력값은 앱 내부 채팅방 경로를 만드는 데만 쓰고 그 주소로 이동하지 않으므로, 다른 도메인이어도 외부로 나가지 않는다.
 * - http(s)가 아닌 스킴(javascript: 등)은 거부한다.
 */
export const parseInviteInput = (raw: string): InviteTarget | null => {
  const input = raw.trim();
  if (!input) return null;

  // `localhost:5173/...`처럼 콜론 뒤가 포트 번호면 스킴이 아니다
  const hasScheme = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(input);
  if (hasScheme && !/^https?:\/\//i.test(input)) return null;

  let url: URL;
  try {
    // 스킴이 없으면 도메인까지 경로로 읽히지만, 경로 끝의 /invite/{roomId}만 보므로 상관없다
    url = new URL(hasScheme ? input : `/${input.replace(/^\/+/, '')}`, 'https://invite.invalid/');
  } catch {
    return null;
  }

  const roomId = url.pathname.match(INVITE_PATH)?.[1];
  const enterCode = url.searchParams.get('code')?.trim();
  if (!roomId || Number(roomId) <= 0 || !enterCode) return null;

  return { roomId, enterCode };
};
