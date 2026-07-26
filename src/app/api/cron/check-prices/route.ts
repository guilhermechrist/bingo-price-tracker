import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkAllProducts } from "@/lib/price-check";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get("secret");
  if (!secret || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const results = await checkAllProducts();
  return NextResponse.json({ checked: results.length, results });
}
