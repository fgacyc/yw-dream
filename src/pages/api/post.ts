import { db } from "@/server/db";

export const runtime = "edge";

const MAX_LIST = 500;

const list = async (req: Request) => {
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

const post = async (req: Request) => {
  const { message, name } = (await req.json()) as {
    message: string;
    name: string;
  };
  const created = await db.post.create({
    data: { message, name },
  });
  return Response.json(created);
};

export default async function handler(req: Request) {
  switch (req.method) {
    case "GET":
      return list(req);
    case "POST":
      return post(req);
    default:
      return Response.json({ message: "Method not allowed" }, { status: 405 });
  }
}
