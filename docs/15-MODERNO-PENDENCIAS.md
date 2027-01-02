# 15 — Modo Moderno: o que ainda falta adequar (levantamento de 02/01/2027)

O modo Moderno (painel em blocos) entrou em produção nos dois apps em
02/01/2027 (gaveta#66 `1d44eef`, fiadoapp-v2#37 `d0a8334`). As telas
principais seguem o protótipo aprovado; este documento lista o que **ainda
está no desenho antigo** dentro do Moderno, pedido do dono ("aquelas caixas
de diálogo sobre selecionar o tipo de comprovante ou tipo de espelho de
vendas, entre outras coisas"). Vale para os dois apps; o que é de um só diz
qual.

Regra de sempre: nada disso pode mudar o Simples nem o Minimalista. Cada
ajuste usa a variante `moderno:` ou um desenho próprio escolhido pelo modo,
e a suíte completa mais as fotos de referência provam que o resto ficou igual.

## 0. 🔴 Antes de tudo: a produção do FiadoApp está com o CSS antigo

**O que se vê:** em fiadoapp.net, no modo Moderno, as telas têm a estrutura
nova mas **o estilo antigo** — no celular a barra de baixo some (o
`minimal:max-sm:block` só vale para o Minimalista), e nenhuma classe
`moderno:` nem os tons novos existem. Simples e Minimalista não são afetados
(o estilo antigo cobre tudo o que eles usam).

**Prova:** a folha de estilo servida
(`/_next/static/immutable/chunks/33z16f8k-laf2.css`, 69 KB) não tem nenhuma
regra `.moderno\:` nem `--tom-ok`; o build local do mesmo commit gera 83 KB
com elas, e a produção do Gaveta está certa. O log do deploy de produção do
FiadoApp mostra "Restored build cache from previous deployment" e "Compiled
successfully in 3.4s": o Turbopack reaproveitou o CSS do build anterior.

**Como resolver (2 minutos):** Vercel → projeto `fiadoapp` → Deployments → o
último de Production → ⋯ → **Redeploy**, **desmarcando "Use existing Build
Cache"**. Depois conferir:

```bash
curl -s https://fiadoapp.net/login | grep -oE 'chunks/[^"]+\.css'   # pegar o nome do CSS
curl -s https://fiadoapp.net/_next/static/immutable/chunks/<nome>.css | grep -c 'moderno\\:'   # tem de ser > 0
```

e rodar `BASE_URL=https://fiadoapp.net npx playwright test
tests/e2e/modo-moderno.spec.ts tests/e2e/csp-nonce.spec.ts` no FiadoApp
(18 testes; o do painel no celular reprova enquanto o CSS estiver velho).

**Para não voltar a acontecer:**
- O Preview do FiadoApp **não é testado automaticamente** (falta o
  `VERCEL_AUTOMATION_BYPASS_SECRET` no `.env.local` do Fiado; o Gaveta tem).
  Foi assim que o CSS velho passou. Criar o segredo em Vercel → fiadoapp →
  Settings → Deployment Protection → Protection Bypass for Automation e
  guardar o valor no `.env.local` (só o nome vai para a documentação).
- Guarda nova nos dois apps: um teste que baixa a folha de estilo servida e
  exige uma regra do Moderno (ex.: `data-ui-mode=moderno]{font-size:100%`).

Há ainda uma correção de teste pronta (o `abrir()` do `modo-moderno.spec.ts`
do Fiado espera o React montar; contra a produção o teste apertava Ctrl+K
antes de o atalho existir), no PR aberto `test(e2e): espera o React montar`.

## 1. Caixas de diálogo e folhas (o pedido do dono)

Todas usam o mesmo molde antigo: fundo escuro `fixed inset-0 … bg-black/50`
e um cartão `bg-card … max-w-md rounded-xl p-6`, centralizado também no
celular. No protótipo elas são a **folha**: no celular sobe de baixo
(raio de 20 px só em cima, ocupa a largura, respeita a área segura), no
computador fica no meio com até 560 px e raio de 20 px; título de 21 px em
negrito (letra de dados), apoio em cinza, botões de 44 px — no celular um
embaixo do outro, no computador em fila à direita.

| App | O quê | Arquivo |
|---|---|---|
| Fiado | **Escolher o formato do comprovante / espelho** (PDF, imagem) | `components/app/formato-dialog.tsx` |
| Fiado | Escolha do formato dentro da quitação (PDF, Imagem, Não gerar) | `components/app/formato-escolha.tsx` |
| Fiado | Botão que abre o espelho/comprovante | `components/app/botao-comprovante.tsx` |
| Fiado | Confirmações (quitar tudo, as marcadas, um valor, excluir) | `components/app/confirm-dialog.tsx` |
| Gaveta | **Comprovante da venda no celular** (PDF, Imagem) | `components/app/botao-comprovante-venda.tsx` |
| Gaveta | Convite "Imprimir comprovante?" depois da venda | `app/(app)/caixa/pos-client.tsx` (`printPrompt`) |
| Gaveta | Confirmações (estornar nota, excluir a prazo, conta, sair…) | `components/app/confirm-dialog.tsx` |
| Os dois | Painel "Mais" da barra de baixo (já é folha, no desenho antigo) | `components/app/bottom-nav.tsx` |
| Os dois | Escolha do modo na primeira visita | `components/app/modo-chooser.tsx` |
| Os dois | "Gerando o comprovante…" por cima da tela | `components/receipt/emissor-comprovante.tsx` |
| Gaveta | Leitura do código pela câmera | `components/app/barcode-scanner.tsx` |
| Gaveta | Dicas (tela cheia do caixa, personalizar a marca) | `components/app/caixa-fullscreen-tip.tsx`, `personalization-tip.tsx` |
| Os dois | Faixa do ecossistema no painel | `components/app/ecossistema-anuncio.tsx` |
| Os dois | Avisos curtos (toasts do sonner) | `components/ui/sonner.tsx` |

**Como fazer de uma vez:** uma peça `Folha` em
`components/app/moderno/` (ou classes `moderno:` no molde comum) e trocar o
cartão dos diálogos por ela; como são poucos componentes compartilhados, o
`confirm-dialog` e o `formato-dialog` sozinhos cobrem a maior parte das
telas. Animação: subir de baixo em 0,22 s (`tw-animate-css` já está no
projeto), sem animação com "reduzir movimento".

## 2. Telas que só herdaram as peças (ainda sem o desenho do protótipo)

Nelas os campos, botões e cartões já têm o desenho novo (pelos primitivos e
pelas regras do Moderno), mas a organização é a antiga: cabeçalho clássico,
seções soltas, sem a linha-resumo.

**Gaveta**
- Entrada por nota: `estoque/compras/nova` e `[id]/editar` (`nota-form.tsx`,
  1.227 linhas), `importar-nota.tsx`, `leitura-em-andamento.tsx`, detalhe da
  nota `estoque/compras/[id]/page.tsx`, `estorno-nota-button.tsx`.
- Abertura e fechamento do caixa: `caixa/sessao/page.tsx` (cabeçalho
  antigo) e `session-client.tsx` (só o "Esperado" foi adequado).
- Minha conta: `minha-conta/page.tsx` e `account-client.tsx` (e os diálogos
  de e-mail, senha e exclusão).
- Preferências: cabeçalho de `preferencias/page.tsx` e o miolo de
  `brand-section`, `logo-section`, `fees-section`, `receipt-section`.
- Ecossistema: `ecossistema/page.tsx`, `eco-toggle.tsx`,
  `fiado-pdv-toggle.tsx`.
- No caixa: o painel "produto não encontrado" (`produto-nao-encontrado.tsx`,
  borda tracejada antiga) e a escolha do cliente da venda a prazo
  (`fiado-cliente-combobox.tsx`).
- Peças soltas: categorias no cadastro de produto (`tag-picker.tsx`, chips
  redondos antigos), `paginacao.tsx`, abas do topo no tablet
  (`app-nav.tsx`, de 640 a 1023 px), `filtro-multi.tsx` (não aparece mais em
  Produtos no Moderno, mas ainda existe).

**FiadoApp**
- Detalhe da venda: `vendas/[id]/page.tsx` e `venda-acoes.tsx` (quitar,
  excluir, espelho, WhatsApp).
- Histórico do cliente: `clientes/[id]/historico/page.tsx`.
- Conta: `configuracoes/conta/page.tsx` e `conta-client.tsx`.
- Preferências: cabeçalho de `configuracoes/preferencias/page.tsx` e
  `marca-section.tsx` (logo).
- Ecossistema: `ecossistema/page.tsx` e os dois toggles.
- Busca rápida do painel: `dashboard/dashboard-search.tsx` (campo antigo
  dentro do bloco novo).
- Gráfico de faturamento da Analytics: conferir as cores em
  `analytics/grafico-faturamento.tsx` (devem ser as `--dado-*`).
- Página do comprovante/espelho com os botões de compartilhar:
  `components/receipt/comprovante-shell.tsx` (o papel em si fica neutro de
  propósito).

**Os dois:** entrada, cadastro, recuperar e redefinir a senha
(`app/(auth)/…`) ficam fora da casca e não têm Moderno — decidir com o dono
se entram (o modo vem do cookie do aparelho, então dá). Carregadores
(`gaveta-loader`, `fiado-loader`, `loading.tsx`) seguem os de antes.

## 3. Detalhes do protótipo que ainda não existem

- **Venda fechada com festa discreta:** no protótipo, um círculo se desenha e
  o visto aparece (sem confete) antes do comprovante. Hoje vai direto para o
  convite de imprimir.
- **Item que acabou de entrar** na venda desliza de leve (só quando não é
  bipagem em sequência).
- **Cobrar** com a prévia da mensagem numa folha antes de abrir o WhatsApp
  (hoje o botão abre direto).
- **Espelho** com a prévia numa folha (hoje abre a escolha de formato).
- **Receber** numa folha (hoje abre as três formas logo abaixo dos botões —
  funciona, mas o protótipo usa folha).

## 4. Ordem sugerida para a próxima sessão

1. Item 0 (o redeploy sem cache e a conferência).
2. A folha do Moderno nos diálogos do item 1, começando pelos de comprovante
   e espelho (o que o dono citou).
3. Entrada por nota e detalhe da venda (as telas mais usadas do item 2).
4. O resto do item 2 e os detalhes do item 3, um PR por app, com os testes
   do Moderno crescendo junto (`modo-moderno-visual.spec.ts` no Gaveta,
   `modo-moderno.spec.ts` no Fiado).
