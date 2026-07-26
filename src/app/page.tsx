import { prisma } from "@/lib/db";
import { logoutAction, checkNowAction } from "@/app/actions";
import { AddProductForm } from "@/components/add-product-form";
import { ProductCard } from "@/components/product-card";
import { CheckNowButton } from "@/components/check-now-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const products = await prisma.product.findMany({
    include: {
      checks: {
        where: { ok: true },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { price: true, createdAt: true },
      },
    },
  });

  products.sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

  const pendingProducts = products.filter((p) => p.purchasedAt == null);
  const purchasedProducts = products.filter((p) => p.purchasedAt != null);

  const toCardData = (product: (typeof products)[number]) => ({
    id: product.id,
    name: product.name,
    url: product.url,
    imageUrl: product.imageUrl,
    targetPrice: product.targetPrice,
    lastPrice: product.lastPrice,
    lastCheckAt: product.lastCheckAt ? product.lastCheckAt.toISOString() : null,
    purchasedAt: product.purchasedAt ? product.purchasedAt.toISOString() : null,
    history: product.checks.map((c) => ({
      price: c.price as number,
      date: c.createdAt.toISOString(),
    })),
  });

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 p-4 py-8 sm:p-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-xl shadow-sm shadow-indigo-200">
            🎯
          </div>
          <div>
            <h1 className="text-xl font-semibold text-neutral-900">Produtos do bingo ICNE 2026</h1>
            <p className="text-sm text-neutral-500">Lista e monitoramento de preços dos principais prêmios.</p>
          </div>
        </div>
        <form action={logoutAction}>
          <button type="submit" className="text-sm text-neutral-500 underline hover:text-neutral-800">
            Sair
          </button>
        </form>
      </header>

      <section className="rounded-2xl border border-neutral-200/70 bg-white p-6 shadow-sm shadow-neutral-200/50">
        <h2 className="mb-4 text-sm font-medium text-neutral-700">Adicionar produto</h2>
        <AddProductForm />
      </section>

      <section className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-neutral-700">
          <span className="mr-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-indigo-100 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
            {pendingProducts.length}
          </span>
          produto{pendingProducts.length === 1 ? "" : "s"} monitorado{pendingProducts.length === 1 ? "" : "s"}
          {purchasedProducts.length > 0 && (
            <span className="ml-2 text-neutral-400">
              · {purchasedProducts.length} já comprado{purchasedProducts.length === 1 ? "" : "s"}
            </span>
          )}
        </h2>
        <CheckNowButton action={checkNowAction} />
      </section>

      {products.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 bg-white/50 p-10 text-center text-sm text-neutral-500">
          Nenhum produto ainda. Cole o link de um produto acima para começar a monitorar. 🎟️
        </p>
      ) : (
        <>
          {pendingProducts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-neutral-300 bg-white/50 p-10 text-center text-sm text-neutral-500">
              Todos os produtos já foram comprados! 🎉
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pendingProducts.map((product) => (
                <ProductCard key={product.id} product={toCardData(product)} />
              ))}
            </div>
          )}

          {purchasedProducts.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="text-sm font-medium text-neutral-500">Comprados</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {purchasedProducts.map((product) => (
                  <ProductCard key={product.id} product={toCardData(product)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
