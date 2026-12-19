import Head from "next/head";
import { useQuery } from "@tanstack/react-query";

type Post = {
  id: number;
  name: string;
  message: string;
  createdAt: string;
  updatedAt: string;
};

async function fetchPosts(): Promise<Post[]> {
  const res = await fetch("/api/post");
  if (!res.ok) throw new Error("Failed to load posts");
  return res.json() as Promise<Post[]>;
}

export default function ResultsPage() {
  const {
    data: posts,
    isPending,
    isError,
    error,
  } = useQuery({
    queryKey: ["posts", "results", "all"],
    queryFn: fetchPosts,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const list = posts ?? [];

  return (
    <>
      <Head>
        <title>全部留言 | 许愿池</title>
      </Head>
      <main className="flex min-h-screen flex-col items-center bg-[url('/phone_bg.jpg')] bg-cover bg-center px-4 py-8">
        <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border border-[#e7dccb] bg-[#f7f1e6] text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.12)]">
          <div className="px-5 pt-5 pb-2 text-center">
            <h1 className="text-lg font-semibold text-[#3f3429]">全部留言</h1>
          </div>
          <div className="px-5 pb-5">
            {isPending ? <p className="text-[#6b5a48]">加载中…</p> : null}
            {isError ? (
              <p className="text-red-700">
                {error instanceof Error ? error.message : "加载失败"}
              </p>
            ) : null}
            {!isPending && !isError && list.length === 0 ? (
              <p className="text-[#6b5a48]">暂无留言。</p>
            ) : null}
            {!isPending && !isError && list.length > 0 ? (
              <ul className="flex max-h-[min(70vh,40rem)] flex-col gap-4 overflow-y-auto">
                {list.map((p) => (
                  <li
                    key={p.id}
                    className="border-b border-[#eadfce] pb-4 last:border-b-0"
                  >
                    <div className="font-semibold text-[#3f3429]">
                      #{p.id} · {p.name}
                    </div>
                    <p className="mt-1 text-xl leading-snug wrap-break-word whitespace-pre-wrap text-[#4a3f32]">
                      {p.message}
                    </p>
                    <div className="mt-1 text-xs text-[#8a735c]">
                      {new Date(p.createdAt).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}
