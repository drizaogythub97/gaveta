import { ArrowLeft, History } from "lucide-react";
import { LinkAcao } from "@/components/app/link-acao";
import { m as estilo } from "@/components/app/moderno/estilos";
import { Cabecalho, Vazio } from "@/components/app/moderno/pecas";

import { FiltroChips } from "@/components/app/filtro-chips";
import { Paginacao } from "@/components/app/paginacao";
import { RegiaoEmEspera } from "@/components/app/regiao-em-espera";
import { createClient } from "@/lib/supabase/server";
import { formatQuantity } from "@/lib/products/format";
import { formatDateTime } from "@/lib/dashboard/dates";
import {
  STOCK_MOVEMENT_LABELS,
  type StockMovementRow,
  type StockMovementType,
} from "@/lib/types/stock";
import { cn } from "@/lib/utils";
import { getUiModeFromCookie } from "@/lib/ui-mode/cookie";

import { AbasDoEstoque } from "../abas-do-estoque";

export const metadata = {
  title: "Movimentação de estoque",
};

// A razão do estoque é o histórico que existe para auditar: ela não pode
// esconder linha nenhuma. Antes mostrava as 100 últimas e parava por aí — e
// CADA item vendido gera um movimento, então o corte chegava em poucos dias
// de uso (medido em 10/09: 97 movimentos de 100). Agora a lista pagina no
// banco, como Produtos e o Financeiro. Ver o achado B de
// `docs/10-ACHADOS-DE-LOGICA.md`.
const PAGE_SIZE = 15;

const FILTERS: ReadonlyArray<{
  value: "todos" | StockMovementType;
  label: string;
}> = [
  { value: "todos", label: "Todos" },
  { value: "sale", label: "Vendas" },
  { value: "void", label: "Estornos" },
  { value: "restock", label: "Reposições" },
  { value: "purchase", label: "Notas" },
  { value: "adjust", label: "Ajustes" },
];

