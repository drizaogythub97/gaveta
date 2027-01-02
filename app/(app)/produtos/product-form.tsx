"use client";

import { Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import { ErrorAlert } from "@/components/auth/form-feedback";
import { SubmitButton } from "@/components/auth/submit-button";
import { BarcodeCameraButton } from "@/components/app/barcode-camera-button";
import { CurrencyInput } from "@/components/app/currency-input";
import { LinkAcao } from "@/components/app/link-acao";
import { TagPicker } from "@/components/app/tag-picker";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProductTag } from "@/lib/types/db";
import { cn } from "@/lib/utils";

import { type ProductFormState } from "./actions";

type Props = {
  action: (
    state: ProductFormState,
    formData: FormData,
  ) => Promise<ProductFormState>;
  initialValues?: {
    name?: string;
    barcodes?: string[];
    price?: number;
    costPrice?: number | null;
    trackStock?: "true" | "false";
    stockQuantity?: string;
    tagIds?: string[];
  };
  /** Categorias que o dono já criou — a lista de marcar. */
  tags: ProductTag[];
  submitLabel: string;
  submitPendingLabel: string;
  /** Para onde o "Cancelar" leva. Padrão: a lista de Produtos. */
  cancelarHref?: string;
};

const initialState: ProductFormState = {};

