import { AlertTriangle, Box, Clock } from "lucide-react";

import { LOW_STOCK_THRESHOLD } from "@/lib/dashboard/dates";
import { formatQuantity } from "@/lib/products/format";
import type { Product } from "@/lib/types/db";

import { Etiqueta } from "./pecas";

/**
 * Situação do estoque numa etiqueta do Moderno: em dia, baixo (a mesma régua
 * do painel e do filtro "Só estoque baixo"), zerado ou sob demanda.
 */
export function EtiquetaEstoque({ produto }: { produto: Product }) {
  if (!produto.track_stock) {
    return (
      <Etiqueta tom="info" Icone={Clock}>
        Sob demanda
      </Etiqueta>
    );
  }
  const qtd = produto.stock_quantity ?? 0;
  if (qtd <= 0) {
    return (
      <Etiqueta tom="perigo" Icone={AlertTriangle}>
        Sem estoque
      </Etiqueta>
    );
  }
  if (qtd <= LOW_STOCK_THRESHOLD) {
    return (
      <Etiqueta tom="aviso" Icone={AlertTriangle}>
        Estoque baixo: {formatQuantity(qtd)}
      </Etiqueta>
    );
  }
  return (
    <Etiqueta tom="ok" Icone={Box}>
      Estoque: {formatQuantity(qtd)}
    </Etiqueta>
  );
}
