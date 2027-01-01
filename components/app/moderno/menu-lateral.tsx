"use client";

import {
  Boxes,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITENS = [
  { href: "/dashboard", label: "Painel", Icon: LayoutDashboard },
  { href: "/caixa", label: "Frente de caixa", Icon: ShoppingCart },
  { href: "/produtos", label: "Produtos", Icon: Package },
  { href: "/estoque", label: "Estoque", Icon: Boxes },
  { href: "/financeiro", label: "Financeiro", Icon: Receipt },
  { href: "/configuracoes", label: "Configurações", Icon: Settings },
] as const;

// Rotas de configurações que vivem fora de /configuracoes mas pertencem à aba.
const CONFIG_ROTAS = ["/preferencias", "/minha-conta", "/ecossistema"] as const;

function ativo(pathname: string, href: string): boolean {
  return (
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === "/configuracoes" &&
      CONFIG_ROTAS.some((rota) => pathname === rota || pathname.startsWith(`${rota}/`)))
  );
}

/** Menu lateral do modo Moderno no computador: os nomes sempre à vista. */
export function MenuLateral() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navegação principal">
      <ul className="flex flex-col gap-0.5">
        {ITENS.map(({ href, label, Icon }) => {
          const atual = ativo(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={atual ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-base font-medium transition-colors",
                  atual
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Botão de ação do topo (computador); some na própria frente de caixa. */
export function AcaoPrincipal() {
  const pathname = usePathname();
  if (pathname === "/caixa" || pathname.startsWith("/caixa/")) return null;
  return (
    <Link
      href="/caixa"
      className="bg-primary text-primary-foreground hover:bg-primary/90 hidden h-11 shrink-0 items-center gap-2 rounded-lg px-4 text-base font-semibold lg:inline-flex"
    >
      <ShoppingCart aria-hidden="true" className="size-5" />
      Abrir a frente de caixa
    </Link>
  );
}
