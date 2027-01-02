"use client";

import Link from "next/link";

import { useFiltroNav } from "@/lib/hooks/use-filtro-nav";
import { cn } from "@/lib/utils";

import { TAB_LABELS, TABS, type Tab } from "./tabs";

/**
 * Abas do Financeiro.
 *
 * São `<Link>` de verdade (abrir em outra aba, copiar endereço e o botão
 * voltar continuam funcionando), mas o clique comum passa pela mesma
 * transição dos filtros: troca só o conteúdo da aba, sem o carregador de
 * tela cheia e sem pular para o topo.
 */
export function TabNav({ current }: { current: Tab }) {
  const { pendente, href, aplicar } = useFiltroNav();

  return (
    <nav
      aria-label="Seções do financeiro"
      aria-busy={pendente}
      // Moderno: as abas viram um segmentado (trilho cinza, a aberta em
      // cartão branco), como no protótipo.
      className="moderno:flex-nowrap moderno:gap-0.5 moderno:overflow-x-auto moderno:rounded-[0.75rem] moderno:bg-trilho moderno:p-[3px] moderno:[scrollbar-width:none] flex flex-wrap gap-2"
    >
      {TABS.map((t) => {
        const active = t === current;
        return (
          <Link
            key={t}
            // A troca de aba zera a paginação: a página 3 de Vendas não quer
            // dizer nada nas Despesas.
            href={href({ tab: t, page: null })}
            onClick={(event) => {
              if (
                event.defaultPrevented ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0
              ) {
                return;
              }
              event.preventDefault();
              aplicar({ tab: t, page: null });
            }}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-12 items-center rounded-lg px-5 text-base font-medium transition-colors",
              "moderno:h-auto moderno:min-h-11 moderno:flex-[1_0_auto] moderno:justify-center moderno:rounded-[0.5625rem] moderno:px-3.5 moderno:text-[0.90625rem] moderno:font-semibold moderno:whitespace-nowrap",
              active
                ? "bg-primary text-primary-foreground moderno:bg-card moderno:text-foreground moderno:font-bold moderno:shadow-[0_1px_2px_rgb(16_24_40/0.18)] moderno:ring-1 moderno:ring-border"
                : "bg-muted text-muted-foreground hover:text-foreground moderno:bg-transparent",
            )}
          >
            {TAB_LABELS[t]}
          </Link>
        );
      })}
    </nav>
  );
}
