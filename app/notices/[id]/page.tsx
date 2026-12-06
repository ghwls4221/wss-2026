import { notFound } from "next/navigation";
import Link from "next/link";
import { viewNotice } from "@/lib/notices";
import { auth } from "@/auth";
import { deleteNoticeAction } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { CategoryBadge } from "@/components/CategoryBadge";

// products/[id]/page.tsx와 동일한 동적 라우팅 패턴입니다.
type Props = { params: Promise<{ id: string }> };

export default async function NoticeDetailPage({ params }: Props) {
  const { id } = await params;
  const notice = await viewNotice(id); // 열 때마다 조회수 +1

  if (!notice) {
    notFound();
  }

  const session = await auth();
  // 삭제 버튼을 보여줄지 말지는 여기서 결정하지만, 이건 순전히 사용자
  // 경험을 위한 것입니다. 실제 삭제 권한 검사는 deleteNoticeAction 안에서
  // (lib/actions.ts) 다시 한번 이뤄집니다 — 버튼이 안 보인다고 요청을
  // 못 보내는 건 아니기 때문입니다.
  const canDelete =
    !!session?.user && (session.user.id === notice.authorId || session.user.role === "admin");

  return (
    <div className="mx-auto flex max-w-2xl flex-1 flex-col gap-4 px-8 py-16">
      <Link href="/notices" className="text-sm text-zinc-500 hover:underline">
        ← 목록으로
      </Link>
      <div className="flex items-center gap-2">
        <CategoryBadge category={notice.category} />
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">{notice.title}</h1>
      </div>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {notice.authorName} · {notice.createdAt} · 조회 {notice.views}
      </p>
      {/* ✅ [13주차 · 수정] 12주차의 dangerouslySetInnerHTML을 지웠습니다.
          줄바꿈은 CSS(whitespace-pre-wrap)만으로 보여줄 수 있어서 HTML로 해석할 필요가 없었습니다.
          {notice.content}처럼 중괄호로 출력하면 React가 <, > 같은 글자를 자동으로 바꿔 주므로
          <script>를 써도 글자로만 보이고 실행되지 않습니다. */}
      <p className="whitespace-pre-wrap leading-7 text-zinc-700 dark:text-zinc-300">{notice.content}</p>

      {canDelete && (
        <form action={deleteNoticeAction} className="pt-2">
          <input type="hidden" name="id" value={notice.id} />
          <SubmitButton label="삭제" />
        </form>
      )}
    </div>
  );
}
