import { ChevronDown, ShoppingCart } from "lucide-react";
import { Suspense } from "react";

import { BotaoComprovanteVenda } from "@/components/app/botao-comprovante-venda";
import { m } from "@/components/app/moderno/estilos";
import { Cabecalho, Etiqueta, Vazio } from "@/components/app/moderno/pecas";
import { SuccessAlert } from "@/components/auth/form-feedback";
import { Paginacao } from "@/components/app/paginacao";

import { createClient } from "@/lib/supabase/server";
import {
  PERIOD_LABELS,
  type Period,
  hojeNaLoja,
  formatDateTime,
  monthStartISO,
  periodTimeZone,
  rangeForPeriod,
  toDateInputValue,
} from "@/lib/dashboard/dates";
import { formatBRL } from "@/lib/products/format";
import type { CashSession } from "@/lib/types/cash";
import type { Expense, ExpenseCategory } from "@/lib/types/expenses";
import { EXPENSE_CATEGORIES } from "@/lib/types/expenses";
import {
  CAIXA_PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type SaleRow,
} from "@/lib/types/sales";
import type { PaymentMethod } from "@/app/(app)/caixa/actions";

import { SALE_SORTS, type SaleSort } from "@/lib/financeiro/sort";
import {
  listarAReceberViaFiado,
  recebidoViaFiadoNoPeriodo,
} from "@/lib/financeiro/fiado";

import {
  carregarFechamento,
  carregarFechamentoPorDia,
} from "@/lib/financeiro/lucro-custo";

import { getUiModeFromCookie } from "@/lib/ui-mode/cookie";

import { FechamentoView } from "./fechamento-view";
import { TabNav } from "./tab-nav";
import { parseTab, type Tab } from "./tabs";
import { FiadoAReceberBlock } from "./fiado-a-receber";
import { ExpensesClient } from "./expenses-client";
import { ToggleSaleStatusButton } from "./toggle-sale-status-button";
import { FinancialClient } from "./financial-client";
import { SummaryView, type SummaryData } from "./summary-view";

export const metadata = {
  title: "Financeiro",
};

const VALID_PERIODS: ReadonlySet<Period> = new Set([
  "today",
  "7d",
  "30d",
  "month",
  "custom",
]);

const VALID_SORTS: ReadonlySet<SaleSort> = new Set(SALE_SORTS);

// Mapeia a ordenação escolhida para a coluna/direção da query de vendas.
const SORT_ORDER: Record<
  SaleSort,
  { column: "created_at" | "total"; ascending: boolean }
> = {
  recent: { column: "created_at", ascending: false },
  oldest: { column: "created_at", ascending: true },
  high: { column: "total", ascending: false },
  low: { column: "total", ascending: true },
};

// Métodos de caixa (exclui 'fiado'): passar ao sales_summary tira a venda a
// prazo dos totais de faturamento. Fonte única em lib/types/sales.
const ALL_METHODS = CAIXA_PAYMENT_METHODS;

// Vendas por página na listagem. Os totais do período NÃO dependem disso:
// são agregados no banco (RPC sales_summary), imunes ao corte de 1000
// linhas do PostgREST.
const SALES_PAGE_SIZE = 20;

// Linha devolvida pela RPC sales_summary.
type SalesSummaryRow = {
  gross_total: number;
  fees_total: number;
  completed_count: number;
  voided_count: number;
};

const EMPTY_SUMMARY: SalesSummaryRow = {
  gross_total: 0,
  fees_total: 0,
  completed_count: 0,
  voided_count: 0,
};

