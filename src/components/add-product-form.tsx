"use client";

import { useActionState, useRef } from "react";
import { addProductAction } from "@/app/actions";

type ActionState = { error: string | null };

const initialState: ActionState = { error: null };

const inputClass =
  "rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const labelClass = "text-sm text-neutral-600";

export function AddProductForm() {
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction, pending] = useActionState(async (_prev: ActionState, formData: FormData) => {
    const result = await addProductAction(formData);
    if (!result?.error) {
      formRef.current?.reset();
    }
    return result ?? initialState;
  }, initialState);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="url" className={labelClass}>
          Link do produto
        </label>
        <input id="url" name="url" type="url" required placeholder="https://..." className={inputClass} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="name" className={labelClass}>
            Nome (opcional)
          </label>
          <input id="name" name="name" type="text" placeholder="Nome do produto" className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="price" className={labelClass}>
            Valor atual (opcional)
          </label>
          <input
            id="price"
            name="price"
            type="text"
            inputMode="decimal"
            placeholder="Ex: 1500"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="targetPrice" className={labelClass}>
            Preço alvo (opcional)
          </label>
          <input
            id="targetPrice"
            name="targetPrice"
            type="text"
            inputMode="decimal"
            placeholder="Ex: 1500"
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {pending ? "Adicionando..." : "Adicionar"}
        </button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </div>
    </form>
  );
}
