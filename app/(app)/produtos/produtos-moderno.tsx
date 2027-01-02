import { Check, Package, Pencil, Plus } from "lucide-react";

import { BuscaNome } from "@/components/app/busca-nome";
import { ConfirmDeleteButton } from "@/components/app/confirm-delete-button";
import { LinkAcao } from "@/components/app/link-acao";
import { ChipsMulti } from "@/components/app/moderno/chips-multi";
import { m } from "@/components/app/moderno/estilos";
import { EtiquetaEstoque } from "@/components/app/moderno/etiqueta-estoque";
import { Cabecalho, Vazio } from "@/components/app/moderno/pecas";
import { Paginacao } from "@/components/app/paginacao";
import { RegiaoEmEspera } from "@/components/app/regiao-em-espera";
import { formatBRL } from "@/lib/products/format";
import type { ProductTag, ProductWithTags } from "@/lib/types/db";

import { deleteProduct } from "./actions";

const produtos = (n: number) => `${n} ${n === 1 ? "produto" : "produtos"}`;

/**
 * Produtos no modo Moderno: contagem no cabeçalho, busca de ponta a ponta,
 * categorias em chips e o catálogo numa grade de cartões (preço, custo,
 * categoria e código à vista; Editar e Excluir lado a lado). Os dados, a
 * busca, a paginação e as ações são os mesmos dos outros modos.
 */
export function ProdutosModerno({
  products,
  tags,
  tagsAtuais,
  termo,
  totalProdutos,
  totalPaginas,
  paginaAtual,
  saoParecidos,
  semNenhumProduto,
  confirmacao,
  erro,
}: {
  products: ProductWithTags[];
  tags: ProductTag[];
  tagsAtuais: string[];
  termo: string;
  totalProdutos: number;
  totalPaginas: number;
  paginaAtual: number;
  saoParecidos: boolean;
  semNenhumProduto: boolean;
  confirmacao: string | null;
  erro: boolean;
}) {
  const temFiltro = tagsAtuais.length > 0 || termo !== "";
  const sub = semNenhumProduto
    ? "Cadastre o que você vende."
    : temFiltro
      ? `${produtos(totalProdutos)} neste filtro`
      : `${produtos(totalProdutos)} ${totalProdutos === 1 ? "cadastrado" : "cadastrados"}`;

  return (
    <section className="flex flex-col gap-3.5">
      <Cabecalho
        titulo="Produtos"
        sub={sub}
        acoes={
          <LinkAcao
            href="/produtos/novo"
            className={m.botaoPrincipal}
            icone={<Plus aria-hidden="true" />}
          >
            Novo produto
          </LinkAcao>
        }
      />

      {confirmacao ? (
        <p
          role="status"
          className="bg-tom-ok-fundo text-tom-ok ring-tom-ok-linha flex items-center gap-2 rounded-[0.75rem] px-4 py-3 text-[0.9375rem] font-semibold ring-1 ring-inset"
        >
          <Check aria-hidden="true" className="size-5 shrink-0" />
          {confirmacao}
        </p>
      ) : null}

      {!semNenhumProduto ? (
        <>
          <BuscaNome
            termoAtual={termo}
            rotulo="Buscar produto por nome"
            placeholder="Buscar por nome"
            dica="A lista vai se ajustando conforme você digita."
          />
          {tags.length > 0 ? (
            <ChipsMulti
              param="tag"
              rotulo="Filtrar por categoria"
              textoTodos="Todas"
              selecionados={tagsAtuais}
              opcoes={tags.map((t) => ({ value: t.id, label: t.name }))}
            />
          ) : null}
        </>
      ) : null}

      {erro ? (
        <p className="text-destructive text-base" role="alert">
          Não foi possível carregar os produtos.
        </p>
      ) : semNenhumProduto ? (
        <div className={m.bloco}>
          <Vazio
            Icone={Package}
            acao={
              <LinkAcao
                href="/produtos/novo"
                className={m.botaoPrincipal}
                icone={<Plus aria-hidden="true" />}
              >
                Cadastrar produto
              </LinkAcao>
            }
          >
            <p className="text-foreground font-semibold">Nenhum produto cadastrado ainda</p>
            <p>Crie o primeiro para começar a vender.</p>
          </Vazio>
        </div>
      ) : products.length === 0 ? (
        <div className={m.bloco}>
          <Vazio
            Icone={Package}
            acao={
              <LinkAcao href="/produtos" className={m.botao}>
                Limpar filtros
              </LinkAcao>
            }
          >
            {termo !== ""
              ? `Nenhum produto com “${termo}” no nome${tagsAtuais.length > 0 ? " nas categorias marcadas" : ""}.`
              : "Nenhum produto nas categorias marcadas."}
          </Vazio>
        </div>
      ) : (
        <RegiaoEmEspera>
          {saoParecidos ? (
            <p role="status" className="text-muted-foreground text-sm">
              Nenhum produto com “{termo}” escrito assim. Estes têm o nome parecido:
            </p>
          ) : null}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(19rem,100%),1fr))] gap-2.5">
            {products.map((p) => (
              <li key={p.id} className={`${m.bloco} flex flex-col gap-1.5 px-4 py-3.5`}>
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="min-w-0 text-base leading-snug font-semibold wrap-anywhere">
                    {p.name}
                  </strong>
                  <EtiquetaEstoque produto={p} />
                </div>
                <div className="text-muted-foreground flex flex-wrap items-baseline gap-x-3.5 gap-y-0.5 text-sm">
                  <span className="font-dados text-foreground text-[1.0625rem] font-bold tabular-nums">
                    {formatBRL(p.price)}
                  </span>
                  {p.cost_price !== null ? (
                    <span aria-label={`Preço de custo ${formatBRL(p.cost_price)}`}>
                      custo {formatBRL(p.cost_price)}
                    </span>
                  ) : (
                    <span className="text-tom-perigo font-semibold">sem custo</span>
                  )}
                  {p.tags.length > 0 ? <span>{p.tags.map((t) => t.name).join(", ")}</span> : null}
                </div>
                {p.barcodes.length > 0 ? (
                  <p
                    className="text-muted-foreground text-sm tabular-nums"
                    aria-label={`Códigos de barras ${p.barcodes.join(", ")}`}
                  >
                    {p.barcodes.join(" · ")}
                  </p>
                ) : null}
                <div className="mt-auto flex gap-2 pt-1.5">
                  <LinkAcao
                    href={`/produtos/${p.id}/editar`}
                    className={`${m.botao} flex-1`}
                    aria-label={`Editar ${p.name}`}
                    icone={<Pencil aria-hidden="true" />}
                  >
                    Editar
                  </LinkAcao>
                  <ConfirmDeleteButton id={p.id} productName={p.name} action={deleteProduct} />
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
