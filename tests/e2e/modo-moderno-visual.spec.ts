import { expect, test, type Page } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";

import { STATE_FUNCIONAL } from "../../playwright.config";

import { esperaContrasteAA, problemasDeContraste } from "./a11y";
import { loadUsers, userClient, type TestUser } from "./helpers";
import {
  alvosGrandes,
  alvosPequenos,
  ehMobile,
  escondeOverlayDoNext,
  semRolagemHorizontal,
} from "./visual-helpers";

/**
 * Modo Moderno (painel em blocos): o terceiro modo de exibição, ao lado do
 * Simples e do Minimalista, que continuam iguais. Aqui se confere pelo caminho
 * de verdade — cookie, layout do servidor, RPCs da migration 0026 e telas —
 * que o Moderno funciona como os outros: o painel novo, a busca única, a
 * navegação nos dois tamanhos de tela, a venda no caixa e a troca de modo.
 */

test.use({ storageState: STATE_FUNCIONAL });
test.describe.configure({ mode: "serial" });

// "Zéfiro" não aparece em nenhuma outra spec: isola os dados desta.
const PRODUTO = "Zéfiro Moderno Pacote 1kg";
const FOTOS = process.env.FOTOS_MODERNO ?? "test-results/moderno";

let user: TestUser;
let app: SupabaseClient;
let produtoId: string;
/** Uma nota de compra ativa da conta (das specs de compra), se houver. */
let notaId: string | null = null;

const foto = (page: Page, nome: string) =>
  page.screenshot({
    path: `${FOTOS}/${nome}-${ehMobile() ? "celular" : "computador"}.png`,
    fullPage: true,
  });

async function usarModo(page: Page, modo: "simples" | "moderno", rota = "/dashboard") {
  await page.goto("/dashboard");
  await page.evaluate((valor) => {
    document.cookie = `gaveta_ui_mode=${valor}; path=/; max-age=31536000; samesite=lax`;
  }, modo);
  await page.goto(rota);
  await escondeOverlayDoNext(page);
}

test.beforeAll(async () => {
  user = loadUsers().funcional;
  app = userClient(user.accessToken);

  // A spec roda no computador e no celular (uma vez por projeto): o produto
  // é criado na primeira e reaproveitado na segunda.
  const { data: existente } = await app
    .from("products")
    .select("id")
    .eq("name", PRODUTO)
    .maybeSingle();
  if (existente) {
    produtoId = (existente as { id: string }).id;
  } else {
    const { data, error } = await app
      .from("products")
      .insert({
        user_id: user.id,
        name: PRODUTO,
        price: 12.5,
        track_stock: true,
        stock_quantity: 40,
      })
      .select("id")
      .single();
    expect(error).toBeNull();
    produtoId = (data as { id: string }).id;
  }

  // Vendas de hoje em formas diferentes, para "Como pagaram" ter o que mostrar.
  for (const [forma, quantidade] of [
    ["pix", 2],
    ["debito", 1],
    ["vale", 1],
  ] as const) {
    const { error: erroVenda } = await app.rpc("register_sale", {
      items: [{ product_id: produtoId, name: PRODUTO, unit_price: 12.5, quantity: quantidade }],
      payment_method: forma,
    });
    expect(erroVenda).toBeNull();
  }

  const { data: notas } = await app
    .from("purchases")
    .select("id")
    .is("voided_at", null)
    .order("created_at", { ascending: false })
    .limit(1);
  notaId = (notas as { id: string }[] | null)?.[0]?.id ?? null;
});

test.afterAll(async () => {
  // Outras specs contam o catálogo: o produto desta sai daqui. As vendas
  // ficam (o item guarda o nome; o produto vira nulo nelas).
  if (app && produtoId) await app.from("products").delete().eq("id", produtoId);
});

/**
 * Espera o React montar a página (e o ThemeSync aplicar o tema do perfil).
 * Não dá para esperar a rede ficar ociosa: no Preview protegido da Vercel ela
 * nunca fica, e o teste estourava o tempo.
 */
