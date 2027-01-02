import { Box, Check, Pencil, Plus, Tag, UtensilsCrossed } from "lucide-react";

import { BuscaNome } from "@/components/app/busca-nome";
import { ConfirmDeleteButton } from "@/components/app/confirm-delete-button";
import { FiltroMulti } from "@/components/app/filtro-multi";
import { LinkAcao } from "@/components/app/link-acao";
import { Paginacao } from "@/components/app/paginacao";
import { RegiaoEmEspera } from "@/components/app/regiao-em-espera";
import { buttonVariants } from "@/components/ui/button";
import { padraoSemAcento, parecidos, termosDaBusca } from "@/lib/db/busca";
import { formatBRL, formatQuantity } from "@/lib/products/format";
import { listarTags } from "@/lib/products/tags";
import { createClient } from "@/lib/supabase/server";
import type { Product, ProductTag, ProductWithTags } from "@/lib/types/db";
import { cn } from "@/lib/utils";

import { getUiModeFromCookie } from "@/lib/ui-mode/cookie";

import { deleteProduct } from "./actions";
import { ProdutosModerno } from "./produtos-moderno";

export const metadata = {
  title: "Produtos",
};

/**
 * Produtos por página. A listagem antes trazia o catálogo INTEIRO, com os
 * códigos de barras aninhados — com centenas de itens, a tela ficava pesada
 * no celular. O corte é feito no banco (range + count exato), não no
 * cliente.
 */
const PAGE_SIZE = 15;

