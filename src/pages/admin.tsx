import Head from "next/head";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

type Post = {
  id: number;
  name: string;
  message: string;
  createdAt: string;
  updatedAt: string;
};

type SpotlightResponse = {
  overlayActive: boolean;
  selectedPost: Post | null;
};

const POST_LIMIT = 500;

async function fetchPosts(): Promise<Post[]> {
  const res = await fetch(`/api/post?limit=${POST_LIMIT}`);
  if (!res.ok) throw new Error("留言加载失败");
  return res.json() as Promise<Post[]>;
}

async function fetchSpotlight(): Promise<SpotlightResponse> {
  const res = await fetch("/api/spotlight");
  if (!res.ok) throw new Error("聚焦状态加载失败");
  return res.json() as Promise<SpotlightResponse>;
}

async function putSpotlight(body: {
  selectedPostId: number | null;
  overlayActive: boolean;
}): Promise<SpotlightResponse> {
  const res = await fetch("/api/spotlight", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message ?? "聚焦失败");
  }
  return res.json() as Promise<SpotlightResponse>;
}

async function hidePost(id: number): Promise<void> {
  const res = await fetch("/api/hide-post", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message ?? "隐藏失败");
  }
}

async function prepareForNextSession(): Promise<void> {
  const res = await fetch("/api/prepare-for-next-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmation: true }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message ?? "清空失败");
  }
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const sessionDialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [pendingHideId, setPendingHideId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const postsQuery = useQuery({
    queryKey: ["posts", "admin", POST_LIMIT],
    queryFn: fetchPosts,
    refetchInterval: 5000,
    staleTime: 4000,
  });
  const spotlightQuery = useQuery({
    queryKey: ["spotlight"],
    queryFn: fetchSpotlight,
    refetchInterval: 5000,
    staleTime: 4000,
  });

  const refreshWall = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["posts"] }),
      queryClient.invalidateQueries({ queryKey: ["spotlight"] }),
    ]).then(() => undefined);

  const spotlightMutation = useMutation({
    mutationFn: putSpotlight,
    onSuccess: async (_data, variables) => {
      setNotice(variables.overlayActive ? "已聚焦到大屏" : "已取消聚焦");
      await refreshWall();
    },
  });

  const hideMutation = useMutation({
    mutationFn: hidePost,
    onSuccess: async () => {
      setPendingHideId(null);
      setNotice("已从大屏隐藏");
      await refreshWall();
    },
  });

  const sessionMutation = useMutation({
    mutationFn: prepareForNextSession,
    onSuccess: async () => {
      sessionDialogRef.current?.close();
      setPendingHideId(null);
      setQuery("");
      setNotice("大屏已清空，新的留言会继续出现");
      await refreshWall();
    },
  });

  const list = useMemo(() => postsQuery.data ?? [], [postsQuery.data]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (post) =>
        post.name.toLowerCase().includes(q) ||
        post.message.toLowerCase().includes(q) ||
        String(post.id).includes(q),
    );
  }, [list, query]);

  const spotlight = spotlightQuery.data;
  const focusedPost =
    spotlight?.overlayActive && spotlight.selectedPost
      ? spotlight.selectedPost
      : null;
  const busy =
    spotlightMutation.isPending ||
    hideMutation.isPending ||
    sessionMutation.isPending;
  const actionError =
    spotlightMutation.error ?? hideMutation.error ?? sessionMutation.error;

  const focusPost = (post: Post) => {
    setNotice(null);
    spotlightMutation.mutate({
      selectedPostId: post.id,
      overlayActive: true,
    });
  };

  const clearFocus = () => {
    setNotice(null);
    spotlightMutation.mutate({
      selectedPostId: null,
      overlayActive: false,
    });
  };

  return (
    <>
      <Head>
        <title>LED 管理 | 许愿池 | FGACYC</title>
      </Head>
      <main className="flex min-h-screen flex-col items-center bg-[url('/phone_bg.jpg')] bg-cover bg-center px-4 py-8">
        <div className="flex w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border border-[#e7dccb] bg-[#f7f1e6] text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.12)]">
          <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-5 pb-3">
            <div>
              <h1 className="text-lg font-semibold text-[#3f3429]">
                LED 墙控制
              </h1>
              <p className="mt-1 text-sm text-[#6b5a48]">
                聚焦会放大一条并模糊其余。隐藏只从墙上拿掉，不会删除留言。
              </p>
            </div>
          </div>

          <div className="mx-5 flex flex-wrap items-center gap-2 border-y border-[#eadfce] py-3 text-sm">
            <span className="rounded-full bg-[#fffdf9] px-3 py-1 ring-1 ring-[#e6d9c6]">
              墙上 {postsQuery.isPending ? "…" : list.length} 条
            </span>
            {focusedPost ? (
              <span className="rounded-full bg-[#8d6b4e] px-3 py-1 text-[#fbf6ef]">
                正在聚焦 #{focusedPost.id} · {focusedPost.name}
              </span>
            ) : (
              <span className="rounded-full bg-[#fffdf9] px-3 py-1 text-[#6b5a48] ring-1 ring-[#e6d9c6]">
                未聚焦
              </span>
            )}
          </div>

          {focusedPost ? (
            <div className="mx-5 mt-4 rounded-2xl bg-[#fffdf9] p-4 ring-1 ring-[#e6d9c6]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs tracking-wide text-[#8a735c]">
                    大屏正在放大
                  </p>
                  <p className="mt-1 text-lg leading-snug wrap-break-word whitespace-pre-wrap text-[#3f3429]">
                    我想{focusedPost.message}
                  </p>
                  <p className="mt-2 text-right text-sm font-semibold text-[#3f3429]">
                    {focusedPost.name}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  className="shrink-0 rounded-xl bg-[#fffdf9] px-4 py-2 text-sm font-medium text-[#4a3f32] ring-1 ring-[#e6d9c6] transition hover:bg-[#f3eadf] disabled:opacity-50"
                  onClick={clearFocus}
                >
                  取消聚焦
                </button>
              </div>
            </div>
          ) : null}

          <div className="px-5 pt-4">
            <label
              className="block text-sm text-[#6b5a48]"
              htmlFor="wish-search"
            >
              搜索墙上的留言
            </label>
            <input
              id="wish-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="姓名、内容或编号"
              className="mt-2 w-full rounded-xl bg-[#fffdf9] px-3 py-2 text-[#3f3429] ring-1 ring-[#e6d9c6] outline-none placeholder:text-[#b5a08a] focus:ring-2 focus:ring-[#c4a484]"
            />
          </div>

          <div className="px-5 py-4">
            {postsQuery.isPending ? (
              <p className="text-sm text-[#6b5a48]">加载中…</p>
            ) : null}
            {postsQuery.isError ? (
              <p className="text-sm text-red-700">
                {errorMessage(postsQuery.error, "留言加载失败")}
              </p>
            ) : null}
            {!postsQuery.isPending &&
            !postsQuery.isError &&
            list.length === 0 ? (
              <p className="text-sm text-[#6b5a48]">
                大屏上目前没有留言，只显示标志。新提交的愿望会自动出现。
              </p>
            ) : null}
            {!postsQuery.isPending &&
            !postsQuery.isError &&
            list.length > 0 &&
            filtered.length === 0 ? (
              <p className="text-sm text-[#6b5a48]">没有匹配的留言。</p>
            ) : null}
            {filtered.length > 0 ? (
              <ul className="flex max-h-[min(52vh,32rem)] flex-col gap-3 overflow-y-auto pr-1">
                {filtered.map((post) => {
                  const focused = focusedPost?.id === post.id;
                  const confirmingHide = pendingHideId === post.id;
                  return (
                    <li
                      key={post.id}
                      className={`rounded-2xl p-4 ring-1 ${
                        focused
                          ? "bg-[#fffdf9] ring-[#c4a484]"
                          : "bg-[#fffdf9]/70 ring-[#eadfce]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#3f3429]">
                            <span>
                              #{post.id} · {post.name}
                            </span>
                            {focused ? (
                              <span className="rounded-full bg-[#8d6b4e] px-2 py-0.5 text-xs font-medium text-[#fbf6ef]">
                                聚焦中
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 leading-snug wrap-break-word whitespace-pre-wrap">
                            我想{post.message}
                          </p>
                          <p className="mt-1 text-xs text-[#8a735c]">
                            {new Date(post.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          {focused ? (
                            <button
                              type="button"
                              disabled={busy}
                              className="rounded-xl bg-[#fffdf9] px-3 py-2 text-sm font-medium text-[#4a3f32] ring-1 ring-[#e6d9c6] transition hover:bg-[#f3eadf] disabled:opacity-50"
                              onClick={clearFocus}
                            >
                              取消聚焦
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              className="rounded-xl bg-[#8d6b4e] px-3 py-2 text-sm font-medium text-[#fbf6ef] transition hover:bg-[#7a5c42] disabled:opacity-50"
                              onClick={() => focusPost(post)}
                            >
                              聚焦
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            className="rounded-xl bg-[#fffdf9] px-3 py-2 text-sm font-medium text-[#8d3f3f] ring-1 ring-[#e7c8c0] transition hover:bg-[#f6e8e4] disabled:opacity-50"
                            onClick={() =>
                              setPendingHideId(confirmingHide ? null : post.id)
                            }
                          >
                            隐藏
                          </button>
                        </div>
                      </div>
                      {confirmingHide ? (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f6e8e4] px-3 py-2 text-sm text-[#8d3f3f]">
                          <span>从大屏隐藏这条？之后不会再显示。</span>
                          <span className="flex gap-2">
                            <button
                              type="button"
                              className="rounded-lg px-2 py-1 text-[#6b5a48]"
                              onClick={() => setPendingHideId(null)}
                            >
                              取消
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              className="rounded-lg bg-[#8d3f3f] px-3 py-1 font-medium text-[#fbf6ef] disabled:opacity-50"
                              onClick={() => hideMutation.mutate(post.id)}
                            >
                              确认隐藏
                            </button>
                          </span>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eadfce] px-5 py-4">
            <p className="min-h-5 text-sm">
              {actionError ? (
                <span className="text-red-700">
                  {errorMessage(actionError, "操作失败")}
                </span>
              ) : notice ? (
                <span className="text-[#6b5a48]">{notice}</span>
              ) : (
                <span className="text-[#8a735c]">列表每 5 秒更新一次。</span>
              )}
            </p>
            <button
              type="button"
              disabled={busy || list.length === 0}
              className="rounded-xl bg-[#8d3f3f] px-4 py-2 text-sm font-medium text-[#fbf6ef] transition hover:bg-[#743434] disabled:opacity-50"
              onClick={() => sessionDialogRef.current?.showModal()}
            >
              开始下一场
            </button>
          </div>
        </div>

        <dialog
          ref={sessionDialogRef}
          className="fixed top-1/2 left-1/2 w-[min(100%,26rem)] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-0 backdrop:bg-[#3f3429]/40"
          aria-labelledby="next-session-title"
          aria-describedby="next-session-desc"
        >
          <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-[#e7dccb] bg-[#f7f1e6] text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.18)]">
            <div className="border-b border-[#eadfce] px-5 py-3">
              <h2
                id="next-session-title"
                className="text-sm font-semibold text-[#3f3429]"
              >
                开始下一场
              </h2>
            </div>
            <div className="flex flex-col gap-4 p-5">
              <p id="next-session-desc" className="leading-relaxed">
                这会把当前所有留言从大屏上拿掉，并取消聚焦。留言仍保存在数据库里，之后新写下的愿望会继续出现。
              </p>
              {sessionMutation.isError ? (
                <p className="text-sm text-red-700">
                  {errorMessage(sessionMutation.error, "清空失败")}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="rounded-xl bg-[#fffdf9] px-4 py-2 text-sm font-medium text-[#4a3f32] ring-1 ring-[#e6d9c6]"
                  onClick={() => sessionDialogRef.current?.close()}
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={sessionMutation.isPending}
                  className="rounded-xl bg-[#8d3f3f] px-4 py-2 text-sm font-medium text-[#fbf6ef] disabled:opacity-50"
                  onClick={() => sessionMutation.mutate()}
                >
                  {sessionMutation.isPending ? "清空中…" : "确认清空大屏"}
                </button>
              </div>
            </div>
          </div>
        </dialog>
      </main>
    </>
  );
}