async function esperaHidratar(page: Page) {
  await page.waitForFunction(() => {
    const main = document.querySelector("main");
    return !!main && Object.keys(main).some((chave) => chave.startsWith("__react"));
  });
  await page.waitForTimeout(300);
}

/** Todas as telas do app, com os detalhes que existem nesta conta. */
const ROTAS = () => [
  "/dashboard",
  "/caixa",
  "/caixa/sessao",
  "/produtos",
  "/produtos/novo",
  `/produtos/${produtoId}/editar`,
  "/estoque",
  "/estoque?low=1",
  "/estoque/movimentacoes",
  "/estoque/compras",
  "/estoque/compras/nova",
  ...(notaId ? [`/estoque/compras/${notaId}`, `/estoque/compras/${notaId}/editar`] : []),
  "/financeiro?tab=vendas",
  "/financeiro?tab=despesas",
  "/financeiro?tab=fechamento",
  "/financeiro?tab=resumo",
  "/configuracoes",
  "/preferencias",
  "/minha-conta",
  "/ecossistema",
];

/**
 * Passa por todas as telas e reprova UMA vez, com tudo o que achou: rolagem
 * para o lado, alvo abaixo de 44px (se pedido) e texto abaixo do AA.
 */
async function varrerTelas(page: Page, { alvos, escuro }: { alvos: boolean; escuro: boolean }) {
  await usarModo(page, "moderno");
  const achados: Record<string, string[]> = {};
  for (const rota of ROTAS()) {
    await page.goto(rota);
    await escondeOverlayDoNext(page);
    await expect(page.locator("main h1").first()).toBeVisible();
    if (escuro) {
      // A classe do tema escuro direto no <html>, depois da hidratação (o
      // ThemeSync aplica o tema do perfil ao montar): confere as cores do
      // Moderno no escuro sem trocar o tema salvo na conta de teste.
      await esperaHidratar(page);
      await page.evaluate(() => {
        document.documentElement.classList.add("dark");
        document.documentElement.style.colorScheme = "dark";
      });
      await expect(page.locator("html")).toHaveClass(/dark/);
      // As cores mudam com `transition-colors`: medir antes de a transição
      // acabar pega a cor do meio do caminho (deu 1,06:1 em tudo).
      await page.waitForTimeout(700);
    }
    const problemas: string[] = [];
    const estouro = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    if (estouro > 1) problemas.push(`rola ${estouro}px para o lado`);
    if (alvos) for (const a of await alvosPequenos(page)) problemas.push(`alvo < 44px: ${a}`);
    for (const c of await problemasDeContraste(page)) {
      problemas.push(`contraste ${c.razao} < ${c.minimo}: "${c.texto}" (${c.seletor})`);
    }
    if (problemas.length) achados[rota] = problemas;
  }
  expect(achados).toEqual({});
}

