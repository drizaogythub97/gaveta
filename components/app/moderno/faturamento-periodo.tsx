"use client";

import { ChartColumn, CreditCard } from "lucide-react";
import { useState } from "react";

import { NumeroRolante } from "@/components/app/moderno/numero-rolante";
import type {
  GrupoForma,
  PeriodoPainel,
  ResumoPeriodo,
} from "@/lib/dashboard/painel-contas";
import { formatBRL } from "@/lib/products/format";
import { cn } from "@/lib/utils";

const OPCOES: [PeriodoPainel, string][] = [
  ["hoje", "Hoje"],
  ["7d", "7 dias"],
  ["mes", "Mês"],
];

const COR_GRUPO: Record<GrupoForma["chave"], string> = {
  pix: "bg-[var(--dado-forte)]",
  dinheiro: "bg-[var(--dado-medio)]",
  cartoes: "bg-[var(--dado-neutro)]",
  vale: "bg-[var(--dado-claro)]",
};

const vendas = (n: number) => `${n} ${n === 1 ? "venda" : "vendas"}`;

/**
 * Os dois blocos largos do painel que obedecem ao período escolhido: o
 * faturamento (valor que rola e barras) e "Como pagaram" (formas de
 * pagamento, taxas e o que fica). Os três períodos já vêm calculados do
 * servidor, então a troca é instantânea, sem nova consulta.
 */
export function FaturamentoPeriodo({
  periodos,
  nomeMes,
}: {
  periodos: Record<PeriodoPainel, ResumoPeriodo>;
  nomeMes: string;
}) {
  const [periodo, setPeriodo] = useState<PeriodoPainel>("hoje");
  const r = periodos[periodo];
  const quando =
    periodo === "hoje" ? "hoje" : periodo === "7d" ? "nos últimos 7 dias" : `em ${nomeMes}`;
  const titulo =
    periodo === "hoje" ? "hoje" : periodo === "7d" ? "últimos 7 dias" : nomeMes;
  const maior = Math.max(1, ...r.barras.map((b) => b.total));
  const grupos = r.grupos.filter((g) => g.total > 0);

  return (
    <>
      <article className="bg-card ring-border flex flex-col gap-1 rounded-xl p-4 ring-1 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
            <ChartColumn aria-hidden="true" className="size-4" />
            Faturamento
          </h2>
          <div role="group" aria-label="Período" className="bg-muted inline-flex rounded-lg p-1">
            {OPCOES.map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={periodo === valor}
                onClick={() => setPeriodo(valor)}
                className={cn(
                  "min-h-11 rounded-md px-3.5 text-sm font-medium transition-colors",
                  periodo === valor
                    ? "bg-card text-foreground ring-border shadow-sm ring-1"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[2.1rem] leading-tight font-bold tabular-nums">
          <NumeroRolante valor={formatBRL(r.total)} />
        </p>
        <p className="text-muted-foreground text-sm">
          {vendas(r.vendas)} {quando}
        </p>
        {/* A chave remonta as barras na troca de período: elas crescem de
            novo a partir da base, e só nessa hora. */}
        <div key={periodo} aria-hidden="true" className="mt-3 flex h-32 items-end gap-[3px] lg:h-40">
          {r.barras.map((b, i) => (
            <i
              key={b.rotulo}
              title={`${b.rotulo}: ${formatBRL(b.total)}`}
              style={{
                height: b.futuro ? "4px" : `${Math.max(2, (b.total / maior) * 100)}%`,
                animationDelay: `${Math.min(i * 10, 220)}ms`,
              }}
              className={cn(
                "barra-cresce block flex-1 rounded-t-[3px]",
                b.agora
                  ? "bg-[var(--dado-forte)]"
                  : b.futuro
                    ? "bg-[var(--dado-vazio)]"
                    : "bg-[var(--dado-medio)]",
              )}
            />
          ))}
        </div>
        <div aria-hidden="true" className="text-muted-foreground flex justify-between text-xs">
          {r.eixo.map((e) => (
            <span key={e}>{e}</span>
          ))}
        </div>
        <table className="sr-only">
          <caption>{r.descricao}</caption>
          <tbody>
            {r.barras
              .filter((b) => !b.futuro)
              .map((b) => (
                <tr key={b.rotulo}>
                  <th scope="row">{b.rotulo}</th>
                  <td>{formatBRL(b.total)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </article>

      <article className="bg-card ring-border flex flex-col gap-1 rounded-xl p-4 ring-1 lg:col-span-2">
        <h2 className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
          <CreditCard aria-hidden="true" className="size-4" />
          Como pagaram · {titulo}
        </h2>
        {r.total > 0 ? (
          <>
            <div aria-hidden="true" className="mt-3 flex h-3.5 gap-0.5 overflow-hidden rounded-full">
              {grupos.map((g) => (
                <span key={g.chave} style={{ flexGrow: g.total }} className={cn("min-w-1", COR_GRUPO[g.chave])} />
              ))}
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {grupos.map((g) => (
                <li key={g.chave} className="grid grid-cols-[12px_minmax(0,1fr)_auto] items-center gap-2 text-sm">
                  <span aria-hidden="true" className={cn("size-3 rounded-[3px]", COR_GRUPO[g.chave])} />
                  <span>
                    {g.rotulo} · {Math.round((g.total / r.total) * 100)}%
                  </span>
                  <span className="font-semibold tabular-nums">{formatBRL(g.total)}</span>
                </li>
              ))}
            </ul>
            <dl className="border-border mt-auto flex flex-col gap-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Taxas das maquininhas</dt>
                <dd className="tabular-nums">− {formatBRL(r.taxas)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Fica com você</dt>
                <dd className="font-semibold tabular-nums">{formatBRL(r.total - r.taxas)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="text-muted-foreground mt-2 text-sm">Nenhuma venda neste período.</p>
        )}
      </article>
    </>
  );
}
