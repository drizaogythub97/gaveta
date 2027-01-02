import { ArrowLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { etiqueta, m, type Tom } from "./estilos";

/**
 * Cabeçalho de página do Moderno: título, uma linha que resume a tela
 * ("25 produtos cadastrados") e as ações à direita.
 */
export function Cabecalho({
  titulo,
  sub,
  acoes,
  voltar,
}: {
  titulo: React.ReactNode;
  sub?: React.ReactNode;
  acoes?: React.ReactNode;
  voltar?: { href: string; rotulo: string };
}) {
  return (
    <header className="flex flex-col gap-1">
      {voltar ? <Voltar href={voltar.href}>{voltar.rotulo}</Voltar> : null}
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <div className="min-w-0 flex-[1_1_15rem]">
          <h1 className="text-[1.625rem] leading-tight font-bold tracking-tight lg:text-[2rem]">
            {titulo}
          </h1>
          {sub ? (
            <p className="text-muted-foreground mt-1 text-[0.9375rem]">{sub}</p>
          ) : null}
        </div>
        {acoes ? <div className="flex flex-wrap items-center gap-2">{acoes}</div> : null}
      </div>
    </header>
  );
}

/** "← Clientes": volta para a tela de cima. */
export function Voltar({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-1.5 self-start text-[0.9375rem] font-semibold"
    >
      <ArrowLeft aria-hidden="true" className="size-[1.125rem]" />
      {children}
    </Link>
  );
}

/** Etiqueta de situação com ícone opcional. */
export function Etiqueta({
  tom,
  Icone,
  children,
  className,
}: {
  tom: Tom;
  Icone?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.78125rem] leading-5 font-semibold whitespace-nowrap ring-1 ring-inset",
        etiqueta[tom],
        className,
      )}
    >
      {Icone ? <Icone aria-hidden="true" className="size-[0.8125rem] shrink-0" /> : null}
      {children}
    </span>
  );
}

/** Tela ou lista vazia: ícone num círculo tracejado, o recado e uma ação. */
export function Vazio({
  Icone,
  children,
  acao,
  className,
}: {
  Icone: LucideIcon;
  children: React.ReactNode;
  acao?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "text-muted-foreground flex flex-col items-center gap-2 px-4 py-6 text-center",
        className,
      )}
    >
      <span className="border-marca-linha text-primary inline-flex size-[4.25rem] items-center justify-center rounded-full border-[1.5px] border-dashed">
        <Icone aria-hidden="true" className="size-9" strokeWidth={1.4} />
      </span>
      <div className="text-[0.9375rem]">{children}</div>
      {acao}
    </div>
  );
}

/**
 * Abas em trilho que levam a outras telas (Estoque: Produtos, Movimentações,
 * Notas de compra). São links de verdade; a atual leva `aria-current`.
 */
export function AbasLinks({
  rotulo,
  itens,
}: {
  rotulo: string;
  itens: { href: string; rotulo: string; Icone?: LucideIcon; ativo: boolean }[];
}) {
  return (
    <nav aria-label={rotulo} className={m.trilho}>
      {itens.map(({ href, rotulo: nome, Icone, ativo }) => (
        <Link
          key={href}
          href={href}
          aria-current={ativo ? "page" : undefined}
          className={ativo ? m.segmentoAtivo : m.segmento}
        >
          {Icone ? <Icone aria-hidden="true" /> : null}
          {nome}
        </Link>
      ))}
    </nav>
  );
}
