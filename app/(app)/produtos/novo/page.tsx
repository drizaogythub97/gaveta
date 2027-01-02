import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { listarTags } from "@/lib/products/tags";
import { createClient } from "@/lib/supabase/server";

import { createProduct } from "../actions";
import { ProductForm } from "../product-form";

export const metadata = {
  title: "Novo produto",
};

export default async function NewProductPage() {
  const supabase = await createClient();
  const tags = await listarTags(supabase);

  return (
    <section className="moderno:gap-3.5 mx-auto flex w-full max-w-xl flex-col gap-6">
      <header>
        {/* Só no Moderno: o caminho de volta, como no protótipo. */}
        <Link
          href="/produtos"
          className="text-muted-foreground hover:text-foreground moderno:inline-flex hidden min-h-11 items-center gap-1.5 text-[0.9375rem] font-semibold"
        >
          <ArrowLeft aria-hidden="true" className="size-[1.125rem]" />
          Produtos
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Novo produto</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Preencha os campos abaixo para cadastrar.
        </p>
      </header>
      <ProductForm
        action={createProduct}
        tags={tags}
        submitLabel="Salvar produto"
        submitPendingLabel="Salvando…"
      />
    </section>
  );
}
