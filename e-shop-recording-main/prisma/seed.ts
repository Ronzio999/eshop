// prisma/seed.ts
import prisma from "../libs/prisma";
import { products as productsData } from "../utils/products";

async function main() {
  console.log("Seeding products...");
  for (const p of productsData) {
    const slug = (p.name + "-" + p.id).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    await prisma.product.upsert({
      where: { slug },
      update: {
        name: p.name,
        description: p.description || "",
        price: p.price,
        brand: p.brand || "",
        category: p.category || "uncategorized",
        images: p.images?.map((i: any) => i.src || "") || [],
        inStock: !!p.inStock,
        stock: p.stock ?? 100,
      },
      create: {
        name: p.name,
        slug,
        description: p.description || "",
        price: p.price,
        brand: p.brand || "",
        category: p.category || "uncategorized",
        images: p.images?.map((i: any) => i.src || "") || [],
        inStock: !!p.inStock,
        stock: p.stock ?? 100,
      },
    });
  }
  console.log("Seeding finished.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
