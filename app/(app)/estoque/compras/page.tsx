import { ArrowLeft, ChevronRight, FileText, Plus } from "lucide-react";
import Link from "next/link";

import { m as estilo } from "@/components/app/moderno/estilos";
import { Cabecalho, Vazio } from "@/components/app/moderno/pecas";
import { Paginacao } from "@/components/app/paginacao";
import { RegiaoEmEspera } from "@/components/app/regiao-em-espera";
import { buttonVariants } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dashboard/dates";
import { formatBRL } from "@/lib/products/format";
import { createClient } from "@/lib/supabase/server";
import { PURCHASE_SOURCE_LABELS, type Purchase } from "@/lib/types/purchases";
import { getUiModeFromCookie } from "@/lib/ui-mode/cookie";
import { cn } from "@/lib/utils";

import { AbasDoEstoque } from "../abas-do-estoque";
import { NotaCanceladaBadge } from "./nota-cancelada-badge";

export const metadata = {
  title: "Notas lançadas",
};

// O histórico de notas mostrava as 100 últimas e parava — sem paginação e
// sem avisar que havia mais. Agora pagina no banco. Ver o achado B de
// `docs/10-ACHADOS-DE-LOGICA.md`.
const PAGE_SIZE = 15;

function parsePage(value: string | string[] | undefined): number {
  const bruto = Array.isArray(value) ? value[0] : value;
  const n = Number.parseInt(bruto ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

type PurchaseRow = Purchase & { purchase_items: { count: number }[] };

const COLUNAS =
  "id, supplier_name, access_key, issued_on, total, source, created_at, voided_at, purchase_items(count)";

export default async function ComprasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const paginaPedida = parsePage(params.page);
  const supabase = await createClient();

  const offset = (paginaPedida - 1) * PAGE_SIZE;
  const { data, error, count } = await supabase
    .from("purchases")
    .select(COLUNAS, { count: "exact" })
    .order("issued_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  const total = count ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const paginaAtual = Math.min(paginaPedida, totalPaginas);

  let compras = (data ?? []) as unknown as PurchaseRow[];
  // Página pedida além do fim (link velho, ou nota apagada depois): mostra a
  // última que existe, em vez de uma lista vazia sem explicação.
  if (compras.length === 0 && total > 0 && paginaAtual !== paginaPedida) {
    const inicio = (paginaAtual - 1) * PAGE_SIZE;
    const { data: pagina } = await supabase
      .from("purchases")
      .select(COLUNAS)
      .order("issued_on", { ascending: false })
      .order("created_at", { ascending: false })
      .range(inicio, inicio + PAGE_SIZE - 1);
    compras = (pagina ?? []) as unknown as PurchaseRow[];
  }

  if ((await getUiModeFromCookie()) === "moderno") {
    return (
      <section className="flex flex-col gap-3.5">
        <Cabecalho
          titulo="Estoque"
          sub={
            total === 0
              ? "Nenhuma nota de compra lançada ainda."
              : `${total} ${total === 1 ? "nota lançada" : "notas lançadas"}, da mais recente à mais antiga`
          }
          acoes={
            <Link href="/estoque/compras/nova" className={estilo.botaoPrincipal}>
              <Plus aria-hidden="true" />
              Lançar nota
            </Link>
          }
        />
        <AbasDoEstoque atual="/estoque/compras" />
        {error ? (
          <p className="text-destructive text-base" role="alert">
            Não foi possível carregar as notas.
          </p>
        ) : compras.length === 0 ? (
          <div className={estilo.bloco}>
            <Vazio Icone={FileText}>
              <p className="text-foreground font-semibold">Nenhuma nota lançada ainda</p>
              <p>Ao lançar a nota de uma compra, o estoque entra e o custo dos produtos fica em dia.</p>
            </Vazio>
          </div>
        ) : (
          <RegiaoEmEspera>
            <ul className={estilo.lista}>
              {compras.map((compra) => {
                const itens = compra.purchase_items?.[0]?.count ?? 0;
                const cancelada = compra.voided_at !== null;
                return (
                  <li key={compra.id}>
                    <Link
                      href={`/estoque/compras/${compra.id}`}
                      className={cn(estilo.item, estilo.itemAcao)}
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className={cn(estilo.itemTitulo, "flex flex-wrap items-center gap-2")}>
                          {compra.supplier_name ?? "Fornecedor não informado"}
                          {cancelada ? <NotaCanceladaBadge /> : null}
                        </span>
                        <span className={estilo.itemSub}>
                          {formatDateOnly(compra.issued_on)} · {itens} {itens === 1 ? "item" : "itens"} ·{" "}
                          {PURCHASE_SOURCE_LABELS[compra.source]}
                        </span>
                      </span>
                      <span
                        className={cn(
                          estilo.valor,
                          cancelada ? "text-muted-foreground line-through" : undefined,
                        )}
                      >
                        {formatBRL(compra.total)}
                      </span>
                      <ChevronRight aria-hidden="true" className="text-muted-foreground size-4 shrink-0" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <Paginacao
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              total={total}
              singular="nota"
              plural="notas"
              rotulo="Páginas do histórico de notas"
            />
          </RegiaoEmEspera>
        )}
      </section>
    );
  }

  return (
    <section className="minimal:max-sm:gap-4 flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link
          href="/estoque"
          className="text-primary -my-2.5 inline-flex w-fit items-center gap-2 py-2.5 text-base font-medium underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          Voltar ao estoque
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="minimal:max-sm:text-xl text-3xl font-semibold tracking-tight">
              Notas lançadas
            </h1>
            <p className="minimal:max-sm:text-sm minimal:max-sm:mt-1 text-muted-foreground mt-2 text-lg">
              As compras que você já registrou, da mais recente para a mais
              antiga.
            </p>
          </div>
          <Link
            href="/estoque/compras/nova"
            className={cn(
              buttonVariants(),
              "minimal:max-sm:h-11 minimal:max-sm:text-base h-14 px-6 text-lg font-medium sm:self-start",
            )}
          >
            <Plus aria-hidden="true" className="size-5" />
            Lançar nota
          </Link>
        </div>
      </header>

      {error ? (
        <p className="text-destructive text-base" role="alert">
          Não foi possível carregar as notas.
        </p>
      ) : compras.length === 0 ? (
        <div className="minimal:max-sm:p-6 bg-muted/40 flex flex-col items-center gap-3 rounded-xl p-10 text-center">
          <FileText
            aria-hidden="true"
            className="text-muted-foreground size-10"
          />
          <h2 className="minimal:max-sm:text-base text-xl font-medium">
            Nenhuma nota lançada ainda
          </h2>
          <p className="text-muted-foreground text-base">
            Ao lançar a nota de uma compra, o estoque entra e o custo dos
            produtos fica em dia.
          </p>
        </div>
      ) : (
        <RegiaoEmEspera>
          <ul className="minimal:max-sm:gap-2 flex flex-col gap-3">
            {compras.map((compra) => {
              const itens = compra.purchase_items?.[0]?.count ?? 0;
              const cancelada = compra.voided_at !== null;
              return (
                <li key={compra.id}>
                  <Link
                    href={`/estoque/compras/${compra.id}`}
                    className="ring-foreground/10 bg-card hover:bg-muted/50 minimal:max-sm:p-3.5 flex flex-col gap-2 rounded-xl p-4 ring-1 transition-colors sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="minimal:max-sm:text-base text-foreground flex flex-wrap items-center gap-2 text-xl font-semibold">
                        {compra.supplier_name ?? "Fornecedor não informado"}
                        {cancelada ? <NotaCanceladaBadge /> : null}
                      </span>
                      <span className="minimal:max-sm:text-xs text-muted-foreground text-base">
                        {formatDateOnly(compra.issued_on)} · {itens}{" "}
                        {itens === 1 ? "item" : "itens"} ·{" "}
                        {PURCHASE_SOURCE_LABELS[compra.source]}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "minimal:max-sm:text-lg text-xl font-semibold tabular-nums",
                        cancelada
                          ? "text-muted-foreground line-through"
                          : "text-foreground",
                      )}
                    >
                      {formatBRL(compra.total)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Paginacao
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            total={total}
            singular="nota"
            plural="notas"
            rotulo="Páginas do histórico de notas"
          />
        </RegiaoEmEspera>
      )}
    </section>
  );
}
