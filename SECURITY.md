# 12~14주차 보안 실습 정리

12주차에 일부러 만든 취약점을 13~14주차에 고치고, 새 기능은 처음부터 안전하게 만들었습니다.
취약 버전(12주차)은 로컬에서만 재현했고 배포하지 않았습니다.

| # | 취약점 | 어디서 생겼나 (12주차) | 어떻게 막았나 | 커밋 |
|---|---|---|---|---|
| 1 | 저장형 XSS | `app/notices/[id]/page.tsx`가 공지 내용을 `dangerouslySetInnerHTML`로 출력 | `{notice.content}` + `whitespace-pre-wrap`으로 되돌림. React가 `<`, `>`를 자동 이스케이프 | 13주차 |
| 2 | 시크릿 노출 | `auth.ts`의 하드코딩 기본값 `"dev-secret-please-change-me"`, 인증 없이 환경변수를 돌려주는 `app/api/debug/env` | 기본값 삭제 + `AUTH_SECRET`이 없으면 서버가 바로 멈추게(fail fast), 디버그 경로 삭제(404) | 13주차 |
| 3 | NoSQL Injection | (새 기능) 상품 검색 `?q=` | 검색어가 문자열인지 확인하고, 정규식 특수문자를 이스케이프한 뒤에만 `$regex`에 사용 (`lib/products.ts`의 `searchProducts`) | 13주차 |
| 4 | IDOR | `/orders/[id]`에서 소유권 확인을 빼면 남의 주문이 보임 | `isOwner`/`isAdmin` 확인 유지, 남의 주문은 404로 존재 자체를 숨김 | 11주차부터 적용, 13주차 실습 |
| 5 | Rate Limiting 부재 | 로그인 시도 횟수 제한 없음 → 무차별 대입 가능 | 같은 이메일로 1분에 5번까지만 허용 (`lib/rateLimit.ts`, `loginAction`) | 14주차 |
| + | 보안 헤더 | 없음 | `next.config.ts`에서 `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` 적용 | 14주차 |

## 확인 방법

- **XSS**: 공지 내용에 `<script>alert(1)</script>`를 쓰면 경고창 없이 글자 그대로 보입니다.
- **시크릿**: `/api/debug/env` → 404. `.env.local`에서 `AUTH_SECRET`을 지우고 `npm run dev`를 하면 에러 메시지와 함께 멈춥니다.
- **NoSQL Injection**: `/products?q=.*` → 전체 목록이 아니라 "결과 없음"이 나옵니다.
- **IDOR**: 다른 계정의 주문 id로 `/orders/<id>`에 들어가면 404가 나옵니다.
- **Rate Limiting**: 같은 이메일로 비밀번호를 6번 연속 틀리면 6번째부터 "로그인 시도가 너무 많아요" 메시지가 나옵니다.
- **보안 헤더**: `curl -I https://wss-2026.vercel.app/` 결과에 위 헤더 4개가 보입니다.

## 한계

- Rate Limiting 카운터는 서버 메모리에만 있어서, 서버가 여러 개 뜨거나 재시작되면 따로 세거나 초기화됩니다. 실서비스라면 Redis 같은 공유 저장소를 씁니다.
- CSP(Content-Security-Policy)는 라이브러리별 예외 조정이 필요해 이번에는 적용하지 않았습니다.
- `tsc`, `eslint`는 위 취약점을 하나도 잡지 못했습니다. 그래서 코드 리뷰와 보안 체크리스트가 따로 필요합니다.
