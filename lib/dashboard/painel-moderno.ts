import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { esperadoNaGaveta } from "@/lib/caixa/esperado";
import { resumoFiadoPdv } from "@/lib/ecossistema-server";
import { formatQuantity } from "@/lib/products/format";

import {
  FUSO_LOJA,
  hojeNaLoja,
  horaNaLoja,
  LOW_STOCK_THRESHOLD,
  rangeForPeriod,
  toDateInputValue,
} from "./dates";
import {
  barrasDoDia,
  barrasDosDias,
  diasDoPeriodo,
  somarPorGrupo,
  type LinhaPorForma,
  type ResumoPeriodo,
} from "./painel-contas";

export type DadosPainelModerno = {
  periodos: { hoje: ResumoPeriodo; "7d": ResumoPeriodo; mes: ResumoPeriodo };
  estoqueBaixo: { quantos: number; nomes: string[] };
  despesas30: { total: number; categorias: string[] };
  /** null quando a venda a prazo no caixa está desligada. */
  aPrazoDoCaixa: number | null;
  /** Hora em que o caixa abriu (ISO), ou null se está fechado. */
  caixaAbertoEm: string | null;
  /** Dinheiro esperado na gaveta agora (caixa aberto), ou null com o caixa fechado. */
  naGaveta: number | null;
  ultimasVendas: {
    id: string;
    total: number;
    criadaEm: string;
    forma: string;
    itens: string;
  }[];
};

/**
 * Tudo o que o painel em blocos mostra, numa leva só de consultas em paralelo
 * (cada viagem ao banco em série é tempo de tela em branco). Os totais saem de
 * funções de soma no banco, exatos mesmo com milhares de vendas no período.
 */
export async function carregarPainelModerno(
  supabase: SupabaseClient,
  userId: string,
): Promise<DadosPainelModerno> {
  const hoje = rangeForPeriod("today");
  const semana = rangeForPeriod("7d");
  const mes = rangeForPeriod("month");
  const trinta = rangeForPeriod("30d");
  // A série de barras cobre o mês e os últimos 7 dias numa chamada só.
  const inicioSerie = semana.from < mes.from ? semana.from : mes.from;

  const [
    formaHoje,
    formaSemana,
    formaMes,
    porHora,
    porDia,
    baixos,
    despesas,
    prefs,
    aPrazo,
    caixa,
    ultimas,
  ] = await Promise.all([
    supabase.rpc("resumo_por_forma", { p_from: hoje.from, p_to: hoje.to }),
    supabase.rpc("resumo_por_forma", { p_from: semana.from, p_to: semana.to }),
    supabase.rpc("resumo_por_forma", { p_from: mes.from, p_to: mes.to }),
    supabase.rpc("vendas_por_hora", {
      p_from: hoje.from,
      p_to: hoje.to,
      p_tz: FUSO_LOJA,
    }),
    supabase.rpc("fechamento_por_dia", {
      p_from: inicioSerie,
      p_to: hoje.to,
      p_tz: FUSO_LOJA,
    }),
    supabase
      .from("products")
      .select("name, stock_quantity", { count: "exact" })
      .eq("track_stock", true)
      .lte("stock_quantity", LOW_STOCK_THRESHOLD)
      .order("stock_quantity", { ascending: true })
      .limit(2),
    supabase.rpc("expenses_summary", {
      p_from: toDateInputValue(trinta.from),
      p_to: toDateInputValue(trinta.to),
    }),
    supabase
      .from("ecossistema_prefs")
      .select("fiado_pdv_ativo")
      .eq("user_id", userId)
      .maybeSingle(),
    resumoFiadoPdv(supabase, userId),
    supabase
      .from("cash_sessions")
      .select("id, opened_at, opening_amount")
      .eq("status", "open")
      .maybeSingle(),
    supabase
      .from("sales")
      .select("id, total, payment_method, created_at, sale_items(name_snapshot, quantity)")
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  // "Na gaveta": a mesma conta da tela de abertura e fechamento do caixa.
  // Depende da sessão aberta, por isso vem depois da leva acima.
  const sessao = caixa.data as { id: string; opened_at: string; opening_amount: number } | null;
  const naGaveta = sessao ? await esperadoNaGaveta(supabase, sessao) : null;

  const diaHoje = hojeNaLoja();
  const dias = (porDia.data ?? []) as { dia: string; recebido: number | string }[];
  const periodo = (
    linhas: unknown,
    barras: ResumoPeriodo["barras"],
    eixo: string[],
    descricao: string,
  ): ResumoPeriodo => ({
    ...somarPorGrupo((linhas ?? []) as LinhaPorForma[]),
    barras,
    eixo,
    descricao,
  });

  const semanaDias = diasDoPeriodo("7d", diaHoje);
  const mesDias = diasDoPeriodo("mes", diaHoje);

  const despesasLinhas = ((despesas.data ?? []) as { category: string; total: number | string }[])
    .map((d) => ({ categoria: d.category, total: Number(d.total) }))
    .filter((d) => d.total > 0)
    .sort((a, b) => b.total - a.total);

  return {
    periodos: {
      hoje: periodo(
        formaHoje.data,
        barrasDoDia((porHora.data ?? []) as { hora: number; total: number | string }[], horaNaLoja()),
        ["7h", "14h", "21h"],
        "Vendas de hoje por hora",
      ),
      "7d": periodo(
        formaSemana.data,
        barrasDosDias(dias, semanaDias, diaHoje),
        [semanaDias[0].slice(8, 10) + "/" + semanaDias[0].slice(5, 7), "hoje"],
        "Vendas por dia nos últimos 7 dias",
      ),
      mes: periodo(
        formaMes.data,
        barrasDosDias(dias, mesDias, diaHoje),
        ["1", "15", String(mesDias.length)],
        "Vendas por dia no mês",
      ),
    },
    estoqueBaixo: {
      quantos: baixos.count ?? 0,
      nomes: ((baixos.data ?? []) as { name: string }[]).map((p) => p.name),
    },
    despesas30: {
      total: Math.round(despesasLinhas.reduce((s, d) => s + d.total, 0) * 100) / 100,
      categorias: despesasLinhas.map((d) => d.categoria),
    },
    aPrazoDoCaixa: prefs.data?.fiado_pdv_ativo ? aPrazo.aReceber : null,
    caixaAbertoEm: sessao?.opened_at ?? null,
    naGaveta,
    ultimasVendas: (
      (ultimas.data ?? []) as {
        id: string;
        total: number | string;
        payment_method: string;
        created_at: string;
        sale_items: { name_snapshot: string; quantity: number | string }[] | null;
      }[]
    ).map((v) => ({
      id: v.id,
      total: Number(v.total),
      criadaEm: v.created_at,
      forma: v.payment_method,
      itens: (v.sale_items ?? [])
        .map((i) => `${formatQuantity(Number(i.quantity))}× ${i.name_snapshot}`)
        .join(", "),
    })),
  };
}
