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
  const { data: posts, isPending, isError, error } = useQuery({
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
        <title>全部留言 | 梦想这回事</title>
      </Head>
      <main className="flex min-h-screen flex-col items-center bg-[url('/phone_bg.jpg')] bg-cover bg-center px-4 py-8 font-['Tahoma','MS_Sans_Serif','Segoe_UI',sans-serif]">
        <div
          className="flex w-full max-w-3xl flex-col bg-[#c0c0c0] shadow-[2px_2px_0_#000]"
          style={{
            borderWidth: 2,
            borderStyle: "solid",
            borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
          }}
        >
          <div className="flex h-[22px] shrink-0 items-center justify-between gap-1 bg-[#000080] px-1 py-0.5">
            <span className="min-w-0 truncate pl-0.5 text-[11px] font-bold leading-none text-white">
              全部留言
            </span>
            <div className="flex shrink-0 gap-[2px]">
              <span
                className="flex h-[14px] w-[16px] items-center justify-center bg-[#c0c0c0] text-[10px] leading-none text-black"
                style={{
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                }}
                aria-hidden
              >
                _
              </span>
              <span
                className="flex h-[14px] w-[16px] items-center justify-center bg-[#c0c0c0] text-[9px] leading-none text-black"
                style={{
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                }}
                aria-hidden
              >
                □
              </span>
              <span
                className="flex h-[14px] w-[16px] items-center justify-center bg-[#c0c0c0] text-[11px] font-bold leading-none text-black"
                style={{
                  borderWidth: 1,
                  borderStyle: "solid",
                  borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                }}
                aria-hidden
              >
                ×
              </span>
            </div>
          </div>

          <div className="p-1 grow h-full">
            <div
              className="bg-white p-3 h-full text-[11px] text-black"
              style={{
                borderWidth: 2,
                borderStyle: "solid",
                borderColor: "#404040 #dfdfdf #dfdfdf #404040",
              }}
            >
              {isPending ? <p className="text-black">加载中…</p> : null}
              {isError ? (
                <p className="text-red-700">
                  {error instanceof Error ? error.message : "加载失败"}
                </p>
              ) : null}
              {!isPending && !isError && list.length === 0 ? (
                <p className="text-black">暂无留言。</p>
              ) : null}
              {!isPending && !isError && list.length > 0 ? (
                <ul className="flex max-h-[min(70vh,40rem)] flex-col gap-2 overflow-y-auto">
                  {list.map((p) => (
                    <li
                      key={p.id}
                      className="border-b border-[#c0c0c0] pb-2 last:border-b-0"
                    >
                      <div className="font-bold text-black">
                        #{p.id} · {p.name}
                      </div>
                      <p className="mt-1 text-xl wrap-break-word whitespace-pre-wrap leading-snug text-black">
                        我想...{p.message}
                      </p>
                      <div className="mt-1 text-[10px] text-[#404040]">
                        {new Date(p.createdAt).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
