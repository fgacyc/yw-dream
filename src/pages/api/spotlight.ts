/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { db } from "@/server/db";
import type { NextApiRequest, NextApiResponse } from "next";

const SPOTLIGHT_ID = 1 as const;

async function getSpotlightRow() {
  const row = await db.ledSpotlight.findUnique({
    where: { id: SPOTLIGHT_ID },
    include: { selectedPost: true },
  });
  return (
    row ??
    (await db.ledSpotlight.create({
      data: {
        id: SPOTLIGHT_ID,
        overlayActive: false,
        selectedPostId: null,
      },
      include: { selectedPost: true },
    }))
  );
}

const get = async (_req: NextApiRequest, res: NextApiResponse) => {
  const row = await getSpotlightRow();
  res.status(200).json({
    overlayActive: row.overlayActive,
    selectedPost: row.selectedPost,
  });
};

const put = async (req: NextApiRequest, res: NextApiResponse) => {
  const body = req.body as {
    selectedPostId?: number | null;
    overlayActive?: boolean;
  };

  if (
    body.selectedPostId !== undefined &&
    body.selectedPostId !== null &&
    typeof body.selectedPostId !== "number"
  ) {
    return res.status(400).json({ message: "Invalid selectedPostId" });
  }

  if (body.selectedPostId != null) {
    const exists = await db.post.findUnique({
      where: { id: body.selectedPostId },
    });
    if (!exists) {
      return res.status(400).json({ message: "Post not found" });
    }
  }

  if (body.overlayActive === true && body.selectedPostId == null) {
    return res
      .status(400)
      .json({ message: "Select a post before enabling the spotlight overlay" });
  }

  const updateData: {
    selectedPostId?: number | null;
    overlayActive?: boolean;
  } = {};
  if (body.selectedPostId !== undefined) {
    updateData.selectedPostId = body.selectedPostId;
  }
  if (body.overlayActive !== undefined) {
    updateData.overlayActive = body.overlayActive;
  }

  const existing = await db.ledSpotlight.findUnique({
    where: { id: SPOTLIGHT_ID },
  });

  let row;
  if (existing) {
    row =
      Object.keys(updateData).length === 0
        ? await getSpotlightRow()
        : await db.ledSpotlight.update({
            where: { id: SPOTLIGHT_ID },
            data: updateData,
            include: { selectedPost: true },
          });
  } else {
    row = await db.ledSpotlight.create({
      data: {
        id: SPOTLIGHT_ID,
        selectedPostId: body.selectedPostId ?? null,
        overlayActive: body.overlayActive ?? false,
      },
      include: { selectedPost: true },
    });
  }

  res.status(200).json({
    overlayActive: row.overlayActive,
    selectedPost: row.selectedPost,
  });
};

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
  switch (req.method) {
    case "GET":
      return get(req, res);
    case "PUT":
      return put(req, res);
    default:
      return res.status(405).json({ message: "Method not allowed" });
  }
};

export default handler;
