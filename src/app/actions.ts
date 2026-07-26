"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { createSession, destroySession, requireSession, verifyCredentials } from "@/lib/auth";
import { scrapeProduct } from "@/lib/scraper";
import { checkAllProducts } from "@/lib/price-check";

export async function loginAction(formData: FormData) {
  const username = String(formData.get("username") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!verifyCredentials(username, password)) {
    return { error: "Usuário ou senha incorretos." };
  }

  await createSession(username);
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function addProductAction(formData: FormData) {
  await requireSession();

  const url = String(formData.get("url") ?? "").trim();
  const manualName = String(formData.get("name") ?? "").trim();
  const manualPriceRaw = String(formData.get("price") ?? "").trim();
  const targetPriceRaw = String(formData.get("targetPrice") ?? "").trim();

  if (!url) {
    return { error: "Cole o link do produto." };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { error: "Esse link não parece válido." };
  }

  const targetPrice = targetPriceRaw ? Number(targetPriceRaw.replace(",", ".")) : null;
  const manualPrice = manualPriceRaw ? Number(manualPriceRaw.replace(",", ".")) : null;
  const validManualPrice = manualPrice != null && !Number.isNaN(manualPrice) ? manualPrice : null;

  const result = await scrapeProduct(parsedUrl.toString());

  const finalPrice = validManualPrice ?? (result.ok ? result.price : null);

  const product = await prisma.product.create({
    data: {
      url: parsedUrl.toString(),
      name: manualName || (result.ok && result.name ? result.name : parsedUrl.hostname),
      imageUrl: result.ok ? result.imageUrl : null,
      targetPrice: targetPrice != null && !Number.isNaN(targetPrice) ? targetPrice : null,
      lastPrice: finalPrice,
      lastCheckAt: new Date(),
    },
  });

  await prisma.priceCheck.create({
    data:
      finalPrice != null
        ? { productId: product.id, ok: true, price: finalPrice }
        : { productId: product.id, ok: false, error: result.ok ? null : result.error },
  });

  revalidatePath("/");
  return { error: null };
}

export async function updateProductDetailsAction(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const name = String(formData.get("name") ?? "").trim();
  const priceRaw = String(formData.get("price") ?? "").trim();
  const price = priceRaw ? Number(priceRaw.replace(",", ".")) : null;
  const validPrice = price != null && !Number.isNaN(price) ? price : null;

  await prisma.product.update({
    where: { id },
    data: {
      ...(name ? { name } : {}),
      lastPrice: validPrice,
      lastCheckAt: new Date(),
    },
  });

  if (validPrice != null) {
    await prisma.priceCheck.create({
      data: { productId: id, ok: true, price: validPrice },
    });
  }

  revalidatePath("/");
}

export async function togglePurchasedAction(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const purchased = String(formData.get("purchased") ?? "") === "true";
  if (!id) return;

  await prisma.product.update({
    where: { id },
    data: { purchasedAt: purchased ? new Date() : null },
  });

  revalidatePath("/");
}

export async function deleteProductAction(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.product.delete({ where: { id } });
  revalidatePath("/");
}

export async function updateTargetPriceAction(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const targetPriceRaw = String(formData.get("targetPrice") ?? "").trim();
  if (!id) return;

  const targetPrice = targetPriceRaw ? Number(targetPriceRaw.replace(",", ".")) : null;

  await prisma.product.update({
    where: { id },
    data: { targetPrice: targetPrice != null && !Number.isNaN(targetPrice) ? targetPrice : null },
  });

  revalidatePath("/");
}

export async function checkNowAction() {
  await requireSession();
  await checkAllProducts();
  revalidatePath("/");
}
