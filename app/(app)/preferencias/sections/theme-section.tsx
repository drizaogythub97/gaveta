"use client";

import { Moon, Sun } from "lucide-react";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Theme } from "@/lib/theme/theme";

import { saveTheme } from "../actions";

type Props = { currentTheme: Theme };

export function ThemeSection({ currentTheme }: Props) {
  const [pending, startTransition] = useTransition();

  function handleSelect(theme: Theme) {
    if (theme === currentTheme) return;
    startTransition(async () => {
      // Aplica imediato no cliente (UX) e dispara persistência no servidor.
      if (theme === "dark") {
        document.documentElement.classList.add("dark");
        document.documentElement.style.colorScheme = "dark";
      } else {
        document.documentElement.classList.remove("dark");
        document.documentElement.style.colorScheme = "light";
      }
      await saveTheme(theme);
    });
  }

  const options: { value: Theme; label: string; Icon: typeof Sun }[] = [
    { value: "light", label: "Claro", Icon: Sun },
    { value: "dark", label: "Escuro", Icon: Moon },
  ];

  return (
    <section
      aria-labelledby="theme-heading"
      className="ring-foreground/10 bg-card flex flex-col gap-4 minimal:max-sm:p-4 rounded-xl p-5 ring-1"
    >
      <header>
        <h2 id="theme-heading" className="minimal:max-sm:text-lg text-xl font-semibold">
          Tema
        </h2>
        <p className="text-muted-foreground text-base">
          Escolha entre fundo claro (padrão) ou escuro para reduzir o brilho da
          tela.
        </p>
      </header>
      <div
        role="radiogroup"
        aria-label="Tema da interface"
        // Moderno: um segmentado (trilho cinza, o escolhido em cartão branco).
        className="moderno:gap-0.5 moderno:rounded-[0.75rem] moderno:bg-trilho moderno:p-[3px] grid grid-cols-2 gap-3 sm:max-w-md"
      >
        {options.map(({ value, label, Icon }) => {
          const active = currentTheme === value;
          return (
            <Button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={pending}
              onClick={() => handleSelect(value)}
              variant={active ? "default" : "outline"}
              className={cn(
                "moderno:h-11 moderno:rounded-[0.5625rem] moderno:border-0 h-14 gap-2 text-base",
                active
                  ? "moderno:bg-card moderno:text-foreground moderno:shadow-[0_1px_2px_rgb(16_24_40/0.18)] moderno:ring-1 moderno:ring-border moderno:hover:bg-card"
                  : "moderno:bg-transparent moderno:text-muted-foreground moderno:hover:text-foreground",
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </Button>
          );
        })}
      </div>
    </section>
  );
}
