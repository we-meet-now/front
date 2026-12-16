/** 상태 코드별로 다른 안내를 보여줘야 하는 화면이 있어 status를 error에 실어 보낸다. */
export class ApiError extends Error {
  status: number;
  /** FastAPI 검증 오류(422)에서 문제가 된 필드 이름. 화면별로 안내 문구를 고를 때 쓴다 */
  invalidFields: string[];
  /** 오류 응답 본문. 403처럼 오류 응답에도 쓸 값(loginedUserId 등)이 담겨 오는 경우가 있다 */
  body: unknown;

  constructor(status: number, message: string, invalidFields: string[] = [], body: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.invalidFields = invalidFields;
    this.body = body;
  }
}
