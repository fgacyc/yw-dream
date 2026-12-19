import { db } from "@/server/db";
import type { NextApiRequest, NextApiResponse } from "next";

const SPOTLIGHT_ID = 1 as const;

const post = async (req: NextApiRequest, res: NextApiResponse) => {
  const body = req.body as { id?: number };
  if (typeof body.id !== "number") {
    return res.status(400).json({ message: "Invalid id" });
  }

  const existing = await db.post.findUnique({ where: { id: body.id } });
  if (!existing) {
    return res.status(404).json({ message: "Post not found" });
  }

  await db.post.update({
    where: { id: body.id },
    data: { hidden: true },
  });

  await db.ledSpotlight.updateMany({
    where: { id: SPOTLIGHT_ID, selectedPostId: body.id },
    data: { overlayActive: false, selectedPostId: null },
  });

  res.status(200).json({ success: true });
};

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
  switch (req.method) {
    case "POST":
      return post(req, res);
    default:
      return res.status(405).json({ message: "Method not allowed" });
  }
};

export default handler;
