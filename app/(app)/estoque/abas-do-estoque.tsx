import { Boxes, FileText, History } from "lucide-react";

import { AbasLinks } from "@/components/app/moderno/pecas";

/**
 * As três telas do Estoque como abas, no modo Moderno (no protótipo era uma
 * tela só com abas; aqui cada aba continua sendo a sua página, com o
 * endereço de sempre).
 */
export function AbasDoEstoque({
  atual,
}: {
  atual: "/estoque" | "/estoque/movimentacoes" | "/estoque/compras";
}) {
  return (
    <AbasLinks
      rotulo="Partes do estoque"
      itens={[
        { href: "/estoque", rotulo: "Produtos", Icone: Boxes, ativo: atual === "/estoque" },
        {
          href: "/estoque/movimentacoes",
          rotulo: "Movimentações",
          Icone: History,
          ativo: atual === "/estoque/movimentacoes",
        },
        {
          href: "/estoque/compras",
          rotulo: "Notas de compra",
          Icone: FileText,
          ativo: atual === "/estoque/compras",
        },
      ]}
    />
  );
}
