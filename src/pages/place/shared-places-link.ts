import type { PlaceSearchType } from '@/api/create-meeting/place';

/**
 * 비로그인 사용자가 고른 장소를 받는 사람에게 보여주기 위한 공유 링크.
 * 장소를 저장할 서버 API가 없어서, 화면에 필요한 최소 정보만 링크(쿼리 `d`)에 담는다.
 *
 * 링크 내용은 누구나 바꿀 수 있는 외부 입력이므로 읽을 때 형식·개수·길이를 검사하고,
 * 화면에서는 텍스트로만 렌더링한다 (href·innerHTML 등에 넣지 않는다).
 */

export const SHARED_PLACES_PARAM = 'd';
const SHARED_RESULT_PATH = '/place/shared-result';

const VERSION = 1;
const MAX_PLACES = 3;
const MAX_ENCODED_LENGTH = 4000;
const LIMIT = { nickname: 20, midpoint: 50, name: 100, address: 200, comment: 100 } as const;

export type SharedPlaces = {
  nickname: string;
  midpoint: string;
  places: PlaceSearchType[];
};

/** 링크 길이를 줄이려고 키 이름을 짧게, 장소는 [이름, 주소, 한줄설명] 배열로 담는다 */
type Payload = {
  v: number;
  n: string;
  m: string;
  p: [string, string, string][];
};

const toBase64Url = (text: string) => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (encoded: string) => {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
};

const clip = (value: string, max: number) => value.trim().slice(0, max);

/** 문자열이 아니거나 너무 길면 버린다 (잘라서 쓰지 않고 링크 전체를 무효로 본다) */
const readText = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value.length <= max ? value.trim() : null;

export const createSharedPlacesLink = ({ nickname, midpoint, places }: SharedPlaces) => {
  const payload: Payload = {
    v: VERSION,
    n: clip(nickname, LIMIT.nickname),
    m: clip(midpoint, LIMIT.midpoint),
    p: places
      .slice(0, MAX_PLACES)
      .map((place) => [
        clip(place.name, LIMIT.name),
        clip(place.address, LIMIT.address),
        clip(place.comment, LIMIT.comment),
      ]),
  };
  const params = new URLSearchParams({
    [SHARED_PLACES_PARAM]: toBase64Url(JSON.stringify(payload)),
  });
  return `${window.location.origin}${SHARED_RESULT_PATH}?${params.toString()}`;
};

/** 링크가 손상됐거나 형식이 맞지 않으면 null */
export const parseSharedPlaces = (encoded: string): SharedPlaces | null => {
  if (!encoded || encoded.length > MAX_ENCODED_LENGTH || !/^[A-Za-z0-9_-]+$/.test(encoded)) {
    return null;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(fromBase64Url(encoded));
  } catch {
    return null;
  }
  if (!payload || typeof payload !== 'object') return null;

  const { v, n, m, p } = payload as Partial<Payload>;
  if (v !== VERSION || !Array.isArray(p) || p.length === 0 || p.length > MAX_PLACES) return null;

  const nickname = readText(n, LIMIT.nickname);
  const midpoint = readText(m, LIMIT.midpoint);
  if (nickname === null || midpoint === null) return null;

  const places: PlaceSearchType[] = [];
  for (const [index, item] of p.entries()) {
    if (!Array.isArray(item) || item.length !== 3) return null;
    const name = readText(item[0], LIMIT.name);
    const address = readText(item[1], LIMIT.address);
    const comment = readText(item[2], LIMIT.comment);
    if (!name || address === null || comment === null) return null;
    places.push({ id: `shared-${index}`, name, address, comment });
  }

  return { nickname, midpoint, places };
};
