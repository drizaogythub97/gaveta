"use client";

import { LayoutDashboard, LayoutGrid, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  gravarModoNoNavegador,
  trocaPedeServidor,
  type UiMode,
} from "@/lib/ui-mode/modos";
import { cn } from "@/lib/utils";

type Props = {
  /** null = nunca escolheu (o padrão efetivo é "simples"). */
  initialMode: UiMode | null;
};

const OPCOES: {
  value: UiMode;
  label: string;
  descricao: string;
  Icon: typeof Smartphone;
}[] = [
  {
    value: "simples",
    label: "Simples",
    descricao: "Botões grandes e menu sempre visível no celular.",
    Icon: LayoutGrid,
  },
  {
    value: "minimalista",
    label: "Minimalista",
    descricao: "Visual compacto no celular, com a barra de navegação embaixo.",
    Icon: Smartphone,
  },
  {
    value: "moderno",
    label: "Moderno",
    descricao:
      "Painel em blocos, números que rolam e uma busca só para tudo. Muda também o computador.",
    Icon: LayoutDashboard,
  },
];

/**
 * Modo de exibição, escolhido por aparelho (cookie, como o tema): cada
 * aparelho do usuário pode ter o seu, e não vai para o perfil de propósito.
 * Simples e Minimalista mudam só o CSS do celular, então o atributo no <html>
 * aplica na hora. O Moderno troca também a casca e o painel, que o servidor
 * desenha: entrar ou sair dele pede uma nova renderização.
 */
export function UiModeSection({ initialMode }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<UiMode>(initialMode ?? "simples");
  const [pendente, startTransition] = useTransition();

  function handleSelect(novo: UiMode) {
    if (novo === mode) return;
    const pedeServidor = trocaPedeServidor(mode, novo);
    setMode(novo);
    gravarModoNoNavegador(novo);
    if (pedeServidor) startTransition(() => router.refresh());
  }

  return (
    <section
      aria-labelledby="ui-mode-heading"
      aria-busy={pendente || undefined}
      className="ring-foreground/10 bg-card flex flex-col gap-4 rounded-xl p-5 ring-1"
    >
      <header className="minimal:max-sm:border-b minimal:max-sm:border-border/60 minimal:max-sm:pb-3">
        <h2
          id="ui-mode-heading"
          className="minimal:max-sm:text-base text-xl font-semibold"
        >
          Modo de exibição
        </h2>
        <p className="minimal:max-sm:text-sm text-muted-foreground text-base">
          Vale só neste aparelho. No computador, Simples e Minimalista ficam
          iguais; o Moderno muda também o computador.
        </p>
      </header>
      <div
        role="radiogroup"
        aria-label="Modo de exibição"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {OPCOES.map(({ value, label, descricao, Icon }) => {
          const active = mode === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => handleSelect(value)}
              className={cn(
                "flex min-h-14 items-start gap-3 rounded-xl p-4 text-left ring-1 transition-colors focus-visible:ring-2",
                active
                  ? "bg-primary text-primary-foreground ring-primary"
                  : "bg-card ring-input hover:bg-muted",
              )}
            >
              <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <span className="flex flex-col gap-0.5">
                <span className="minimal:max-sm:text-base text-lg font-semibold">
                  {label}
                </span>
                <span
                  className={cn(
                    "text-sm",
                    active ? "text-primary-foreground/90" : "text-muted-foreground",
                  )}
                >
                  {descricao}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
