"use client";

import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  ScanBarcode,
  Trash2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";

import { Button } from "@/components/ui/button";
import { PARCELAS_OPCOES } from "@/lib/caixa/parcelas";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  digitsToBRL,
  digitsToNumber,
  formatBRL,
  parseDecimalPtBR,
  sanitizeDigits,
} from "@/lib/products/format";
import { computeFeeAmount, type PaymentFees } from "@/lib/preferences/types";
import type { Product, ProductTag, SaleItemInput } from "@/lib/types/db";
import { cn } from "@/lib/utils";

import { FiadoappBadge } from "@/components/app/fiadoapp-badge";
import { m } from "@/components/app/moderno/estilos";
import { Cabecalho } from "@/components/app/moderno/pecas";
import loaderStyles from "@/components/app/gaveta-loader.module.css";
import { BarcodeCameraButton } from "@/components/app/barcode-camera-button";

import { criarTag } from "../produtos/actions";
import { Desconto, FormasDePagamento, ItensDaVenda } from "./caixa-moderno";
import { ProdutoNaoEncontrado } from "./produto-nao-encontrado";
import {
  isDesktop,
  useEmissorComprovante,
} from "@/components/receipt/emissor-comprovante";
import { useClientFlag } from "@/lib/hooks/use-client-flag";

import {
  findProductByCode,
  type PaymentMethod,
  registerSale,
  searchProductsByName,
} from "./actions";
import { registrarVendaFiado, type FiadoCliente } from "./fiado-actions";
import { FiadoClienteCombobox } from "./fiado-cliente-combobox";

/** Forma de pagamento do caixa + a venda a prazo (ponte FiadoApp, opt-in). */
type PosPaymentMethod = PaymentMethod | "fiado";

type CartItem = {
  key: string;
  product_id: string | null;
  name: string;
  unit_price: number;
  quantity: number;
};

type Feedback =
  | { kind: "success"; message: string }
  | { kind: "error"; message: string }
  | null;

const PAYMENT_METHODS: ReadonlyArray<{ value: PaymentMethod; label: string }> =
  [
    { value: "dinheiro", label: "Dinheiro" },
    { value: "pix", label: "Pix" },
    { value: "debito", label: "Cartão de débito" },
    { value: "credito_avista", label: "Cartão de crédito à vista" },
    { value: "credito_parcelado", label: "Cartão de crédito parcelado" },
    { value: "vale", label: "Vale alimentação / refeição" },
  ];

// As opções vêm de `lib/caixa/parcelas.ts`: a tela não pode oferecer o que o
// servidor recusa (achado F).
const INSTALLMENT_OPTIONS = PARCELAS_OPCOES;

function makeKey() {
  return Math.random().toString(36).slice(2, 10);
}

function toItem(product: Product): CartItem {
  return {
    key: makeKey(),
    product_id: product.id,
    name: product.name,
    unit_price: product.price,
    quantity: 1,
  };
}

