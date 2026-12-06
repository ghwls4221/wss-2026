import Link from "next/link";
import { auth } from "@/auth";
import { searchProducts } from "@/lib/products";
import { addToCartAction } from "@/lib/actions";

// Next.js 16에서 searchParams도 Promise입니다 — await가 필요합니다.
type Props = { searchParams: Promise<{ q?: string | string[] }> };

// Server Component에서 바로 await로 데이터를 가져올 수 있습니다.
// 이 함수가 끝날 때까지 Next.js는 같은 폴더의 loading.tsx를 대신 보여줍니다.
//
// 4주차에 in-memory로 흉내냈던 상품 목록을, 10주차부터는 실제 MongoDB
// 컬렉션(lib/products.ts)으로 관리합니다. 13주차부터 ?q= 검색을 지원합니다
// (안전하게 만든 이유는 lib/products.ts의 searchProducts 주석 참고).
export default async function ProductsPage({ searchParams }: Props) {
  const { q: rawQ } = await searchParams;
  // ?q=a&q=b 처럼 배열로 오면 검색어로 쓰지 않습니다.
  const q = typeof rawQ === "string" ? rawQ : "";
  const products = await searchProducts(q);
  const session = await auth();
  const isAdmin = session?.user?.role === "admin";

  return (
    <div className="mx-auto max-w-2xl flex-1 px-8 py-16">
      <div className="mb-2 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-black dark:text-zinc-50">쇼핑몰</h1>
        {/* 버튼을 숨기는 건 사용자 경험일 뿐, 진짜 권한 검사는 createProductAction 안에 있습니다 */}
        {isAdmin && (
          <Link
            href="/products/new"
            className="text-sm font-medium text-zinc-950 underline underline-offset-4 dark:text-zinc-50"
          >
            + 상품 추가
          </Link>
        )}
      </div>
      <p className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        마음에 드는 상품을 장바구니에 담아 보세요. 로그인하지 않아도 담을 수 있어요.
      </p>
      <form action="/products" className="mb-6 flex gap-2">
        <label htmlFor="q" className="sr-only">
          상품 이름 검색
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={50}
          placeholder="상품 이름으로 검색"
          className="w-full max-w-xs rounded-md border border-black/[.08] px-3 py-1.5 text-sm dark:border-white/[.145] dark:bg-transparent"
        />
        <button
          type="submit"
          className="rounded-md border border-black/[.08] px-3 py-1.5 text-sm hover:bg-black/[.03] dark:border-white/[.145] dark:hover:bg-white/[.05]"
        >
          검색
        </button>
        {q && (
          <Link href="/products" className="flex items-center text-sm text-zinc-500 underline underline-offset-4">
            초기화
          </Link>
        )}
      </form>
      {products.length === 0 && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">&ldquo;{q}&rdquo;에 맞는 상품이 없어요.</p>
      )}
      <ul className="flex flex-col gap-4">
        {products.map((p) => (
          <li
            key={p.id}
            className="flex items-center gap-4 rounded-lg border border-black/[.08] px-5 py-4 dark:border-white/[.145]"
          >
            <span className="text-3xl" aria-hidden>
              {p.emoji}
            </span>
            <Link href={`/products/${p.id}`} className="flex-1 transition-colors hover:opacity-80">
              <p className="font-medium text-black dark:text-zinc-50">{p.name}</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {p.description} · {p.price.toLocaleString()}원 · 재고 {p.stock}개
              </p>
            </Link>
            <form action={addToCartAction}>
              <input type="hidden" name="productId" value={p.id} />
              <input type="hidden" name="qty" value={1} />
              <button
                type="submit"
                disabled={p.stock === 0}
                className="rounded-md border border-black/[.08] px-3 py-1.5 text-sm hover:bg-black/[.03] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[.145] dark:hover:bg-white/[.05]"
              >
                {p.stock === 0 ? "품절" : "담기"}
              </button>
            </form>
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <Link
          href="/cart"
          className="text-sm font-medium text-zinc-950 underline underline-offset-4 dark:text-zinc-50"
        >
          장바구니 보기 →
        </Link>
      </div>
    </div>
  );
}
