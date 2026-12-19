import { type Db, withDb } from "@/server/db";

export const runtime = "edge";

const MAX_LIST = 500;
const MAX_NAME = 100;
const MAX_MESSAGE = 2000;

const list = async (db: Db, req: Request) => {
  const raw = new URL(req.url).searchParams.get("limit");
  let take = MAX_LIST;
  if (raw) {
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n) && n > 0) {
      take = Math.min(MAX_LIST, n);
    }
  }
  const posts = await db.post.findMany({
    orderBy: { createdAt: "desc" },
    where: { hidden: false },
    take,
  });
  return Response.json(posts);
};

const post = async (db: Db, req: Request) => {
  const body = (await req.json().catch(() => null)) as {
    message?: unknown;
    name?: unknown;
  } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!name || !message) {
    return Response.json(
      { message: "Name and message are required" },
      { status: 400 },
    );
  }
  if (name.length > MAX_NAME || message.length > MAX_MESSAGE) {
    return Response.json({ message: "Too long" }, { status: 400 });
  }
  const created = await db.post.create({
    data: { message, name },
  });
  return Response.json(created);
};

export default async function handler(req: Request) {
  switch (req.method) {
    case "GET":
      return withDb((db) => list(db, req));
    case "POST":
      return withDb((db) => post(db, req));
    default:
      return Response.json({ message: "Method not allowed" }, { status: 405 });
  }
}
