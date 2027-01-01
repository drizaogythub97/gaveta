"use server";

import { z } from "zod";

import { padraoSemAcento, parecidos, termosDaBusca } from "@/lib/db/busca";
import { createClient, obterUsuario } from "@/lib/supabase/server";

export type ProdutoAchado = {
  id: string;
  nome: string;
  preco: number;
  /** null quando o produto não controla estoque (sob demanda). */
  estoque: number | null;
};

export type ResultadoCatalogo = {
  itens: ProdutoAchado[];
  /** Nenhum nome bateu: são os de nome parecido (erro de digitação). */
  parecidos: boolean;
};

const Entrada = z.string().trim().min(2).max(80);
const COLUNAS = "id, name, price, track_stock, stock_quantity";
const LIMITE = 6;

type Linha = {
  id: string;
  name: string;
  price: number | string;
  track_stock: boolean;
  stock_quantity: number | string | null;
};

const paraAchado = (p: Linha): ProdutoAchado => ({
  id: p.id,
  nome: p.name,
  preco: Number(p.price),
  estoque: p.track_stock ? Number(p.stock_quantity ?? 0) : null,
});

/**
 * Produtos do "Buscar tudo" (modo Moderno). A mesma regra das outras buscas
 * por nome (`lib/db/busca.ts`): cada palavra em qualquer ordem, com ou sem
 * acento; nada bateu, os de nome parecido. Um código de barras digitado ou
 * bipado acha o produto pelo código. A RLS de `products` limita à conta.
 */
export async function buscarNoCatalogo(termo: string): Promise<ResultadoCatalogo> {
  const entrada = Entrada.safeParse(termo);
  if (!entrada.success) return { itens: [], parecidos: false };
  const texto = entrada.data;

  const usuario = await obterUsuario();
  if (!usuario) return { itens: [], parecidos: false };
  const supabase = await createClient();

  let porNome = supabase.from("products").select(COLUNAS).order("name").limit(LIMITE);
  for (const palavra of termosDaBusca(texto)) {
    porNome = porNome.filter("name", "imatch", padraoSemAcento(palavra));
  }
  const ehCodigo = /^\d{6,14}$/.test(texto);
  const [nomes, codigos] = await Promise.all([
    porNome,
    ehCodigo
      ? supabase.from("product_barcodes").select(`products(${COLUNAS})`).eq("barcode", texto).limit(3)
      : Promise.resolve({ data: [] as unknown[] }),
  ]);

  const vistos = new Set<string>();
  const itens: ProdutoAchado[] = [];
  const junta = (p: Linha | null | undefined) => {
    if (!p || vistos.has(p.id)) return;
    vistos.add(p.id);
    itens.push(paraAchado(p));
  };
  for (const c of (codigos.data ?? []) as { products: Linha | Linha[] | null }[]) {
    junta(Array.isArray(c.products) ? c.products[0] : c.products);
  }
  for (const p of (nomes.data ?? []) as Linha[]) junta(p);
  if (itens.length > 0 || ehCodigo) return { itens: itens.slice(0, LIMITE), parecidos: false };

  // Nenhum nome com essas palavras: os parecidos (migration 0025).
  const { data: candidatos } = await supabase
    .rpc("produtos_parecidos", { p_busca: texto })
    .select(COLUNAS);
  const achados = parecidos((candidatos ?? []) as Linha[], texto, (p) => p.name)
    .slice(0, LIMITE)
    .map(paraAchado);
  return { itens: achados, parecidos: achados.length > 0 };
}
