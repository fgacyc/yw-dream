import { type Db, withDb } from "@/server/db";

export const runtime = "edge";

const SPOTLIGHT_ID = 1 as const;

async function getSpotlightRow(db: Db) {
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

const get = async (db: Db) => {
  const row = await getSpotlightRow(db);
  return Response.json({
    overlayActive: row.overlayActive,
    selectedPost: row.selectedPost,
  });
};

const put = async (db: Db, req: Request) => {
  const body = (await req.json().catch(() => null)) as {
    selectedPostId?: unknown;
    overlayActive?: unknown;
  } | null;
  if (!body) {
    return Response.json({ message: "Invalid body" }, { status: 400 });
  }

  const { selectedPostId, overlayActive } = body;
  if (
    selectedPostId !== undefined &&
    selectedPostId !== null &&
    typeof selectedPostId !== "number"
  ) {
    return Response.json({ message: "Invalid selectedPostId" }, { status: 400 });
  }
  if (overlayActive !== undefined && typeof overlayActive !== "boolean") {
    return Response.json({ message: "Invalid overlayActive" }, { status: 400 });
  }

  if (selectedPostId != null) {
    const exists = await db.post.findUnique({
      where: { id: selectedPostId },
    });
    if (!exists) {
      return Response.json({ message: "Post not found" }, { status: 400 });
    }
  }

  if (overlayActive === true && selectedPostId == null) {
    return Response.json(
      { message: "Select a post before enabling the spotlight overlay" },
      { status: 400 },
    );
  }

  const updateData: {
    selectedPostId?: number | null;
    overlayActive?: boolean;
  } = {};
  if (selectedPostId !== undefined) {
    updateData.selectedPostId = selectedPostId;
  }
  if (overlayActive !== undefined) {
    updateData.overlayActive = overlayActive;
  }

  const existing = await db.ledSpotlight.findUnique({
    where: { id: SPOTLIGHT_ID },
  });

  const row = !existing
    ? await db.ledSpotlight.create({
        data: {
          id: SPOTLIGHT_ID,
          selectedPostId: selectedPostId ?? null,
          overlayActive: overlayActive ?? false,
        },
        include: { selectedPost: true },
      })
    : Object.keys(updateData).length === 0
      ? await getSpotlightRow(db)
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
      return withDb((db) => get(db));
    case "PUT":
      return withDb((db) => put(db, req));
    default:
      return Response.json({ message: "Method not allowed" }, { status: 405 });
  }
}
