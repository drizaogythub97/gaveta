"use client";

import { useFiltroNav } from "@/lib/hooks/use-filtro-nav";
import { cn } from "@/lib/utils";

import { m } from "./estilos";

/**
 * Chips de várias escolhas que filtram por um parâmetro repetido da URL
 * (`?tag=a&tag=b`), no desenho do Moderno. "Todas" limpa o filtro; cada
 * chip liga e desliga a sua opção (as marcadas somam, como na lista suspensa
 * dos outros modos). Segue a regra do sistema: URL + transição.
 */
export function ChipsMulti({
  param,
  rotulo,
  opcoes,
  selecionados,
  textoTodos,
}: {
  param: string;
  rotulo: string;
  opcoes: { value: string; label: string }[];
  selecionados: string[];
  textoTodos: string;
}) {
  const { pendente, aplicar } = useFiltroNav();

  function alternar(valor: string) {
    const proximo = selecionados.includes(valor)
      ? selecionados.filter((v) => v !== valor)
      : [...selecionados, valor];
    aplicar({ [param]: proximo.length ? proximo : null, page: null });
  }

  return (
    <div
      role="group"
      aria-label={rotulo}
      aria-busy={pendente}
      // No celular a fileira desliza de lado (como no protótipo); no
      // computador quebra linha.
      className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      <button
        type="button"
        aria-pressed={selecionados.length === 0}
        onClick={() => aplicar({ [param]: null, page: null })}
        className={selecionados.length === 0 ? m.chipAtivo : m.chip}
      >
        {textoTodos}
      </button>
      {opcoes.map((opcao) => {
        const ativo = selecionados.includes(opcao.value);
        return (
          <button
            key={opcao.value}
            type="button"
            aria-pressed={ativo}
            onClick={() => alternar(opcao.value)}
            className={cn(ativo ? m.chipAtivo : m.chip)}
          >
            {opcao.label}
          </button>
        );
      })}
    </div>
  );
}