function pickString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(value: string | string[] | undefined): number {
  const n = Number.parseInt(pickString(value) ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

function parseMethods(value: string | string[] | undefined): PaymentMethod[] {
  const raw = Array.isArray(value) ? value : value ? value.split(",") : [];
  const valid = raw.filter((m): m is PaymentMethod =>
    ALL_METHODS.includes(m as PaymentMethod),
  );
  return Array.from(new Set(valid));
}

export default async function FinancialPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tab: Tab = parseTab(pickString(params.tab));

  const periodParam = pickString(params.period);
  const period: Period =
    periodParam && VALID_PERIODS.has(periodParam as Period)
      ? (periodParam as Period)
      : "today";
  const fromParam = pickString(params.from);
  const toParam = pickString(params.to);
  const methods = parseMethods(params.methods);

  const sortParam = pickString(params.sort);
  const sort: SaleSort =
    sortParam && VALID_SORTS.has(sortParam as SaleSort)
      ? (sortParam as SaleSort)
      : "recent";

  const page = parsePage(params.page);

  const { from, to } = rangeForPeriod(period, fromParam, toParam);

  // O endereço desta própria aba, para quem sai daqui cadastrar um custo
  // voltar ao mesmo recorte em vez de cair na lista de Produtos.
  const urlDoFechamento =
    `/financeiro?tab=fechamento&period=${period}` +
    (period === "custom"
      ? `&from=${toDateInputValue(from)}&to=${toDateInputValue(to)}`
      : "");

  // Confirmação de quem acabou de cadastrar o custo e foi trazido de volta.
  const custoSalvo = pickString(params.custo)?.slice(0, 60);

  // Modo Moderno: as mesmas abas e números, no desenho em blocos.
  const moderno = (await getUiModeFromCookie()) === "moderno";

  return (
    <section
      className={
        moderno ? "flex flex-col gap-3.5" : "minimal:max-sm:gap-4 flex flex-col gap-6"
      }
    >
      {moderno ? (
        <Cabecalho
          titulo="Financeiro"
          sub="Acompanhe as vendas, registre despesas e veja o resultado do período."
        />
      ) : (
        <header>
          <h1 className="minimal:max-sm:text-xl text-3xl font-semibold tracking-tight">
            Financeiro
          </h1>
          <p className="minimal:max-sm:text-sm minimal:max-sm:mt-1 text-muted-foreground mt-2 text-lg">
            Acompanhe as vendas, registre despesas e veja o resumo do período.
          </p>
        </header>
      )}

      <TabNav current={tab} />

      {custoSalvo ? (
        <SuccessAlert
          message={`Custo de “${custoSalvo}” cadastrado. As vendas anteriores desse produto que estavam sem custo já entraram na conta.`}
        />
      ) : null}

      <FinancialClient
        period={period}
        from={toDateInputValue(from)}
        to={toDateInputValue(to)}
        selectedMethods={methods}
        sort={sort}
        showMethods={tab === "vendas"}
        showSort={tab === "vendas"}
      />

      {/* Só o conteúdo da aba espera pelo banco. O cabeçalho, as abas e os
          filtros continuam na tela e utilizáveis — é o que evita a sensação
          de "a página inteira recarregou" a cada filtro. A `key` reinicia o
          limite a cada recorte novo, para o esqueleto aparecer no lugar do
          resultado velho. */}
      <Suspense
        key={`${tab}|${from}|${to}|${methods.join(",")}|${sort}|${page}`}
        fallback={<ConteudoCarregando />}
      >
        {tab === "vendas" ? (
          <VendasTab
            from={from}
            to={to}
            period={period}
            methods={methods}
            sort={sort}
            page={page}
            moderno={moderno}
          />
        ) : tab === "despesas" ? (
          <DespesasTab from={from} to={to} />
        ) : tab === "fechamento" ? (
          <FechamentoTab
            from={from}
            to={to}
            period={period}
            voltarUrl={urlDoFechamento}
          />
        ) : (
          <ResumoTab from={from} to={to} period={period} moderno={moderno} />
        )}
      </Suspense>
    </section>
  );
}

/** Espaço reservado enquanto o recorte novo chega do servidor. */
function ConteudoCarregando() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 motion-safe:animate-pulse"
    >
      <span className="sr-only">Atualizando os dados do período…</span>
      <div className="bg-muted h-32 rounded-xl" />
      <div className="bg-muted/70 h-20 rounded-xl" />
      <div className="bg-muted/70 h-20 rounded-xl" />
    </div>
  );
}

