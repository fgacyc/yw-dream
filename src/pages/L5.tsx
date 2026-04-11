import Head from "next/head";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef } from "react";
import Image from "next/image";
import title from "@/graphics/title.png";
import qr from "@/graphics/qr.png";

type Post = {
  id: number;
  name: string;
  message: string;
  createdAt: string;
  updatedAt: string;
};

/** Full LED canvas */
const W = 4000;
const H = 1000;
/** Side columns reserved for fixed text (not overlapped by result windows) */
const SIDE_PANEL_W = 500;
/** Center strip where LED bg + posts live */
const CENTER_W = W - 2 * SIDE_PANEL_W;

/** Placement padding for new windows only (approx. max footprint with large message text) */
const BUBBLE_W = 560;
const BUBBLE_H = 320;

/** Bumped when layout bounds change so stored coords stay valid */
const POSITIONS_STORAGE_KEY = "l5-post-positions-v2-3000";

/**
 * Stress-test LED rendering without the API. Set to `0` to load live `/api/post` data.
 */
const L5_MOCK_POST_COUNT = 0;

function generateMockPosts(n: number): Post[] {
  const now = new Date().toISOString();
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `测试用户 ${i + 1}`,
    message: `这是第 ${i + 1} 条测试留言，用于压力测试 LED 墙渲染。`,
    createdAt: now,
    updatedAt: now,
  }));
}

function loadPositionsFromStorage(): Map<
  number,
  { left: number; top: number }
> {
  const map = new Map<number, { left: number; top: number }>();
  if (globalThis.window === undefined) return map;
  try {
    const raw = sessionStorage.getItem(POSITIONS_STORAGE_KEY);
    if (!raw) return map;
    const o = JSON.parse(raw) as Record<string, { left: number; top: number }>;
    for (const [k, v] of Object.entries(o)) {
      if (
        v &&
        typeof v.left === "number" &&
        typeof v.top === "number" &&
        Number.isFinite(v.left) &&
        Number.isFinite(v.top)
      ) {
        map.set(Number(k), { left: v.left, top: v.top });
      }
    }
  } catch {
    /* ignore */
  }
  return map;
}

function persistPositions(map: Map<number, { left: number; top: number }>) {
  if (globalThis.window === undefined) return;
  try {
    const o: Record<string, { left: number; top: number }> = {};
    map.forEach((v, k) => {
      o[String(k)] = v;
    });
    sessionStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(o));
  } catch {
    /* ignore */
  }
}

async function fetchPosts(): Promise<Post[]> {
  const res = await fetch("/api/post");
  if (!res.ok) throw new Error("Failed to load posts");
  return res.json() as Promise<Post[]>;
}

type SpotlightResponse = {
  overlayActive: boolean;
  selectedPost: Post | null;
};

async function fetchSpotlight(): Promise<SpotlightResponse> {
  const res = await fetch("/api/spotlight");
  if (!res.ok) throw new Error("Failed to load spotlight");
  return res.json() as Promise<SpotlightResponse>;
}

