import { db } from "@/server/db";
import type { NextApiRequest, NextApiResponse } from "next";

const MAX_LIST = 500;

const list = async (req: NextApiRequest, res: NextApiResponse) => {
  const raw = req.query.limit;
  let take = MAX_LIST;
  if (typeof raw === "string") {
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
  res.status(200).json(posts);
};

const post = async (req: NextApiRequest, res: NextApiResponse) => {
  const { message, name } = req.body as { message: string; name: string };
  const post = await db.post.create({
    data: { message, name },
  });
  res.status(200).json(post);
};

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
  switch (req.method) {
    case "GET":
      return list(req, res);
    case "POST":
      return post(req, res);
    default:
      return res.status(405).json({ message: "Method not allowed" });
  }
};

export default handler;
