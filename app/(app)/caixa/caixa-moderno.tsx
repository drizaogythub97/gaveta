"use client";

import {
  Banknote,
  CalendarDays,
  CreditCard,
  Minus,
  NotebookPen,
  Plus,
  QrCode,
  ShoppingCart,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { m } from "@/components/app/moderno/estilos";
import { Vazio } from "@/components/app/moderno/pecas";
import { digitsToBRL, formatBRL, sanitizeDigits } from "@/lib/products/format";
import { cn } from "@/lib/utils";

/**
 * Peças da frente de caixa do modo Moderno (painel em blocos). A lógica da
 * venda é a mesma dos outros modos e mora no `PosClient`; aqui só muda a
 * forma de mostrar.
 */

type Forma =
  | "dinheiro"
  | "pix"
  | "debito"
  | "credito_avista"
  | "credito_parcelado"
  | "vale"
  | "fiado";

const FORMAS: ReadonlyArray<{
  valor: Forma;
  curto: string;
  completo: string;
  Icone: typeof Banknote;
}> = [
  { valor: "dinheiro", curto: "Dinheiro", completo: "Dinheiro", Icone: Banknote },
  { valor: "pix", curto: "Pix", completo: "Pix", Icone: QrCode },
  { valor: "debito", curto: "Débito", completo: "Cartão de débito", Icone: CreditCard },
  {
    valor: "credito_avista",
    curto: "Crédito",
    completo: "Cartão de crédito à vista",
    Icone: CreditCard,
  },
  {
    valor: "credito_parcelado",
    curto: "Parcelado",
    completo: "Cartão de crédito parcelado",
    Icone: CalendarDays,
  },
  { valor: "vale", curto: "Vale", completo: "Vale alimentação / refeição", Icone: Ticket },
  { valor: "fiado", curto: "Fiado", completo: "Venda a prazo (fiado)", Icone: NotebookPen },
];

/**
 * "Como o cliente vai pagar?" em botões, todos à vista (nada escondido numa
 * lista). São rádios de verdade por baixo: as setas do teclado andam entre
 * eles e o leitor de tela anuncia "1 de 7, marcado".
 */
export function FormasDePagamento({
  valor,
  aoMudar,
  fiadoPdvAtivo,
  desabilitado,
}: {
  valor: Forma;
  aoMudar: (forma: Forma) => void;
  fiadoPdvAtivo: boolean;
  desabilitado: boolean;
}) {
  const formas = FORMAS.filter((f) => f.valor !== "fiado" || fiadoPdvAtivo);
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Forma de pagamento</legend>
      <div className="flex flex-wrap gap-1.5 lg:grid lg:grid-cols-4">
        {formas.map(({ valor: forma, curto, completo, Icone }) => {
          const marcada = forma === valor;
          return (
            <label
              key={forma}
              className={cn(
                marcada ? m.chipAtivo : m.chip,
                "has-[:focus-visible]:outline-ring cursor-pointer justify-center has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
              )}
            >
              <input
                type="radio"
                name="forma-de-pagamento"
                value={forma}
                checked={marcada}
                onChange={() => aoMudar(forma)}
                disabled={desabilitado}
                aria-label={completo}
                className="sr-only"
              />
              <Icone aria-hidden="true" className="size-[1.125rem] shrink-0" />
              {curto}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export type ItemModerno = {
  key: string;
  product_id: string | null;
  name: string;
  unit_price: number;
  quantity: number;
};

/** Itens da venda: nome e preço à esquerda; passo da quantidade e valor à direita. */
export function ItensDaVenda({
  itens,
  aoMudarQuantidade,
  aoDigitarQuantidade,
  aoRemover,
}: {
  itens: ItemModerno[];
  aoMudarQuantidade: (key: string, delta: number) => void;
  aoDigitarQuantidade: (key: string, valor: string) => void;
  aoRemover: (key: string) => void;
}) {
  const unidades = itens.reduce((t, it) => t + it.quantity, 0);
  const contagem =
    itens.length === 0
      ? ""
      : ` · ${Number.isInteger(unidades) ? unidades : unidades.toLocaleString("pt-BR")} ${unidades === 1 ? "item" : "itens"}`;
  return (
    <section aria-labelledby="cart-heading" className={m.bloco}>
      <h2 id="cart-heading" className={m.secao}>
        Itens da venda{contagem}
      </h2>
      {itens.length === 0 ? (
        <Vazio Icone={ShoppingCart} className="mt-2 rounded-xl ring-1 ring-border">
          Bipe ou digite um produto para começar.
        </Vazio>
      ) : (
        <ul className="divide-border mt-1 flex flex-col divide-y lg:max-h-[55vh] lg:overflow-y-auto lg:pr-1">
          {itens.map((it) => (
            <li
              key={it.key}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 py-2.5 [grid-template-areas:'t_v'_'s_p'] sm:grid-cols-[minmax(0,1fr)_auto_6.25rem] sm:[grid-template-areas:'t_p_v'_'s_p_v']"
            >
              <span className="leading-snug font-semibold wrap-anywhere [grid-area:t]">
                {it.name}
                {it.product_id === null ? (
                  <span className="text-muted-foreground ml-1.5 text-xs font-normal">avulso</span>
                ) : null}
              </span>
              <span className="text-muted-foreground text-[0.8125rem] tabular-nums [grid-area:s]">
                {formatBRL(it.unit_price)} cada
              </span>
              <div className="flex items-center gap-1.5 justify-self-end [grid-area:p]">
                <div
                  role="group"
                  aria-label={`Quantidade de ${it.name}`}
                  className="ring-input flex items-center rounded-[0.75rem] ring-1 ring-inset"
                >
                  <button
                    type="button"
                    onClick={() => aoMudarQuantidade(it.key, -1)}
                    aria-label="Diminuir quantidade"
                    className="hover:bg-muted inline-flex size-11 items-center justify-center rounded-[0.75rem]"
                  >
                    <Minus aria-hidden="true" className="size-[1.125rem]" />
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={it.quantity.toString().replace(".", ",")}
                    onChange={(e) => aoDigitarQuantidade(it.key, e.target.value)}
                    aria-label={`Quantidade de ${it.name}`}
                    className="font-dados h-11 w-12 bg-transparent text-center text-base font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => aoMudarQuantidade(it.key, 1)}
                    aria-label="Aumentar quantidade"
                    className="hover:bg-muted inline-flex size-11 items-center justify-center rounded-[0.75rem]"
                  >
                    <Plus aria-hidden="true" className="size-[1.125rem]" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => aoRemover(it.key)}
                  aria-label={`Remover ${it.name}`}
                  className="text-tom-perigo hover:bg-tom-perigo-fundo inline-flex size-11 items-center justify-center rounded-[0.75rem]"
                >
                  <Trash2 aria-hidden="true" className="size-[1.125rem]" />
                </button>
              </div>
              <span className="font-dados text-right text-base font-semibold tabular-nums [grid-area:v]">
                {formatBRL(Math.round(it.unit_price * it.quantity * 100) / 100)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Desconto no total: um link "Dar desconto" que abre o campo. Com desconto
 * dado, mostra "− R$ 2,00" e o botão de desfazer.
 */
export function Desconto({
  id,
  digitos,
  desconto,
  aoMudar,
  desabilitado,
  claro,
}: {
  id: string;
  digitos: string;
  desconto: number;
  aoMudar: (digitos: string) => void;
  desabilitado: boolean;
  /** No cartão verde do computador, o texto é claro. */
  claro?: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (aberto) campo.current?.focus();
  }, [aberto]);
  const link = cn(
    "-my-2.5 inline-flex min-h-11 items-center font-semibold underline underline-offset-[3px] disabled:opacity-60",
    claro ? "text-primary-foreground" : "text-primary",
  );
  if (!aberto && digitos === "") {
    return (
      <button
        type="button"
        className={link}
        onClick={() => setAberto(true)}
        disabled={desabilitado}
      >
        Dar desconto
      </button>
    );
  }
  if (!aberto && desconto > 0) {
    return (
      <span className="inline-flex items-center gap-1">
        <button type="button" className={cn(link, "tabular-nums")} onClick={() => setAberto(true)}>
          − {formatBRL(desconto)}
        </button>
        <button
          type="button"
          aria-label="Tirar o desconto"
          onClick={() => aoMudar("")}
          className="-my-2.5 inline-flex size-11 items-center justify-center rounded-[0.75rem]"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      <label htmlFor={id} className="sr-only">
        Desconto em reais (não passa do subtotal)
      </label>
      <input
        ref={campo}
        id={id}
        type="text"
        inputMode="numeric"
        value={digitos === "" ? "" : digitsToBRL(digitos)}
        onChange={(e) => aoMudar(sanitizeDigits(e.target.value))}
        onBlur={() => setAberto(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "Escape") {
            e.preventDefault();
            setAberto(false);
          }
        }}
        disabled={desabilitado}
        placeholder="R$ 0,00"
        className={cn(
          "-my-1 h-11 w-28 rounded-[0.625rem] px-2.5 text-right text-base tabular-nums",
          claro
            ? "bg-primary-foreground/15 text-primary-foreground placeholder:text-primary-foreground/70"
            : "border-input bg-card border",
        )}
      />
    </span>
  );
}
