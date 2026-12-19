import { type Db, withDb } from "@/server/db";

export const runtime = "edge";

const SPOTLIGHT_ID = 1 as const;

const post = async (db: Db, req: Request) => {
  const body = (await req.json().catch(() => null)) as {
    confirmation?: unknown;
  } | null;

  if (body?.confirmation !== true) {
    return Response.json(
      { message: "Confirmation is required" },
      { status: 400 },
    );
  }

  await db.$transaction([
    db.post.updateMany({
      where: { hidden: false },
      data: { hidden: true },
    }),
    db.ledSpotlight.updateMany({
      where: { id: SPOTLIGHT_ID },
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