const Ledscreen = () => {
  const positionsRef = useRef<Map<number, { left: number; top: number }>>(
    new Map(),
  );
  const hydratedRef = useRef(false);

  const useMock = L5_MOCK_POST_COUNT > 0;
  const mockPosts = useMemo(
    () => generateMockPosts(L5_MOCK_POST_COUNT),
    [],
  );

  const { data: posts, isPending, isError, error } = useQuery({
    queryKey: ["posts"],
    queryFn: fetchPosts,
    refetchInterval: useMock ? false : 5000,
    enabled: !useMock,
  });

  const { data: spotlight } = useQuery({
    queryKey: ["spotlight"],
    queryFn: fetchSpotlight,
    refetchInterval: useMock ? false : 5000,
    enabled: !useMock,
  });

  const list = useMock ? mockPosts : (posts ?? []);

  const spotlightPost =
    !useMock &&
    spotlight?.overlayActive &&
    spotlight.selectedPost
      ? spotlight.selectedPost
      : null;

  /** Once on client: restore saved positions so remounts / polls never reshuffle existing ids */
  if (globalThis.window !== undefined && !hydratedRef.current) {
    hydratedRef.current = true;
    const stored = loadPositionsFromStorage();
    stored.forEach((pos, id) => {
      positionsRef.current.set(id, pos);
    });
  }

  let appended = false;
  for (const p of list) {
    if (!positionsRef.current.has(p.id)) {
      positionsRef.current.set(p.id, {
        left: Math.random() * Math.max(1, CENTER_W - BUBBLE_W),
        top: Math.random() * Math.max(1, H - (BUBBLE_H/2)),
      });
      appended = true;
    }
  }
  if (appended) {
    persistPositions(positionsRef.current);
  }

  return (
    <>
      <Head>
        <title>LED 墙 | 梦想这回事</title>
      </Head>
      <div className="min-h-screen overflow-auto bg-[#012e7a]">
        <div
          className="relative shrink-0 overflow-hidden"
          style={{ width: W, height: H }}
        >
          {/* Center 2000×1000: LED + title + windows only here */}
          <div
            className="absolute top-0 overflow-hidden bg-[url('/led.jpg')] bg-cover bg-center z-10 font-['Tahoma','MS_Sans_Serif','Segoe_UI',sans-serif]"
            style={{
              left: SIDE_PANEL_W,
              width: CENTER_W,
              height: H,
            }}
          >
            <Image
              src={title}
              alt="梦想这回事"
              width={1000}
              height={1000}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            />
          {useMock ? (
            <div className="absolute left-4 top-4 z-40 max-w-md rounded bg-amber-500/90 px-2 py-1 text-xs font-semibold text-black">
              测试模式：{L5_MOCK_POST_COUNT} 条假数据。将 <code>L5_MOCK_POST_COUNT</code>{" "}
              设为 <code>0</code> 可改回真实 API。
            </div>
          ) : null}
          {!useMock && isPending ? (
            <div
              className="absolute left-4 top-4 z-10 flex w-[220px] flex-col bg-[#c0c0c0] shadow-[2px_2px_0_#000]"
              style={{
                borderWidth: 2,
                borderStyle: "solid",
                borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
              }}
            >
              <div className="flex h-[22px] shrink-0 items-center bg-[#000080] px-1 py-0.5">
                <span className="pl-0.5 text-[11px] font-bold leading-none text-white">
                  提示
                </span>
              </div>
              <div className="p-1">
                <div
                  className="bg-white p-2 text-[11px] text-black"
                  style={{
                    borderWidth: 2,
                    borderStyle: "solid",
                    borderColor: "#404040 #dfdfdf #dfdfdf #404040",
                  }}
                >
                  加载中…
                </div>
              </div>
            </div>
          ) : null}
          {!useMock && isError ? (
            <div
              className="absolute left-4 top-4 z-10 flex max-w-md flex-col bg-[#c0c0c0] shadow-[2px_2px_0_#000]"
              style={{
                borderWidth: 2,
                borderStyle: "solid",
                borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
              }}
            >
              <div className="flex h-[22px] shrink-0 items-center bg-[#000080] px-1 py-0.5">
                <span className="pl-0.5 text-[11px] font-bold leading-none text-white">
                  错误
                </span>
              </div>
              <div className="p-1">
                <div
                  className="bg-white p-2 text-[11px] text-black"
                  style={{
                    borderWidth: 2,
                    borderStyle: "solid",
                    borderColor: "#404040 #dfdfdf #dfdfdf #404040",
                  }}
                >
                  {error instanceof Error ? error.message : "加载失败"}
                </div>
              </div>
            </div>
          ) : null}
          {(useMock || (!isPending && !isError))
            ? list.map((post) => {
                const pos = positionsRef.current.get(post.id);
                if (!pos) return null;
                return (
                  <article
                    key={post.id}
                    className="absolute flex w-[min(560px,calc(100%-8px))] max-w-[560px] flex-col bg-[#c0c0c0] shadow-[2px_2px_0_#000]"
                    style={{
                      left: pos.left,
                      top: pos.top,
                      borderWidth: 2,
                      borderStyle: "solid",
                      borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                    }}
                  >
                    <div className="flex min-h-[28px] shrink-0 items-center justify-between gap-1 bg-[#000080] px-1 py-0.5">
                      <span className="min-w-0 flex-1 truncate pl-0.5 text-4xl py-2 font-bold leading-none text-white">
                        {post.name}
                      </span>
                      <div className="flex shrink-0 gap-[2px]">
                        <span
                          className="flex h-[35px] w-[40px] items-center justify-center bg-[#c0c0c0] text-[20px] leading-none text-black"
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
                          className="flex h-[35px] w-[40px] items-center justify-center bg-[#c0c0c0] text-[20px] leading-none text-black"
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
                          className="flex h-[35px] w-[40px] items-center justify-center bg-[#c0c0c0] text-[20px] font-bold leading-none text-black"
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
                        className="min-h-12 bg-white p-2 text-black"
                        style={{
                          borderWidth: 2,
                          borderStyle: "solid",
                          borderColor: "#404040 #dfdfdf #dfdfdf #404040",
                        }}
                      >
                        <p className="text-3xl leading-tight wrap-break-word whitespace-pre-wrap p-2">
                        我想...{post.message}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })
            : null}
          </div>

          {/* Side panels above center (z-30); QR on the left */}
          <div
            className="absolute left-0 top-0 z-30 flex h-full flex-col items-center justify-center overflow-hidden bg-[#012e7a]"
            style={{ width: SIDE_PANEL_W }}
          >
            <Image
              src={qr}
              alt="扫码参与"
              width={250}
              height={250}
              className="h-[250px] w-[250px] shrink-0"
              priority
            />
          </div>
          <div
            className="absolute right-0 top-0 z-30 h-full flex flex-col items-center justify-center overflow-hidden bg-[#012e7a]"
            style={{ width: SIDE_PANEL_W }}
          >
            <Image
              src={qr}
              alt="扫码参与"
              width={250}
              height={250}
              className="h-[250px] w-[250px] shrink-0"
              priority
            />
          </div>

          {spotlightPost ? (
            <div
              className="absolute inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-md"
              role="dialog"
              aria-modal="true"
              aria-labelledby="l5-spotlight-title"
            >
              <div
                className="flex max-h-[92%] w-full max-w-4xl flex-col overflow-hidden bg-[#c0c0c0] shadow-[4px_4px_0_#000] font-['Tahoma','MS_Sans_Serif','Segoe_UI',sans-serif]"
                style={{
                  borderWidth: 2,
                  borderStyle: "solid",
                  borderColor: "#dfdfdf #404040 #404040 #dfdfdf",
                }}
              >
                <div className="flex min-h-[36px] shrink-0 items-center bg-[#000080] px-2 py-1">
                  <span
                    id="l5-spotlight-title"
                    className="truncate text-2xl font-bold text-white md:text-3xl"
                  >
                    {spotlightPost.name}
                  </span>
                </div>
                <div className="min-h-0 flex-1 overflow-auto p-2">
                  <div
                    className="bg-white p-4 text-black"
                    style={{
                      borderWidth: 2,
                      borderStyle: "solid",
                      borderColor: "#404040 #dfdfdf #dfdfdf #404040",
                    }}
                  >
                    <p className="text-3xl leading-tight wrap-break-word whitespace-pre-wrap md:text-4xl">
                      我想...{spotlightPost.message}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
};

export default Ledscreen;
