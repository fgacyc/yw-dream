import { type Db, withDb } from "@/server/db";

export const runtime = "edge";

const SPOTLIGHT_ID = 1 as const;

const post = async (db: Db, req: Request) => {
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
  const id = body?.id;
  if (typeof id !== "number") {
    return Response.json({ message: "Invalid id" }, { status: 400 });
  }

  const existing = await db.post.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ message: "Post not found" }, { status: 404 });
  }

  await db.$transaction([
    db.post.update({
      where: { id },
      data: { hidden: true },
    }),
    db.ledSpotlight.updateMany({
      where: { id: SPOTLIGHT_ID, selectedPostId: id },
      data: { overlayActive: false, selectedPostId: null },
    }),
  ]);

  return Response.json({ success: true });
};

export default async function handler(req: Request) {
  switch (req.method) {
    case "POST":
      return withDb((db) => post(db, req));
    default:
      return Response.json({ message: "Method not allowed" }, { status: 405 });
  }
}
