// ✅ [14주차 · 신규] 5번째 취약점(Rate Limiting 부재) 방어.
//
// 지금까지 로그인 폼은 시도 횟수에 제한이 없어서, 같은 이메일로 비밀번호를
// 수백 번 틀려도 서버가 매번 DB를 조회하고 bcrypt.compare를 돌렸습니다.
// 그래서 무차별 대입(Brute-force)이나 크리덴셜 스터핑(다른 사이트에서 유출된
// 이메일·비밀번호 조합을 대량으로 넣어 보는 공격)이 가능했습니다.
//
// 여기서는 가장 단순한 고정 윈도우(Fixed Window) 카운터로 막습니다:
// 같은 이메일로 1분에 5번까지만 시도할 수 있습니다.
type Bucket = { count: number; windowStart: number };

const WINDOW_MS = 60_000; // 1분
const MAX_ATTEMPTS = 5; // 1분에 5번까지

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

// 식별자는 이메일입니다 — "이 계정을 노린 대입 공격"을 막는 것이 목적이기 때문입니다.
export function checkLoginRateLimit(identifier: string): RateLimitResult {
  const key = identifier.trim().toLowerCase() || "unknown";
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    buckets.set(key, { count: 1, windowStart: now });
    return { allowed: true, remaining: MAX_ATTEMPTS - 1, retryAfterSeconds: 0 };
  }

  if (bucket.count >= MAX_ATTEMPTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.windowStart + WINDOW_MS - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  bucket.count += 1;
  return { allowed: true, remaining: MAX_ATTEMPTS - bucket.count, retryAfterSeconds: 0 };
}

// ⚠️ 한계: 카운터가 서버 프로세스 하나의 메모리(Map)에만 있어서,
//   1) Vercel처럼 서버가 여러 개 뜨면 서버마다 따로 세고,
//   2) 서버가 다시 시작되면 0으로 돌아갑니다.
// 실무에서는 Redis 같은 공유 저장소나 Vercel·Cloudflare의 Rate Limiting 기능을 함께 씁니다.
// 수업에서는 "왜 필요한지, 어떤 모양인지"를 직접 만들어 보는 것이 목적입니다.
