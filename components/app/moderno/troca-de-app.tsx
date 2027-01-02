import Image from "next/image";

import { FIADOAPP_URL } from "@/lib/ecossistema";
import { cn } from "@/lib/utils";

const ROTULO = "Abrir o FiadoApp (mesma conta, nova aba)";

function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "ring-border inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[0.625rem] bg-white p-1 ring-1",
        className,
      )}
    >
      <Image src="/fiadoapp-logo.png" alt="" width={32} height={32} className="size-full object-contain" />
    </span>
  );
}

/**
 * Atalho para o outro app da família no modo Moderno: um cartão no pé do
 * menu lateral (computador) e um botão com a logo no topo (celular). Abre em
 * nova aba, na mesma conta, como o `AppSwitcher` dos outros modos.
 */
export function TrocaDeApp({ compacto }: { compacto?: boolean }) {
  if (compacto) {
    return (
      <a
        href={FIADOAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ROTULO}
        className="bg-card ring-input hover:bg-muted inline-flex size-11 shrink-0 items-center justify-center rounded-[0.75rem] ring-1 ring-inset"
      >
        <Logo className="size-7 rounded-md p-0.5 ring-0" />
      </a>
    );
  }
  return (
    <a
      href={FIADOAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ROTULO}
      className="bg-muted hover:bg-trilho flex items-center gap-3 rounded-[0.75rem] p-3 transition-colors"
    >
      <Logo className="size-10" />
      <span className="flex min-w-0 flex-col text-sm leading-tight font-semibold">
        Ir para o FiadoApp
        <small className="text-muted-foreground text-[0.8125rem] font-medium">
          vendas a prazo, na mesma conta
        </small>
      </span>
    </a>
  );
}
