import { db } from "@/server/db";
import type { NextApiRequest, NextApiResponse } from "next";

const SPOTLIGHT_ID = 1 as const;

const post = async (req: NextApiRequest, res: NextApiResponse) => {
  const body = req.body as { confirmation?: boolean };

  if (body.confirmation !== true) {
    return res.status(400).json({ message: "Confirmation is required" });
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