function pickString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** O filtro de categorias viaja repetido na URL (`?tag=a&tag=b`). */
function pickAll(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function parsePage(value: string | string[] | undefined): number {
  const n = Number.parseInt(pickString(value) ?? "1", 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

type ProductRow = Product & {
  product_barcodes: { barcode: string }[] | null;
  product_tag_links: { tag_id: string }[] | null;
};

// As duas variantes são escritas por extenso, e não montadas com template: o
// parser de tipos do supabase-js só lê o `select` como literal e desiste de um
// pedaço interpolado, derrubando o `tsc`.
const COLUNAS =
  "id, user_id, name, price, cost_price, track_stock, stock_quantity, created_at, updated_at, product_barcodes(barcode), product_tag_links(tag_id)";

const COLUNAS_FILTRADAS =
  "id, user_id, name, price, cost_price, track_stock, stock_quantity, created_at, updated_at, product_barcodes(barcode), product_tag_links(tag_id), filtro:product_tag_links!inner(tag_id)";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  // As categorias começam a vir já; só se espera por elas quando a URL
  // filtra por categoria, porque aí a lista depende de saber quais existem.
  const tagsPedidas = pickAll(params.tag);
  const carregandoTags = listarTags(supabase);
  // Só vale filtro por categoria que existe: parâmetro inventado na URL é
  // descartado em vez de devolver uma lista vazia sem explicação.
  const tagsAtuais =
    tagsPedidas.length === 0
      ? []
      : await carregandoTags.then((tags) =>
          tagsPedidas.filter((id) => tags.some((t) => t.id === id)),
        );
  const termo = (pickString(params.q) ?? "").trim();

  const paginaPedida = parsePage(params.page);
  const offset = (paginaPedida - 1) * PAGE_SIZE;

  // O filtro por categoria é uma SUBCONSULTA, não uma lista de ids.
  //
  // Antes os vínculos eram lidos primeiro e os ids despejados na query string
  // (~37 bytes cada): a lista parava no teto calado do PostgREST e a
  // categoria escondia produtos. Trazer os ids em páginas resolveria o corte
  // mas pioraria a URL. O `!inner` com apelido filtra o produto no próprio
  // banco — nenhum id viaja, e o `count` continua exato.
  //
  // O apelido importa: `filtro:` é o vínculo que FILTRA (só a categoria
  // pedida), enquanto `product_tag_links` segue trazendo TODAS as etiquetas
  // do produto, que é o que as tarjas da lista mostram. Várias categorias
  // marcadas somam (OU): o produto entra se tiver QUALQUER uma delas.
  let query = supabase
    .from("products")
    .select(tagsAtuais.length > 0 ? COLUNAS_FILTRADAS : COLUNAS, {
      count: "exact",
    })
    .order("created_at", { ascending: false });
  if (tagsAtuais.length > 0) {
    query = query.in("filtro.tag_id", tagsAtuais);
  }
  // A busca corta no banco, não no cliente: só assim a contagem e a
  // paginação continuam certas com o catálogo inteiro. Cada palavra precisa
  // estar no nome, em qualquer ordem e com ou sem acento (`lib/db/busca.ts`).
  for (const palavra of termosDaBusca(termo)) {
    query = query.filter("name", "imatch", padraoSemAcento(palavra));
  }

  // Sem filtro de categoria, a lista e as categorias viajam juntas: era uma
  // consulta em série a mais em toda abertura da tela.
  const [{ data, error, count }, tags] = await Promise.all([
    query.range(offset, offset + PAGE_SIZE - 1),
    carregandoTags,
  ]);

  // Nenhum nome com essas palavras: em vez da lista vazia, os de nome
  // PARECIDO — quem digitou "biscoto" quer o "Biscoito". O banco pré-seleciona
  // por trigramas (RPC da migration 0025) e `parecidos` decide; sem paginação,
  // porque são poucos e vêm do mais ao menos parecido.
  let linhas = (data ?? []) as unknown as ProductRow[];
  let saoParecidos = false;
  // Pela contagem, não pela página: "?page=5" vazia com achados na página 1
  // não é "nada bate".
  if (!error && (count ?? 0) === 0 && termo !== "") {
    let aproximada = supabase
      .rpc("produtos_parecidos", { p_busca: termo })
      .select(tagsAtuais.length > 0 ? COLUNAS_FILTRADAS : COLUNAS);
    if (tagsAtuais.length > 0) {
      aproximada = aproximada.in("filtro.tag_id", tagsAtuais);
    }
    const { data: candidatos } = await aproximada;
    linhas = parecidos(
      (candidatos ?? []) as unknown as ProductRow[],
      termo,
      (p) => p.name,
    ).slice(0, PAGE_SIZE);
    saoParecidos = linhas.length > 0;
  }

  // O total vem do `count` da própria consulta (exato, com o filtro
  // aplicado); a página é limitada depois, para "?page=99" mostrar a última
  // em vez de uma tela vazia.
  const totalProdutos = saoParecidos ? linhas.length : (count ?? 0);
  const totalPaginas = Math.max(1, Math.ceil(totalProdutos / PAGE_SIZE));
  const paginaAtual = Math.min(paginaPedida, totalPaginas);

  const porId = new Map(tags.map((t) => [t.id, t]));
  // `as unknown as`, como em Compras e Movimentações: o parser de tipos do
  // supabase-js não conhece o embed com apelido (`filtro:…!inner`) e devolve
  // um ParserError no lugar da linha. O formato real é o de sempre — o
  // apelido só filtra, não muda as colunas.
  const products: ProductWithTags[] = linhas.map((p) => ({
    ...p,
    barcodes: (p.product_barcodes ?? []).map((b) => b.barcode),
    tags: (p.product_tag_links ?? [])
      .map((l) => porId.get(l.tag_id))
      .filter((t): t is ProductTag => Boolean(t)),
  }));

  const temFiltro = tagsAtuais.length > 0 || termo !== "";
  const semNenhumProduto = totalProdutos === 0 && !temFiltro;

  // Confirmação de quem acabou de salvar e foi trazido para cá. O aviso não
  // pode nascer no formulário: ele some junto com a tela que sai.
  const salvo = pickString(params.salvo);
  const nomeSalvo = pickString(params.nome)?.slice(0, 60);
  const confirmacao =
    salvo === "novo"
      ? `Produto ${nomeSalvo ? `“${nomeSalvo}” ` : ""}cadastrado.`
      : salvo === "editado"
        ? `Produto ${nomeSalvo ? `“${nomeSalvo}” ` : ""}atualizado.`
        : null;

  if ((await getUiModeFromCookie()) === "moderno") {
    return (
      <ProdutosModerno
        products={products}
        tags={tags}
        tagsAtuais={tagsAtuais}
        termo={termo}
        totalProdutos={totalProdutos}
        totalPaginas={totalPaginas}
        paginaAtual={paginaAtual}
        saoParecidos={saoParecidos}
        semNenhumProduto={semNenhumProduto}
        confirmacao={confirmacao}
        erro={Boolean(error)}
      />
    );
  }

  return (
    <section className="minimal:max-sm:gap-4 flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="minimal:max-sm:text-xl text-3xl font-semibold tracking-tight">
            Produtos
          </h1>
          <p className="minimal:max-sm:text-sm minimal:max-sm:mt-1 text-muted-foreground mt-2 text-lg">
            Cadastre e organize o que você vende.
          </p>
        </div>
        <LinkAcao
          href="/produtos/novo"
          className={cn(
            buttonVariants(),
            "minimal:max-sm:h-11 minimal:max-sm:text-base h-14 px-6 text-lg font-medium sm:self-start",
          )}
          icone={<Plus aria-hidden="true" className="size-5" />}
        >
          Novo produto
        </LinkAcao>
      </header>

      {confirmacao ? (
        <p
          role="status"
          className="border-primary/35 bg-primary/10 text-primary flex items-center gap-2 rounded-xl border px-4 py-3 text-base font-medium"
        >
          <Check aria-hidden="true" className="size-5 shrink-0" />
          {confirmacao}
        </p>
      ) : null}

      {!semNenhumProduto ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
          <div className="sm:max-w-sm sm:flex-1">
            <BuscaNome
              termoAtual={termo}
              rotulo="Buscar por nome"
              placeholder="Comece a digitar…"
              dica="A lista vai se ajustando conforme você digita."
            />
          </div>
          {tags.length > 0 ? (
            <div>
              <FiltroMulti
                param="tag"
                rotulo="Filtrar por categoria"
                selecionados={tagsAtuais}
                textoVazio="Todas as categorias"
                opcoes={tags.map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p className="text-destructive text-base" role="alert">
          Não foi possível carregar os produtos.
        </p>
      ) : semNenhumProduto ? (
        <EmptyState />
      ) : products.length === 0 ? (
        <div className="bg-muted/40 flex flex-col items-center gap-3 rounded-xl p-8 text-center">
          <p className="text-base">
            {termo !== ""
              ? `Nenhum produto com “${termo}” no nome${tagsAtuais.length > 0 ? " nas categorias marcadas" : ""}.`
              : "Nenhum produto nas categorias marcadas."}
          </p>
          <LinkAcao
            href="/produtos"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "h-12 px-5 text-base",
            )}
          >
            Limpar filtros
          </LinkAcao>
        </div>
      ) : (
        <RegiaoEmEspera>
          {saoParecidos ? (
            <p
              role="status"
              className="bg-muted/40 rounded-xl px-4 py-3 text-base"
            >
              Nenhum produto com “{termo}” escrito assim. Estes têm o nome
              parecido:
            </p>
          ) : null}
          <ul className="minimal:max-sm:gap-2 flex flex-col gap-3">
            {products.map((p) => (
              <li
                key={p.id}
                className="minimal:max-sm:gap-2 minimal:max-sm:p-3.5 ring-foreground/10 bg-card flex flex-col gap-3 rounded-xl p-4 ring-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="minimal:max-sm:text-base text-foreground min-w-0 text-xl font-semibold wrap-anywhere">
                      {p.name}
                    </span>
                    <StockBadge product={p} />
                  </div>
                  {p.tags.length > 0 ? (
                    <ul className="flex flex-wrap gap-2">
                      {p.tags.map((tag) => (
                        <li
                          key={tag.id}
                          className="bg-muted text-muted-foreground flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm"
                        >
                          <Tag aria-hidden="true" className="size-3.5" />
                          {tag.name}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="minimal:max-sm:text-xs minimal:max-sm:gap-x-3 text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-base">
                    <span className="minimal:max-sm:text-sm text-foreground text-lg font-medium">
                      {formatBRL(p.price)}
                    </span>
                    {p.cost_price !== null ? (
                      <span
                        aria-label={`Preço de custo ${formatBRL(p.cost_price)}`}
                      >
                        Custo: {formatBRL(p.cost_price)}
                      </span>
                    ) : null}
                    {p.barcodes.length > 0 ? (
                      <span
                        aria-label={`Códigos de barras ${p.barcodes.join(", ")}`}
                      >
                        {p.barcodes.length === 1 ? "Código: " : "Códigos: "}
                        <span className="font-mono">
                          {p.barcodes.join(" · ")}
                        </span>
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex gap-2">
                  <LinkAcao
                    href={`/produtos/${p.id}/editar`}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "minimal:max-sm:h-10 minimal:max-sm:px-3 minimal:max-sm:text-sm h-12 flex-1 px-4 text-base sm:flex-initial",
                    )}
                    aria-label={`Editar ${p.name}`}
                    icone={<Pencil aria-hidden="true" className="size-4" />}
                  >
                    Editar
                  </LinkAcao>
                  <ConfirmDeleteButton
                    id={p.id}
                    productName={p.name}
                    action={deleteProduct}
                  />
                </div>
              </li>
            ))}
          </ul>
          <Paginacao
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            total={totalProdutos}
            singular="produto"
            plural="produtos"
            rotulo="Páginas da lista de produtos"
          />
        </RegiaoEmEspera>
      )}
    </section>
  );
}

function EmptyState() {
  return (
    <div className="minimal:max-sm:p-6 bg-muted/40 flex flex-col items-center gap-3 rounded-xl p-10 text-center">
      <Box aria-hidden="true" className="text-muted-foreground size-10" />
      <h2 className="minimal:max-sm:text-base text-xl font-medium">
        Nenhum produto cadastrado ainda
      </h2>
      <p className="text-muted-foreground text-base">
        Crie seu primeiro produto para começar a vender.
      </p>
      <LinkAcao
        href="/produtos/novo"
        className={cn(
          buttonVariants(),
          "minimal:max-sm:h-11 minimal:max-sm:text-base mt-2 h-14 px-6 text-lg font-medium",
        )}
        icone={<Plus aria-hidden="true" className="size-5" />}
      >
        Cadastrar produto
      </LinkAcao>
    </div>
  );
}

function StockBadge({ product }: { product: Product }) {
  if (!product.track_stock) {
    return (
      <span
        className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
        aria-label="Produto sob demanda, sem controle de estoque"
      >
        <UtensilsCrossed aria-hidden="true" className="size-4" />
        Sob demanda
      </span>
    );
  }

  const qty = product.stock_quantity ?? 0;
  return (
    <span
      className="bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium"
      aria-label={`Estoque: ${formatQuantity(qty)}`}
    >
      <Box aria-hidden="true" className="size-4" />
      Estoque: {formatQuantity(qty)}
    </span>
  );
}
