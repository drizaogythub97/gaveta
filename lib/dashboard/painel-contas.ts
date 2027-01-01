// Contas do painel em blocos (modo Moderno). Puras, sem banco: o servidor usa
// para montar os períodos e os testes conferem sem depender de dados.

export type PeriodoPainel = "hoje" | "7d" | "mes";

export type LinhaPorForma = {
  payment_method: string;
  total: number | string;
  taxas: number | string;
  vendas: number | string;
};

export type Barra = {
  rotulo: string;
  total: number;
  /** A hora (ou o dia) de agora: a barra fica em destaque. */
  agora: boolean;
  /** Hora ou dia que ainda não chegou: barra vazia, só para a escala. */
  futuro: boolean;
};

export type GrupoForma = {
  chave: "pix" | "dinheiro" | "cartoes" | "vale";
  rotulo: string;
  total: number;
};

export type ResumoPeriodo = {
  total: number;
  taxas: number;
  vendas: number;
  grupos: GrupoForma[];
  barras: Barra[];
  eixo: string[];
  descricao: string;
};

/**
 * As formas de pagamento do caixa em quatro grupos: cartão de débito e os dois
 * de crédito viram "Cartões". 'fiado' fica de fora de propósito — é venda a
 * prazo e só entra no faturamento quando for paga, como no resto do app.
 */
export const GRUPOS_FORMA: readonly {
  chave: GrupoForma["chave"];
  rotulo: string;
  formas: readonly string[];
}[] = [
  { chave: "pix", rotulo: "Pix", formas: ["pix"] },
  { chave: "dinheiro", rotulo: "Dinheiro", formas: ["dinheiro"] },
  {
    chave: "cartoes",
    rotulo: "Cartões",
    formas: ["debito", "credito_avista", "credito_parcelado"],
  },
  { chave: "vale", rotulo: "Vale", formas: ["vale"] },
];

const centavos = (n: number) => Math.round(n * 100) / 100;

/** Soma as linhas de `resumo_por_forma` nos quatro grupos do caixa. */
export function somarPorGrupo(linhas: LinhaPorForma[]) {
  const grupos: GrupoForma[] = GRUPOS_FORMA.map((g) => ({
    chave: g.chave,
    rotulo: g.rotulo,
    total: 0,
  }));
  let total = 0;
  let taxas = 0;
  let vendas = 0;
  for (const linha of linhas) {
    const i = GRUPOS_FORMA.findIndex((g) => g.formas.includes(linha.payment_method));
    if (i < 0) continue;
    const valor = Number(linha.total) || 0;
    grupos[i].total += valor;
    total += valor;
    taxas += Number(linha.taxas) || 0;
    vendas += Number(linha.vendas) || 0;
  }
  return {
    total: centavos(total),
    taxas: centavos(taxas),
    vendas,
    grupos: grupos.map((g) => ({ ...g, total: centavos(g.total) })),
  };
}

const PRIMEIRA_HORA = 7;
const ULTIMA_HORA = 21;

/**
 * Barras do dia, uma por hora das 7h às 21h. Venda antes das 7h entra na
 * barra das 7h, e depois das 21h, na das 21h: o gráfico não perde venda e
 * não fica com uma faixa vazia de madrugada.
 */
export function barrasDoDia(
  linhas: { hora: number; total: number | string }[],
  horaAgora: number,
): Barra[] {
  const destaque = Math.min(Math.max(horaAgora, PRIMEIRA_HORA), ULTIMA_HORA);
  const barras: Barra[] = [];
  for (let h = PRIMEIRA_HORA; h <= ULTIMA_HORA; h++) {
    barras.push({
      rotulo: `${h}h`,
      total: 0,
      agora: h === destaque,
      futuro: h > horaAgora && h !== destaque,
    });
  }
  for (const linha of linhas) {
    const h = Math.min(Math.max(Number(linha.hora), PRIMEIRA_HORA), ULTIMA_HORA);
    barras[h - PRIMEIRA_HORA].total += Number(linha.total) || 0;
  }
  return barras.map((b) => ({ ...b, total: centavos(b.total) }));
}

/** Soma dias a uma data pura (AAAA-MM-DD), sem passar por fuso nenhum. */
function somaDias(data: string, dias: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const base = new Date(Date.UTC(a, m - 1, d + dias));
  return base.toISOString().slice(0, 10);
}

/**
 * Os dias que o gráfico mostra: os 7 que terminam hoje, ou todos os dias do
 * mês de hoje (os que ainda não chegaram entram vazios, para a escala do mês
 * inteiro ficar à vista).
 */
export function diasDoPeriodo(periodo: "7d" | "mes", hoje: string): string[] {
  if (periodo === "7d") {
    return Array.from({ length: 7 }, (_, i) => somaDias(hoje, i - 6));
  }
  const [a, m] = hoje.split("-").map(Number);
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const inicio = `${hoje.slice(0, 8)}01`;
  return Array.from({ length: ultimo }, (_, i) => somaDias(inicio, i));
}

/** Barras por dia a partir das linhas de `fechamento_por_dia`. */
export function barrasDosDias(
  linhas: { dia: string; recebido: number | string }[],
  dias: string[],
  hoje: string,
): Barra[] {
  const porDia = new Map<string, number>();
  for (const linha of linhas) {
    const dia = String(linha.dia).slice(0, 10);
    porDia.set(dia, (porDia.get(dia) ?? 0) + (Number(linha.recebido) || 0));
  }
  return dias.map((dia) => ({
    rotulo: `${dia.slice(8, 10)}/${dia.slice(5, 7)}`,
    total: centavos(porDia.get(dia) ?? 0),
    agora: dia === hoje,
    futuro: dia > hoje,
  }));
}

/**
 * Alinha o valor antigo ao novo pela direita, para os números que rolam: cada
 * algarismo novo sabe de qual algarismo antigo parte. Onde o antigo não tem
 * algarismo (número ficou mais comprido), parte do zero.
 */
export function algarismosDePartida(novo: string, antigo: string | null): string[] {
  if (antigo === null) return Array.from(novo);
  const alinhado =
    antigo.length >= novo.length
      ? antigo.slice(antigo.length - novo.length)
      : " ".repeat(novo.length - antigo.length) + antigo;
  return Array.from(novo).map((c, i) => {
    if (c < "0" || c > "9") return c;
    const a = alinhado[i];
    return a >= "0" && a <= "9" ? a : "0";
  });
}