test("1. painel em blocos: números e atalhos iguais, período que troca e formas de pagamento", async ({
  page,
}) => {
  await usarModo(page, "moderno");

  const numeros = page.getByRole("list", { name: "Números de hoje" }).locator(":scope > li");
  await expect(numeros).toHaveCount(4);
  const tamanhos = await numeros.evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}`;
    }),
  );
  expect(new Set(tamanhos).size).toBe(1);

  const atalhos = page.getByRole("region", { name: "Atalhos rápidos" }).locator("li");
  const tamanhosAtalhos = await atalhos.evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}`;
    }),
  );
  expect(tamanhosAtalhos).toHaveLength(4);
  expect(new Set(tamanhosAtalhos).size).toBe(1);

  // Hoje: as formas semeadas aparecem com nome, porcentagem e valor.
  await expect(page.getByText("Como pagaram · hoje")).toBeVisible();
  await expect(page.getByText(/^Pix · \d+%$/)).toBeVisible();
  await expect(page.getByText(/^Cartões · \d+%$/)).toBeVisible();
  await expect(page.getByText(/^Vale · \d+%$/)).toBeVisible();

  const periodo = page.getByRole("group", { name: "Período" });
  await periodo.getByRole("button", { name: "7 dias" }).click();
  await expect(periodo.getByRole("button", { name: "7 dias" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Como pagaram · últimos 7 dias")).toBeVisible();
  // Os algarismos terminam no valor novo (a animação não pode parar no meio).
  await expect
    .poll(() =>
      page.locator("[data-para]").evaluateAll((fitas) =>
        fitas.every((f) => getComputedStyle(f).getPropertyValue("--d").trim() === (f as HTMLElement).dataset.para),
      ),
    )
    .toBe(true);

  await semRolagemHorizontal(page);
  await alvosGrandes(page);
  await esperaContrasteAA(page);
  // As barras crescem em 300 ms (mais o atraso de uma para outra).
  await page.waitForTimeout(700);
  await foto(page, "painel");
});

test("2. buscar tudo: acha o produto sem acento, com letra trocada e abre com Enter", async ({ page }) => {
  await usarModo(page, "moderno");

  if (ehMobile()) await page.getByRole("button", { name: "Buscar tudo" }).click();
  else await page.keyboard.press("Control+k");
  const busca = page.getByRole("dialog", { name: "Buscar tudo" });
  await expect(busca).toBeVisible();

  const campo = busca.getByRole("textbox", { name: "Buscar produto, ação ou tela" });
  await campo.fill("zefiro moderno");
  await expect(busca.getByRole("link", { name: new RegExp(PRODUTO) })).toBeVisible();
  await foto(page, "buscar-tudo");

  // Uma letra trocada: vêm os de nome parecido.
  await campo.fill("zefiru moderno");
  await expect(busca.getByRole("link", { name: new RegExp(PRODUTO) })).toBeVisible();
  await expect(busca.getByText(/nome parecido/)).toBeVisible();

  // Ações também: "fechar" leva ao caixa do dia.
  await campo.fill("fechar");
  await expect(busca.getByRole("link", { name: "Abrir, fechar ou conferir o caixa" })).toBeVisible();

  await campo.fill("zefiro moderno");
  await expect(busca.getByRole("link", { name: new RegExp(PRODUTO) })).toBeVisible();
  await campo.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/produtos/${produtoId}/editar`));
});

test("3. navegação: menu lateral no computador, barra de baixo no celular", async ({ page }) => {
  await usarModo(page, "moderno");
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  if (ehMobile()) {
    await nav.getByRole("link", { name: "Caixa" }).click();
  } else {
    await expect(nav.getByRole("link", { name: "Frente de caixa" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Abrir a frente de caixa" })).toBeVisible();
    await nav.getByRole("link", { name: "Frente de caixa" }).click();
  }
  await expect(page).toHaveURL(/\/caixa$/);
  await expect(nav.getByRole("link", { name: ehMobile() ? "Caixa" : "Frente de caixa" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  // Na frente de caixa o botão de atalho do topo some: já se está lá.
  await expect(page.getByRole("link", { name: "Abrir a frente de caixa" })).toHaveCount(0);
});

test("4. frente de caixa no Moderno: a venda registra como nos outros modos", async ({ page }) => {
  await usarModo(page, "moderno", "/caixa");
  // O Enter do caixa só leva o produto de nome exato (com ou sem acento).
  await page.locator("#pos-query").fill("zefiro moderno pacote 1kg");
  await page.locator("#pos-query").press("Enter");
  await expect(page.getByRole("listitem").filter({ hasText: PRODUTO })).toBeVisible();
  await page.locator("#paid-amount").fill("2000");
  await foto(page, "caixa");
  await page.getByRole("button", { name: "Registrar venda" }).click();
  await page.getByRole("button", { name: "Não", exact: true }).click();
  await expect(page.getByText(/Venda registrada/i)).toBeVisible();
  await semRolagemHorizontal(page);
  await alvosGrandes(page);
  await esperaContrasteAA(page);
});

test("5. todas as telas cabem, têm alvos grandes e contraste AA no Moderno", async ({ page }) => {
  await varrerTelas(page, { alvos: true, escuro: false });
  for (const rota of ["/produtos", "/estoque", "/financeiro", "/configuracoes", "/preferencias"]) {
    await usarModo(page, "moderno", rota);
    await foto(page, rota.slice(1));
  }
});

test("6. preferências: escolher o Moderno troca a casca, e voltar ao Simples desfaz", async ({ page }) => {
  await usarModo(page, "simples", "/preferencias");
  const modos = page.getByRole("radiogroup", { name: "Modo de exibição" });
  await modos.getByRole("radio", { name: /Moderno/ }).click();
  await expect(modos.getByRole("radio", { name: /Moderno/ })).toHaveAttribute("aria-checked", "true");
  // A casca do Moderno chega do servidor: a lupa do "Buscar tudo" aparece.
  await expect(page.getByRole("button", { name: "Buscar tudo" })).toBeVisible();

  await modos.getByRole("radio", { name: /Simples/ }).click();
  await expect(page.getByRole("button", { name: "Buscar tudo" })).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-ui-mode", "simples");
});

test("7. no tema escuro, todas as telas mantêm o contraste AA", async ({ page }) => {
  await varrerTelas(page, { alvos: false, escuro: true });
  for (const rota of ["/dashboard", "/caixa", "/financeiro"]) {
    await usarModo(page, "moderno", rota);
    await esperaHidratar(page);
    await page.evaluate(() => {
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
    });
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.waitForTimeout(700);
    await foto(page, `escuro${rota.replace("/", "-")}`);
  }
});

test("8. caixa no Moderno: pagamento em botões, item avulso, desconto e total sempre à vista", async ({
  page,
}) => {
  await usarModo(page, "moderno", "/caixa");
  await esperaHidratar(page);

  // A forma de pagamento é um grupo de rádios de verdade, todos à vista.
  const formas = page.getByRole("group", { name: "Forma de pagamento" });
  // Seis do caixa, mais o Fiado quando a conta liga a venda a prazo no caixa
  // (outra spec da suíte liga).
  for (const nome of [
    "Dinheiro",
    "Pix",
    "Cartão de débito",
    "Cartão de crédito à vista",
    "Cartão de crédito parcelado",
    "Vale alimentação / refeição",
  ]) {
    await expect(formas.getByRole("radio", { name: nome })).toBeVisible();
  }
  await expect(formas.getByRole("radio", { name: "Dinheiro" })).toBeChecked();
  await formas.getByText("Pix", { exact: true }).click();
  await expect(formas.getByRole("radio", { name: "Pix" })).toBeChecked();
  // Sem dinheiro, não há troco a calcular.
  await expect(page.locator("#paid-amount")).toHaveCount(0);

  // Item avulso direto, sem buscar antes.
  await page.getByRole("button", { name: "Item avulso" }).click();
  await page.getByLabel("Nome do item").fill("Sacola avulsa Moderno");
  await page.getByLabel("Valor").fill("1000");
  await page.getByRole("button", { name: "Adicionar avulso" }).click();
  const itens = page.getByRole("region", { name: /Itens da venda/ });
  await expect(itens.getByText("Sacola avulsa Moderno")).toBeVisible();
  await expect(itens.getByText("avulso", { exact: true })).toBeVisible();

  // Desconto pelo link "Dar desconto", no total que está à vista.
  await page.getByRole("button", { name: "Dar desconto" }).click();
  await page.keyboard.type("200");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "− R$ 2,00" })).toBeVisible();

  // O total fica preso na tela: no celular, acima da barra de baixo.
  const registrar = page.getByRole("button", { name: "Registrar venda" });
  await expect(registrar).toBeVisible();
  await expect(registrar).toBeInViewport();
  if (ehMobile()) {
    const total = page.getByRole("region", { name: "Total da venda" });
    await expect(total.getByText("R$ 8,00")).toBeVisible();
    const [barra, nav] = await Promise.all([
      total.boundingBox(),
      page.getByRole("navigation", { name: "Navegação principal" }).boundingBox(),
    ]);
    expect(barra && nav && barra.y + barra.height <= nav.y + 1).toBe(true);
  }
  await semRolagemHorizontal(page);
  await alvosGrandes(page);
  await esperaContrasteAA(page);
  await foto(page, "caixa-avulso");

  await registrar.click();
  const naoImprimir = page.getByRole("button", { name: /^Não( gerar)?$/ });
  await naoImprimir.click();
  await expect(page.getByText(/Venda registrada! Total R\$\s8,00/)).toBeVisible();
});

test("9. produtos e estoque no Moderno: grade de cartões, categorias, abas e o Ajustar", async ({ page }) => {
  await usarModo(page, "moderno", "/produtos");
  await expect(page.getByRole("heading", { level: 1, name: "Produtos" })).toBeVisible();
  await expect(page.getByText(/\d+ produtos? cadastrados?/)).toBeVisible();
  const cartao = page.getByRole("listitem").filter({ hasText: PRODUTO });
  await expect(cartao.getByRole("link", { name: `Editar ${PRODUTO}` })).toBeVisible();
  await expect(cartao.getByRole("button", { name: `Excluir ${PRODUTO}` })).toBeVisible();

  await usarModo(page, "moderno", "/estoque");
  const abas = page.getByRole("navigation", { name: "Partes do estoque" });
  await expect(abas.getByRole("link", { name: "Produtos" })).toHaveAttribute("aria-current", "page");
  const recorte = page.getByRole("group", { name: "Recorte do estoque" });
  await recorte.getByRole("button", { name: "Estoque baixo" }).click();
  await expect(page).toHaveURL(/low=1/);
  await expect(recorte.getByRole("button", { name: "Estoque baixo" })).toHaveAttribute("aria-pressed", "true");
  await recorte.getByRole("button", { name: "Todos" }).click();
  await expect(page).not.toHaveURL(/low=1/);

  // Um botão só por produto; dentro dele, as duas ações de sempre.
  const linha = page.getByRole("listitem").filter({ hasText: PRODUTO });
  const antes = Number((await linha.getByText(/Estoque: \d+/).textContent())?.replace(/\D/g, ""));
  await linha.getByRole("button", { name: "Ajustar" }).click();
  await expect(linha.getByRole("button", { name: "Receber entrada" })).toHaveAttribute("aria-pressed", "true");
  await expect(linha.getByRole("button", { name: "Corrigir o total" })).toBeVisible();
  await linha.getByRole("button", { name: "Aumentar 1" }).click();
  await linha.getByRole("button", { name: "Salvar" }).click();
  await expect(linha.getByText("Entrada de 1 registrada.")).toBeVisible();
  // A etiqueta acompanha o banco assim que a tela recebe a lista nova.
  await expect(linha.getByText(`Estoque: ${antes + 1}`, { exact: true })).toBeVisible();

  await abas.getByRole("link", { name: "Movimentações" }).click();
  await expect(page).toHaveURL(/\/estoque\/movimentacoes/);
  await expect(page.getByRole("navigation", { name: "Partes do estoque" }).getByRole("link", { name: "Movimentações" })).toHaveAttribute("aria-current", "page");
});

test("10. financeiro no Moderno: abas em segmentado, números em blocos e formas de pagamento", async ({ page }) => {
  await usarModo(page, "moderno", "/financeiro?tab=vendas&period=today");
  const abas = page.getByRole("navigation", { name: "Seções do financeiro" });
  await expect(abas.getByRole("link", { name: "Vendas" })).toHaveAttribute("aria-current", "page");
  const faturamento = page.getByRole("region", { name: /Faturamento/ });
  await expect(faturamento.getByText(/^Bruto/)).toBeVisible();
  await expect(faturamento.getByText("Taxas das maquininhas")).toBeVisible();
  await expect(faturamento.getByText("Líquido", { exact: true })).toBeVisible();

  await abas.getByRole("link", { name: "Resumo" }).click();
  await expect(page).toHaveURL(/tab=resumo/);
  const formas = page.getByRole("region", { name: "Por forma de pagamento" });
  await expect(formas.getByText("Pix")).toBeVisible();
  await expect(page.getByRole("region", { name: /Resumo ·/ }).getByText("Resultado")).toBeVisible();
  await semRolagemHorizontal(page);
  await esperaContrasteAA(page);
});