export function ProductForm({
  action,
  initialValues,
  tags,
  submitLabel,
  submitPendingLabel,
  cancelarHref = "/produtos",
}: Props) {
  const [state, formAction] = useActionState(action, initialState);

  const [name, setName] = useState(initialValues?.name ?? "");
  const initialBarcodes = initialValues?.barcodes ?? [];
  const [barcodes, setBarcodes] = useState<string[]>(
    initialBarcodes.length > 0 ? initialBarcodes : [""],
  );
  const [trackStock, setTrackStock] = useState<"true" | "false">(
    initialValues?.trackStock ?? "true",
  );
  const [stockQuantity, setStockQuantity] = useState(
    initialValues?.stockQuantity ?? "",
  );
  const [scannerAviso, setScannerAviso] = useState<string | null>(null);

  /**
   * Código lido pela câmera. Vai para a primeira linha vazia; se todas
   * estiverem preenchidas, abre uma nova. Código repetido não entra duas
   * vezes — a pessoa só bipou de novo o mesmo produto.
   */
  function handleScannerDetect(code: string) {
    const lido = code.trim();
    if (lido === "") return;

    if (barcodes.some((b) => b.trim() === lido)) {
      setScannerAviso(`O código ${lido} já está na lista.`);
      return;
    }
    const vazia = barcodes.findIndex((b) => b.trim() === "");
    setBarcodes(
      vazia === -1
        ? [...barcodes, lido]
        : barcodes.map((b, i) => (i === vazia ? lido : b)),
    );
    setScannerAviso(`Código ${lido} adicionado.`);
  }

  function setBarcodeAt(index: number, value: string) {
    setBarcodes((prev) => prev.map((b, i) => (i === index ? value : b)));
  }
  function addBarcode() {
    setBarcodes((prev) => [...prev, ""]);
  }
  function removeBarcode(index: number) {
    setBarcodes((prev) =>
      prev.length <= 1 ? [""] : prev.filter((_, i) => i !== index),
    );
  }
  function handleBarcodeKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
    index: number,
  ) {
    if (event.key !== "Enter") return;
    // O leitor USB termina o envio do código com Enter, o que submeteria
    // o formulário (anti-intuitivo: o usuário ainda está editando). Em vez
    // disso, abrimos uma nova linha vazia se a atual já tem código,
    // mantendo o foco pronto para o próximo bipe.
    event.preventDefault();
    const current = barcodes[index]?.trim() ?? "";
    if (current.length === 0) return;
    if (index === barcodes.length - 1) {
      setBarcodes((prev) => [...prev, ""]);
    }
    // Foca a próxima linha após o render.
    setTimeout(() => {
      const next = event.currentTarget.form?.querySelectorAll<HTMLInputElement>(
        'input[name="barcodes"]',
      );
      next?.[index + 1]?.focus();
    }, 0);
  }

  return (
    <form
      action={formAction}
      // Moderno: o formulário num cartão branco, como a folha do protótipo.
      className="moderno:gap-4 moderno:rounded-2xl moderno:bg-card moderno:p-4 moderno:ring-1 moderno:ring-border moderno:sm:p-5 flex flex-col gap-5"
      noValidate
    >
      {state.error ? <ErrorAlert message={state.error} /> : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="text-base">
          Nome do produto
        </Label>
        <Input
          id="name"
          name="name"
          type="text"
          autoComplete="off"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.name)}
          aria-describedby={state.fieldErrors?.name ? "name-error" : undefined}
          className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-14 text-lg"
        />
        {state.fieldErrors?.name ? (
          <p id="name-error" className="text-destructive text-sm" role="alert">
            {state.fieldErrors.name}
          </p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-base font-medium">
          Códigos de barras{" "}
          <span className="text-muted-foreground font-normal">(opcional)</span>
        </legend>
        <p id="barcodes-hint" className="text-muted-foreground text-sm">
          Você pode cadastrar mais de um código para o mesmo produto — útil
          quando a embalagem muda ou o item é vendido em formatos diferentes.
        </p>
        <ul className="flex flex-col gap-2">
          {barcodes.map((code, index) => (
            <li key={index} className="flex items-center gap-2">
              <Input
                name="barcodes"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={code}
                onChange={(e) => setBarcodeAt(index, e.target.value)}
                onKeyDown={(e) => handleBarcodeKeyDown(e, index)}
                aria-label={`Código de barras ${index + 1}`}
                aria-describedby="barcodes-hint"
                className="h-14 flex-1 text-lg"
                placeholder="Bipe ou digite o código"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => removeBarcode(index)}
                aria-label={`Remover código ${index + 1}`}
                className="h-14 w-14 p-0"
              >
                <Trash2 aria-hidden="true" className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={addBarcode}
            className="h-12 px-4 text-base"
          >
            <Plus aria-hidden="true" className="size-4" />
            Adicionar outro código
          </Button>
          {/* Só aparece onde a câmera existe (celular/TWA). No desktop o
              caminho continua sendo o leitor USB, que digita no campo. */}
          <BarcodeCameraButton
            onDetect={handleScannerDetect}
            avisoSemSuporte="Este aparelho não lê código pela câmera. Use um leitor ou digite o código acima."
          />
        </div>
        {scannerAviso ? (
          <p className="text-muted-foreground text-sm" role="status">
            {scannerAviso}
          </p>
        ) : null}
        {state.fieldErrors?.barcodes ? (
          <p className="text-destructive text-sm" role="alert">
            {state.fieldErrors.barcodes}
          </p>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-2">
        <TagPicker
          disponiveis={tags}
          idsIniciais={initialValues?.tagIds ?? []}
        />
        {state.fieldErrors?.tags ? (
          <p className="text-destructive text-sm" role="alert">
            {state.fieldErrors.tags}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="price" className="text-base">
          Preço
        </Label>
        <CurrencyInput
          id="price"
          name="price"
          required
          initialValue={initialValues?.price ?? null}
          aria-invalid={Boolean(state.fieldErrors?.price)}
          aria-describedby={
            state.fieldErrors?.price ? "price-error" : undefined
          }
          className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-14 text-lg"
        />
        {state.fieldErrors?.price ? (
          <p id="price-error" className="text-destructive text-sm" role="alert">
            {state.fieldErrors.price}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="costPrice" className="text-base">
          Preço de custo{" "}
          <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>
        <p id="costPrice-hint" className="text-muted-foreground text-sm">
          Quanto você paga por este produto. Serve para saber, depois, quanto da
          venda é lucro. Pode deixar em branco.
        </p>
        <CurrencyInput
          id="costPrice"
          name="costPrice"
          initialValue={initialValues?.costPrice ?? null}
          aria-invalid={Boolean(state.fieldErrors?.costPrice)}
          aria-describedby={
            state.fieldErrors?.costPrice
              ? "costPrice-hint costPrice-error"
              : "costPrice-hint"
          }
          className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-14 text-lg"
        />
        {state.fieldErrors?.costPrice ? (
          <p
            id="costPrice-error"
            className="text-destructive text-sm"
            role="alert"
          >
            {state.fieldErrors.costPrice}
          </p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-base font-medium">Controlar estoque?</legend>
        <div className="flex gap-3" role="radiogroup">
          {(
            [
              { value: "true", label: "Sim" },
              { value: "false", label: "Não" },
            ] as const
          ).map((opt) => {
            const checked = trackStock === opt.value;
            return (
              <label
                key={opt.value}
                className={cn(
                  "minimal:max-sm:h-11 minimal:max-sm:text-sm flex h-14 flex-1 cursor-pointer items-center justify-center rounded-lg border-2 px-4 text-lg font-medium transition-colors",
                  checked
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-foreground hover:bg-muted",
                )}
              >
                <input
                  type="radio"
                  name="trackStock"
                  value={opt.value}
                  checked={checked}
                  onChange={() => setTrackStock(opt.value)}
                  className="sr-only"
                />
                {opt.label}
              </label>
            );
          })}
        </div>
        <p className="text-muted-foreground text-sm">
          Itens sob demanda (ex.: marmita) podem deixar como{" "}
          <strong className="text-foreground font-medium">Não</strong>.
        </p>
        {state.fieldErrors?.trackStock ? (
          <p className="text-destructive text-sm" role="alert">
            {state.fieldErrors.trackStock}
          </p>
        ) : null}
      </fieldset>

      {trackStock === "true" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="stockQuantity" className="text-base">
            Quantidade em estoque
          </Label>
          <Input
            id="stockQuantity"
            name="stockQuantity"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            required
            value={stockQuantity}
            onChange={(e) => setStockQuantity(e.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.stockQuantity)}
            aria-describedby={
              state.fieldErrors?.stockQuantity ? "stock-error" : undefined
            }
            className="minimal:max-sm:h-11 minimal:max-sm:text-sm h-14 text-lg"
            placeholder="Ex.: 12"
          />
          {state.fieldErrors?.stockQuantity ? (
            <p
              id="stock-error"
              className="text-destructive text-sm"
              role="alert"
            >
              {state.fieldErrors.stockQuantity}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Rodapé no padrão do sistema (h-12 text-base, largura natural no
          desktop) — os h-14 text-lg esticados destoavam das outras telas. */}
      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <LinkAcao
          href={cancelarHref}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "minimal:max-sm:h-11 minimal:max-sm:text-sm h-12 px-6 text-base",
          )}
        >
          Cancelar
        </LinkAcao>
        <SubmitButton
          className="h-12 px-6 text-base font-semibold sm:w-auto"
          pendingText={submitPendingLabel}
        >
          {submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}
