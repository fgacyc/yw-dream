import { db } from "@/server/db";
import type { NextApiRequest, NextApiResponse } from "next";

const list = async (_req: NextApiRequest, res: NextApiResponse) => {
  const posts = await db.post.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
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
