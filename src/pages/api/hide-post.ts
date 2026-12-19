import { db } from "@/server/db";

export const runtime = "edge";

const SPOTLIGHT_ID = 1 as const;

const post = async (req: Request) => {
  const body = (await req.json()) as { id?: number };
  if (typeof body.id !== "number") {
    return Response.json({ message: "Invalid id" }, { status: 400 });
  }

  const existing = await db.post.findUnique({ where: { id: body.id } });
  if (!existing) {
    return Response.json({ message: "Post not found" }, { status: 404 });
  }

  await db.post.update({
    where: { id: body.id },
    data: { hidden: true },
  });

  await db.ledSpotlight.updateMany({
    where: { id: SPOTLIGHT_ID, selectedPostId: body.id },
    data: { overlayActive: false, selectedPostId: null },
  });

  return Response.json({ success: true });
};

export default async function handler(req: Request) {
  switch (req.method) {
    case "POST":
      return post(req);
    default:
      return Response.json({ message: "Method not allowed" }, { status: 405 });
  }
}