export function PosClient({
  fees,
  fiadoPdvAtivo = false,
  tags,
  moderno,
}: {
  fees: PaymentFees;
  fiadoPdvAtivo?: boolean;
  /** Categorias já criadas — o cadastro no caixa nasce com elas. */
  tags: ProductTag[];
  /**
   * Modo Moderno: a mesma venda, com o desenho do protótipo aprovado
   * (cabeçalho com as ações do caixa, pagamento em botões, total fixo no
   * rodapé do celular). Sem ele, a tela é a de sempre.
   */
  moderno?: { sub: string; acoes: React.ReactNode };
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  // A lista CRESCE: categoria criada no cadastro de um produto vira opção
  // para o próximo, sem recarregar a tela (mesmo padrão da entrada por nota).
  const [tagsDisponiveis, setTagsDisponiveis] = useState<ProductTag[]>(tags);

  /**
   * Termo que a pessoa buscou e não existe no catálogo. Enquanto está
   * preenchido, a tela mostra as duas saídas (cadastrar ou vender avulso) —
   * ver `produto-nao-encontrado.tsx`.
   */
  const [naoEncontrado, setNaoEncontrado] = useState<string | null>(null);
  // "Item avulso" pedido direto (botão do Moderno), sem busca antes.
  const [avulsoDireto, setAvulsoDireto] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<PosPaymentMethod>("dinheiro");
  const [installments, setInstallments] = useState<number>(2);
  const [fiadoCliente, setFiadoCliente] = useState<FiadoCliente | null>(null);
  const [paidDigits, setPaidDigits] = useState("");
  const [discountDigits, setDiscountDigits] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [isRegistering, startRegister] = useTransition();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [printSaleId, setPrintSaleId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const printPromptRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<HTMLDivElement>(null);
  const fetchSeq = useRef(0);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, []);

  // Modo tela cheia (Fullscreen API) com atalho seguro para o scanner.
  const toggleFullscreen = useCallback(() => {
    const el = posRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void el.requestFullscreen().catch(() => {});
    }
    // Mantém o foco no campo para o leitor de código continuar funcionando.
    setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // Alt+Shift+F: o leitor de código (keyboard wedge) nunca emite
      // modificadores, então este atalho não dispara ao bipar um produto.
      if (e.altKey && e.shiftKey && (e.key === "F" || e.key === "f")) {
        e.preventDefault();
        toggleFullscreen();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleFullscreen]);

  function refocus() {
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  // Foca o botão "Sim" ao abrir o convite de impressão (acessibilidade).
  useEffect(() => {
    if (printSaleId) {
      setTimeout(() => {
        printPromptRef.current
          ?.querySelector<HTMLButtonElement>("[data-print-yes]")
          ?.focus();
      }, 0);
    }
  }, [printSaleId]);

  // Celular: emite o comprovante direto (share nativo de PNG/PDF), sem aba
  // de preview. Desktop segue abrindo o preview com auto-print.
  const celular = useClientFlag(() => !isDesktop());
  const { emitir, node: emissorNode } = useEmissorComprovante({
    onErro: (mensagem) => setFeedback({ kind: "error", message: mensagem }),
  });

  function closePrintPrompt() {
    setPrintSaleId(null);
    refocus();
  }

  function confirmPrint() {
    if (printSaleId) {
      // SEM "noopener": o botão Fechar do preview usa window.close(), que
      // exige opener (mesma origem; bug corrigido igual no FiadoApp).
      window.open(`/comprovante/${printSaleId}`, "_blank");
    }
    closePrintPrompt();
  }

  function emitirDoCaixa(formato: "pdf" | "imagem") {
    const saleId = printSaleId;
    closePrintPrompt();
    if (saleId) void emitir(saleId, formato);
  }

  function clearManual() {
    setNaoEncontrado(null);
    setAvulsoDireto(false);
  }

  function addProductToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((it) => it.product_id === product.id);
      if (existing) {
        return prev.map((it) =>
          it.key === existing.key ? { ...it, quantity: it.quantity + 1 } : it,
        );
      }
      return [...prev, toItem(product)];
    });
    setQuery("");
    setSuggestions([]);
    setIsSearching(false);
    clearManual();
    refocus();
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    setFeedback(null);
    if (naoEncontrado) clearManual();

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    const term = value.trim();
    if (term.length === 0) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }
    // Indica imediatamente que o sistema está procurando enquanto se digita.
    setIsSearching(true);
    const seq = ++fetchSeq.current;
    debounceTimer.current = setTimeout(async () => {
      const result = await searchProductsByName(term);
      if (seq === fetchSeq.current) {
        setSuggestions(result);
        setIsSearching(false);
      }
    }, 220);
  }

  async function submitCode(rawTerm: string) {
    const term = rawTerm.trim();
    if (term.length === 0) return;
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    fetchSeq.current++;
    setIsSearching(true);

    const product = await findProductByCode(term);
    setIsSearching(false);
    if (product) {
      addProductToCart(product);
      return;
    }

    setQuery(term);
    setSuggestions([]);
    setNaoEncontrado(term);
    setFeedback(null);
  }

  function handleSubmitQuery() {
    return submitCode(query);
  }

  function handleScannerDetect(code: string) {
    void submitCode(code);
  }

  async function criarCategoria(nome: string) {
    const resultado = await criarTag(nome);
    if (resultado.tag) {
      const criada = resultado.tag;
      setTagsDisponiveis((anteriores) =>
        anteriores.some((t) => t.id === criada.id)
          ? anteriores
          : [...anteriores, criada].sort((a, b) =>
              a.name.localeCompare(b.name, "pt-BR"),
            ),
      );
    }
    return resultado;
  }

  /** Item avulso: sem produto por trás, como sempre foi. */
  function adicionarAvulso(nome: string, valor: number, quantidade: number) {
    setCart((prev) => [
      ...prev,
      {
        key: makeKey(),
        product_id: null,
        name: nome,
        unit_price: valor,
        quantity: quantidade,
      },
    ]);
    setQuery("");
    clearManual();
    setFeedback(null);
    refocus();
  }

  /** Produto cadastrado na hora: entra no carrinho já vinculado. */
  function adicionarCadastrado(produto: Product, quantidade: number) {
    setCart((prev) => [...prev, { ...toItem(produto), quantity: quantidade }]);
    setQuery("");
    setSuggestions([]);
    clearManual();
    setFeedback({
      kind: "success",
      message: `“${produto.name}” foi cadastrado e entrou na venda.`,
    });
    refocus();
  }

  function updateQuantity(key: string, delta: number) {
    setCart((prev) =>
      prev
        .map((it) =>
          it.key === key
            ? { ...it, quantity: Math.max(0, it.quantity + delta) }
            : it,
        )
        .filter((it) => it.quantity > 0),
    );
  }

  function setQuantity(key: string, raw: string) {
    const n = parseDecimalPtBR(raw);
    if (!Number.isFinite(n) || n < 0) return;
    setCart((prev) =>
      prev.map((it) => (it.key === key ? { ...it, quantity: n } : it)),
    );
  }

  function removeItem(key: string) {
    setCart((prev) => prev.filter((it) => it.key !== key));
  }

  const subtotal = cart.reduce(
    (sum, it) => sum + Math.round(it.unit_price * it.quantity * 100) / 100,
    0,
  );

  // Desconto no total da venda (R$), nunca maior que o subtotal.
  const rawDiscount = digitsToNumber(discountDigits);
  const discount = Math.min(
    Math.max(0, Math.round(rawDiscount * 100) / 100),
    Math.round(subtotal * 100) / 100,
  );
  const total = Math.round((subtotal - discount) * 100) / 100;

  const isCash = paymentMethod === "dinheiro";
  const isInstallment = paymentMethod === "credito_parcelado";
  const isFiado = paymentMethod === "fiado";
  const paidAmount = isCash ? digitsToNumber(paidDigits) : 0;
  const changeAmount = Math.round((paidAmount - total) * 100) / 100;
  const showChange = isCash && paidDigits.length > 0 && cart.length > 0;
  const enoughCash = !isCash || paidAmount >= total || cart.length === 0;

  const effectiveInstallments = isInstallment ? installments : null;
  // Venda a prazo não tem taxa de cartão — o dinheiro entra depois, no fiado.
  const feeAmount = isFiado
    ? 0
    : computeFeeAmount(
        total,
        paymentMethod as PaymentMethod,
        effectiveInstallments,
        fees,
      );
  const netAmount = Math.round((total - feeAmount) * 100) / 100;
  const installmentValue =
    isInstallment && installments > 0
      ? Math.round((total / installments) * 100) / 100
      : 0;

  function resetVenda() {
    setCart([]);
    setQuery("");
    clearManual();
    setSuggestions([]);
    setPaymentMethod("dinheiro");
    setInstallments(2);
    setPaidDigits("");
    setDiscountDigits("");
    setFiadoCliente(null);
  }

  function handleRegister() {
    if (cart.length === 0) {
      setFeedback({
        kind: "error",
        message: "Adicione ao menos um item à venda.",
      });
      return;
    }
    const items: SaleItemInput[] = cart.map((it) => ({
      product_id: it.product_id,
      name: it.name,
      unit_price: it.unit_price,
      quantity: Math.round(it.quantity * 1000) / 1000,
    }));

    // ── Venda a prazo (Fiado) ─────────────────────────────────────────
    if (isFiado) {
      if (!fiadoCliente) {
        setFeedback({
          kind: "error",
          message: "Escolha o cliente da venda a prazo.",
        });
        return;
      }
      startRegister(async () => {
        const result = await registrarVendaFiado(items, fiadoCliente.id, null);
        if (result.ok) {
          const nome = fiadoCliente.nome;
          resetVenda();
          setFeedback({
            kind: "success",
            message: `Venda a prazo de ${nome} registrada no FiadoApp! Total ${formatBRL(total)}.`,
          });
          setPrintSaleId(result.saleId);
        } else {
          setFeedback({ kind: "error", message: result.error });
        }
      });
      return;
    }

    // ── Venda normal do caixa ─────────────────────────────────────────
    if (isCash && paidAmount < total) {
      setFeedback({
        kind: "error",
        message: "Valor recebido é menor que o total.",
      });
      return;
    }
    const changeMessage =
      isCash && changeAmount > 0 ? ` Troco: ${formatBRL(changeAmount)}.` : "";
    startRegister(async () => {
      // `feeAmount` fica só na tela, como estimativa: quem calcula e grava a
      // taxa é o banco (achado C).
      const result = await registerSale(
        items,
        paymentMethod as PaymentMethod,
        effectiveInstallments,
        discount,
      );
      if (result.ok) {
        resetVenda();
        // A confirmação usa o que o BANCO gravou, não a estimativa da tela:
        // se o cadastro de taxas mudou depois que esta tela carregou, os
        // dois números discordam, e quem manda é o que ficou gravado.
        const taxaGravada = result.feeAmount;
        const liquido = Math.round((result.total - taxaGravada) * 100) / 100;
        const feeMessage =
          taxaGravada > 0
            ? ` Taxa: ${formatBRL(taxaGravada)}. Líquido: ${formatBRL(liquido)}.`
            : "";
        setFeedback({
          kind: "success",
          message: `Venda registrada! Total ${formatBRL(result.total)}.${changeMessage}${feeMessage}`,
        });
        // Oferece a impressão do comprovante da venda recém-registrada.
        setPrintSaleId(result.saleId);
      } else {
        setFeedback({ kind: "error", message: result.error });
      }
    });
  }

  // Convite de impressão depois da venda (os dois desenhos usam o mesmo).
  const printPrompt = (
      <div
        ref={printPromptRef}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-prompt-title"
        onKeyDown={(e) => {
          if (e.key === "Escape") closePrintPrompt();
        }}
      >
        <div className="bg-card ring-foreground/10 flex w-full max-w-md flex-col gap-5 rounded-2xl p-6 ring-1">
          <div className="flex flex-col gap-2">
            <h2
              id="print-prompt-title"
              className="minimal:max-sm:text-lg text-2xl font-semibold tracking-tight"
            >
              {celular
                ? "Comprovante para o cliente?"
                : "Imprimir comprovante?"}
            </h2>
            <p className="minimal:max-sm:text-sm text-muted-foreground text-base">
              {celular
                ? "Gera o comprovante da venda e abre o compartilhamento do aparelho."
                : "Abre o comprovante da venda para impressão. Você pode ajustar o formato em Preferências."}
            </p>
          </div>
          {celular ? (
            // Celular: escolha do formato aqui mesmo; o arquivo é gerado e
            // compartilhado direto, sem aba de preview (padrão FiadoApp).
            <div className="flex flex-col gap-2">
              <Button
                data-print-yes
                type="button"
                onClick={() => emitirDoCaixa("pdf")}
                className="minimal:max-sm:h-11 minimal:max-sm:text-sm moderno:max-sm:h-12 h-14 justify-start gap-3 px-5 text-lg font-medium"
              >
                <FileText aria-hidden="true" className="size-5" />
                PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => emitirDoCaixa("imagem")}
                className="minimal:max-sm:h-11 minimal:max-sm:text-sm moderno:max-sm:h-12 h-14 justify-start gap-3 px-5 text-lg font-medium"
              >
                <ImageIcon aria-hidden="true" className="size-5" />
                Imagem (foto para enviar)
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={closePrintPrompt}
                className="minimal:max-sm:h-10 minimal:max-sm:text-sm moderno:max-sm:h-11 h-12 px-5 text-base"
              >
                Não gerar
              </Button>
            </div>
          ) : (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={closePrintPrompt}
                className="h-14 px-8 text-lg"
              >
                Não
              </Button>
              <Button
                data-print-yes
                type="button"
                onClick={confirmPrint}
                className="h-14 px-8 text-lg font-semibold"
              >
                Sim, imprimir
              </Button>
            </div>
          )}
        </div>
      </div>
  );

  function mudarForma(next: PosPaymentMethod) {
    setPaymentMethod(next);
    if (next !== "dinheiro") setPaidDigits("");
    if (next !== "fiado") setFiadoCliente(null);
  }

  const podeRegistrar = !(
    isRegistering ||
    cart.length === 0 ||
    !enoughCash ||
    (isFiado && !fiadoCliente)
  );
  const rotuloRegistrar = isRegistering
    ? "Registrando…"
    : isFiado
      ? "Registrar a prazo"
      : "Registrar venda";

  if (moderno) {
    return (
      <div
        ref={posRef}
        className={cn(
          "flex flex-col gap-3",
          isFullscreen && "bg-background fixed inset-0 z-50 overflow-y-auto p-4 lg:p-6",
        )}
      >
        <Cabecalho
          titulo="Frente de caixa"
          sub={moderno.sub}
          acoes={
            <>
              {/* No celular as ações viram só ícone (o nome fica para o leitor de tela). */}
              <div className="contents max-sm:[&>a]:size-11 max-sm:[&>a]:px-0 max-sm:[&>a>span]:sr-only">
                {moderno.acoes}
              </div>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-pressed={isFullscreen}
                aria-label={isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
                title="Atalho: Alt + Shift + F"
                className={m.botaoIcone}
              >
                {isFullscreen ? (
                  <Minimize2 aria-hidden="true" />
                ) : (
                  <Maximize2 aria-hidden="true" />
                )}
              </button>
            </>
          }
        />

        {feedback ? (
          <div
            role={feedback.kind === "error" ? "alert" : "status"}
            className={cn(
              "flex items-center gap-2 rounded-[0.75rem] px-4 py-3 text-[0.9375rem] font-semibold ring-1 ring-inset",
              feedback.kind === "success"
                ? "bg-tom-ok-fundo text-tom-ok ring-tom-ok-linha"
                : "bg-tom-perigo-fundo text-tom-perigo ring-tom-perigo-linha",
            )}
          >
            {feedback.kind === "success" ? (
              <CheckCircle2 aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
          <div className="flex flex-col gap-3">
            <section aria-labelledby="add-item-heading" className={m.bloco}>
              <h2 id="add-item-heading" className="sr-only">
                Adicionar item
              </h2>
              <label htmlFor="pos-query" className={m.rotulo}>
                Bipe o código ou digite o nome
              </label>
              {/* O foco aparece na moldura do campo; o contorno global desenharia um segundo retângulo dentro dela. */}
              <div className="ring-primary bg-card mt-1.5 flex min-h-[3.25rem] items-center gap-2.5 rounded-[0.75rem] pr-1 pl-3.5 ring-2 ring-inset focus-within:ring-[3px]">
                <ScanBarcode aria-hidden="true" className="text-muted-foreground size-5 shrink-0" />
                <input
                  ref={inputRef}
                  id="pos-query"
                  type="text"
                  autoComplete="off"
                  inputMode="text"
                  enterKeyHint="done"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSubmitQuery();
                    }
                  }}
                  style={{ outline: "none" }}
                  className="placeholder:text-muted-foreground h-12 min-w-0 flex-1 bg-transparent text-base"
                  placeholder="Ex.: 7891234567890 ou café"
                  aria-describedby="pos-query-hint"
                  disabled={isRegistering}
                />
                <BarcodeCameraButton
                  variante="icone"
                  rotulo="Ler o código com a câmera"
                  onDetect={handleScannerDetect}
                  aoFechar={refocus}
                  className="size-11 rounded-[0.625rem] border-0 bg-transparent shadow-none"
                />
              </div>
              <p id="pos-query-hint" className="text-muted-foreground mt-1.5 text-[0.8125rem]">
                O leitor USB envia o código e aperta Enter sozinho.
              </p>
              {isSearching && naoEncontrado === null ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-muted-foreground mt-1 flex items-center text-sm"
                >
                  <span aria-hidden="true" className={loaderStyles.dots}>
                    Buscando produto<span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                  <span className="sr-only">Buscando produto…</span>
                </p>
              ) : null}

              {suggestions.length > 0 && naoEncontrado === null ? (
                <ul
                  role="listbox"
                  aria-label="Sugestões de produtos"
                  className="ring-border divide-border mt-2 flex flex-col divide-y overflow-hidden rounded-[0.75rem] ring-1"
                >
                  {suggestions.map((p, i) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => addProductToCart(p)}
                        className={cn(
                          "hover:bg-muted focus-visible:bg-muted grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 px-3.5 py-2 text-left outline-none",
                          i === 0 ? "bg-marca-fundo" : "bg-card",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block font-semibold wrap-anywhere">{p.name}</span>
                          <span className="text-muted-foreground block text-[0.8125rem]">
                            {p.track_stock && p.stock_quantity !== null ? (
                              p.stock_quantity <= 5 ? (
                                <span className="text-tom-aviso font-bold">
                                  {p.stock_quantity} em estoque
                                </span>
                              ) : (
                                `${p.stock_quantity} em estoque`
                              )
                            ) : (
                              "sob demanda"
                            )}
                          </span>
                        </span>
                        <span className="font-dados text-right font-semibold tabular-nums">
                          {formatBRL(p.price)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {naoEncontrado !== null ? (
                <div className="mt-3">
                  <ProdutoNaoEncontrado
                    key={avulsoDireto ? "avulso" : naoEncontrado}
                    termo={naoEncontrado}
                    modoInicial={avulsoDireto ? "avulso" : "cadastrar"}
                    tags={tagsDisponiveis}
                    desabilitado={isRegistering}
                    aoCadastrar={adicionarCadastrado}
                    aoVenderAvulso={adicionarAvulso}
                    aoCancelar={() => {
                      clearManual();
                      refocus();
                    }}
                    aoCriarCategoria={criarCategoria}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  className={cn(m.botaoDiscreto, "mt-1.5 -ml-2.5")}
                  onClick={() => {
                    setAvulsoDireto(true);
                    setNaoEncontrado("");
                  }}
                  disabled={isRegistering}
                >
                  <Plus aria-hidden="true" />
                  Item avulso
                </button>
              )}
            </section>

            <section aria-labelledby="payment-heading" className={m.bloco}>
              <h2 id="payment-heading" className={cn(m.secao, "mb-2.5")}>
                Como o cliente vai pagar?
              </h2>
              <FormasDePagamento
                valor={paymentMethod}
                aoMudar={mudarForma}
                fiadoPdvAtivo={fiadoPdvAtivo}
                desabilitado={isRegistering}
              />
              {isCash ? (
                <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1.5">
                  <div className="flex min-w-0 flex-[1_1_9rem] flex-col gap-1.5">
                    <label htmlFor="paid-amount" className={m.rotulo}>
                      Valor recebido
                    </label>
                    <input
                      id="paid-amount"
                      type="text"
                      inputMode="numeric"
                      value={paidDigits === "" ? "" : digitsToBRL(paidDigits)}
                      onChange={(e) => setPaidDigits(sanitizeDigits(e.target.value))}
                      placeholder="R$ 0,00"
                      className={m.campo}
                    />
                  </div>
                  <p className="min-h-12 content-center text-[0.9375rem]" aria-live="polite">
                    {showChange ? (
                      changeAmount >= 0 ? (
                        <>
                          Troco{" "}
                          <strong className="font-dados text-lg tabular-nums">
                            {formatBRL(changeAmount)}
                          </strong>
                        </>
                      ) : (
                        <>
                          Faltam{" "}
                          <strong className="font-dados text-tom-perigo text-lg tabular-nums">
                            {formatBRL(Math.abs(changeAmount))}
                          </strong>
                        </>
                      )
                    ) : (
                      <span className="text-muted-foreground">Digite quanto o cliente entregou</span>
                    )}
                  </p>
                </div>
              ) : null}
              {isInstallment ? (
                <div className="mt-3 flex flex-col gap-1.5">
                  <label htmlFor="installments" className={m.rotulo}>
                    Em quantas vezes
                  </label>
                  <select
                    id="installments"
                    value={installments}
                    onChange={(e) => setInstallments(Number(e.target.value))}
                    className={m.campo}
                  >
                    {INSTALLMENT_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {cart.length > 0
                          ? `${n}x de ${formatBRL(Math.round((total / n) * 100) / 100)}`
                          : `${n}x`}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {isFiado ? (
                <div className="ring-border mt-3 flex flex-col gap-2.5 rounded-[0.75rem] p-3 ring-1 ring-inset">
                  <div className="flex items-center justify-between gap-2">
                    <span className={m.rotulo}>Cliente da venda a prazo</span>
                    <FiadoappBadge />
                  </div>
                  <FiadoClienteCombobox
                    value={fiadoCliente}
                    onChange={setFiadoCliente}
                    disabled={isRegistering}
                  />
                  <p className="text-muted-foreground text-[0.8125rem]">
                    A venda entra como fiado a receber no FiadoApp. Vencimento em 30 dias; o
                    dinheiro só conta no financeiro quando for pago lá.
                  </p>
                </div>
              ) : null}
              {feeAmount > 0 && cart.length > 0 ? (
                <p className="text-muted-foreground mt-3 text-[0.8125rem]">
                  Taxa estimada{" "}
                  <strong className="text-foreground font-semibold tabular-nums">
                    {formatBRL(feeAmount)}
                  </strong>{" "}
                  · fica com você{" "}
                  <strong className="text-foreground font-semibold tabular-nums">
                    {formatBRL(netAmount)}
                  </strong>
                </p>
              ) : null}
            </section>
          </div>

          <div className="flex flex-col gap-3 lg:sticky lg:top-[5.25rem]">
            <ItensDaVenda
              itens={cart}
              aoMudarQuantidade={updateQuantity}
              aoDigitarQuantidade={setQuantity}
              aoRemover={removeItem}
            />

            {/* Computador: o total num cartão da cor da marca, sempre à vista ao lado dos itens. */}
            <section
              aria-labelledby="total-heading"
              className="bg-primary text-primary-foreground flex flex-col rounded-2xl p-4 max-lg:hidden"
            >
              <dl className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
                <dt>Subtotal</dt>
                <dd className="text-right tabular-nums">{formatBRL(subtotal)}</dd>
                <dt>Desconto</dt>
                <dd className="text-right">
                  <Desconto
                    id="discount-amount"
                    digitos={discountDigits}
                    desconto={discount}
                    aoMudar={setDiscountDigits}
                    desabilitado={cart.length === 0}
                    claro
                  />
                </dd>
              </dl>
              <div className="mt-2 mb-3 flex items-baseline justify-between gap-3">
                <p id="total-heading" className="text-[0.9375rem]">
                  Total da venda
                </p>
                <p
                  className="font-dados text-[2.75rem] leading-[1.1] font-bold tracking-tight tabular-nums"
                  aria-live="polite"
                >
                  {formatBRL(total)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRegister}
                disabled={!podeRegistrar}
                aria-busy={isRegistering}
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 min-h-[3.25rem] w-full rounded-[0.75rem] px-5 text-base font-bold disabled:opacity-55"
              >
                {rotuloRegistrar}
              </button>
            </section>
          </div>
        </div>

        {/* Celular e tablet: o total fica preso no rodapé, acima da barra de baixo. */}
        <div aria-hidden="true" className="h-36 lg:hidden" />
        <section
          aria-label="Total da venda"
          className={cn(
            "bg-card ring-border fixed inset-x-0 z-30 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-t-2xl px-4 pt-2.5 pb-3 shadow-[0_-8px_24px_rgb(16_24_40/0.08)] ring-1 lg:hidden",
            isFullscreen ? "bottom-0" : "bottom-0 max-sm:bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))]",
          )}
        >
          <p className="text-muted-foreground col-span-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[0.8125rem]">
            <span>
              Subtotal <span className="tabular-nums">{formatBRL(subtotal)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              Desconto
              <Desconto
                id="discount-amount-celular"
                digitos={discountDigits}
                desconto={discount}
                aoMudar={setDiscountDigits}
                desabilitado={cart.length === 0}
              />
            </span>
          </p>
          <p className="flex flex-col">
            <span className="text-muted-foreground text-[0.8125rem]">Total da venda</span>
            <strong className="font-dados text-[1.75rem] leading-tight font-bold tracking-tight tabular-nums">
              {formatBRL(total)}
            </strong>
          </p>
          <button
            type="button"
            onClick={handleRegister}
            disabled={!podeRegistrar}
            aria-busy={isRegistering}
            className={cn(m.botaoPrincipal, "min-h-[3.25rem] px-5 text-base")}
          >
            {rotuloRegistrar}
          </button>
        </section>

        {printSaleId ? printPrompt : null}
        {emissorNode}
      </div>
    );
  }

  return (
    <div
      ref={posRef}
      className={cn(
        "flex flex-col gap-6",
        isFullscreen &&
          "bg-background fixed inset-0 z-50 overflow-y-auto p-4 lg:p-6",
      )}
    >
      {/* Barra de ações: título (só em tela cheia) + botão de tela cheia. */}
      <div className="flex items-center justify-between gap-3">
        {isFullscreen ? (
          <h2 className="text-2xl font-semibold tracking-tight">
            Frente de caixa
          </h2>
        ) : (
          <span aria-hidden="true" />
        )}
        <Button
          type="button"
          variant="outline"
          onClick={toggleFullscreen}
          aria-pressed={isFullscreen}
          className="h-12 gap-2 px-4 text-base"
          title="Atalho: Alt + Shift + F"
        >
          {isFullscreen ? (
            <Minimize2 aria-hidden="true" className="size-5" />
          ) : (
            <Maximize2 aria-hidden="true" className="size-5" />
          )}
          {isFullscreen ? "Sair da tela cheia" : "Tela cheia"}
        </Button>
      </div>

      {feedback ? (
        <div
          role={feedback.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-3 text-base",
            feedback.kind === "success"
              ? "bg-success/10 text-success"
              : "bg-destructive/10 text-destructive",
          )}
        >
          {feedback.kind === "success" ? (
            <CheckCircle2 aria-hidden="true" className="size-5" />
          ) : (
            <AlertCircle aria-hidden="true" className="size-5" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* lg+: duas colunas (entrada/pagamento | carrinho/total). Mobile: empilhado. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        {/* Coluna esquerda */}
        <div className="flex flex-col gap-6">
          <section
            aria-labelledby="add-item-heading"
            className="ring-foreground/10 bg-card minimal:max-sm:p-4 flex flex-col gap-4 rounded-xl p-5 ring-1"
          >
            <h2
              id="add-item-heading"
              className="minimal:max-sm:text-lg flex items-center gap-2 text-xl font-semibold"
            >
              <ScanBarcode aria-hidden="true" className="size-6" />
              Adicionar item
            </h2>
            <div className="flex flex-col gap-2">
              <Label htmlFor="pos-query" className="text-base">
                Bipe o código de barras ou digite o nome
              </Label>
              <Input
                ref={inputRef}
                id="pos-query"
                type="text"
                autoComplete="off"
                inputMode="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSubmitQuery();
                  }
                }}
                className="h-16 text-xl"
                placeholder="Ex.: 7891234567890 ou Refrigerante"
                aria-describedby="pos-query-hint"
                disabled={isRegistering}
              />
              <p id="pos-query-hint" className="text-muted-foreground text-sm">
                O leitor USB envia o código e aperta Enter automaticamente.
              </p>
              {isSearching && naoEncontrado === null ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-muted-foreground flex items-center text-sm"
                >
                  <span aria-hidden="true" className={loaderStyles.dots}>
                    Buscando produto<span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                  <span className="sr-only">Buscando produto…</span>
                </p>
              ) : null}
            </div>

            <BarcodeCameraButton
              onDetect={handleScannerDetect}
              aoFechar={refocus}
              avisoSemSuporte="Este aparelho não lê código pela câmera. Use um leitor ou digite acima."
              className="self-start"
            />
            {/* O aviso acima é proposital: antes, onde a câmera não existia,
                o botão simplesmente não aparecia e não havia como saber por quê. */}

            {suggestions.length > 0 && naoEncontrado === null ? (
              <ul
                role="listbox"
                aria-label="Sugestões de produtos"
                className="flex flex-col gap-1"
              >
                {suggestions.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => addProductToCart(p)}
                      className="hover:bg-muted focus-visible:bg-muted flex w-full items-center justify-between gap-3 rounded-md px-3 py-3 text-left text-base outline-none"
                    >
                      <span className="text-foreground min-w-0 font-medium wrap-anywhere">
                        {p.name}
                      </span>
                      <span className="text-foreground text-lg font-semibold">
                        {formatBRL(p.price)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {naoEncontrado !== null ? (
              <ProdutoNaoEncontrado
                termo={naoEncontrado}
                tags={tagsDisponiveis}
                desabilitado={isRegistering}
                aoCadastrar={adicionarCadastrado}
                aoVenderAvulso={adicionarAvulso}
                aoCancelar={() => {
                  clearManual();
                  refocus();
                }}
                aoCriarCategoria={criarCategoria}
              />
            ) : null}
          </section>

          <section
            aria-labelledby="payment-heading"
            className="ring-foreground/10 bg-card minimal:max-sm:p-4 flex flex-col gap-4 rounded-xl p-5 ring-1"
          >
            <h2
              id="payment-heading"
              className="minimal:max-sm:text-lg text-xl font-semibold"
            >
              Forma de pagamento
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="payment-method" className="text-base">
                  Como o cliente vai pagar?
                </Label>
                <select
                  id="payment-method"
                  value={paymentMethod}
                  onChange={(e) => {
                    const next = e.target.value as PosPaymentMethod;
                    setPaymentMethod(next);
                    if (next !== "dinheiro") setPaidDigits("");
                    if (next !== "fiado") setFiadoCliente(null);
                  }}
                  className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-14 w-full rounded-lg border px-3 text-lg outline-none focus-visible:ring-3"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                  {fiadoPdvAtivo ? (
                    <option value="fiado">Venda a Prazo (Fiado)</option>
                  ) : null}
                </select>
              </div>
              {isFiado ? null : isInstallment ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="installments" className="text-base">
                    Número de parcelas
                  </Label>
                  <select
                    id="installments"
                    value={installments}
                    onChange={(e) => setInstallments(Number(e.target.value))}
                    className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-14 w-full rounded-lg border px-3 text-lg outline-none focus-visible:ring-3"
                  >
                    {INSTALLMENT_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}x
                      </option>
                    ))}
                  </select>
                  {cart.length > 0 ? (
                    <p className="text-muted-foreground text-sm">
                      {installments}× de{" "}
                      <strong className="text-foreground font-medium">
                        {formatBRL(installmentValue)}
                      </strong>
                      .
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="paid-amount" className="text-base">
                    Valor recebido
                    {!isCash ? (
                      <span className="text-muted-foreground ml-1 text-sm font-normal">
                        (apenas dinheiro)
                      </span>
                    ) : null}
                  </Label>
                  <Input
                    id="paid-amount"
                    type="text"
                    inputMode="numeric"
                    value={paidDigits === "" ? "" : digitsToBRL(paidDigits)}
                    onChange={(e) =>
                      setPaidDigits(sanitizeDigits(e.target.value))
                    }
                    disabled={!isCash}
                    placeholder="R$ 0,00"
                    className="h-14 text-lg"
                    aria-describedby="paid-amount-hint"
                  />
                  <p
                    id="paid-amount-hint"
                    className="text-muted-foreground text-sm"
                  >
                    {isCash
                      ? "Digite quanto o cliente entregou para calcular o troco."
                      : "Não há troco para esta forma de pagamento."}
                  </p>
                </div>
              )}
            </div>
            {isFiado ? (
              <div className="border-primary/30 bg-primary/5 flex flex-col gap-3 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-base font-medium">
                    Cliente da venda a prazo
                  </Label>
                  <FiadoappBadge />
                </div>
                <FiadoClienteCombobox
                  value={fiadoCliente}
                  onChange={setFiadoCliente}
                  disabled={isRegistering}
                />
                <p className="text-muted-foreground text-sm">
                  A venda entra como fiado a receber no FiadoApp. Vencimento em
                  30 dias; o dinheiro só conta no financeiro quando for pago lá.
                </p>
              </div>
            ) : null}
            {feeAmount > 0 && cart.length > 0 ? (
              <p className="text-muted-foreground text-sm">
                Taxa estimada:{" "}
                <strong className="text-foreground font-medium">
                  {formatBRL(feeAmount)}
                </strong>{" "}
                · Líquido:{" "}
                <strong className="text-foreground font-medium">
                  {formatBRL(netAmount)}
                </strong>
                .
              </p>
            ) : null}
          </section>
        </div>

        {/* Coluna direita */}
        <div className="flex flex-col gap-6">
          <section
            aria-labelledby="cart-heading"
            className="ring-foreground/10 bg-card minimal:max-sm:p-4 flex flex-col gap-4 rounded-xl p-5 ring-1"
          >
            <h2
              id="cart-heading"
              className="minimal:max-sm:text-lg text-xl font-semibold"
            >
              Itens da venda
            </h2>
            {cart.length === 0 ? (
              <p className="text-muted-foreground text-base">
                Bipe ou digite para começar.
              </p>
            ) : (
              <ul
                className={cn(
                  "flex flex-col gap-3",
                  // Em telas grandes a lista rola internamente, sem empurrar a
                  // página (mantém o total sempre visível).
                  isFullscreen
                    ? "lg:max-h-[calc(100vh-22rem)] lg:overflow-y-auto lg:pr-1"
                    : "lg:max-h-[60vh] lg:overflow-y-auto lg:pr-1",
                )}
              >
                {cart.map((it) => (
                  <li
                    key={it.key}
                    className="border-border flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-col">
                      <span className="text-foreground text-lg font-medium wrap-anywhere">
                        {it.name}
                        {it.product_id === null ? (
                          <span className="text-muted-foreground ml-2 text-sm font-normal">
                            (avulso)
                          </span>
                        ) : null}
                      </span>
                      <span className="text-muted-foreground text-base">
                        {formatBRL(it.unit_price)} cada
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => updateQuantity(it.key, -1)}
                          aria-label="Diminuir quantidade"
                          className="h-12 w-12 p-0"
                        >
                          <Minus aria-hidden="true" className="size-5" />
                        </Button>
                        <Input
                          type="text"
                          inputMode="decimal"
                          value={it.quantity.toString().replace(".", ",")}
                          onChange={(e) => setQuantity(it.key, e.target.value)}
                          aria-label={`Quantidade de ${it.name}`}
                          className="h-12 w-20 text-center text-lg"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => updateQuantity(it.key, 1)}
                          aria-label="Aumentar quantidade"
                          className="h-12 w-12 p-0"
                        >
                          <Plus aria-hidden="true" className="size-5" />
                        </Button>
                      </div>
                      <span className="text-foreground min-w-[6rem] text-right text-lg font-semibold">
                        {formatBRL(
                          Math.round(it.unit_price * it.quantity * 100) / 100,
                        )}
                      </span>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => removeItem(it.key)}
                        aria-label={`Remover ${it.name}`}
                        className="h-12 w-12 p-0"
                      >
                        <Trash2 aria-hidden="true" className="size-5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="total-heading"
            // @container: o bloco do total se mede pela PRÓPRIA largura, não
            // pela da janela. É o que faltava — em duas colunas a janela é
            // "grande" e o card é estreito, e era aí que o valor passava por
            // baixo do botão.
            className="bg-primary text-primary-foreground @container flex flex-col gap-4 rounded-xl p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-1">
                <Label
                  htmlFor="discount-amount"
                  className="text-base opacity-90"
                >
                  Desconto (opcional)
                </Label>
                <Input
                  id="discount-amount"
                  type="text"
                  inputMode="numeric"
                  value={
                    discountDigits === "" ? "" : digitsToBRL(discountDigits)
                  }
                  onChange={(e) =>
                    setDiscountDigits(sanitizeDigits(e.target.value))
                  }
                  disabled={cart.length === 0}
                  placeholder="R$ 0,00"
                  className="bg-primary-foreground/10 placeholder:text-primary-foreground/50 h-14 border-0 text-lg"
                  aria-describedby="discount-hint"
                />
                <p
                  id="discount-hint"
                  className="text-primary-foreground/80 text-sm"
                >
                  Abatido do total. Não passa do subtotal.
                </p>
              </div>
            </div>
            {discount > 0 ? (
              <div className="text-primary-foreground/90 flex flex-col gap-0.5 text-base">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatBRL(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Desconto</span>
                  <span className="tabular-nums">− {formatBRL(discount)}</span>
                </div>
              </div>
            ) : null}
            {/* flex-wrap é a garantia final: se o valor e o botão não couberem
                lado a lado, o botão desce para a própria linha em vez de
                sobrepor o número. */}
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
              {/* flex-auto (base no conteúdo), não flex-1: com base 0 o bloco
                  encolheria a zero em vez de empurrar o botão para a linha
                  de baixo, e a quebra nunca aconteceria. */}
              <div className="min-w-0 flex-auto basis-full @lg:basis-auto">
                <p id="total-heading" className="text-base opacity-90">
                  Total da venda
                </p>
                <p
                  // Fonte fluida pela largura do card (cqi), com piso e teto:
                  // acompanha o espaço disponível em vez de saltar em degraus.
                  className="text-[clamp(1.875rem,11cqi,3rem)] leading-tight font-bold tabular-nums"
                  aria-live="polite"
                >
                  {formatBRL(total)}
                </p>
              </div>
              <Button
                type="button"
                onClick={handleRegister}
                disabled={
                  isRegistering ||
                  cart.length === 0 ||
                  !enoughCash ||
                  (isFiado && !fiadoCliente)
                }
                aria-busy={isRegistering}
                className="bg-background text-primary hover:bg-background/90 h-16 w-full shrink-0 px-8 text-xl font-semibold whitespace-nowrap @lg:w-auto"
              >
                {isRegistering
                  ? "Registrando…"
                  : isFiado
                    ? "Registrar a prazo"
                    : "Registrar venda"}
              </Button>
            </div>
            {showChange ? (
              <div
                className="bg-primary-foreground/10 flex items-center justify-between rounded-lg px-4 py-3 text-lg"
                aria-live="polite"
              >
                <span className="opacity-90">
                  {changeAmount >= 0 ? "Troco" : "Falta"}
                </span>
                <span
                  className={cn(
                    "text-2xl font-bold tabular-nums",
                    changeAmount < 0 ? "text-warning-foreground" : "",
                  )}
                >
                  {formatBRL(Math.abs(changeAmount))}
                </span>
              </div>
            ) : null}
          </section>
        </div>
      </div>

      {printSaleId ? printPrompt : null}

      {emissorNode}
    </div>
  );
}
