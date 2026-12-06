import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { authConfig } from "./auth.config";

// Auth.js(NextAuth) v5 설정 파일입니다. 관례상 프로젝트 루트에 둡니다.
//
// auth.config.ts의 "가벼운" 설정에, 실제 로그인 로직(Credentials Provider)과
// role을 세션에 옮겨 담는 콜백을 더한 "완전한" 버전입니다. 이 파일은
// Server Component / Server Action / Route Handler처럼 Node.js 런타임에서
// 실행되는 곳에서만 import합니다 — 미들웨어(Edge Runtime)에서는 이 파일이
// 아니라 auth.config.ts를 직접 씁니다 (proxy.ts 참고).
type UserDocLike = {
  _id: unknown;
  name: string;
  email: string;
  passwordHash: string;
  role?: "user" | "admin";
};

// ✅ [13주차 · 수정] 12주차처럼 "값이 없으면 코드에 적힌 기본값을 쓴다"가 아니라
// "값이 없으면 서버가 바로 멈춘다(fail fast)"로 바꿨습니다.
// 기본값이 GitHub에 공개되면 누구나 그 값으로 관리자 세션(JWT)을 위조할 수 있기 때문입니다.
function assertAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "AUTH_SECRET 환경변수가 없습니다. .env.local.example을 참고해 .env.local에 값을 넣어 주세요. " +
        "(코드에 기본값을 적어 두지 않습니다.)"
    );
  }
  return secret;
}

const authSecret = assertAuthSecret();

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email : undefined;
        const password = typeof credentials?.password === "string" ? credentials.password : undefined;
        if (!email || !password) return null;

        await connectDB();
        const user = await User.findOne({ email: email.toLowerCase() }).lean<UserDocLike>();
        if (!user) return null; // 존재하지 않는 이메일

        // bcrypt.compare: 입력한 비밀번호를 다시 해싱해서 저장된 해시와 비교합니다.
        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null; // 비밀번호 불일치

        // 여기서 반환하는 값이 세션(JWT)에 담깁니다 — passwordHash는 절대 포함하지 않습니다.
        return {
          id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role ?? "user",
        };
      },
    }),
  ],
  // ✅ [13주차 · 수정] 하드코딩된 기본값을 없애고, 파일 위쪽 assertAuthSecret()이 검사한 값만 씁니다.
  secret: authSecret,
  session: {
    strategy: "jwt",
  },
  callbacks: {
    ...authConfig.callbacks,
    // authorize()가 반환한 user는 로그인하는 그 순간에만 존재합니다.
    // 그 정보를 jwt 토큰에 옮겨 담아둬야 이후 모든 요청에서 재사용됩니다.
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: "user" | "admin" }).role ?? "user";
      }
      return token;
    },
    // 토큰의 내용을 실제로 화면 코드가 쓰는 session.user에 옮겨 담습니다.
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id);
        session.user.role = (token.role as "user" | "admin" | undefined) ?? "user";
      }
      return session;
    },
  },
});
