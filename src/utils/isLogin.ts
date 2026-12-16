export const LOCAL_STORAGE = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  GUEST_TOKEN: 'guestToken',
  GUEST_REFRESH_TOKEN: 'guestRefreshToken',
  GUEST_USERNAME: 'guestUsername',
};

/** 예전 버전이 저장하던 게스트 UUID. 이제 서버가 토큰에서 확인하므로 남아 있으면 지운다 */
const LEGACY_GUEST_UUID = 'guestUuid';

/** 요청이 가는 도중 만료되지 않도록 만료 직전 토큰은 미리 갱신한다 */
const EXPIRY_SKEW_MS = 30_000;

/** 게스트 토큰은 회원 전용 화면(PrivateRoute)을 열면 안 되므로 accessToken과 키를 분리한다 */
export const isLogin = () => {
  const token = localStorage.getItem(LOCAL_STORAGE.ACCESS_TOKEN);
  if (!token || isTokenExpired(token, 0)) return null;
  return token;
};

/**
 * 만료 여부만 보려고 payload를 읽는다. 서명 검증은 서버 몫이라 여기서 판단하는 값은 신뢰하지 않는다.
 * 형식이 깨졌으면 만료된 것으로 보고 갱신하게 한다.
 */
const isTokenExpired = (token: string, skewMs = EXPIRY_SKEW_MS) => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return !exp || exp * 1000 - skewMs <= Date.now();
  } catch {
    return true;
  }
};

/** 아직 유효한 게스트 토큰. 만료됐으면 null이지만 지우지 않는다 (refreshToken으로 갱신해야 하므로) */
export const getStoredGuestToken = () => {
  const token = localStorage.getItem(LOCAL_STORAGE.GUEST_TOKEN);
  return token && !isTokenExpired(token) ? token : null;
};

export const getStoredGuestRefreshToken = () =>
  localStorage.getItem(LOCAL_STORAGE.GUEST_REFRESH_TOKEN);

/** 갱신하면 바로 쓸 수 있는 게스트 세션이 있는지 */
export const hasGuestSession = () => !!getStoredGuestRefreshToken() || !!getStoredGuestToken();

/**
 * refreshToken은 갱신마다 바뀌므로 두 값을 항상 함께 저장한다.
 * refreshToken 없이 발급되는 토큰(get-guest-token)은 이전 refreshToken을 남기지 않는다 (만료되면 새로 발급)
 */
export const saveGuestSession = (guestToken: string, refreshToken?: string | null) => {
  localStorage.setItem(LOCAL_STORAGE.GUEST_TOKEN, guestToken);
  if (refreshToken) localStorage.setItem(LOCAL_STORAGE.GUEST_REFRESH_TOKEN, refreshToken);
  else localStorage.removeItem(LOCAL_STORAGE.GUEST_REFRESH_TOKEN);
  localStorage.removeItem(LEGACY_GUEST_UUID);
};

export const clearGuestSession = () => {
  localStorage.removeItem(LOCAL_STORAGE.GUEST_TOKEN);
  localStorage.removeItem(LOCAL_STORAGE.GUEST_REFRESH_TOKEN);
  localStorage.removeItem(LEGACY_GUEST_UUID);
  // 세션을 잃으면 새 게스트가 되므로 username도 새로 받는다
  localStorage.removeItem(LOCAL_STORAGE.GUEST_USERNAME);
};

export const getStoredGuestUsername = () => localStorage.getItem(LOCAL_STORAGE.GUEST_USERNAME);

export const saveGuestUsername = (username: string) => {
  localStorage.setItem(LOCAL_STORAGE.GUEST_USERNAME, username);
};

/** 만료·빈 회원 토큰이 남아 있어도 유효한 게스트 토큰을 선택해 공개 플로우가 401로 막히지 않게 한다. */
export const getAuthToken = () => isLogin() || getStoredGuestToken();
