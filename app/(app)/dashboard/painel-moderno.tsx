import {
  AlertTriangle,
  Boxes,
  Calendar,
  CalendarRange,
  ChevronRight,
  LockKeyhole,
  Package,
  Receipt,
  ShoppingCart,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { EcossistemaAnuncio } from "@/components/app/ecossistema-anuncio";
import { FaturamentoPeriodo } from "@/components/app/moderno/faturamento-periodo";
import {
  formatDataLonga,
  formatNomeMes,
  formatTime,
  hojeNaLoja,
  horaNaLoja,
  toDateInputValue,
} from "@/lib/dashboard/dates";
import type { DadosPainelModerno } from "@/lib/dashboard/painel-moderno";
import { formatBRL } from "@/lib/products/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/types/sales";
import { cn } from "@/lib/utils";

/** "Bom dia", "Boa tarde" ou "Boa noite", pelo relógio da loja. */
function cumprimento(): string {
  const hora = horaNaLoja();
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

const vendas = (n: number) => `${n} ${n === 1 ? "venda" : "vendas"}`;

/** "hoje às 14:34" ou "31/12 às 10:02", no relógio da loja. */
function quando(iso: string, hoje: string): string {
  const dia = toDateInputValue(iso);
  const rotulo = dia === hoje ? "hoje" : `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  return `${rotulo} às ${formatTime(iso)}`;
}

const TILE = "bg-card ring-border flex flex-col gap-1 rounded-2xl p-4 ring-1";

/** Um número do painel: pergunta, valor e o contexto; o bloco inteiro é um link. */
function Numero({
  href,
  Icone,
  rotulo,
  valor,
  sub,
  tom,
}: {
  href: string;
  Icone: typeof Calendar;
  rotulo: string;
  valor: string;
  sub: string;
  tom?: "aviso";
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(TILE, "hover:ring-input h-full transition-shadow hover:shadow-sm")}
      >
        <span className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
          <Icone
            aria-hidden="true"
            className={cn("size-4 shrink-0", tom === "aviso" ? "text-warning" : undefined)}
          />
          {rotulo}
        </span>
        <strong
          className={cn(
            "text-xl font-bold whitespace-nowrap tabular-nums sm:text-2xl",
            tom === "aviso" ? "text-warning" : "text-foreground",
          )}
        >
          {valor}
        </strong>
        <span className="text-muted-foreground mt-auto pt-1 text-sm">{sub}</span>
      </Link>
    </li>
  );
}

const ATALHOS = [
  { href: "/caixa", rotulo: "Frente de caixa", Icone: ShoppingCart, destaque: true },
  { href: "/produtos/novo", rotulo: "Cadastrar produto", Icone: Package },
  { href: "/estoque", rotulo: "Conferir estoque", Icone: Boxes },
  { href: "/financeiro", rotulo: "Relatório financeiro", Icone: Receipt },
];

/**
 * Painel do modo Moderno (painel em blocos). Cada bloco responde a uma
 * pergunta, os blocos de uma fileira têm o mesmo tamanho e a cor da marca só
 * aparece no que é ação; estoque baixo leva o laranja de aviso, como hoje.
 */
export function PainelModerno({
  dados,
  saudacao,
  mostrarAnuncio,
}: {
  dados: DadosPainelModerno;
  saudacao: string;
  mostrarAnuncio: boolean;
}) {
  const dataLonga = formatDataLonga();
  const nomeMes = formatNomeMes();
  const { hoje, mes } = dados.periodos;
  const diaHoje = hojeNaLoja();
  const baixo = dados.estoqueBaixo;
  const nomesBaixo =
    baixo.quantos === 0
      ? "tudo em dia"
      : baixo.nomes.join(", ") + (baixo.quantos > baixo.nomes.length ? ` e mais ${baixo.quantos - baixo.nomes.length}` : "");

  return (
    <section className="flex flex-col gap-4 lg:gap-5">
      <header>
        <h1 className="text-[1.625rem] font-bold tracking-tight lg:text-[2rem]">
          {cumprimento()}, {saudacao}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm first-letter:uppercase lg:text-base">
          {dataLonga}
          {dados.caixaAbertoEm ? ` · caixa aberto às ${formatTime(dados.caixaAbertoEm)}` : " · caixa fechado"}
        </p>
      </header>

      <ul aria-label="Números de hoje" className="grid auto-rows-fr grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero
          href="/financeiro?tab=resumo&period=today"
          Icone={Calendar}
          rotulo="Faturamento de hoje"
          valor={formatBRL(hoje.total)}
          sub={
            vendas(hoje.vendas) +
            (hoje.vendas ? ` · ticket médio ${formatBRL(hoje.total / hoje.vendas)}` : "")
          }
        />
        <Numero
          href="/financeiro?tab=resumo&period=month"
          Icone={CalendarRange}
          rotulo="Faturamento do mês"
          valor={formatBRL(mes.total)}
          sub={`${vendas(mes.vendas)} em ${nomeMes}`}
        />
        {dados.naGaveta !== null && dados.caixaAbertoEm ? (
          <Numero
            href="/caixa/sessao"
            Icone={Wallet}
            rotulo="Na gaveta"
            valor={formatBRL(dados.naGaveta)}
            sub={`esperado em dinheiro · aberto às ${formatTime(dados.caixaAbertoEm)}`}
          />
        ) : (
          <Numero
            href="/caixa/sessao"
            Icone={LockKeyhole}
            rotulo="Caixa fechado"
            valor="—"
            sub="abra na frente de caixa"
          />
        )}
        <Numero
          href="/estoque?low=1"
          Icone={AlertTriangle}
          rotulo="Estoque baixo"
          valor={String(baixo.quantos)}
          sub={nomesBaixo}
          tom={baixo.quantos > 0 ? "aviso" : undefined}
        />
      </ul>

      <div className="grid gap-3 lg:grid-cols-4">
        <FaturamentoPeriodo periodos={dados.periodos} nomeMes={nomeMes} />
        {dados.aPrazoDoCaixa !== null ? (
          <Link
            href="/financeiro?tab=vendas"
            className={cn(TILE, "hover:ring-input transition-shadow hover:shadow-sm lg:col-span-2")}
          >
            <span className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
              <span className="inline-flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-white">
                <Image src="/fiadoapp-logo.png" alt="" width={20} height={20} className="size-full object-contain" />
              </span>
              Vendas a prazo do caixa
            </span>
            <strong className="text-2xl font-bold tabular-nums">{formatBRL(dados.aPrazoDoCaixa)}</strong>
            <span className="text-muted-foreground text-sm">a receber, acompanhadas no FiadoApp</span>
          </Link>
        ) : null}
        <Link
          href="/financeiro?tab=despesas&period=30d"
          className={cn(
            TILE,
            "hover:ring-input transition-shadow hover:shadow-sm",
            dados.aPrazoDoCaixa !== null ? "lg:col-span-2" : "lg:col-span-4",
          )}
        >
          <span className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
            <Wallet aria-hidden="true" className="size-4" />
            Despesas · 30 dias
          </span>
          <strong className="text-2xl font-bold tabular-nums">{formatBRL(dados.despesas30.total)}</strong>
          <span className="text-muted-foreground text-sm first-letter:uppercase">
            {dados.despesas30.categorias.length
              ? dados.despesas30.categorias.slice(0, 2).join(", ").toLowerCase() +
                (dados.despesas30.categorias.length > 2 ? ` e mais ${dados.despesas30.categorias.length - 2}` : "")
              : "nenhuma anotada"}
          </span>
        </Link>
      </div>

      <section aria-labelledby="atalhos-titulo" className="flex flex-col gap-3">
        <h2 id="atalhos-titulo" className="text-lg font-semibold">
          Atalhos rápidos
        </h2>
        <ul className="grid auto-rows-fr grid-cols-4 gap-2 lg:gap-3">
          {ATALHOS.map(({ href, rotulo, Icone, destaque }) => (
            <li key={href}>
              <Link
                href={href}
                // Celular: ícone em cima do nome, centrado; computador: em linha.
                className={cn(
                  "flex h-full min-h-[5.25rem] flex-col items-center justify-center gap-1.5 rounded-[0.875rem] px-1.5 py-2.5 text-center text-[0.8125rem] leading-tight font-semibold transition-colors lg:min-h-[3.75rem] lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-left lg:text-[0.90625rem]",
                  destaque
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-card ring-border hover:bg-muted ring-1",
                )}
              >
                <Icone
                  aria-hidden="true"
                  className={cn("size-6 shrink-0", destaque ? undefined : "text-primary")}
                />
                {rotulo}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="ultimas-titulo" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="ultimas-titulo" className="text-lg font-semibold">
            Últimas vendas
          </h2>
          <Link
            href="/financeiro?tab=vendas"
            className="text-primary -my-2.5 inline-flex min-h-11 items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          >
            Ver todas
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        {dados.ultimasVendas.length ? (
          <ul className="bg-card ring-border divide-border divide-y overflow-hidden rounded-xl ring-1">
            {dados.ultimasVendas.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-4 py-3">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{v.itens || "Venda"}</span>
                  <span className="text-muted-foreground text-sm">
                    {quando(v.criadaEm, diaHoje)} ·{" "}
                    {v.forma === "fiado"
                      ? "A prazo"
                      : (PAYMENT_METHOD_LABELS[v.forma as keyof typeof PAYMENT_METHOD_LABELS] ?? v.forma)}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{formatBRL(v.total)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="bg-card ring-border text-muted-foreground rounded-xl p-4 text-sm ring-1">
            Nenhuma venda ainda. As vendas do caixa aparecem aqui.
          </p>
        )}
      </section>

      {mostrarAnuncio ? <EcossistemaAnuncio /> : null}
    </section>
  );
}
