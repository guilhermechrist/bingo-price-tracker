import * as cheerio from "cheerio";

export type ScrapeResult =
  | { ok: true; price: number; name: string | null; imageUrl: string | null }
  | { ok: false; error: string };

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export async function scrapeProduct(url: string): Promise<ScrapeResult> {
  let html: string;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      return { ok: false, error: `Site respondeu com status ${res.status}` };
    }
    html = await res.text();
  } catch (err) {
    return { ok: false, error: `Falha ao acessar o link: ${(err as Error).message}` };
  }

  const $ = cheerio.load(html);

  const fromJsonLd = extractFromJsonLd($);
  const fromMeta = extractFromMeta($);

  const price = fromJsonLd.price ?? fromMeta.price;
  const name = fromJsonLd.name ?? fromMeta.name ?? $("title").first().text().trim() ?? null;
  const imageUrl = fromJsonLd.imageUrl ?? fromMeta.imageUrl ?? null;

  if (price == null || Number.isNaN(price) || price <= 0) {
    return {
      ok: false,
      error: "Não consegui encontrar o preço nessa página (site pode bloquear leitura automática).",
    };
  }

  return { ok: true, price, name, imageUrl };
}

function extractFromJsonLd($: cheerio.CheerioAPI): {
  price: number | null;
  name: string | null;
  imageUrl: string | null;
} {
  let price: number | null = null;
  let name: string | null = null;
  let imageUrl: string | null = null;

  $('script[type="application/ld+json"]').each((_, el) => {
    if (price != null) return;
    const raw = $(el).contents().text();
    if (!raw) return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }

    const candidates = Array.isArray(parsed) ? parsed : [parsed];
    for (const candidate of candidates) {
      const product = findProductNode(candidate);
      if (!product) continue;

      const offer = Array.isArray(product.offers) ? product.offers[0] : product.offers;
      const rawPrice = offer?.price ?? offer?.lowPrice;
      const parsedPrice = rawPrice != null ? Number(String(rawPrice).replace(",", ".")) : null;

      if (parsedPrice != null && !Number.isNaN(parsedPrice)) {
        price = parsedPrice;
        name = typeof product.name === "string" ? product.name : name;
        imageUrl = typeof product.image === "string" ? product.image : Array.isArray(product.image) ? product.image[0] : imageUrl;
        break;
      }
    }
  });

  return { price, name, imageUrl };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function findProductNode(node: any): any | null {
  if (!node || typeof node !== "object") return null;
  const type = node["@type"];
  const isProduct = type === "Product" || (Array.isArray(type) && type.includes("Product"));
  if (isProduct) return node;
  if (Array.isArray(node["@graph"])) {
    for (const child of node["@graph"]) {
      const found = findProductNode(child);
      if (found) return found;
    }
  }
  return null;
}

function extractFromMeta($: cheerio.CheerioAPI): {
  price: number | null;
  name: string | null;
  imageUrl: string | null;
} {
  const priceMeta =
    $('meta[property="product:price:amount"]').attr("content") ??
    $('meta[property="og:price:amount"]').attr("content") ??
    $('[itemprop="price"]').attr("content") ??
    $('[itemprop="price"]').first().text();

  const price = priceMeta ? parsePriceString(priceMeta) : null;

  const name = $('meta[property="og:title"]').attr("content") ?? null;
  const imageUrl = $('meta[property="og:image"]').attr("content") ?? null;

  return { price, name, imageUrl };
}

// Preços em meta tags/microdata seguem o padrão schema.org: numero simples com "." decimal
// (ex: "1899.90"). Só tratamos separador brasileiro (",") se ele aparecer explicitamente.
function parsePriceString(raw: string): number | null {
  const trimmed = raw.trim();
  const normalized = trimmed.includes(",")
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed;
  const value = Number(normalized);
  return Number.isNaN(value) ? null : value;
}
