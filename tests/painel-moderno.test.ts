import { describe, expect, it } from "vitest";

import {
  algarismosDePartida,
  barrasDoDia,
  barrasDosDias,
  diasDoPeriodo,
  somarPorGrupo,
} from "@/lib/dashboard/painel-contas";

describe("painel em blocos: formas de pagamento", () => {
  it("junta débito e os dois créditos em Cartões e deixa o fiado de fora", () => {
    const r = somarPorGrupo([
      { payment_method: "pix", total: "10.50", taxas: "0", vendas: "2" },
      { payment_method: "debito", total: "20", taxas: "0.40", vendas: 1 },
      { payment_method: "credito_avista", total: 30, taxas: "1.05", vendas: 1 },
      { payment_method: "credito_parcelado", total: 40, taxas: 2, vendas: 1 },
      { payment_method: "fiado", total: 99, taxas: 0, vendas: 3 },
      { payment_method: "dinheiro", total: 5.25, taxas: 0, vendas: 1 },
    ]);
    expect(r.total).toBe(105.75);
    expect(r.taxas).toBe(3.45);
    expect(r.vendas).toBe(6);
    expect(r.grupos).toEqual([
      { chave: "pix", rotulo: "Pix", total: 10.5 },
      { chave: "dinheiro", rotulo: "Dinheiro", total: 5.25 },
      { chave: "cartoes", rotulo: "Cartões", total: 90 },
      { chave: "vale", rotulo: "Vale", total: 0 },
    ]);
  });

  it("sem venda, tudo zero", () => {
    const r = somarPorGrupo([]);
    expect(r.total).toBe(0);
    expect(r.grupos.every((g) => g.total === 0)).toBe(true);
  });
});

describe("painel em blocos: barras do dia", () => {
  it("vai das 7h às 21h e põe madrugada e noite nas pontas", () => {
    const b = barrasDoDia(
      [
        { hora: 5, total: 10 },
        { hora: 7, total: 5 },
        { hora: 13, total: "20.10" },
        { hora: 23, total: 8 },
      ],
      13,
    );
    expect(b).toHaveLength(15);
    expect(b[0]).toMatchObject({ rotulo: "7h", total: 15, agora: false, futuro: false });
    expect(b[6]).toMatchObject({ rotulo: "13h", total: 20.1, agora: true, futuro: false });
    expect(b[7]).toMatchObject({ rotulo: "14h", futuro: true });
    expect(b[14]).toMatchObject({ rotulo: "21h", total: 8, futuro: true });
  });

  it("antes das 7h o destaque fica na barra das 7h, que não conta como futura", () => {
    const b = barrasDoDia([], 5);
    expect(b[0]).toMatchObject({ agora: true, futuro: false });
    expect(b[1].futuro).toBe(true);
  });
});

describe("painel em blocos: dias do período", () => {
  it("7 dias terminam hoje e atravessam a virada do ano", () => {
    expect(diasDoPeriodo("7d", "2027-01-02")).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });

  it("o mês traz todos os dias, inclusive fevereiro de ano bissexto", () => {
    expect(diasDoPeriodo("mes", "2028-02-10")).toHaveLength(29);
    expect(diasDoPeriodo("mes", "2027-02-10")).toHaveLength(28);
    expect(diasDoPeriodo("mes", "2027-01-15").at(-1)).toBe("2027-01-31");
  });

  it("junta o recebido do dia e marca hoje e os dias que ainda não chegaram", () => {
    const b = barrasDosDias(
      [
        { dia: "2027-01-01", recebido: "12.5" },
        { dia: "2027-01-02", recebido: 7 },
      ],
      ["2027-01-01", "2027-01-02", "2027-01-03"],
      "2027-01-02",
    );
    expect(b).toEqual([
      { rotulo: "01/01", total: 12.5, agora: false, futuro: false },
      { rotulo: "02/01", total: 7, agora: true, futuro: false },
      { rotulo: "03/01", total: 0, agora: false, futuro: true },
    ]);
  });
});

describe("painel em blocos: números que rolam", () => {
  it("alinha pela direita e parte do zero onde o número cresceu", () => {
    expect(algarismosDePartida("R$ 1.284,50", "R$ 230,73").join("")).toBe("R$ 0.230,73");
    expect(algarismosDePartida("R$ 9,00", "R$ 12,00").join("")).toBe("R$ 2,00");
  });

  it("sem valor anterior, começa no próprio valor (nada rola)", () => {
    expect(algarismosDePartida("R$ 5,00", null).join("")).toBe("R$ 5,00");
  });
});
