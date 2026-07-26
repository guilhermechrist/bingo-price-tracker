import { prisma } from "@/lib/db";
import { scrapeProduct } from "@/lib/scraper";

export type CheckSummary = {
  productId: string;
  name: string;
  ok: boolean;
  price?: number;
  error?: string;
};

export async function checkAllProducts(): Promise<CheckSummary[]> {
  const products = await prisma.product.findMany({ where: { purchasedAt: null } });
  const summaries: CheckSummary[] = [];

  for (const product of products) {
    const result = await scrapeProduct(product.url);

    if (!result.ok) {
      await prisma.priceCheck.create({
        data: { productId: product.id, ok: false, error: result.error },
      });
      summaries.push({ productId: product.id, name: product.name, ok: false, error: result.error });
      continue;
    }

    await prisma.priceCheck.create({
      data: { productId: product.id, ok: true, price: result.price },
    });

    await prisma.product.update({
      where: { id: product.id },
      data: { lastPrice: result.price, lastCheckAt: new Date() },
    });

    summaries.push({ productId: product.id, name: product.name, ok: true, price: result.price });
  }

  return summaries;
}
