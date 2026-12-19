import Head from "next/head";
import { useQuery } from "@tanstack/react-query";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Image from "next/image";
import Logo from "@/graphics/Logo";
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
const SIDE_PANEL_W = 0;
/** Center strip where LED bg + posts live */
const CENTER_W = W - 2 * SIDE_PANEL_W;

/** Width and height reserved so a card stays inside the safe padding */
const BUBBLE_W = 560;
const BUBBLE_H = 180;

/** Cards stay this far inside every edge of the canvas */
const SAFE_PAD = 50;

/** This many cards each take a free cell. Later cards may overlap. */
const NON_OVERLAP_LIMIT = 30;

/** Bumped when layout bounds change so stored coords stay valid */
const POSITIONS_STORAGE_KEY = "l5-post-positions-v5-no-overlap";

type Point = { left: number; top: number };

/** Cells spread across the safe area. 6×5 fits this canvas exactly. */
function layoutSlots(): { slots: Point[]; jitterX: number } {
  const innerW = CENTER_W - SAFE_PAD * 2;
  const innerH = H - SAFE_PAD * 2;
  const cols = Math.max(1, Math.floor(innerW / BUBBLE_W));
  const rows = Math.max(1, Math.floor(innerH / BUBBLE_H));
  const gapX = cols > 1 ? (innerW - cols * BUBBLE_W) / (cols - 1) : 0;
  const gapY = rows > 1 ? (innerH - rows * BUBBLE_H) / (rows - 1) : 0;
  const slots: Point[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      slots.push({
        left: SAFE_PAD + col * (BUBBLE_W + gapX),
        top: SAFE_PAD + row * (BUBBLE_H + gapY),
      });
    }
  }
  return { slots, jitterX: Math.max(0, gapX / 2 - 8) };
}

function rectsOverlap(a: Point, b: Point) {
  return (
    a.left < b.left + BUBBLE_W &&
    a.left + BUBBLE_W > b.left &&
    a.top < b.top + BUBBLE_H &&
    a.top + BUBBLE_H > b.top
  );
}

function randomPosition(): Point {
  return {
    left:
      SAFE_PAD +
      Math.random() * Math.max(1, CENTER_W - BUBBLE_W - SAFE_PAD * 2),
    top: SAFE_PAD + Math.random() * Math.max(1, H - BUBBLE_H - SAFE_PAD * 2),
  };
}

function placeCard(existing: Point[]): Point {
  if (existing.length >= NON_OVERLAP_LIMIT) return randomPosition();
  const { slots, jitterX } = layoutSlots();
  const free = slots.filter(
    (slot) => !existing.some((other) => rectsOverlap(slot, other)),
  );
  const slot = free[Math.floor(Math.random() * free.length)];
  if (!slot) return randomPosition();
  return {
    left: slot.left + (Math.random() * 2 - 1) * jitterX,
    top: slot.top,
  };
}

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

const STAR_COUNT = 6;

type ShootingStar = {
  top: number;
  left: number;
  duration: number;
  delay: number;
  travel: number;
};

function makeShootingStars(): ShootingStar[] {
  return Array.from({ length: STAR_COUNT }, () => {
    const duration = 0.7 + Math.random() * 50;
    return {
      top: Math.random() * H * -1,
      left: Math.random() * CENTER_W,
      duration,
      delay: (-Math.random() * duration) / 2,
      travel: -(1700 + Math.random() * 0.5),
    };
  });
}

