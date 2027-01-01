"use client";

import { useEffect, useRef, useState } from "react";

import { algarismosDePartida } from "@/lib/dashboard/painel-contas";
import { cn } from "@/lib/utils";

const FITA = "0123456789".split("");

/**
 * Valor cujos algarismos rolam até o número novo quando ele muda (o período
 * do painel, por exemplo). Só os algarismos que mudaram se mexem, e a posição
 * de cada um é contada pela direita: as unidades continuam unidades quando o
 * número cresce. O leitor de tela ouve o valor inteiro, uma vez; a animação é
 * só visual. Com "reduzir movimento", a regra global do app zera a transição.
 */
export function NumeroRolante({
  valor,
  className,
}: {
  valor: string;
  className?: string;
}) {
  const raiz = useRef<HTMLSpanElement>(null);
  // Estado derivado da prop: guarda de onde os algarismos partem quando o
  // valor muda. Na primeira vez não há partida, e nada rola.
  const [atual, setAtual] = useState(valor);
  const [anterior, setAnterior] = useState<string | null>(null);
  if (valor !== atual) {
    setAnterior(atual);
    setAtual(valor);
  }
  const partida = algarismosDePartida(valor, anterior);

  useEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const fitas = el.querySelectorAll<HTMLElement>("[data-para]");
    // Garante que a posição de partida foi desenhada antes de mudar.
    void el.getBoundingClientRect();
    fitas.forEach((fita) => fita.style.setProperty("--d", fita.dataset.para ?? "0"));
  }, [valor]);

  const letras = Array.from(valor);
  return (
    <span ref={raiz} className={cn("inline-flex items-end whitespace-nowrap", className)}>
      <span className="sr-only">{valor}</span>
      <span aria-hidden="true" className="inline-flex items-end">
        {letras.map((c, i) => {
          // A chave é a posição contada da direita: unidades continuam
          // unidades quando o número ganha um dígito.
          const chave = letras.length - i;
          if (c < "0" || c > "9") {
            return (
              <span key={chave} className="whitespace-pre">
                {c}
              </span>
            );
          }
          return (
            <span key={chave} className="inline-block h-[1.15em] overflow-hidden leading-[1.15]">
              <span
                data-para={c}
                style={{ "--d": partida[i] } as React.CSSProperties}
                className="flex flex-col transition-transform duration-[450ms] ease-[cubic-bezier(.2,.8,.2,1)] [transform:translateY(calc(var(--d)*-1.15em))]"
              >
                {FITA.map((d) => (
                  <span key={d} className="block h-[1.15em] text-center leading-[1.15]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