function pickString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | string[] | undefined): number {
  const n = Number.parseInt(pickString(value) ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export default async function StockMovementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const typeParam = pickString(params.type);
  const validTypes = new Set<StockMovementType>([
    "sale",
    "void",
    "restock",
    "purchase",
    "adjust",
  ]);
  const activeType =
    typeParam && validTypes.has(typeParam as StockMovementType)
      ? (typeParam as StockMovementType)
      : "todos";

  const paginaPedida = parsePage(params.page);

  const supabase = await createClient();
  let query = supabase
    .from("stock_movements")
    .select("id, type, quantity, sale_id, note, created_at, products(name)", {
      count: "exact",
    })
    .order("created_at", { ascending: false });
  if (activeType !== "todos") {
    query = query.eq("type", activeType);
  }

  // O `count: "exact"` vem junto da própria página, então o total sai sem
  // uma consulta a mais. Se a página pedida não existir mais (trocou de
  // filtro estando na 5, ou a lista encolheu), a busca é refeita na última
  // página válida logo abaixo — em vez de deixar a tela vazia sem explicação.
  const offset = (paginaPedida - 1) * PAGE_SIZE;
  const { data, error, count } = await query.range(
    offset,
    offset + PAGE_SIZE - 1,
  );
  const total = count ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const paginaAtual = Math.min(paginaPedida, totalPaginas);

  let movements = (data ?? []) as unknown as StockMovementRow[];
  if (movements.length === 0 && total > 0 && paginaAtual !== paginaPedida) {
    const inicio = (paginaAtual - 1) * PAGE_SIZE;
    let recorte = supabase
      .from("stock_movements")
      .select("id, type, quantity, sale_id, note, created_at, products(name)")
      .order("created_at", { ascending: false });
    if (activeType !== "todos") recorte = recorte.eq("type", activeType);
    const { data: pagina } = await recorte.range(
      inicio,
      inicio + PAGE_SIZE - 1,
    );
    movements = (pagina ?? []) as unknown as StockMovementRow[];
  }

  if ((await getUiModeFromCookie()) === "moderno") {
    return (
      <section className="flex flex-col gap-3.5">
        <Cabecalho
          titulo="Estoque"
          sub="Entradas e saídas dos produtos, da mais recente à mais antiga."
        />
        <AbasDoEstoque atual="/estoque/movimentacoes" />
        <FiltroChips
          param="type"
          rotulo="Filtrar por tipo"
          atual={activeType}
          valorPadrao="todos"
          opcoes={FILTERS.map((f) => ({ value: f.value, label: f.label }))}
        />
        {error ? (
          <p className="text-destructive text-base" role="alert">
            Não foi possível carregar as movimentações.
          </p>
        ) : movements.length === 0 ? (
          <div className={estilo.bloco}>
            <Vazio Icone={History}>
              Nenhuma movimentação registrada ainda. Vendas, estornos e entradas de estoque
              aparecem aqui.
            </Vazio>
          </div>
        ) : (
          <RegiaoEmEspera>
            <ul className={estilo.lista}>
              {movements.map((mov) => (
                <MovementRow key={mov.id} movement={mov} moderno />
              ))}
            </ul>
            <Paginacao
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              total={total}
              singular="movimentação"
              plural="movimentações"
              rotulo="Páginas da movimentação de estoque"
            />
          </RegiaoEmEspera>
        )}
      </section>
    );
  }

  return (
    <section className="minimal:max-sm:gap-4 flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <LinkAcao
          href="/estoque"
          className="text-primary -my-2.5 inline-flex w-fit items-center gap-2 py-2.5 text-base font-medium underline-offset-4 hover:underline"
          icone={<ArrowLeft aria-hidden="true" className="size-5" />}
        >
          Voltar ao estoque
        </LinkAcao>
        <h1 className="minimal:max-sm:text-xl text-3xl font-semibold tracking-tight">
          Movimentação de estoque
        </h1>
        <p className="minimal:max-sm:text-sm text-muted-foreground text-lg">
          Entradas e saídas dos seus produtos: vendas, estornos, reposições,
          entradas por nota e ajustes. Tudo fica aqui, do mais recente ao mais
          antigo.
        </p>
      </header>

      <FiltroChips
        param="type"
        rotulo="Filtrar por tipo"
        atual={activeType}
        valorPadrao="todos"
        opcoes={FILTERS.map((f) => ({ value: f.value, label: f.label }))}
      />

      {error ? (
        <p className="text-destructive text-base" role="alert">
          Não foi possível carregar as movimentações.
        </p>
      ) : movements.length === 0 ? (
        <div className="bg-muted/40 rounded-xl p-8 text-center">
          <p className="text-base">
            Nenhuma movimentação registrada ainda. Vendas, estornos e entradas
            de estoque aparecerão aqui.
          </p>
        </div>
      ) : (
        <RegiaoEmEspera>
          <ul className="flex flex-col gap-2">
            {movements.map((m) => (
              <MovementRow key={m.id} movement={m} />
            ))}
          </ul>
          <Paginacao
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            total={total}
            singular="movimentação"
            plural="movimentações"
            rotulo="Páginas da movimentação de estoque"
          />
        </RegiaoEmEspera>
      )}
    </section>
  );
}

function MovementRow({
  movement,
  moderno = false,
}: {
  movement: StockMovementRow;
  moderno?: boolean;
}) {
  const incoming = movement.quantity >= 0;
  const sign = incoming ? "+" : "−";
  if (moderno) {
    return (
      <li className={estilo.item}>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className={estilo.itemTitulo}>{movement.products?.name ?? "Produto removido"}</span>
          <span className={estilo.itemSub}>
            {STOCK_MOVEMENT_LABELS[movement.type]} · {formatDateTime(movement.created_at)}
          </span>
        </div>
        <span
          className={cn(estilo.valor, "text-base", incoming ? "text-tom-ok" : "text-tom-perigo")}
          aria-label={`${incoming ? "Entrada" : "Saída"} de ${formatQuantity(Math.abs(movement.quantity))}`}
        >
          {sign}
          {formatQuantity(Math.abs(movement.quantity))}
        </span>
      </li>
    );
  }
  return (
    <li className="ring-foreground/10 bg-card minimal:max-sm:p-3.5 flex items-center justify-between gap-3 rounded-xl p-4 ring-1">
      <div className="flex flex-col gap-1">
        <span className="text-foreground text-lg font-medium">
          {movement.products?.name ?? "Produto removido"}
        </span>
        <span className="text-muted-foreground text-sm">
          {STOCK_MOVEMENT_LABELS[movement.type]} ·{" "}
          {formatDateTime(movement.created_at)}
        </span>
      </div>
      <span
        className={cn(
          "text-lg font-semibold tabular-nums",
          incoming ? "text-success" : "text-destructive",
        )}
        aria-label={`${incoming ? "Entrada" : "Saída"} de ${formatQuantity(
          Math.abs(movement.quantity),
        )}`}
      >
        {sign}
        {formatQuantity(Math.abs(movement.quantity))}
      </span>
    </li>
  );
}
