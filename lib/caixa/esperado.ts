import type { SupabaseClient } from "@supabase/supabase-js";

import { todasAsLinhas } from "@/lib/db/paginado";

/**
 * Quanto deve haver na gaveta agora: troco da abertura + vendas em dinheiro
 * da sessão + suprimentos − sangrias. A mesma conta da tela de abertura e
 * fechamento (`/caixa/sessao`), usada no cabeçalho do caixa do modo Moderno.
 *
 * As vendas vêm TODAS (`todasAsLinhas`): o PostgREST corta em 1000 linhas
 * sem avisar, e o esperado sairia menor que o real.
 */
export async function esperadoNaGaveta(
  supabase: SupabaseClient,
  sessao: { id: string; opening_amount: number | string },
): Promise<number> {
  const [{ data: movimentos }, vendas] = await Promise.all([
    supabase
      .from("cash_movements")
      .select("type, amount")
      .eq("session_id", sessao.id),
    todasAsLinhas<{ total: number }>((de, ate) =>
      supabase
        .from("sales")
        .select("total")
        .eq("cash_session_id", sessao.id)
        .eq("payment_method", "dinheiro")
        .eq("status", "completed")
        .range(de, ate),
    ),
  ]);
  const soma = (tipo: string) =>
    (movimentos ?? [])
      .filter((mov) => mov.type === tipo)
      .reduce((s, mov) => s + Number(mov.amount), 0);
  const emDinheiro = vendas.linhas.reduce((s, v) => s + Number(v.total), 0);
  return (
    Math.round(
      (Number(sessao.opening_amount) + emDinheiro + soma("suprimento") - soma("sangria")) * 100,
    ) / 100
  );
}
