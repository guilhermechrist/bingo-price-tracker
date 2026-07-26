"use client";

import { useState, useTransition } from "react";
import {
  deleteProductAction,
  togglePurchasedAction,
  updateProductDetailsAction,
  updateTargetPriceAction,
} from "@/app/actions";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const purchasedDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export type ProductCardData = {
  id: string;
  name: string;
  url: string;
  imageUrl: string | null;
  targetPrice: number | null;
  lastPrice: number | null;
  lastCheckAt: string | null;
  purchasedAt: string | null;
  history: { price: number; date: string }[];
};

export function ProductCard({ product }: { product: ProductCardData }) {
  const [isPending, startTransition] = useTransition();
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(product.targetPrice?.toString() ?? "");
  const [editingDetails, setEditingDetails] = useState(false);
  const [nameInput, setNameInput] = useState(product.name);
  const [priceInput, setPriceInput] = useState(product.lastPrice?.toString() ?? "");
  const [showAllHistory, setShowAllHistory] = useState(false);

  const visibleHistory = showAllHistory ? product.history : product.history.slice(0, 4);

  const reachedTarget =
    product.targetPrice != null && product.lastPrice != null && product.lastPrice <= product.targetPrice;

  function handleDelete() {
    if (!window.confirm(`Remover "${product.name}" da lista?`)) return;
    const formData = new FormData();
    formData.set("id", product.id);
    startTransition(() => deleteProductAction(formData));
  }

  function handleSaveTarget() {
    const formData = new FormData();
    formData.set("id", product.id);
    formData.set("targetPrice", targetInput);
    startTransition(() => updateTargetPriceAction(formData));
    setEditingTarget(false);
  }

  function handleSaveDetails() {
    const formData = new FormData();
    formData.set("id", product.id);
    formData.set("name", nameInput);
    formData.set("price", priceInput);
    startTransition(() => updateProductDetailsAction(formData));
    setEditingDetails(false);
  }

  function handleCancelDetails() {
    setNameInput(product.name);
    setPriceInput(product.lastPrice?.toString() ?? "");
    setEditingDetails(false);
  }

  function handleTogglePurchased() {
    const formData = new FormData();
    formData.set("id", product.id);
    formData.set("purchased", product.purchasedAt ? "false" : "true");
    startTransition(() => togglePurchasedAction(formData));
  }

  const purchased = product.purchasedAt != null;

  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border p-4 shadow-sm transition ${
        purchased
          ? "border-green-200 bg-green-50/40 shadow-green-100"
          : "border-neutral-200/70 bg-white shadow-neutral-200/50 hover:shadow-md hover:shadow-neutral-200/70"
      }`}
    >
      <div className="flex items-start gap-3">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt=""
            className={`h-14 w-14 rounded-lg object-cover ${purchased ? "opacity-60 grayscale" : ""}`}
          />
        ) : (
          <div className="h-14 w-14 shrink-0 rounded-lg bg-neutral-100" />
        )}
        <div className="min-w-0 flex-1">
          {editingDetails ? (
            <input
              autoFocus
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Nome do produto"
              className="w-full rounded-md border border-neutral-300 px-2 py-1 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          ) : (
            <div className="flex items-start gap-1">
              <a
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                className="line-clamp-2 text-sm font-medium text-neutral-900 hover:underline"
              >
                {product.name}
              </a>
              <button
                type="button"
                onClick={() => setEditingDetails(true)}
                title="Editar nome e preço"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm text-neutral-400 hover:bg-indigo-50 hover:text-indigo-600"
              >
                ✎
              </button>
            </div>
          )}
          <p className="truncate text-xs text-neutral-400">{new URL(product.url).hostname}</p>
        </div>
        <button
          type="button"
          onClick={handleTogglePurchased}
          disabled={isPending}
          title={purchased ? "Desmarcar como comprado" : "Marcar como comprado"}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-base ${
            purchased ? "text-green-600 hover:bg-green-100" : "text-neutral-400 hover:bg-green-50 hover:text-green-600"
          }`}
        >
          {purchased ? "✅" : "🛒"}
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          title="Remover"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-base text-neutral-400 hover:bg-red-50 hover:text-red-600"
        >
          ✕
        </button>
      </div>

      <div className="flex items-baseline justify-between">
        <div>
          {editingDetails ? (
            <div className="flex items-center gap-1">
              <input
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSaveDetails()}
                placeholder="Preço atual"
                inputMode="decimal"
                className="w-24 rounded-md border border-neutral-300 px-2 py-1 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              <button onClick={handleSaveDetails} className="text-xs font-medium text-indigo-600 underline">
                salvar
              </button>
              <button onClick={handleCancelDetails} className="text-xs text-neutral-400 underline">
                cancelar
              </button>
            </div>
          ) : (
            <p className="text-lg font-semibold">
              {product.lastPrice != null ? currencyFormatter.format(product.lastPrice) : "—"}
            </p>
          )}
          {product.lastCheckAt && (
            <p className="text-xs text-neutral-400">
              checado em {dateFormatter.format(new Date(product.lastCheckAt))}
            </p>
          )}
        </div>

        {editingTarget ? (
          <div className="flex items-center gap-1">
            <input
              autoFocus
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveTarget()}
              placeholder="alvo"
              inputMode="decimal"
              className="w-20 rounded-md border border-neutral-300 px-2 py-1 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <button onClick={handleSaveTarget} className="text-xs font-medium text-indigo-600 underline">
              salvar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditingTarget(true)}
            className={`text-xs underline ${reachedTarget ? "text-green-600" : "text-indigo-500"}`}
          >
            {product.targetPrice != null
              ? `alvo: ${currencyFormatter.format(product.targetPrice)}`
              : "definir preço alvo"}
          </button>
        )}
      </div>

      {purchased ? (
        <p className="rounded-md bg-green-100 px-2 py-1.5 text-xs font-medium text-green-800 ring-1 ring-green-300">
          ✅ Comprado em {purchasedDateFormatter.format(new Date(product.purchasedAt as string))}
        </p>
      ) : (
        reachedTarget && (
          <p className="rounded-md bg-green-50 px-2 py-1.5 text-xs font-medium text-green-700 ring-1 ring-green-200">
            🎯 Chegou no preço alvo!
          </p>
        )
      )}

      <div className="border-t border-neutral-100 pt-3">
        <p className="mb-1.5 text-xs font-medium text-neutral-500">Histórico de preço</p>
        {product.history.length === 0 ? (
          <p className="text-xs text-neutral-400">Ainda sem histórico registrado.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-1">
              {visibleHistory.map((entry, i) => {
                const previous = visibleHistory[i + 1];
                const diff = previous ? entry.price - previous.price : null;
                return (
                  <li key={entry.date} className="flex items-center justify-between text-xs">
                    <span className="text-neutral-400">{dateFormatter.format(new Date(entry.date))}</span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-medium text-neutral-700">{currencyFormatter.format(entry.price)}</span>
                      {diff != null && diff !== 0 && (
                        <span className={diff < 0 ? "text-green-600" : "text-red-500"}>
                          {diff < 0 ? "↓" : "↑"} {currencyFormatter.format(Math.abs(diff))}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {product.history.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllHistory((v) => !v)}
                className="mt-1.5 text-xs text-indigo-500 underline"
              >
                {showAllHistory ? "mostrar menos" : `ver histórico completo (${product.history.length})`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
