"use client";

import {
  Boxes,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Lock,
  Package,
  PackagePlus,
  Receipt,
  Search,
  Settings,
  ShoppingCart,
  Truck,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import {
  buscarNoCatalogo,
  type ResultadoCatalogo,
} from "@/app/(app)/buscar-tudo/actions";
import { sugerir } from "@/lib/db/busca";
import { formatBRL } from "@/lib/products/format";
import { cn } from "@/lib/utils";

type Destino = {
  href: string;
  rotulo: string;
  Icone: LucideIcon;
  /** Outras palavras que levam a este destino ("vender", "fechar"...). */
  palavras: string;
};

const ACOES: Destino[] = [
  { href: "/caixa", rotulo: "Vender na frente de caixa", Icone: ShoppingCart, palavras: "caixa venda registrar bipar" },
  { href: "/produtos/novo", rotulo: "Cadastrar produto", Icone: PackagePlus, palavras: "novo produto item catalogo" },
  { href: "/caixa/sessao", rotulo: "Abrir, fechar ou conferir o caixa", Icone: Lock, palavras: "sangria suprimento gaveta dinheiro troco fechamento" },
  { href: "/estoque/compras/nova", rotulo: "Lançar nota de compra", Icone: Truck, palavras: "entrada fornecedor compra nota fiscal" },
  { href: "/financeiro?tab=despesas", rotulo: "Anotar despesa", Icone: Wallet, palavras: "conta gasto aluguel luz" },
  { href: "/financeiro?tab=fechamento", rotulo: "Ver o fechamento", Icone: FileText, palavras: "lucro custo resultado repor" },
  { href: "/estoque/movimentacoes", rotulo: "Movimentações do estoque", Icone: Boxes, palavras: "ajuste historico entrada saida" },
];

const TELAS: Destino[] = [
  { href: "/dashboard", rotulo: "Painel", Icone: LayoutDashboard, palavras: "inicio resumo faturamento" },
  { href: "/caixa", rotulo: "Frente de caixa", Icone: ShoppingCart, palavras: "vender pdv" },
  { href: "/produtos", rotulo: "Produtos", Icone: Package, palavras: "catalogo preco" },
  { href: "/estoque", rotulo: "Estoque", Icone: Boxes, palavras: "acabando quantidade" },
  { href: "/financeiro", rotulo: "Financeiro", Icone: Receipt, palavras: "vendas despesas relatorio" },
  { href: "/preferencias", rotulo: "Preferências", Icone: Settings, palavras: "tema modo escuro taxas marca logo comprovante configuracoes" },
  { href: "/minha-conta", rotulo: "Minha conta", Icone: UserRound, palavras: "senha email perfil" },
];

const textoDe = (d: Destino) => `${d.rotulo} ${d.palavras}`;

/**
 * "Buscar tudo" do modo Moderno: uma busca só acha produto, ação e tela, com a
 * mesma regra das outras (sem acento, por pedaço do nome, com erro de
 * digitação). Abre pela lupa do topo ou por Ctrl+K; Enter abre o primeiro
 * resultado. É um atalho a mais: as buscas de cada tela continuam.
 */
export function BuscarTudo() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const relogio = useRef<number | undefined>(undefined);
  const pedido = useRef(0);
  const [q, setQ] = useState("");
  const [catalogo, setCatalogo] = useState<ResultadoCatalogo | null>(null);
  const [buscando, startTransition] = useTransition();
  const router = useRouter();
  const idTitulo = useId();

  useEffect(() => {
    function atalho(evento: KeyboardEvent) {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        setQ("");
        setCatalogo(null);
        dialogo.current?.showModal();
        campo.current?.focus();
      }
    }
    document.addEventListener("keydown", atalho);
    return () => document.removeEventListener("keydown", atalho);
  }, []);

  function abrir() {
    setQ("");
    setCatalogo(null);
    dialogo.current?.showModal();
    campo.current?.focus();
  }

  function fechar() {
    window.clearTimeout(relogio.current);
    dialogo.current?.close();
  }

  function digitar(valor: string) {
    setQ(valor);
    window.clearTimeout(relogio.current);
    const termo = valor.trim();
    if (termo.length < 2) {
      setCatalogo(null);
      return;
    }
    const meu = ++pedido.current;
    relogio.current = window.setTimeout(() => {
      startTransition(async () => {
        const achados = await buscarNoCatalogo(termo);
        // Só vale a resposta da última tecla: uma lenta não apaga a certa.
        if (meu === pedido.current) setCatalogo(achados);
      });
    }, 200);
  }

  const termo = q.trim();
  const acoes = termo ? sugerir(ACOES, termo, textoDe, 4) : ACOES.slice(0, 5);
  const telas = termo ? sugerir(TELAS, termo, textoDe, 4) : [];
  const produtos = termo.length >= 2 ? (catalogo?.itens ?? []) : [];
  const primeiro =
    produtos[0] ? `/produtos/${produtos[0].id}/editar` : (acoes[0]?.href ?? telas[0]?.href);
  const nada = termo.length >= 2 && !buscando && catalogo !== null && !produtos.length && !acoes.length && !telas.length;

  const itemCls =
    "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-muted focus-visible:bg-muted";

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        aria-label="Buscar tudo"
        aria-keyshortcuts="Control+K"
        className="bg-card ring-input text-muted-foreground hover:text-foreground inline-flex size-11 items-center justify-center gap-3 rounded-lg ring-1 sm:w-64 sm:justify-start sm:px-3 lg:w-80"
      >
        <Search aria-hidden="true" className="size-5 shrink-0" />
        <span className="hidden flex-1 truncate text-sm sm:inline">Buscar produto, ação ou tela</span>
        <kbd className="ring-input hidden rounded px-1.5 py-0.5 font-sans text-xs ring-1 sm:inline">Ctrl K</kbd>
      </button>

      <dialog
        ref={dialogo}
        aria-labelledby={idTitulo}
        onClick={(e) => {
          // Clique no fundo escurecido (fora da caixa) fecha.
          if (e.target === dialogo.current) fechar();
        }}
        onClose={() => window.clearTimeout(relogio.current)}
        className="bg-card text-foreground ring-border m-0 mx-auto mt-[8vh] w-[min(40rem,calc(100%-1.5rem))] max-w-none rounded-xl p-0 shadow-xl ring-1 backdrop:bg-black/50 max-sm:mt-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:rounded-none"
      >
        <div className="flex max-h-[80vh] flex-col max-sm:h-full max-sm:max-h-none">
          <h2 id={idTitulo} className="sr-only">
            Buscar tudo
          </h2>
          <div className="border-border flex items-center gap-2 border-b p-3">
            {/* O foco aparece na moldura do campo. O contorno global do app
                (`*:focus-visible`, fora das camadas do Tailwind) desenharia
                um segundo retângulo dentro dela: por isso o estilo direto. */}
            <div className="ring-input focus-within:ring-primary flex min-h-12 flex-1 items-center gap-2 rounded-lg px-3 ring-1 focus-within:ring-2">
              <Search aria-hidden="true" className="text-muted-foreground size-5 shrink-0" />
              <input
                ref={campo}
                value={q}
                onChange={(e) => digitar(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && primeiro) {
                    e.preventDefault();
                    fechar();
                    router.push(primeiro);
                  }
                }}
                placeholder="Produto, código, ação ou tela"
                aria-label="Buscar produto, ação ou tela"
                autoComplete="off"
                enterKeyHint="go"
                style={{ outline: "none" }}
                className="min-w-0 flex-1 bg-transparent text-base"
              />
            </div>
            <button
              type="button"
              onClick={fechar}
              aria-label="Fechar a busca"
              className="hover:bg-muted inline-flex size-11 items-center justify-center rounded-lg"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2" aria-live="polite">
            {produtos.length ? (
              <section className="mb-2">
                <h3 className="text-muted-foreground px-3 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase">
                  Produtos{catalogo?.parecidos ? " · nome parecido" : ""}
                </h3>
                <ul>
                  {produtos.map((p) => (
                    <li key={p.id}>
                      <Link href={`/produtos/${p.id}/editar`} onClick={fechar} className={itemCls}>
                        <Package aria-hidden="true" className="text-muted-foreground size-5 shrink-0" />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate font-medium">{p.nome}</span>
                          <span className="text-muted-foreground text-sm">
                            {p.estoque === null ? "sob demanda" : `${p.estoque} em estoque`}
                          </span>
                        </span>
                        <span className="font-semibold tabular-nums">{formatBRL(p.preco)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {acoes.length ? (
              <section className="mb-2">
                <h3 className="text-muted-foreground px-3 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase">
                  Ações
                </h3>
                <ul>
                  {acoes.map((d) => (
                    <li key={d.href + d.rotulo}>
                      <Link href={d.href} onClick={fechar} className={itemCls}>
                        <d.Icone aria-hidden="true" className="text-primary size-5 shrink-0" />
                        <span className="flex-1 font-medium">{d.rotulo}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {telas.length ? (
              <section className="mb-2">
                <h3 className="text-muted-foreground px-3 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase">
                  Telas
                </h3>
                <ul>
                  {telas.map((d) => (
                    <li key={d.href}>
                      <Link href={d.href} onClick={fechar} className={itemCls}>
                        <d.Icone aria-hidden="true" className="text-muted-foreground size-5 shrink-0" />
                        <span className="flex-1 font-medium">{d.rotulo}</span>
                        <ChevronRight aria-hidden="true" className="text-muted-foreground size-4" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {nada ? (
              <p className="text-muted-foreground px-3 py-6 text-center">
                Nada encontrado para &ldquo;{termo}&rdquo;.
              </p>
            ) : null}
            {buscando && termo.length >= 2 ? (
              <p className="text-muted-foreground px-3 py-2 text-sm">Procurando no catálogo…</p>
            ) : null}
          </div>

          <p
            className={cn(
              "text-muted-foreground border-border border-t px-4 py-3 text-sm",
              "max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
            )}
          >
            Acha sem acento, por pedaço do nome e até com uma letra trocada. Enter abre o primeiro resultado.
          </p>
        </div>
      </dialog>
    </>
  );
}
