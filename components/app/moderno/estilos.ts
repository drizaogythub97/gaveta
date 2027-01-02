/**
 * Peças visuais do modo Moderno (painel em blocos), as mesmas do protótipo
 * aprovado pelo dono. Só as telas do Moderno usam estas classes: nos modos
 * Simples e Minimalista nada muda.
 *
 * As medidas seguem o protótipo com a letra base de 16 px do Moderno:
 * cartão com raio de 16 px e linha fina, controles com raio de 12 px e pelo
 * menos 44 px de altura, etiquetas de situação com o tom no texto e no fundo.
 */
export const m = {
  /** Cartão branco com linha fina. */
  bloco: "bg-card text-card-foreground ring-border rounded-2xl p-4 ring-1",
  /** Lista num cartão só, com as linhas separadas por um fio. */
  lista:
    "bg-card text-card-foreground ring-border divide-border flex flex-col divide-y overflow-hidden rounded-2xl ring-1",
  /** Uma linha da lista. */
  item: "flex min-h-[3.75rem] w-full items-center gap-3 px-4 py-2.5 text-left text-[0.9375rem]",
  /** Linha que é link ou botão. */
  itemAcao: "hover:bg-muted/70 focus-visible:bg-muted/70 transition-colors",
  /** Título e linha de apoio de um item. */
  itemTitulo: "leading-snug font-semibold wrap-anywhere",
  itemSub: "text-muted-foreground text-[0.8125rem] leading-snug",
  /** Valor em dinheiro alinhado à direita. */
  valor: "font-dados text-[0.96875rem] font-semibold whitespace-nowrap tabular-nums",
  /** Rótulo de campo e de bloco. */
  rotulo: "text-muted-foreground text-sm font-semibold",
  /** Título de seção dentro da página. */
  secao: "text-[1.0625rem] font-bold tracking-tight",
  /** Campo de texto. */
  campo:
    "border-input bg-card text-foreground placeholder:text-muted-foreground min-h-12 w-full rounded-[0.75rem] border px-3.5 text-base outline-none focus-visible:border-primary focus-visible:ring-primary/25 focus-visible:ring-3 disabled:opacity-60",
  /** Botões: comum (linha), principal (cor da marca), perigo e discreto. */
  botao:
    "bg-card text-foreground ring-input hover:bg-muted inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.75rem] px-4 text-[0.9375rem] font-semibold ring-1 transition-colors ring-inset disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
  botaoPrincipal:
    "bg-primary text-primary-foreground hover:bg-primary/90 inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.75rem] px-4 text-[0.9375rem] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
  botaoPerigo:
    "bg-tom-perigo-fundo text-tom-perigo ring-tom-perigo-linha hover:brightness-95 inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.75rem] px-4 text-[0.9375rem] font-semibold ring-1 transition ring-inset disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
  botaoDiscreto:
    "text-primary hover:bg-marca-fundo inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.75rem] px-2.5 text-[0.9375rem] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-[1.125rem] [&_svg]:shrink-0",
  /** Botão só com ícone (44 × 44). */
  botaoIcone:
    "bg-card text-foreground ring-input hover:bg-muted inline-flex size-11 shrink-0 items-center justify-center rounded-[0.75rem] ring-1 transition-colors ring-inset [&_svg]:size-5",
  /** Chip de filtro; o escolhido fica na cor da marca. */
  chip: "bg-card text-foreground ring-input hover:bg-muted inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[0.625rem] px-3.5 text-[0.90625rem] font-semibold ring-1 transition-colors ring-inset",
  chipAtivo:
    "bg-primary text-primary-foreground inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[0.625rem] px-3.5 text-[0.90625rem] font-semibold",
  /** Segmentado: trilho cinza, a opção escolhida em cartão branco. */
  trilho: "bg-trilho flex gap-0.5 overflow-x-auto rounded-[0.75rem] p-[3px] [scrollbar-width:none]",
  segmento:
    "text-muted-foreground hover:text-foreground inline-flex min-h-11 flex-[1_0_auto] items-center justify-center gap-1.5 rounded-[0.5625rem] px-3.5 text-[0.90625rem] font-semibold whitespace-nowrap transition-colors [&_svg]:size-4",
  segmentoAtivo:
    "bg-card text-foreground ring-border inline-flex min-h-11 flex-[1_0_auto] items-center justify-center gap-1.5 rounded-[0.5625rem] px-3.5 text-[0.90625rem] font-bold whitespace-nowrap shadow-[0_1px_2px_rgb(16_24_40/0.18)] ring-1 [&_svg]:size-4",
} as const;

export type Tom = "ok" | "aviso" | "perigo" | "info";

/** Etiqueta de situação (estoque, atraso, quitado...): tom no texto, no fundo e na linha. */
export const etiqueta: Record<Tom, string> = {
  ok: "bg-tom-ok-fundo text-tom-ok ring-tom-ok-linha",
  aviso: "bg-tom-aviso-fundo text-tom-aviso ring-tom-aviso-linha",
  perigo: "bg-tom-perigo-fundo text-tom-perigo ring-tom-perigo-linha",
  info: "bg-tom-info-fundo text-tom-info ring-tom-info-linha",
};