const Ledscreen = () => {
  const positionsRef = useRef<Map<number, { left: number; top: number }>>(
    new Map(),
  );
  const hydratedRef = useRef(false);
  const [stars, setStars] = useState<ShootingStar[]>([]);

  useEffect(() => {
    setStars(makeShootingStars());
  }, []);

  const useMock = L5_MOCK_POST_COUNT > 0;
  const mockPosts = useMemo(() => generateMockPosts(L5_MOCK_POST_COUNT), []);

  const {
    data: posts,
    isPending,
    isError,
    error,
  } = useQuery({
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
    !useMock && spotlight?.overlayActive && spotlight.selectedPost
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

  const pending = list
    .filter((p) => !positionsRef.current.has(p.id))
    .sort((a, b) => a.id - b.id);
  let appended = false;
  for (const p of pending) {
    positionsRef.current.set(
      p.id,
      placeCard([...positionsRef.current.values()]),
    );
    appended = true;
  }
  if (appended) {
    persistPositions(positionsRef.current);
  }

  return (
    <>
      <Head>
        <title>LED 墙 | 许愿池 | FGACYC</title>
      </Head>
      <div className="min-h-screen overflow-auto bg-[#012e7a]">
        <div
          className="relative shrink-0 overflow-hidden"
          style={{ width: W, height: H }}
        >
          {/* Center 2000×1000: LED + title + windows only here */}
          <div
            className="absolute top-0 z-10 overflow-hidden bg-[url('/led.jpg')] bg-cover bg-center"
            style={{
              left: SIDE_PANEL_W,
              width: CENTER_W,
              height: H,
            }}
          >
            {stars.map((star, index) => (
              <span
                key={index}
                className="star"
                aria-hidden
                style={
                  {
                    top: star.top,
                    left: star.left,
                    animationDuration: `${star.duration}s`,
                    animationDelay: `${star.delay}s`,
                    "--star-travel": `${star.travel}px`,
                  } as CSSProperties
                }
              />
            ))}
            <Logo className="absolute top-1/2 left-1/2 w-[1500px] -translate-x-1/2 -translate-y-1/2" />
            {useMock ? (
              <div className="absolute top-4 left-4 z-40 max-w-md rounded-2xl border border-[#e7dccb] bg-[#f7f1e6] px-4 py-3 text-sm text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.18)]">
                测试模式：{L5_MOCK_POST_COUNT} 条假数据。将{" "}
                <code>L5_MOCK_POST_COUNT</code> 设为 <code>0</code> 可改回真实
                API。
              </div>
            ) : null}
            {!useMock && isPending ? (
              <div className="absolute top-4 left-4 z-10 rounded-2xl border border-[#e7dccb] bg-[#f7f1e6] px-5 py-4 text-[#6b5a48] shadow-[0_16px_40px_rgba(74,63,50,0.18)]">
                加载中…
              </div>
            ) : null}
            {!useMock && isError ? (
              <div className="absolute top-4 left-4 z-10 max-w-md rounded-2xl border border-[#e7dccb] bg-[#f7f1e6] px-5 py-4 text-red-700 shadow-[0_16px_40px_rgba(74,63,50,0.18)]">
                {error instanceof Error ? error.message : "加载失败"}
              </div>
            ) : null}
            {useMock || (!isPending && !isError)
              ? list.map((post) => {
                  const pos = positionsRef.current.get(post.id);
                  if (!pos) return null;
                  return (
                    <article
                      key={post.id}
                      className="absolute flex w-[min(560px,calc(100%-8px))] max-w-[560px] flex-col overflow-hidden rounded-[1.75rem] border border-[#e7dccb] bg-[#f7f1e6] text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.18)]"
                      style={{
                        left: pos.left,
                        top: pos.top,
                      }}
                    >
                      <div className="px-5 pt-5">
                        <p className="text-4xl leading-tight wrap-break-word whitespace-pre-wrap">
                          我想{post.message}
                        </p>
                      </div>
                      <p className="px-5 pt-3 pb-5 text-right text-2xl font-semibold text-[#3f3429]">
                        {post.name}
                      </p>
                    </article>
                  );
                })
              : null}
          </div>

          {/* Side panels above center (z-30); QR on the left */}
          <div
            className="absolute top-0 left-0 z-30 flex h-full flex-col items-center justify-center overflow-hidden bg-[#012e7a]"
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
            className="absolute top-0 right-0 z-30 flex h-full flex-col items-center justify-center overflow-hidden bg-[#012e7a]"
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
              <div className="flex max-h-[92%] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-[#e7dccb] bg-[#f7f1e6] text-[#4a3f32] shadow-[0_16px_40px_rgba(74,63,50,0.18)]">
                <div className="min-h-0 flex-1 overflow-auto px-8 pt-8">
                  <p className="text-3xl leading-tight wrap-break-word whitespace-pre-wrap md:text-5xl">
                    我想{spotlightPost.message}
                  </p>
                </div>
                <p
                  id="l5-spotlight-title"
                  className="px-8 pt-4 pb-8 text-right text-4xl font-semibold text-[#3f3429]"
                >
                  {spotlightPost.name}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
};

export default Ledscreen;
