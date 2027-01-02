import { formatBRL } from "@/lib/products/format";
import { formatDateTime } from "@/lib/dashboard/dates";
import type { CashSession } from "@/lib/types/cash";
import {
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
} from "@/lib/types/expenses";
import { cn } from "@/lib/utils";

export type SummaryData = {
  grossRevenue: number;
  feesTotal: number;
  netRevenue: number;
  /** Recebido de vendas a prazo (FiadoApp) no período — income realizado. */
  recebidoFiado: number;
  expensesByCategory: { category: ExpenseCategory; total: number }[];
  expensesTotal: number;
  result: number;
  closedSessions: CashSession[];
  projection: {
    monthSoFarNet: number;
    dailyAvg: number;
    daysRemaining: number;
    projectedMonthNet: number;
  } | null;
};

function Card({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "primary" | "good" | "bad";
}) {
  return (
    <div
      className={cn(
        "rounded-xl p-5",
        tone === "primary" && "bg-primary text-primary-foreground",
        tone === "good" && "bg-success/10 text-success",
        tone === "bad" && "bg-destructive/10 text-destructive",
        tone === "default" && "ring-foreground/10 bg-card ring-1",
      )}
    >
      <p className="text-sm opacity-90">{label}</p>
      <p className="text-3xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

/** Uma barra horizontal com nome e valor (Resumo do Moderno). */
function BarraH({ rotulo, valor, max }: { rotulo: string; valor: number; max: number }) {
  return (
    <li className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
      <span className="truncate">{rotulo}</span>
      <span className="bg-trilho h-2.5 overflow-hidden rounded-full" aria-hidden="true">
        <span
          className="bg-primary block h-full rounded-full"
          style={{ width: `${Math.max(3, (valor / Math.max(max, 1)) * 100).toFixed(1)}%` }}
        />
      </span>
      <strong className="font-dados text-right font-semibold tabular-nums">{formatBRL(valor)}</strong>
    </li>
  );
}

/**
 * Resumo no modo Moderno: as contas do período numa coluna só (como um
 * extrato), as formas de pagamento e as despesas em barras, a projeção num
 * bloco. Os números são os mesmos dos outros modos.
 */
function SummaryModerno({
  data,
  periodo,
  porForma,
}: {
  data: SummaryData;
  periodo: string;
  porForma: { forma: string; total: number }[];
}) {
  const bloco = "bg-card text-card-foreground ring-border rounded-2xl p-4 ring-1";
  const linha = "flex items-baseline justify-between gap-3 py-2";
  const maxForma = Math.max(0, ...porForma.map((f) => f.total));
  const maxDespesa = Math.max(0, ...data.expensesByCategory.map((d) => d.total));
  return (
    <div className="flex flex-col gap-3.5">
      <section aria-labelledby="resumo-contas" className={bloco}>
        <h2 id="resumo-contas" className="text-muted-foreground text-sm font-semibold">
          Resumo · {periodo}
        </h2>
        <dl className="divide-border mt-1 flex flex-col divide-y text-[0.9375rem]">
          <div className={linha}>
            <dt>Receita bruta</dt>
            <dd className="font-dados font-semibold tabular-nums">{formatBRL(data.grossRevenue)}</dd>
          </div>
          <div className={linha}>
            <dt>Taxas das maquininhas</dt>
            <dd className="font-dados text-tom-perigo font-semibold tabular-nums">− {formatBRL(data.feesTotal)}</dd>
          </div>
          <div className={linha}>
            <dt>Receita líquida</dt>
            <dd className="font-dados font-semibold tabular-nums">{formatBRL(data.netRevenue)}</dd>
          </div>
          {data.recebidoFiado > 0 ? (
            <div className={linha}>
              <dt>Recebido a prazo (FiadoApp)</dt>
              <dd className="font-dados font-semibold tabular-nums">{formatBRL(data.recebidoFiado)}</dd>
            </div>
          ) : null}
          <div className={linha}>
            <dt>Despesas</dt>
            <dd className="font-dados text-tom-perigo font-semibold tabular-nums">− {formatBRL(data.expensesTotal)}</dd>
          </div>
          <div className={cn(linha, "pt-3")}>
            <dt className="font-bold">
              Resultado
              <span className="text-muted-foreground block text-[0.8125rem] font-normal">
                {data.recebidoFiado > 0 ? "líquida + a prazo − despesas" : "líquida − despesas"}
              </span>
            </dt>
            <dd
              className={cn(
                "font-dados text-[1.625rem] font-bold tabular-nums",
                data.result >= 0 ? "text-tom-ok" : "text-tom-perigo",
              )}
            >
              {formatBRL(data.result)}
            </dd>
          </div>
        </dl>
      </section>

      {data.projection ? (
        <section aria-labelledby="resumo-projecao" className={cn(bloco, "flex flex-col gap-1")}>
          <h2 id="resumo-projecao" className="text-muted-foreground flex items-center gap-2 text-sm font-semibold">
            Projeção do mês
            <span className="bg-muted rounded-md px-1.5 py-0.5 text-xs">estimativa</span>
          </h2>
          <strong className="font-dados text-[1.625rem] leading-tight font-bold tabular-nums">
            {formatBRL(data.projection.projectedMonthNet)}
          </strong>
          <p className="text-muted-foreground text-[0.8125rem]">
            Se o ritmo do mês continuar igual: {formatBRL(data.projection.monthSoFarNet)} líquidos até agora, média de{" "}
            {formatBRL(data.projection.dailyAvg)} por dia e {data.projection.daysRemaining} dia(s) pela frente. É só uma
            estimativa, não uma garantia.
          </p>
        </section>
      ) : null}

      <div className="grid gap-3.5 lg:grid-cols-2">
        <section aria-labelledby="resumo-formas" className={bloco}>
          <h2 id="resumo-formas" className="text-[1.0625rem] font-bold">
            Por forma de pagamento
          </h2>
          {porForma.length === 0 ? (
            <p className="text-muted-foreground mt-1 text-sm">Nenhuma venda no período.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2.5">
              {porForma.map((f) => (
                <BarraH key={f.forma} rotulo={f.forma} valor={f.total} max={maxForma} />
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby="resumo-despesas" className={bloco}>
          <h2 id="resumo-despesas" className="text-[1.0625rem] font-bold">
            Despesas por categoria
          </h2>
          {data.expensesByCategory.length === 0 ? (
            <p className="text-muted-foreground mt-1 text-sm">Nenhuma despesa no período.</p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2.5">
              {data.expensesByCategory.map((row) => (
                <BarraH
                  key={row.category}
                  rotulo={EXPENSE_CATEGORY_LABELS[row.category]}
                  valor={row.total}
                  max={maxDespesa}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="resumo-caixas" className={bloco}>
        <h2 id="resumo-caixas" className="text-[1.0625rem] font-bold">
          Fechamentos de caixa no período
        </h2>
        {data.closedSessions.length === 0 ? (
          <p className="text-muted-foreground mt-1 text-sm">Nenhum caixa fechado no período.</p>
        ) : (
          <ul className="divide-border mt-1 flex flex-col divide-y">
            {data.closedSessions.map((sessao) => {
              const diff = Number(sessao.difference_amount ?? 0);
              const exato = Math.abs(diff) < 0.005;
              return (
                <li key={sessao.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span className="text-muted-foreground text-[0.8125rem]">
                    {sessao.closed_at ? formatDateTime(sessao.closed_at) : "—"} · Esperado{" "}
                    {formatBRL(Number(sessao.expected_amount ?? 0))} · Contado{" "}
                    {formatBRL(Number(sessao.counted_amount ?? 0))}
                  </span>
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 text-[0.78125rem] font-semibold ring-1 ring-inset",
                      exato
                        ? "bg-tom-ok-fundo text-tom-ok ring-tom-ok-linha"
                        : "bg-tom-aviso-fundo text-tom-aviso ring-tom-aviso-linha",
                    )}
                  >
                    {exato ? "Sem diferença" : `${diff > 0 ? "Sobra" : "Falta"} ${formatBRL(Math.abs(diff))}`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export function SummaryView({
  data,
  moderno = false,
  periodo = "",
  porForma = [],
}: {
  data: SummaryData;
  /** Modo Moderno: o resumo no desenho em blocos (com as formas de pagamento). */
  moderno?: boolean;
  periodo?: string;
  porForma?: { forma: string; total: number }[];
}) {
  if (moderno) return <SummaryModerno data={data} periodo={periodo} porForma={porForma} />;
  const resultPositive = data.result >= 0;
  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card label="Receita bruta" value={formatBRL(data.grossRevenue)} />
        <Card label="Taxas de pagamento" value={`− ${formatBRL(data.feesTotal)}`} />
        <Card label="Receita líquida" value={formatBRL(data.netRevenue)} />
        {data.recebidoFiado > 0 ? (
          <Card
            label="Recebido a prazo (FiadoApp)"
            value={formatBRL(data.recebidoFiado)}
          />
        ) : null}
        <Card label="Despesas" value={`− ${formatBRL(data.expensesTotal)}`} />
        <Card
          label={
            data.recebidoFiado > 0
              ? "Resultado (líquida + a prazo − despesas)"
              : "Resultado (líquida − despesas)"
          }
          value={formatBRL(data.result)}
          tone={resultPositive ? "good" : "bad"}
        />
      </section>

      <section className="ring-foreground/10 bg-card flex flex-col gap-3 minimal:max-sm:p-4 rounded-xl p-5 ring-1">
        <h2 className="minimal:max-sm:text-lg text-xl font-semibold">Despesas por categoria</h2>
        {data.expensesByCategory.length === 0 ? (
          <p className="text-muted-foreground text-base">
            Nenhuma despesa no período.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {data.expensesByCategory.map((row) => (
              <li
                key={row.category}
                className="flex items-center justify-between gap-3 text-base"
              >
                <span className="text-foreground">
                  {EXPENSE_CATEGORY_LABELS[row.category]}
                </span>
                <span className="text-foreground font-medium tabular-nums">
                  {formatBRL(row.total)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ring-foreground/10 bg-card flex flex-col gap-3 minimal:max-sm:p-4 rounded-xl p-5 ring-1">
        <h2 className="minimal:max-sm:text-lg text-xl font-semibold">Fechamentos de caixa no período</h2>
        {data.closedSessions.length === 0 ? (
          <p className="text-muted-foreground text-base">
            Nenhum caixa fechado no período.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {data.closedSessions.map((s) => {
              const diff = Number(s.difference_amount ?? 0);
              const exact = Math.abs(diff) < 0.005;
              return (
                <li
                  key={s.id}
                  className="border-border flex flex-col gap-1 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="text-muted-foreground text-sm">
                    {s.closed_at ? formatDateTime(s.closed_at) : "—"} · Esperado{" "}
                    {formatBRL(Number(s.expected_amount ?? 0))} · Contado{" "}
                    {formatBRL(Number(s.counted_amount ?? 0))}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-sm font-medium",
                      exact
                        ? "bg-success/15 text-success"
                        : "bg-warning/15 text-warning",
                    )}
                  >
                    {exact
                      ? "Sem diferença"
                      : `${diff > 0 ? "Sobra" : "Falta"} ${formatBRL(Math.abs(diff))}`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {data.projection ? (
        <section className="ring-foreground/10 bg-card flex flex-col gap-3 minimal:max-sm:p-4 rounded-xl p-5 ring-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="minimal:max-sm:text-lg text-xl font-semibold">Projeção do mês</h2>
            <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs font-medium">
              estimativa
            </span>
          </div>
          <p className="text-muted-foreground text-sm">
            Baseada na média diária de receita líquida do mês atual ×{" "}
            {data.projection.daysRemaining} dia(s) restante(s). É só uma
            estimativa, não uma garantia.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card
              label="Líquido no mês até agora"
              value={formatBRL(data.projection.monthSoFarNet)}
            />
            <Card
              label="Média por dia"
              value={formatBRL(data.projection.dailyAvg)}
            />
            <Card
              label="Projeção p/ fim do mês"
              value={formatBRL(data.projection.projectedMonthNet)}
              tone="primary"
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
