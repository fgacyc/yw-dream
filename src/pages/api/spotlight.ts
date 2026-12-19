import { db } from "@/server/db";

export const runtime = "edge";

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

const get = async () => {
  const row = await getSpotlightRow();
  return Response.json({
    overlayActive: row.overlayActive,
    selectedPost: row.selectedPost,
  });
};

const put = async (req: Request) => {
  const body = (await req.json()) as {
    selectedPostId?: number | null;
    overlayActive?: boolean;
  };

  if (
    body.selectedPostId !== undefined &&
    body.selectedPostId !== null &&
    typeof body.selectedPostId !== "number"
  ) {
    return Response.json({ message: "Invalid selectedPostId" }, { status: 400 });
  }

  if (body.selectedPostId != null) {
    const exists = await db.post.findUnique({
      where: { id: body.selectedPostId },
    });
    if (!exists) {
      return Response.json({ message: "Post not found" }, { status: 400 });
    }
  }

  if (body.overlayActive === true && body.selectedPostId == null) {
    return Response.json(
      { message: "Select a post before enabling the spotlight overlay" },
      { status: 400 },
    );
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

  const row = !existing
    ? await db.ledSpotlight.create({
        data: {
          id: SPOTLIGHT_ID,
          selectedPostId: body.selectedPostId ?? null,
          overlayActive: body.overlayActive ?? false,
        },
        include: { selectedPost: true },
      })
    : Object.keys(updateData).length === 0
      ? await getSpotlightRow()
      : await db.ledSpotlight.update({
          where: { id: SPOTLIGHT_ID },
          data: updateData,
          include: { selectedPost: true },
        });

  return Response.json({
    overlayActive: row.overlayActive,
    selectedPost: row.selectedPost,
  });
};

export default async function handler(req: Request) {
  switch (req.method) {
    case "GET":
      return get();
    case "PUT":
      return put(req);
    default:
      return Response.json({ message: "Method not allowed" }, { status: 405 });
  }
}