// --------------------------------------------------------------------- Vendas
async function VendasTab({
  from,
  to,
  period,
  methods,
  sort,
  page,
  moderno = false,
}: {
  from: string;
  to: string;
  period: Period;
  methods: PaymentMethod[];
  sort: SaleSort;
  page: number;
  moderno?: boolean;
}) {
  const supabase = await createClient();

  // Totais do período agregados no banco (exatos, independem da paginação).
  const { data: summaryData, error: summaryError } = await supabase
    .rpc("sales_summary", {
      p_from: from,
      p_to: to,
      // Exclui 'fiado' do faturamento: venda a prazo é a receber, não caixa.
      // (ALL_METHODS são os 6 métodos de caixa — 'fiado' fica de fora.)
      p_methods: methods.length > 0 ? methods : ALL_METHODS,
    })
    .maybeSingle();
  const summary = (summaryData ?? EMPTY_SUMMARY) as SalesSummaryRow;

  const grossRevenue = Number(summary.gross_total);
  const feesTotal = Number(summary.fees_total);
  const netRevenue = Math.round((grossRevenue - feesTotal) * 100) / 100;
  const completedCount = Number(summary.completed_count);
  const voidedCount = Number(summary.voided_count);

  const totalSales = completedCount + voidedCount;
  const totalPages = Math.max(1, Math.ceil(totalSales / SALES_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * SALES_PAGE_SIZE;

  let query = supabase
    .from("sales")
    .select(
      "id, total, status, payment_method, installments, fee_amount, discount_amount, created_at, sale_items(id, product_id, name_snapshot, unit_price, quantity, line_total)",
    )
    .gte("created_at", from)
    .lte("created_at", to);
  if (methods.length > 0) {
    query = query.in("payment_method", methods);
  }
  // Vendas a prazo (fiado) não entram na lista normal de vendas do caixa —
  // aparecem no bloco próprio "A receber via FiadoApp".
  query = query.neq("payment_method", "fiado");
  const order = SORT_ORDER[sort];
  query = query.order(order.column, { ascending: order.ascending });
  // Desempate estável quando ordenado por valor.
  if (order.column !== "created_at") {
    query = query.order("created_at", { ascending: false });
  }
  query = query.range(offset, offset + SALES_PAGE_SIZE - 1);
  const { data, error: listError } = await query;
  const sales = (data ?? []) as SaleRow[];
  const error = summaryError ?? listError;

  // Ecossistema (Fase 2): o que foi REALMENTE recebido de vendas a prazo no
  // período entra no faturamento; o que ainda está em aberto vai no bloco
  // segregado "A receber via FiadoApp".
  const [recebidoFiado, aReceberFiado] = await Promise.all([
    recebidoViaFiadoNoPeriodo(supabase, from, to),
    listarAReceberViaFiado(supabase),
  ]);
  const totalRecebido = Math.round((netRevenue + recebidoFiado) * 100) / 100;

  if (moderno) {
    const contagem =
      `${completedCount} ${completedCount === 1 ? "venda" : "vendas"}` +
      (voidedCount > 0 ? ` · ${voidedCount} estornada${voidedCount === 1 ? "" : "s"}` : "");
    return (
      <>
        <section aria-label={`Faturamento — ${PERIOD_LABELS[period]}`} className="flex flex-col gap-2.5">
          <ul className="grid auto-rows-fr grid-cols-2 gap-2.5 sm:grid-cols-3">
            <li className={`${m.bloco} col-span-2 flex flex-col gap-0.5 sm:col-span-1`}>
              <span className={m.rotulo}>Bruto · {PERIOD_LABELS[period]}</span>
              <strong className="font-dados text-[1.625rem] leading-tight font-bold tabular-nums" aria-live="polite">
                {formatBRL(grossRevenue)}
              </strong>
              <span className="text-muted-foreground mt-auto text-[0.8125rem]">{contagem}</span>
            </li>
            <li className={`${m.bloco} flex flex-col gap-0.5`}>
              <span className={m.rotulo}>Taxas das maquininhas</span>
              <strong className="font-dados text-[1.625rem] leading-tight font-bold tabular-nums">
                − {formatBRL(feesTotal)}
              </strong>
              <span className="text-muted-foreground mt-auto text-[0.8125rem]">descontadas do bruto</span>
            </li>
            <li className={`${m.bloco} flex flex-col gap-0.5`}>
              <span className={m.rotulo}>Líquido</span>
              <strong className="font-dados text-primary text-[1.625rem] leading-tight font-bold tabular-nums">
                {formatBRL(netRevenue)}
              </strong>
              <span className="text-muted-foreground mt-auto text-[0.8125rem]">fica com você</span>
            </li>
          </ul>
          {recebidoFiado > 0 ? (
            <dl className={`${m.bloco} grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-[0.9375rem]`}>
              <dt className="text-muted-foreground">+ Recebido a prazo (FiadoApp)</dt>
              <dd className="font-dados text-right font-semibold tabular-nums">{formatBRL(recebidoFiado)}</dd>
              <dt className="font-semibold">Total recebido no período</dt>
              <dd className="font-dados text-right font-bold tabular-nums">{formatBRL(totalRecebido)}</dd>
            </dl>
          ) : null}
        </section>

        <FiadoAReceberBlock vendas={aReceberFiado} />

        {error ? (
          <p className="text-destructive text-base" role="alert">
            Não foi possível carregar as vendas.
          </p>
        ) : sales.length === 0 ? (
          <div className={m.bloco}>
            <Vazio Icone={ShoppingCart}>
              Nenhuma venda neste período. Use a Frente de caixa para registrar uma.
            </Vazio>
          </div>
        ) : (
          <>
            <ul className={m.lista}>
              {sales.map((sale) => (
                <SaleCard key={sale.id} sale={sale} moderno />
              ))}
            </ul>
            <Paginacao
              paginaAtual={currentPage}
              totalPaginas={totalPages}
              total={totalSales}
              singular="venda"
              plural="vendas"
              rotulo="Páginas da lista de vendas"
            />
          </>
        )}
      </>
    );
  }

  return (
    <>
      <section className="bg-primary text-primary-foreground flex flex-col gap-3 rounded-xl p-5">
        <p className="text-base opacity-90">
          Faturamento — {PERIOD_LABELS[period]}
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-sm opacity-80">Bruto</p>
            <p
              className="minimal:max-sm:text-xl text-3xl font-bold tabular-nums sm:text-4xl"
              aria-live="polite"
            >
              {formatBRL(grossRevenue)}
            </p>
          </div>
          <div>
            <p className="text-sm opacity-80">Taxas</p>
            <p className="minimal:max-sm:text-xl text-3xl font-bold tabular-nums sm:text-4xl">
              − {formatBRL(feesTotal)}
            </p>
          </div>
          <div>
            <p className="text-sm opacity-80">Líquido</p>
            <p className="minimal:max-sm:text-xl text-3xl font-bold tabular-nums sm:text-4xl">
              {formatBRL(netRevenue)}
            </p>
          </div>
        </div>
        <p className="text-base opacity-90">
          {completedCount}{" "}
          {completedCount === 1 ? "venda registrada" : "vendas registradas"}
          {voidedCount > 0
            ? ` · ${voidedCount} estornada${voidedCount === 1 ? "" : "s"}`
            : ""}
          .
        </p>
        {recebidoFiado > 0 ? (
          <div className="border-primary-foreground/20 flex flex-col gap-1 border-t pt-3 text-base">
            <div className="flex items-center justify-between">
              <span className="opacity-90">+ Recebido a prazo (FiadoApp)</span>
              <span className="font-semibold tabular-nums">
                {formatBRL(recebidoFiado)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="opacity-90">Total recebido no período</span>
              <span className="font-semibold tabular-nums">
                {formatBRL(totalRecebido)}
              </span>
            </div>
          </div>
        ) : null}
      </section>

      <FiadoAReceberBlock vendas={aReceberFiado} />

      {error ? (
        <p className="text-destructive text-base" role="alert">
          Não foi possível carregar as vendas.
        </p>
      ) : sales.length === 0 ? (
        <div className="bg-muted/40 rounded-xl p-8 text-center">
          <p className="text-base">
            Nenhuma venda neste período. Use a Frente de Caixa para registrar
            uma.
          </p>
        </div>
      ) : (
        <>
          <SalesList sales={sales} />
          <Paginacao
            paginaAtual={currentPage}
            totalPaginas={totalPages}
            total={totalSales}
            singular="venda"
            plural="vendas"
            rotulo="Páginas da lista de vendas"
          />
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------- Despesas
async function DespesasTab({ from, to }: { from: string; to: string }) {
  const supabase = await createClient();
  const fromDate = toDateInputValue(from);
  const toDate = toDateInputValue(to);
  const { data } = await supabase
    .from("expenses")
    .select("id, incurred_on, category, amount, description, created_at")
    .gte("incurred_on", fromDate)
    .lte("incurred_on", toDate)
    .order("incurred_on", { ascending: false })
    .order("created_at", { ascending: false });
  const expenses = (data ?? []) as Expense[];
  const total =
    Math.round(expenses.reduce((s, e) => s + Number(e.amount), 0) * 100) / 100;

  // Data padrão do formulário: hoje (não passa de "to").
  const today = toDateInputValue(new Date().toISOString());
  const defaultDate = today > toDate ? toDate : today;

  return (
    <ExpensesClient
      expenses={expenses}
      defaultDate={defaultDate}
      total={total}
    />
  );
}

// ----------------------------------------------------------------- Fechamento
// Fechamento Lucro × Custo (plano 08, seção 2): do que ENTROU no período,
// quanto é recompra de mercadoria e quanto é lucro.
async function FechamentoTab({
  from,
  to,
  period,
  voltarUrl,
}: {
  from: string;
  to: string;
  period: Period;
  /** Endereço desta própria aba: quem sai para cadastrar um custo volta. */
  voltarUrl: string;
}) {
  const supabase = await createClient();
  const fromDate = toDateInputValue(from);
  const toDate = toDateInputValue(to);

  // O mesmo fuso das bordas do período: é ele que faz a soma dos dias
  // fechar com o total mostrado no topo da aba.
  const timeZone = periodTimeZone();

  const [{ fechamento, semCusto }, dias, despesasRes] = await Promise.all([
    carregarFechamento(supabase, from, to),
    carregarFechamentoPorDia(supabase, from, to, timeZone),
    supabase.rpc("expenses_summary", { p_from: fromDate, p_to: toDate }),
  ]);

  // As compras de mercadoria (categoria 'insumos') ficam FORA da linha
  // informativa de despesas: esse dinheiro é a própria recompra, já
  // representada pelo custo. Somar os dois descontaria duas vezes.
  const despesasSemCompras =
    Math.round(
      (
        (despesasRes.data ?? []) as {
          category: ExpenseCategory;
          total: number;
        }[]
      )
        .filter((linha) => linha.category !== "insumos")
        .reduce((soma, linha) => soma + Number(linha.total), 0) * 100,
    ) / 100;

  return (
    <FechamentoView
      fechamento={fechamento}
      semCusto={semCusto}
      despesasSemCompras={despesasSemCompras}
      periodo={PERIOD_LABELS[period]}
      dias={dias}
      from={from}
      to={to}
      voltarUrl={voltarUrl}
    />
  );
}

// --------------------------------------------------------------------- Resumo
async function ResumoTab({
  from,
  to,
  period,
  moderno = false,
}: {
  from: string;
  to: string;
  period: Period;
  moderno?: boolean;
}) {
  const supabase = await createClient();
  const fromDate = toDateInputValue(from);
  const toDate = toDateInputValue(to);

  // Vendas e despesas agregadas no banco (RPCs) — valores exatos mesmo com
  // milhares de linhas no período; só as sessões fechadas vêm como lista.
  const [salesRes, expensesRes, closedRes] = await Promise.all([
    supabase
      .rpc("sales_summary", { p_from: from, p_to: to, p_methods: ALL_METHODS })
      .maybeSingle(),
    supabase.rpc("expenses_summary", { p_from: fromDate, p_to: toDate }),
    supabase
      .from("cash_sessions")
      .select(
        "id, opened_at, opening_amount, closed_at, counted_amount, expected_amount, difference_amount, status, opening_note, closing_note",
      )
      .eq("status", "closed")
      .gte("closed_at", from)
      .lte("closed_at", to)
      .order("closed_at", { ascending: false }),
  ]);

  const summary = (salesRes.data ?? EMPTY_SUMMARY) as SalesSummaryRow;
  const grossRevenue = Number(summary.gross_total);
  const feesTotal = Number(summary.fees_total);
  const netRevenue = Math.round((grossRevenue - feesTotal) * 100) / 100;

  const byCat = new Map<ExpenseCategory, number>();
  for (const row of (expensesRes.data ?? []) as {
    category: ExpenseCategory;
    total: number;
  }[]) {
    byCat.set(row.category, Number(row.total));
  }
  const expensesByCategory = EXPENSE_CATEGORIES.filter((c) => byCat.has(c)).map(
    (c) => ({
      category: c,
      total: Math.round((byCat.get(c) ?? 0) * 100) / 100,
    }),
  );
  const expensesTotal =
    Math.round(Array.from(byCat.values()).reduce((s, v) => s + v, 0) * 100) /
    100;
  // Ecossistema (Fase 2): o recebido de vendas a prazo (origem Gaveta) no
  // período é income realizado — entra no resultado, junto da receita líquida.
  const recebidoFiado = await recebidoViaFiadoNoPeriodo(supabase, from, to);
  const result =
    Math.round((netRevenue + recebidoFiado - expensesTotal) * 100) / 100;

  const closedSessions = (closedRes.data ?? []) as CashSession[];

  // Projeção do mês (estimativa), independente do período selecionado.
  // Mês, dia corrente e dias restantes saem do calendário da LOJA: com o do
  // servidor (UTC), no dia 1º antes das 21h a projeção usava o mês anterior.
  const monthStart = monthStartISO();
  const hojeLoja = hojeNaLoja();
  const [anoLoja, mesLoja, diaLoja] = hojeLoja.split("-").map(Number);
  const { data: monthSummaryData } = await supabase
    .rpc("sales_summary", {
      p_from: monthStart,
      p_to: new Date().toISOString(),
      p_methods: ALL_METHODS,
    })
    .maybeSingle();
  const monthSummary = (monthSummaryData ?? EMPTY_SUMMARY) as SalesSummaryRow;
  const monthSoFarNet =
    Math.round(
      (Number(monthSummary.gross_total) - Number(monthSummary.fees_total)) *
        100,
    ) / 100;
  const daysElapsed = diaLoja;
  const daysInMonth = new Date(Date.UTC(anoLoja, mesLoja, 0)).getUTCDate();
  const daysRemaining = daysInMonth - daysElapsed;
  const dailyAvg =
    daysElapsed > 0 ? Math.round((monthSoFarNet / daysElapsed) * 100) / 100 : 0;
  const projectedMonthNet =
    Math.round((monthSoFarNet + dailyAvg * daysRemaining) * 100) / 100;

  const data: SummaryData = {
    grossRevenue,
    feesTotal,
    netRevenue,
    recebidoFiado,
    expensesByCategory,
    expensesTotal,
    result,
    closedSessions,
    projection: {
      monthSoFarNet,
      dailyAvg,
      daysRemaining,
      projectedMonthNet,
    },
  };

  if (moderno) {
    // Só no Moderno: a fatia de cada forma de pagamento no período (a mesma
    // RPC do painel em blocos, migration 0026), como no protótipo.
    const { data: formas } = await supabase.rpc("resumo_por_forma", { p_from: from, p_to: to });
    const porForma = ((formas ?? []) as { payment_method: string; total: number }[])
      .filter((f) => f.payment_method !== "fiado" && Number(f.total) > 0)
      .map((f) => ({
        forma: PAYMENT_METHOD_LABELS[f.payment_method as PaymentMethod] ?? f.payment_method,
        total: Number(f.total),
      }))
      .sort((a, b) => b.total - a.total);
    return <SummaryView data={data} moderno periodo={PERIOD_LABELS[period]} porForma={porForma} />;
  }

  return (
    <>
      <p className="text-muted-foreground text-base">
        Resumo de <span className="font-medium">{PERIOD_LABELS[period]}</span>.
      </p>
      <SummaryView data={data} />
    </>
  );
}

// ---------------------------------------------------------------- componentes
function SalesList({ sales }: { sales: SaleRow[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {sales.map((sale) => (
        <SaleCard key={sale.id} sale={sale} />
      ))}
    </ul>
  );
}

function SaleCard({ sale, moderno = false }: { sale: SaleRow; moderno?: boolean }) {
  const voided = sale.status === "voided";
  const itemsLabel =
    sale.sale_items.length === 1 ? "1 item" : `${sale.sale_items.length} itens`;
  const net =
    Math.round((Number(sale.total) - Number(sale.fee_amount)) * 100) / 100;
  if (moderno) {
    const forma =
      sale.payment_method === "credito_parcelado" && sale.installments
        ? `Crédito ${sale.installments}x`
        : PAYMENT_METHOD_LABELS[sale.payment_method];
    return (
      <li className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-dados text-lg font-bold tabular-nums ${voided ? "text-muted-foreground line-through" : ""}`}
            >
              {formatBRL(sale.total)}
            </span>
            <Etiqueta tom={voided ? "perigo" : "ok"}>{voided ? "Estornada" : "Concluída"}</Etiqueta>
            <Etiqueta tom="info">{forma}</Etiqueta>
          </div>
          <p className={m.itemSub}>
            {formatDateTime(sale.created_at)} · {itemsLabel}
            {Number(sale.discount_amount) > 0
              ? ` · desconto ${formatBRL(Number(sale.discount_amount))}`
              : ""}
            {Number(sale.fee_amount) > 0
              ? ` · taxa ${formatBRL(Number(sale.fee_amount))} · líquido ${formatBRL(net)}`
              : ""}
          </p>
          <details className="group">
            <summary className="text-primary -my-1 inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180" />
              Ver itens
            </summary>
            <ul className="divide-border flex flex-col divide-y">
              {sale.sale_items.map((it) => (
                <li key={it.id} className="flex justify-between gap-2 py-1.5 text-sm">
                  <span>
                    {it.name_snapshot}{" "}
                    <span className="text-muted-foreground">× {it.quantity.toString().replace(".", ",")}</span>
                  </span>
                  <span className="tabular-nums">{formatBRL(it.line_total)}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <BotaoComprovanteVenda saleId={sale.id} />
          <ToggleSaleStatusButton saleId={sale.id} status={sale.status} />
        </div>
      </li>
    );
  }
  return (
    <li
      className={
        voided
          ? "ring-foreground/10 bg-muted/40 minimal:max-sm:p-3.5 rounded-xl p-4 ring-1"
          : "ring-foreground/10 bg-card minimal:max-sm:p-3.5 rounded-xl p-4 ring-1"
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-foreground text-xl font-semibold tabular-nums">
              {formatBRL(sale.total)}
            </span>
            <StatusBadge voided={voided} />
            <PaymentBadge
              method={sale.payment_method}
              installments={sale.installments}
            />
          </div>
          <p className="text-muted-foreground text-sm">
            {formatDateTime(sale.created_at)} · {itemsLabel}
          </p>
          {Number(sale.discount_amount) > 0 ? (
            <p className="text-muted-foreground text-sm">
              Desconto aplicado{" "}
              <span className="text-foreground font-medium">
                {formatBRL(Number(sale.discount_amount))}
              </span>
            </p>
          ) : null}
          {Number(sale.fee_amount) > 0 ? (
            <p className="text-muted-foreground text-sm">
              Taxa{" "}
              <span className="text-foreground font-medium">
                {formatBRL(Number(sale.fee_amount))}
              </span>{" "}
              · Líquido{" "}
              <span className="text-foreground font-medium">
                {formatBRL(net)}
              </span>
            </p>
          ) : null}
          <details className="text-base">
            <summary className="text-primary cursor-pointer text-base font-medium underline-offset-4 hover:underline">
              Ver itens
            </summary>
            <ul className="mt-2 flex flex-col gap-1">
              {sale.sale_items.map((it) => (
                <li
                  key={it.id}
                  className="text-foreground flex justify-between gap-2 text-base"
                >
                  <span>
                    {it.name_snapshot}{" "}
                    <span className="text-muted-foreground">
                      × {it.quantity.toString().replace(".", ",")}
                    </span>
                  </span>
                  <span className="tabular-nums">
                    {formatBRL(it.line_total)}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          {/* Desktop: preview p/ imprimir. Celular: PDF/Imagem com share
              nativo, sem aba (pedido do dono, 2026-07-12). */}
          <BotaoComprovanteVenda saleId={sale.id} />
          <ToggleSaleStatusButton saleId={sale.id} status={sale.status} />
        </div>
      </div>
    </li>
  );
}

function StatusBadge({ voided }: { voided: boolean }) {
  if (!voided) {
    return (
      <span className="bg-success/15 text-success rounded-full px-2 py-0.5 text-xs font-medium">
        Concluída
      </span>
    );
  }
  return (
    <span className="bg-destructive/15 text-destructive rounded-full px-2 py-0.5 text-xs font-medium">
      Estornada
    </span>
  );
}

function PaymentBadge({
  method,
  installments,
}: {
  method: SaleRow["payment_method"];
  installments: number | null;
}) {
  const label =
    method === "credito_parcelado" && installments
      ? `Crédito ${installments}x`
      : PAYMENT_METHOD_LABELS[method];
  return (
    <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">
      {label}
    </span>
  );
}
