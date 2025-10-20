// pages/api/recommendations.ts
import type { NextApiRequest, NextApiResponse } from "next";
import prisma from "@/libs/prisma";
import { getServerSession } from "next-auth/next";
import authOptions from "./auth/[...nextauth]";

type RecProduct = {
  id: string;
  name: string;
  price: number;
  images: string[];
  score: number;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const session = await getServerSession(req, res, authOptions as any);
    const userId = session?.user?.id as string | undefined;
    const { productId, limit = "8" } = req.query;
    const N = parseInt(limit as string, 10) || 8;

    if (userId) {
      const userOrders = await prisma.order.findMany({
        where: { userId },
        include: { items: true },
      });

      if (userOrders.length > 0) {
        const userProductCounts = new Map<string, number>();
        const userCategoryCounts = new Map<string, number>();
        const userProductIds = new Set<string>();

        for (const ord of userOrders) {
          for (const it of ord.items) {
            userProductIds.add(it.productId);
            userProductCounts.set(it.productId, (userProductCounts.get(it.productId) || 0) + it.quantity);
          }
        }

        const products = await prisma.product.findMany({
          where: { id: { in: Array.from(userProductIds) } },
        });
        for (const p of products) {
          userCategoryCounts.set(p.category, (userCategoryCounts.get(p.category) || 0) + 1);
        }

        const coPurchaseMap = new Map<string, number>();

        const relatedOrders = await prisma.order.findMany({
          where: {
            items: {
              some: {
                productId: { in: Array.from(userProductIds) },
              },
            },
            NOT: { userId },
          },
          include: { items: true },
          take: 10000,
        });

        for (const ord of relatedOrders) {
          for (const it of ord.items) {
            if (!userProductIds.has(it.productId)) {
              coPurchaseMap.set(it.productId, (coPurchaseMap.get(it.productId) || 0) + it.quantity);
            }
          }
        }

        const candidateIdsSet = new Set<string>();
        for (const pid of coPurchaseMap.keys()) candidateIdsSet.add(pid);

        const topCategories = Array.from(userCategoryCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map((x) => x[0]);

        const sameCategoryProducts = await prisma.product.findMany({
          where: { category: { in: topCategories } },
          take: 50,
        });
        for (const p of sameCategoryProducts) candidateIdsSet.add(p.id);

        const popular = await prisma.product.findMany({
          orderBy: { salesCount: "desc" },
          take: 50,
        });
        for (const p of popular) candidateIdsSet.add(p.id);

        for (const pid of userProductIds) candidateIdsSet.delete(pid);

        const candidateIds = Array.from(candidateIdsSet);
        if (candidateIds.length === 0) {
          const fallback = await prisma.product.findMany({ orderBy: { salesCount: "desc" }, take: N });
          return res.status(200).json(fallback.map((p) => ({ id: p.id, name: p.name, price: p.price, images: p.images, score: 0 })));
        }

        const candidateProducts = await prisma.product.findMany({
          where: { id: { in: candidateIds } },
        });

        const scored: RecProduct[] = candidateProducts.map((p) => {
          const categoryScore = userCategoryCounts.get(p.category) || 0;
          const coScore = coPurchaseMap.get(p.id) || 0;
          const pop = p.salesCount || 0;
          const score = categoryScore * 2 + coScore * 3 + pop * 0.5;
          return { id: p.id, name: p.name, price: p.price, images: p.images, score };
        });

        scored.sort((a, b) => b.score - a.score);
        const top = scored.slice(0, N);

        return res.status(200).json(top);
      }
    }

    if (productId) {
      const base = await prisma.product.findUnique({ where: { id: String(productId) } });
      if (base) {
        const same = await prisma.product.findMany({
          where: { category: base.category, NOT: { id: base.id } },
          orderBy: { salesCount: "desc" },
          take: N,
        });
        return res.status(200).json(same.map((p) => ({ id: p.id, name: p.name, price: p.price, images: p.images, score: p.salesCount })));
      }
    }

    const popular = await prisma.product.findMany({ orderBy: { salesCount: "desc" }, take: N });
    return res.status(200).json(popular.map((p) => ({ id: p.id, name: p.name, price: p.price, images: p.images, score: p.salesCount })));
  } catch (err) {
    console.error("recommendations error:", err);
    return res.status(500).json({ error: "internal" });
  }
}
