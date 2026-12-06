import type { NextConfig } from "next";

// ✅ [14주차 · 신규] 보안 헤더. 코드에 버그가 없어도 브라우저가 대신 막아 주는 공격들이 있습니다.
// dev 서버(HMR)를 깨뜨리지 않는 안전한 기본값만 켭니다.
// Content-Security-Policy(CSP)는 라이브러리마다 예외가 많아 따로 튜닝이 필요해서 이번에는 넣지 않았습니다.
const securityHeaders = [
  // 브라우저가 Content-Type을 무시하고 제멋대로 해석(MIME 스니핑)하지 못하게 합니다.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 다른 사이트가 우리 페이지를 <iframe>에 몰래 넣는 클릭재킹을 막습니다.
  { key: "X-Frame-Options", value: "DENY" },
  // 다른 사이트로 이동할 때 우리 쪽 전체 URL(쿼리 포함)이 넘어가지 않게 합니다.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 카메라·마이크·위치 정보를 쓰지 않는다고 선언합니다.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
