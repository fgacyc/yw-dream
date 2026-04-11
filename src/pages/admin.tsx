import Head from "next/head";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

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

async function fetchPosts(): Promise<Post[]> {
  const res = await fetch("/api/post");
  if (!res.ok) throw new Error("Failed to load posts");
  return res.json() as Promise<Post[]>;
}

async function fetchSpotlight(): Promise<SpotlightResponse> {
  const res = await fetch("/api/spotlight");
  if (!res.ok) throw new Error("Failed to load spotlight");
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
    throw new Error(err.message ?? "Save failed");
  }
  return res.json() as Promise<SpotlightResponse>;
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const { data: posts, isPending: postsLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: fetchPosts,
    refetchInterval: 5000,
    staleTime: 4000,
  });
  const { data: spotlight, isPending: spotlightLoading } = useQuery({
    queryKey: ["spotlight"],
    queryFn: fetchSpotlight,
    refetchInterval: 5000,
    staleTime: 4000,
  });

  const [selectedPostId, setSelectedPostId] = useState<string>("");
  const [overlayActive, setOverlayActive] = useState(false);

  useEffect(() => {
    if (!spotlight) return;
    setOverlayActive(spotlight.overlayActive);
    setSelectedPostId(
      spotlight.selectedPost ? String(spotlight.selectedPost.id) : "",
    );
  }, [spotlight]);

  const saveMutation = useMutation({
    mutationFn: putSpotlight,
    onSuccess: () => {
      queryClient
        .invalidateQueries({ queryKey: ["spotlight"] })
        .catch(() => undefined);
    },
  });

  const list = posts ?? [];
  const busy = postsLoading || spotlightLoading;

  const selectedPost = useMemo(() => {
    const arr = posts ?? [];
    return arr.find((p) => String(p.id) === selectedPostId);
  }, [posts, selectedPostId]);

  return (
    <>
      <Head>
        <title>LED 管理 | 梦想这回事</title>
      </Head>
      <main className="flex min-h-screen flex-col items-center bg-[url('/phone_bg.jpg')] bg-cover bg-center px-4 py-8 font-['Tahoma','MS_Sans_Serif','Segoe_UI',sans-serif]">
        <div
          className="flex w-full max-w-2xl flex-col bg-[#c0c0c0] shadow-[2px_2px_0_#000]"
          style={{
            borderWidth: 2,
            borderStyle: "solid",
            borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
          }}
        >
          <div className="flex h-[22px] shrink-0 items-center justify-between gap-1 bg-[#000080] px-1 py-0.5">
            <span className="min-w-0 truncate pl-0.5 text-[11px] font-bold leading-none text-white">
              LED 管理 — 聚焦留言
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

          <div className="p-1">
            <div
              className="bg-white p-3 text-[11px] text-black"
              style={{
                borderWidth: 2,
                borderStyle: "solid",
                borderColor: "#404040 #dfdfdf #dfdfdf #404040",
              }}
            >
              <p className="leading-snug">
                选择一条留言并在 L5 大屏上以聚焦弹层显示；其余区域会模糊变暗。
              </p>

              <form
                className="mt-4 flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (overlayActive && selectedPostId === "") return;
                  saveMutation.mutate({
                    selectedPostId:
                      selectedPostId === "" ? null : Number(selectedPostId),
                    overlayActive: selectedPostId === "" ? false : overlayActive,
                  });
                }}
              >
                <fieldset className="min-w-0 border-0 p-0">
                  <legend className="mb-1 font-bold">选择留言</legend>
                  <div
                    className="max-h-[min(50vh,22rem)] overflow-y-auto bg-white"
                    style={{
                      borderWidth: 2,
                      borderStyle: "solid",
                      borderColor: "#404040 #dfdfdf #dfdfdf #404040",
                    }}
                    role="listbox"
                    aria-label="留言列表"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedPostId === ""}
                      disabled={busy}
                      className={`w-full border-b border-[#808080] px-2 py-1.5 text-left text-[11px] font-bold leading-tight disabled:opacity-50 ${
                        selectedPostId === ""
                          ? "bg-[#000080] text-white"
                          : "bg-white text-black hover:bg-[#e0e0e0]"
                      }`}
                      onClick={() => {
                        setSelectedPostId("");
                        setOverlayActive(false);
                      }}
                    >
                      （不聚焦）
                    </button>
                    {busy ? (
                      <div className="px-2 py-2 text-[11px] text-black">
                        加载中…
                      </div>
                    ) : null}
                    {!busy && list.length === 0 ? (
                      <div className="px-2 py-2 text-[11px] text-black">
                        暂无留言
                      </div>
                    ) : null}
                    {!busy &&
                      list.length > 0 &&
                      list.map((p) => {
                        const selected = selectedPostId === String(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className={`w-full border-b border-[#808080] px-2 py-1.5 text-left last:border-b-0 ${
                              selected
                                ? "bg-[#000080] text-white"
                                : "bg-white text-black hover:bg-[#e0e0e0]"
                            }`}
                            onClick={() => setSelectedPostId(String(p.id))}
                          >
                            <div className="text-[11px] font-bold leading-tight">
                              #{p.id} · {p.name}
                            </div>
                            <div
                              className={`mt-0.5 text-[11px] leading-snug wrap-break-word whitespace-pre-wrap ${
                                selected ? "text-white/95" : "text-black"
                              }`}
                            >
                              {p.message}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </fieldset>

                {selectedPost ? (
                  <div
                    className="bg-[#ffffcc] p-2 text-[11px] leading-snug text-black"
                    style={{
                      borderWidth: 2,
                      borderStyle: "solid",
                      borderColor: "#404040 #dfdfdf #dfdfdf #404040",
                    }}
                  >
                    <span className="font-bold">当前预览：</span>
                    <span className="wrap-break-word whitespace-pre-wrap">
                      {selectedPost.message}
                    </span>
                  </div>
                ) : null}

                <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-snug">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-[13px] shrink-0 border border-black"
                    checked={overlayActive}
                    disabled={busy || selectedPostId === ""}
                    onChange={(e) => setOverlayActive(e.target.checked)}
                  />
                  <span>在 L5 显示聚焦弹层（需先选择一条留言）</span>
                </label>

                <div className="flex justify-end pt-0.5">
                  <button
                    type="submit"
                    disabled={busy || saveMutation.isPending}
                    className="bg-[#c0c0c0] px-3 py-0.5 font-bold text-black enabled:active:border-[#404040] enabled:active:border-b-[#dfdfdf] enabled:active:border-l-[#404040] enabled:active:border-r-[#dfdfdf] enabled:active:border-t-[#404040] disabled:opacity-60"
                    style={{
                      borderWidth: 2,
                      borderStyle: "solid",
                      borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                    }}
                  >
                    {saveMutation.isPending ? "保存中…" : "确定"}
                  </button>
                </div>

                {saveMutation.isError ? (
                  <p className="text-[11px] text-red-700">
                    {saveMutation.error instanceof Error
                      ? saveMutation.error.message
                      : "保存失败"}
                  </p>
                ) : null}
                {saveMutation.isSuccess ? (
                  <p className="text-[11px] text-green-800">已保存。</p>
                ) : null}
              </form>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
