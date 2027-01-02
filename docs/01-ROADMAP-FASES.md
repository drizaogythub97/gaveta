# 01 — Roadmap por Fases

Este é o plano de execução. As fases foram desenhadas para que o desenvolvimento seja **rápido porém seguro**, com uma primeira versão testável o quanto antes. A **Fase 0 exige ações suas** (Adriano) antes que o Claude Code consiga trabalhar de forma autônoma; as demais são majoritariamente automatizadas pelo Claude Code.

Legenda: 👤 = ação sua · 🤖 = Claude Code · ⏱️ = estimativa.

---

## FASE 0 — Pré-requisitos (suas ações) 👤 ⏱️ ~30–45 min

O objetivo é deixar as contas e segredos prontos. Você já tem **GitHub**; falta **Supabase** e **Vercel**.

### 0.1 — Criar o repositório no GitHub

1. Crie um repositório **público** chamado `gaveta`.
2. **Não** adicione README/licença pelo site (o projeto já traz os seus).
3. Guarde a URL (ex.: `https://github.com/SEU-USUARIO/gaveta`).

### 0.2 — Criar conta e projeto no Supabase

1. Acesse https://supabase.com e entre com o **GitHub** (login social, mais rápido).
2. Clique em **New project**.
   - **Name:** `erp-simples`
   - **Database Password:** gere uma senha forte e **guarde-a** (você vai usar raramente, mas não dá para recuperar).
   - **Region:** escolha **South America (São Paulo)** para menor latência.
   - **Plan:** Free.
   - **Security (opções na criação):** marque **"Enable automatic RLS"** (rede de segurança que ativa RLS em toda tabela nova — alinhado à nossa regra "RLS sempre ativo"). Deixe **"Enable Data API"** marcado (necessário para o `supabase-js`) e **"Automatically expose new tables"** marcado (seguro, pois o RLS default-deny protege tudo). Todas reversíveis nas configurações depois.
3. Aguarde ~2 min até o projeto provisionar.
4. Em **Project Settings → Data API**, copie:
   - **Project URL** → vai em `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable / anon key** → vai em `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Em **Project Settings → API Keys** copie a **secret / service_role key** → vai em `SUPABASE_SERVICE_ROLE_KEY`. **Trate como senha** (nunca exponha).
6. Em **Authentication → Providers**, confirme que **Email** está habilitado. Para o MVP, em **Authentication → Sign In / Providers → Email**, você pode **desativar "Confirm email"** temporariamente para testar mais rápido (reative antes de publicar).

### 0.3 — Criar conta na Vercel

1. Acesse https://vercel.com e entre com o **GitHub**.
2. Não precisa importar o projeto agora — faremos isso na Fase 6, quando houver código.
3. Apenas confirme que a conta existe e está vinculada ao seu GitHub.

### 0.4 — Entregar os segredos ao Claude Code

- Crie localmente o arquivo `.env.local` (copiando de `.env.example`) e cole os valores dos passos acima.
- **Checklist de saída da Fase 0:** repositório criado ✓ · projeto Supabase no ar ✓ · 3 chaves copiadas ✓ · conta Vercel pronta ✓.

> A partir daqui o Claude Code assume. Abra o Claude Code na pasta do projeto e siga este roadmap por fases.

---

## FASE 1 — Fundação do projeto 🤖 ⏱️ ~30 min

- Inicializar Next.js (App Router) + TypeScript + Tailwind + ESLint/Prettier.
- Instalar e configurar shadcn/ui com os tokens do [design system](./02-DESIGN-SYSTEM-IDOSOS.md).
- Estrutura de pastas, `npm scripts`, configuração de testes (Vitest + Playwright).
- Cliente Supabase para Server e Client Components (`@supabase/ssr`) + middleware de sessão.
- **Entregável:** app roda em `localhost:3000` com página inicial e conexão ao Supabase validada.

## FASE 2 — Banco de dados e segurança de dados 🤖 ⏱️ ~30 min

- Aplicar migração SQL com o [modelo de dados](./03-SEGURANCA-E-DADOS.md): tabelas `profiles`, `products`, `sales`, `sale_items`.
- **Habilitar RLS em todas as tabelas** e criar políticas por `user_id` (isolamento total).
- Trigger de criação de `profile` no signup; função transacional para registrar venda + baixar estoque.
- **Entregável:** banco com isolamento garantido e testes de RLS passando.

## FASE 3 — Autenticação e cadastro 🤖 ⏱️ ~45 min

- Tela de **login** (index do sistema), **cadastro** com **aceite obrigatório da política de privacidade**, e **recuperação de senha**.
- Proteção de rotas via middleware usando `supabase.auth.getUser()`.
- Mensagens de erro amigáveis em português simples.
- **Entregável:** fluxo completo de criar conta → logar → sair.

## FASE 4 — Produtos e Frente de Caixa 🤖 ⏱️ ~1h30 (MVP testável aqui ✅)

- CRUD de produtos, incluindo **código de barras opcional** e a opção **controlar estoque (sim/não)** — produtos como marmitas ficam sem quantidade definida.
- **Frente de caixa** (ver estratégia no [design system](./02-DESIGN-SYSTEM-IDOSOS.md#frente-de-caixa)): adição por **leitura de código de barras (scanner USB/teclado)**, busca com autocompletar, item avulso por digitação, cálculo automático, registro da venda com baixa de estoque **apenas para produtos que controlam quantidade**.
- **Entregável: PRIMEIRA VERSÃO TESTÁVEL** — dá para cadastrar produto e vender.

## FASE 5 — Dashboards 🤖 ⏱️ ~1h30

- Dashboard **inicial** (atalhos + indicadores: faturamento dia/mês, nº de vendas, estoque baixo).
- Dashboard **estoque** com filtros dinâmicos e listagem reativa.
- Dashboard **financeiro** com vendas, filtros e faturamento por período (hoje, 7d, 30d, mês, personalizado).
- **Entregável:** visão gerencial completa do MVP.

## FASE 6 — Deploy 🤖 + 👤 ⏱️ ~30 min

- 👤 Importar o repositório na Vercel e colar as variáveis de ambiente no painel.
- 🤖 Ajustar `redirect URLs` no Supabase para o domínio da Vercel; validar build de produção.
- **Entregável:** sistema no ar com URL pública (deploy automático a cada push).

> **Status (2026-06-21):** concluída. App em produção em
> `https://gaveta-erp.vercel.app` (deploy automático a cada push na `main`).
> Decisão: **não** vamos reativar "Confirm email", configurar SMTP próprio
> nem customizar templates de e-mail — fora do escopo. O reset de senha
> continua funcionando com os e-mails padrão do Supabase.

---

## Fases de melhoria pós-deploy (A–C) — ANTES das Fases 7 e 8

> Decisão (2026-06-22): antes de fechar segurança (7) e qualidade (8), entram
> três melhorias. **Marca do produto definida: "Gaveta".** Tudo em **branch**
> (a `main` é produção). A integração no código respeita os tokens atuais do
> sistema — **não trocar a paleta**; a identidade é que segue o sistema.

### FASE A — Identidade visual ✅ CONCLUÍDA (parte criativa)
- Nome do produto: **Gaveta** (pesquisa de disponibilidade feita; "Gestor" e
  "Galp" descartados — genérico/concorrido e marca registrada, respectivamente).
- Assets finais em **`assets/brand/`**, nas cores exatas dos tokens do sistema
  (`--primary #1b7a43`, `--foreground #1a1a1a`, branco). Ver `assets/brand/BRAND.md`.
- Inclui: ícones de app (master/512/192), `maskable` (192/512), `apple-touch-icon`,
  `favicon.ico` (+16/32/48), `og-image` (1200×630), wordmark horizontal e
  empilhado, marca isolada transparente e versões monocromáticas (tinta/branco).
- **Pendente (no Claude Code, em branch):** integrar — substituir
  `app/favicon.ico`, adicionar `app/icon.png`/`app/apple-icon.png`, criar
  `manifest.webmanifest` (referenciando inclusive os `maskable`), definir
  `metadata`/OpenGraph com `og-image.png` e exibir o nome **"Gaveta"** na UI.
  - ⚠️ "Gaveta" é a marca do **produto**, separada do `brand_name`/logo **por
    loja** que cada usuário já personaliza em Preferências. Não misturar.

### FASE B — Microinterações, loading e toasts ✅ CONCLUÍDA
- Transições suaves entre telas/estados e animações de carregamento via
  `loading.tsx` (skeletons) por rota + transições CSS. **Sempre respeitar
  `prefers-reduced-motion`** e manter movimento sóbrio (público idoso).
- Sistema de **toasts** (sugestão: Sonner, compatível com o shadcn em uso).
- Toasts de orientação: (1) incentivar **personalização** (link p/ Preferências);
  (2) avisar do **modo tela cheia** da frente de caixa (este depende da Fase C).
- Toasts dismissíveis, `aria-live`, tempo generoso; "já vi isto" persistido em
  armazenamento **não sensível** (localStorage/cookie ou preferência do usuário).

### FASE C — Frente de caixa: desktop horizontal + tela cheia ✅ CONCLUÍDA
- Reorganizar o POS (`app/(app)/caixa/`) em layout de duas colunas que usa o
  espaço horizontal **sem rolagem** em telas grandes (`lg+`): busca/entrada de um
  lado, carrinho/totais do outro.
- **Modo tela cheia via atalho** (Fullscreen API) + botão.
- **Mobile permanece como está hoje** (restringir por breakpoints).
- ⚠️ **Atenção crítica:** o POS lê **código de barras como entrada de teclado**.
  O atalho de tela cheia precisa de tecla que **não** apareça em códigos de
  barras (ex.: `F11`/F-key dedicada, ou botão + modificador). Definir e testar
  para o scanner não disparar fullscreen sem querer.

> Fases A–C **concluídas** e mescladas. As Fases 7 e 8 também (ver abaixo).
> As novas melhorias **D–H** (definidas em 2026-06-26) entram **antes da Fase 9**.

---

## FASE 7 — Segurança aprofundada 🤖 ⏱️ ~1h

Ver fases detalhadas em [03-SEGURANCA-E-DADOS.md](./03-SEGURANCA-E-DADOS.md#fases-de-segurança):

- Validação de entrada (Zod) no cliente e servidor; rate limiting no login/cadastro.
- Headers de segurança (CSP, HSTS, etc.) e proteção CSRF.
- Revisão de RLS com testes automatizados de tentativa de acesso cruzado.
- Política de senha, sanitização e tratamento de erros sem vazar informação.
- Rodar `/security-review` e corrigir achados.

> **Status: concluída** (ver `docs/05-SEGURANCA-HARDENING.md`).

## FASE 8 — Qualidade, acessibilidade e polimento 🤖 ⏱️ ~1h

- Auditoria Lighthouse (meta ≥ 95 em Acessibilidade/Performance).
- Testes E2E (Playwright) dos fluxos críticos.
- Responsividade fina (mobile/desktop), estados de carregamento e vazio.
- Backup: documentar/automatizar export periódico do banco (compensa a ausência de backup no plano grátis).

> **Status: concluída** (ver `docs/06-QUALIDADE-FASE8.md`).

---

## Melhorias pré-portfólio (D–H) — definidas em 2026-06-26, ANTES da Fase 9

> Tudo em **branch** (a `main` é produção). Pilares inegociáveis mantidos:
> **simplicidade/intuitividade** e **segurança** (RLS sempre, Zod no servidor,
> `service_role` nunca no cliente, erros genéricos, `getUser()` no servidor).
> Cada item pode virar uma branch própria. Migrações novas seguem a ordem
> `0006+` com RLS desde o início.

### FASE D — Caixa e estoque: correções e novos recursos ✅ CONCLUÍDA (PR #8, 2026-06-26)
- **Estorno que devolve o estoque** — feito via RPC transacional
  `set_sale_status` (substitui o update simples do `toggleSaleStatus`): estorno
  devolve quantidades, reativação rebaixa; idempotente; ignora `track_stock=false`.
- **Desconto na venda** — implementado **só no total** (decisão do dono):
  coluna `sales.discount_amount`, validação `0 ≤ desconto ≤ subtotal` no servidor
  e na RPC `register_sale`; campo no POS e exibição no Financeiro.
- **Histórico de movimentação** — tabela `stock_movements` (RLS, **só
  insert/select** = imutável), alimentada por venda/estorno (RPCs) e
  reposição/ajuste (nova RPC `adjust_stock`); página `/estoque/movimentacoes`.
- Migration `0006`. Bônus na mesma PR: correção de animações aceleradas sob
  `prefers-reduced-motion` + indicador "Buscando produto…" no POS.

### FASE E — Fechamento de caixa ✅ CONCLUÍDA (PR #9, 2026-06-26)
- `cash_sessions` (uma aberta por usuário, índice parcial único) + `cash_movements`
  (sangria/suprimento); `sales.cash_session_id` vincula vendas em dinheiro à
  sessão aberta (pix/cartão não vinculam).
- RPCs `open_cash_session` / `add_cash_movement` / `close_cash_session`;
  `register_sale` passou a vincular (sem mudar assinatura).
- Página `/caixa/sessao` (abrir, sangria/suprimento, fechar com conferência
  esperado×contado, histórico) + banner de status na frente de caixa.
- Esperado = troco + vendas em dinheiro concluídas + suprimentos − sangrias.
  Migration `0007`.

### FASE F — Financeiro: entradas, saídas e resumo ✅ CONCLUÍDA (PR #10, 2026-06-26)
- 3 abas via `?tab=`: **Vendas** (atual), **Despesas** e **Resumo**.
- `expenses` (categorias fixas: insumos/salários/aluguel/contas/impostos/outros),
  RLS + Zod, add/delete. **Despesas e estoque separados na v1.**
- Resumo: bruta, taxas, líquida, despesas por categoria, **resultado
  (líquida − despesas)**, fechamentos de caixa do período e **projeção do mês**
  rotulada como estimativa. Migration `0008`.

### FASE G — Impressão de comprovantes ✅ CONCLUÍDA (PR #11, 2026-07-01)
- **HTML/CSS + `window.print()`**: rota `/comprovante/[saleId]` (sob
  `getUser()` + RLS) que renderiza o comprovante e dispara a impressão.
  Formatos **bobina 80/58 mm** e **A4** via `@page` dinâmico. Na impressão, a
  largura é reduzida para a **faixa segura da bobina** (~72 mm de 80 mm; ~48 mm
  de 58 mm) e centralizada — evita o corte lateral da Epson TM-T20x. ESC/POS
  direto fica para o app nativo (Fase H).
- Gatilhos: modal "Imprimir comprovante? [Sim/Não]" após registrar a venda no
  caixa + botão "Imprimir venda" em cada venda no Financeiro.
- Preferências → seção **Impressão**: formato/largura, mostrar nome/logo
  (opcionais), mensagem de rodapé e **pré-visualização ao vivo**. Rodapé
  **"não tem valor fiscal"** sempre incluído. Total **sem** a taxa da maquininha;
  reflete desconto e estorno.
- Segurança: sem APIs de dispositivo/USB; dados da venda sob `getUser()` + RLS;
  textos do usuário renderizados como texto puro (React escapa) + limite via
  Zod (rodapé ≤120); nada é enviado a terceiros.
- Migration `0009` (profiles.receipt_*). Bônus na mesma PR: filtro de ordenação
  no Financeiro (recentes/antigas, maior/menor valor) e correção do bloco de
  total do caixa que sobrepunha a lista de itens ao rolar.

### FASE H — Mobile ✅ CONCLUÍDA como PWA (PR #12, 2026-07-01) — TWA pendente
> **Replanejada.** O app **nativo Kotlin** foi **descartado**: seu motivo era o
> uso **offline + sync**, requisito **REMOVIDO em 2026-06-26**. Sem isso, um
> segundo codebase não se justifica — e a segurança do Gaveta é **server-side**
> (RLS/`getUser()`/CSP), preservada 100% num invólucro que use o Chrome real.
> Entregue como **PWA** (mesmo app web, instalável, tela cheia) + **preparo de
> TWA** para a Play Store.
- **PWA instalável**: service worker mínimo (`public/sw.js`, **sem cache/offline**
  — não vazar dados de sessão) + registro (`components/app/pwa-register.tsx`).
- **Leitura por câmera** na frente de caixa (`components/app/barcode-scanner.tsx`,
  `BarcodeDetector`, com detecção de suporte). Header `Permissions-Policy:
  camera=(self)`. No desktop o leitor USB segue igual.
- **Compartilhar comprovante** (Web Share) enviando o comprovante **em texto**
  (a rota `/comprovante` é privada por RLS); `window.print()` segue para PDF.
- **Digital Asset Links**: `/.well-known/assetlinks.json` lendo
  `ANDROID_PACKAGE_NAME`/`ANDROID_CERT_FINGERPRINT` de env.
- **Impressão térmica Bluetooth (ESC/POS)**: fora de escopo no mobile — no
  celular basta emitir + compartilhar; impressão física fica no desktop/USB.
- **TWA / Play Store: PENDENTE (parte do dono)** — gerar o AAB com Bubblewrap,
  setar as envs na Vercel e publicar. Guia: `docs/07-MOBILE-PWA-TWA.md`.

> Depois: **Fase 9 (Portfólio)**.

## Objetos de estudo para o futuro (fora do escopo atual)
- **Integração com o FiadoApp (ecossistema do autor).** O Gaveta **não** terá
  fiado próprio; estudar integrar o **FiadoApp** (sistema do Adriano) ao Gaveta,
  fomentando um ecossistema de produtos integrados.
- **Multiusuário por loja (dono + funcionários).** Migrar do modelo `user_id`
  isolado para **loja-tenant + membros** (impacta toda a RLS). Épico próprio.
- **Fiscal (NFC-e/SAT).** Emissão fiscal real (certificado, SEFAZ): cara e
  complexa. Manter o comprovante **não fiscal** por ora.

---

## FASE 9 — Portfólio 🤖 + 👤 ⏱️ ~30 min ✅ CONCLUÍDA (2026-07-03)

- Finalizar README com screenshots/GIF do sistema. ✅ (2026-07-02)
- Texto pronto para post no LinkedIn (decisões técnicas, aprendizados). ✅ (2026-07-02)
- Tag de versão `v1.0.0`. ✅ Tag anotada + Release publicada no GitHub em
  2026-07-03 (`github.com/drizaogythub97/gaveta/releases/tag/v1.0.0`).

> **Status: concluída.** Todas as 9 fases + melhorias D–H entregues.
> Pendência manual do dono: publicar o TWA na Play Store (`docs/07-MOBILE-PWA-TWA.md`).

---

## Caminho mais curto para "testável ainda hoje"

Fase 0 (você) → Fases 1–4 (Claude Code). Ao fim da Fase 4 já há um sistema funcional para testar localmente. Dashboards (Fase 5) e deploy (Fase 6) podem vir na sequência ou no dia seguinte.

## Preparação para migração futura (Cloudflare Pages)

- Manter o app sem dependências exclusivas da Vercel (evitar APIs proprietárias de runtime).
- Usar variáveis de ambiente padrão e `@supabase/ssr` (portável).
- Documentar no README o passo de migração. Detalhes na nota do [README](../README.md) e no guia de deploy.

## Sprint de ajustes finos (2026-08-30)

Pedidos do dono depois de usar o sistema no dia a dia. Três entregas
independentes, cada uma com o seu PR e a sua validação no Preview. **Todas
mescladas na `main` em 2026-08-30** (migrations 0018 e 0019 já aplicadas no
banco antes do merge).

| Entrega | PR | Merge | Migration |
|---|---|---|---|
| A — Tema por conta + total do caixa | #36 | `d710c58` | — |
| B — Filtro sem recarregar + Fechamento dia a dia | #37 | `02c1bae` | 0018 (só leitura) |
| C — Produtos: 15/página + categorias | #38 | `13311eb` | 0019 (aditiva) |

Validação: **141 unitários, 88 de RLS (9 arquivos) e a suíte e2e contra o
Preview**, todos verdes, mais a conferência visual do dono nos quatro pontos
de gosto (largura do caixa acima de 1280px, sensação do filtro, nível de
detalhe do dia a dia e tema em aparelho real).

### A — Tema por conta e total do caixa (PR #36)

- **O tema não se mantinha entre aparelhos.** Ele mora em `profiles.theme`
  (banco, por conta) e no cookie `erp_theme` (por aparelho), mas quem
  decidia o que ir à tela era **só o cookie** — aparelho novo entrava claro
  enquanto a chave em Preferências, que lê o banco, aparecia em "Escuro".
  Agora o banco é a fonte da verdade e o cookie é cache do script
  anti-flash: `resolveTheme()` consulta o perfil quando o cookie falta, o
  script grava o cookie, e `ThemeSync` aplica o tema **depois do login** —
  que é navegação de cliente e não re-renderiza o `<html>`. Entrar grava o
  cookie da conta (antes, o cookie de OUTRA conta no mesmo aparelho valia
  para sempre) e sair apaga. O modo Simples/Minimalista continua por
  aparelho, de propósito.
- **Total da frente de caixa colidia com o botão** a partir de 3 dígitos: o
  bloco se media pela janela, não pelo próprio card, que em duas colunas é
  estreito. Passou a container query com fonte fluida e quebra garantida, e
  a tela ganhou largura acima de 1280px.

### B — Filtro sem recarregar e Fechamento dia a dia (PR #37)

- **O padrão de filtragem do sistema** (ver `CLAUDE.md`): o recorte vive na
  URL e a navegação acontece dentro de um `startTransition`, via
  `useFiltroNav`. O `<form method="get">` do intervalo personalizado era a
  causa do bug relatado — o navegador monta uma query NOVA só com os campos
  do formulário, então `tab` sumia e a pessoa voltava para a aba Vendas, com
  recarga do documento inteiro. Componentes reaproveitáveis: `FiltroChips` e
  `Paginacao`. O conteúdo de cada aba do Financeiro ficou sob um `Suspense`
  próprio, para o carregador de tela cheia não substituir a página a cada
  filtro.
- **Fechamento dia a dia** (migration 0018, só leitura): `fechamento_por_dia`
  quebra o período em dias com as MESMAS regras da `lucro_custo_summary` —
  a soma dos dias fecha com o total do topo, e isso é testado. Cada dia abre
  (sob demanda, por Server Action) nas vendas daquele dia, item a item, com
  custo e lucro. Quitação de venda a prazo aparece marcada, com a fração
  paga no dia.
- **Fuso**: as duas funções recebem `p_tz` — o MESMO fuso que a aplicação usa
  para calcular as bordas do período (`periodTimeZone()`). É o que garante a
  soma fechar. Segue valendo a imprecisão antiga do Financeiro: na Vercel o
  servidor é UTC, então o dia do lojista vira às 21h de Brasília. Corrigir
  isso muda os números de todo o Financeiro e é decisão do dono; quando for,
  muda em `lib/dashboard/dates.ts` e o banco acompanha.

### C — Produtos: paginação e categorias (PR #38)

- **15 por página**, cortados no banco (`range` + `count` exato). A listagem
  trazia o catálogo INTEIRO com os códigos de barras aninhados — com
  centenas de itens ficava pesada, principalmente no celular. Usa a
  `Paginacao` do PR B, então trocar de página não recarrega a tela.
- **Categorias (migration 0019)**: `product_tags` + `product_tag_links`, as
  duas com RLS por `user_id` (a de vínculo repete o `user_id`, como
  `product_barcodes`, para a política não precisar de join).
- A categoria nasce **organicamente**: quem cadastra digita o nome e ela
  passa a existir — não há tela de "gerenciar categorias". Nome único por
  dono ignorando caixa e espaços, então "Bebidas" digitado de novo
  reaproveita a que existe em vez de criar uma quase igual.
- `aplicar_tags_no_produto` deixa o produto com **exatamente** as categorias
  informadas e cria as novas na mesma transação — uma função, e não inserts
  soltos no app, porque criar-e-vincular não pode falhar pela metade.
- A `registrar_compra` foi reemitida aceitando `tags`/`new_tags` por item:
  o produto cadastrado pela **entrada por nota** já nasce categorizado, sem
  passar por outra tela.
- Filtro por categoria na listagem (`FiltroChips`, do PR B).

### Achado fora da sprint — o backup do banco, quebrado e RESOLVIDO

Descoberto em 2026-08-30 e **resolvido em 2026-09-10** pelo dono.

O workflow `Backup do banco (criptografado)` falhava em **toda** execução
agendada desde 2026-06-28 (o secret `SUPABASE_DB_URL` fora alterado em 26/06,
um dia depois da única execução verde). O guard passava, então o secret
existia; quem falhava era o `pg_dump`, com *connection to server on socket
"/var/run/postgresql/.s.PGSQL.5432" failed* — que é o que ele faz quando a
string **não é uma URI** `postgresql://…`: interpreta como nome de banco e
tenta o socket local.

**A correção, que é a lição a guardar:** o secret precisa ser a connection
string completa do **Session pooler** do Supabase (IPv4, porta 5432),
começando em `postgresql://` e **sem aspas em volta**. Regravado, duas
execuções manuais (`workflow_dispatch`) fecharam verdes em 10/09 — dump,
criptografia GPG AES-256 e artifact publicado. Procedimento de restauração em
`docs/06-QUALIDADE-FASE8.md`.

---

## Sprint de usabilidade (2026-09-02) — ENTREGUE

Cinco itens pedidos pelo dono, mais duas emendas que vieram das perguntas e
do teste dele. **Sem migration**: nada a aplicar no banco.

| PR | Merge | O que traz |
|---|---|---|
| #39 | `097cc17` | os cinco itens + a confirmação na tela de destino |
| #40 | `e327998` | o giro no link que faltava nas trocas de tela |

| Item | O que era | O que ficou |
|---|---|---|
| 1 | Categoria digitada num item da nota só nascia ao salvar a nota inteira — o item seguinte não a encontrava | Server Action `criarTag` cria (ou reaproveita) na hora; o `TagPicker` ganhou `aoCriar` e o formulário da nota faz a lista de categorias crescer |
| 2 | Categorias em fileira de chips, um valor só | `FiltroMulti`: lista suspensa com seleção múltipla. Duas marcadas mostram o que for de **qualquer uma** (OU) — decisão do dono. Viajam repetidas na URL |
| 3 | Não havia busca por nome | `BuscaNome`: filtra conforme se digita, com pausa de 300 ms; corte no banco (`ilike`), para contagem e paginação seguirem certas |
| 4 | Só um loader, ligado em um lugar só | Quatro níveis de feedback de carregamento (abaixo) |
| 5 | Câmera só na Frente de Caixa e na entrada por nota | `BarcodeCameraButton` nas quatro telas; em Produtos e Estoque pela primeira vez |

### Os quatro níveis de feedback de carregamento

A varredura achou **20 janelas de espera**. O mesmo fluxo não serve para
todas — a animação de tela cheia acolhe quem acabou de entrar, mas apagaria
a lista de quem só trocou um filtro.

1. **Loader de marca, tela cheia** — entrar, criar conta, trocar de seção.
   Login e cadastro seguram o loader entre o botão e a próxima tela (o botão
   voltava ao normal e a tela ficava parada). O loader passou a esperar
   **400 ms** antes de aparecer; login e cadastro passam `0`, porque ali a
   demora é garantida.
2. **Região esmaecida** (`RegiaoEmEspera`) — busca, categorias, páginas,
   movimentações. O `pendente` do `useFiltroNav` virou retorno visível.
   Como `useTransition` é local ao componente e a espera precisa aparecer
   nos RESULTADOS, o estado passou a ser publicado num store do módulo
   (`useFiltroPendente`), sem espalhar contexto pelas páginas.
3. **Botão que fala** — já estava certo; só padronizados os textos
   (`confirmPendingLabel` no `ConfirmDialog`, em vez de "Aguarde…").
4. **Espera longa** (`LeituraEmAndamento`) — leitura de nota, de 5 a 70 s.

### A emenda: salvar quando a tela troca

Buraco achado por uma pergunta do dono: salvar um produto devolvia a lista
**sem dizer que salvou**. O aviso nascia no formulário — a tela que está indo
embora — e morria com ela.

Regra que passou a valer: **a resposta nasce no botão, fica nele durante a
viagem inteira, e a confirmação aparece na tela de destino.** A confirmação
viaja na URL (`?salvo=novo&nome=…`), generalizando o que o lançamento de
nota já fazia com `?lancada=1`.

### Duas decisões honestas que valem registro

- O painel da leitura de nota **não marca etapa como concluída**. A leitura é
  uma ida só ao servidor: o navegador não sabe em que passo ela está, e
  riscar etapas no relógio seria inventar progresso. No lugar entrou o
  **tempo corrido**, que é real e é o que desmente o "travou", mais a
  expectativa medida por via e um aviso quando passa dela.
- O nível 2 respeita "reduzir movimento" (o fio para; o esmaecer basta). O
  loader de marca continua animando sempre, como foi decidido quando nasceu.

### A emenda do PR #40: o loader não cobria as trocas de tela

O dono testou o #39 e apontou telas que continuavam sem resposta. **Medido em
produção**, com usuário descartável — não era "rápido demais para aparecer":

| Navegação | Tempo | Loader apareceu? |
|---|---|---|
| Produtos → Novo produto | 862 ms | não |
| Produtos → Editar (card) | 1072 ms | não |
| Estoque → Entrada por nota | 1058 ms | não |
| Entrada por nota → Voltar ao estoque | 819 ms | não |
| Estoque → Ver movimentação | 838 ms | não |
| Movimentação → Voltar ao estoque | 21 ms | não |

**Por que o nível 1 não pegava esses casos** (vale entender antes de mexer):
o Next **pré-carrega** essas rotas, então a navegação não *suspende* — o
tempo é o navegador montando a tela nova, e um boundary de Suspense
(`app/(app)/loading.tsx`) não enxerga isso. Baixar o atraso de 400 ms não
mudaria nada, porque o loader não chega a ser considerado.

A correção aplica a regra do nível 3: **falar onde a pessoa tocou**.
`LinkAcao` usa `useLinkStatus` (Next 16) e troca o ícone do link por um giro
no instante do clique, sem atraso. Medido de novo: giro nas seis.

Dois casos da lista **já estavam certos**, e a medição provou:

- **Lançar a nota** — 2968 ms com o botão dizendo "Lançando a nota…" o tempo
  inteiro. É o nível 3 segurando a resposta durante a viagem.
- **Filtros do Estoque** — não há espera: eles filtram **no navegador**
  (`useMemo` sobre a lista já carregada), sem ir ao servidor. Animação ali
  seria decorativa. Fica registrada a inconsistência com os filtros de
  Produtos (que vão ao banco); o dono ainda não decidiu se quer unificar.
  → **Decidido em 2026-09-03: unificar.** Ver a seção seguinte.

### A câmera — conferida no celular em 2026-09-03 ✅

A leitura por câmera depende do `BarcodeDetector`, que o navegador de teste
não tem — **essa parte não dá para provar por e2e**. O que o código garante é
que o botão aparece onde a API existe e que, onde não existe, uma linha
explica o porquê em vez de sumir em silêncio.

O dono conferiu no aparelho: **funcionando** em Produtos, Estoque e Frente de
Caixa. Item encerrado.

## Filtros do Estoque no servidor (2026-09-03) — PR #41, merge `0fb6dbc`

A inconsistência registrada acima virou decisão do dono: **unificar**. O
Estoque passou a filtrar no banco, exatamente como Produtos.

**O que muda para quem usa.** O recorte vive na query string
(`?q=&from=&to=&min=&max=&low=&page=`), então o endereço de um filtro é
compartilhável e o botão voltar funciona; a lista vem **15 por página**, com
contagem exata do banco, em vez de o celular receber o catálogo inteiro
controlado por estoque a cada visita; e filtrar mostra o nível 2 (a lista
esmaece no lugar) em vez de não mostrar nada.

**Sem migration.** Nenhuma alteração de esquema.

### Decisões que a próxima sessão não deve refazer

- **A busca casa por nome OU código de barras** num `or()` do PostgREST — é
  o que faz o produto bipado aparecer. A gramática do `or` separa condições
  por vírgula e delimita listas por parênteses, então um termo com esses
  caracteres quebraria a consulta, ou acrescentaria condição. `valorParaOr`
  (`lib/db/like.ts`) envolve o valor em aspas duplas; a sintaxe foi
  **conferida contra o banco real** com termos hostis (`a,b`, `a)b`, `a"b`,
  `50%`) antes de entrar. Não confundir com `escaparLike`: um protege o
  curinga do SQL, o outro protege a sintaxe da query string — e a busca usa
  os dois, nessa ordem.
- **Parâmetro inválido na URL não vira filtro.** Data fora de `AAAA-MM-DD`,
  quantidade negativa ou não numérica: descartadas em `lib/estoque/filtros.ts`
  e a lista sai inteira. O campo continua mostrando o que a pessoa digitou,
  para o "limpar filtros" aparecer.
- **`BuscaNome` ganhou o botão de câmera** (`comCamera`), então a busca do
  Estoque é a MESMA peça de Produtos. Código lido não espera a pausa de
  digitação: bipar já é o gesto completo.
- **`InventoryClient` virou `StockRow`** — só a linha, com o formulário de
  quantidade, precisa de cliente.
- **A contagem "N produtos no recorte atual" some quando a paginação
  aparece**, porque a barra já mostra o total. Com uma página só a barra não
  é renderizada, e aí a contagem fica: era o que a tela sempre mostrou.
- As bordas do dia dos filtros de data saem no **fuso do servidor** (UTC na
  Vercel) — a mesma ressalva conhecida do Financeiro, documentada em
  `lib/dashboard/dates.ts`.

### Testes

- **159 unitários** (+12: leitura dos filtros e `valorParaOr`).
- **92 e2e** (+7 em `tests/e2e/estoque.spec.ts`: paginação, busca por nome
  sem recarregar o documento, busca por código, estoque baixo, faixa de
  quantidade e limpar filtros).

## H1 — Corrigir uma nota de compra já lançada (2026-09-10) — PR #42, merge `5772da1`

Entregue. Antes, o único jeito de arrumar uma nota era **cancelar e
relançar**; agora a nota lançada tem um botão **Corrigir nota**, que abre o
mesmo formulário do lançamento já preenchido com o que está gravado. Dá para
mudar fornecedor, data, chave, valores e quantidades, tirar item e acrescentar
item — inclusive cadastrando produto novo ali dentro.

Migration **0020** (aditiva): coluna `purchases.edited_at`, política de DELETE
em `purchase_items` com trigger de guarda, `purchases_guard_update` reemitido
e a RPC `editar_compra` (security invoker, `search_path = ''`, como todas).

### As três decisões que sustentam a entrega

**1. O estoque anda pela DIFERENÇA, não por "estorna e relança".** Era o
caminho sugerido no plano, e ele está errado para este caso: o estorno corta
a saída em zero (por causa do `check stock_quantity >= 0`) e o relançamento
devolveria a quantidade inteira. Quem comprou 10, vendeu 8 e corrige a nota
para 12 acabaria com 12 no estoque em vez de 4 — a venda sumiria da conta. A
RPC compara o que a nota trazia com o que ela passa a trazer e mexe só o
delta, produto por produto. Redução maior que o estoque existente é cortada
em zero e o retorno sinaliza `estoque_parcial`, como no estorno.

**2. A venda já fechada não é tocada.** `sale_items.unit_cost` é snapshot do
momento da venda (G1). Corrigir o custo de uma compra muda
`products.cost_price` daqui para a frente; o fechamento Lucro × Custo de dias
passados continua igual. Há teste guardando exatamente isso.

**3. O gasto é o MESMO lançamento, corrigido** (`update` em `expenses`, não
apagar e recriar). Recriar mudaria o `id`, a nota perderia o vínculo e o
Financeiro mostraria um gasto novo, como se fosse outra compra. Se o dono
tiver apagado o gasto à mão, a correção o recria; se a nota virar valor zero,
o gasto sai (a tabela exige `amount > 0`).

Regras menores que valem lembrar:

- **A origem da nota é histórico** (`manual`, `pdf`, `xml`, `foto`, `ia`): a
  correção não a reescreve, e o guard barra. O schema Zod da edição nem
  aceita o campo.
- **O último custo só muda se a nota ainda for a dona dele.** Se o dono
  digitou outro custo depois — ou se uma nota mais nova mandou —, o valor
  deles é respeitado. Mesma regra do estorno. Item retirado da nota devolve o
  custo ao da compra ativa mais recente.
- **Nota cancelada não se corrige**: a RPC barra, e a tela nem oferece (o
  endereço direto devolve para a nota).
- **A linha sem produto vinculado sobrevive.** Quando o produto é apagado,
  `purchase_items.product_id` vira null; a correção mantém a linha como
  histórico, com um selo próprio, em vez de fazê-la desaparecer. Por isso o
  schema da edição aceita o que o do lançamento recusa.
- **A leitura de arquivo fica fora da correção**: a nota já existe, e reler o
  PDF trocaria a lista inteira sem a pessoa comparar com o que gravou.

### Como a tabela continua protegida

`purchase_items` ganhou política de DELETE (sem ela a RPC, que é *security
invoker*, teria a troca de itens silenciosamente ignorada pela RLS). Para o
DELETE não virar porta aberta na API, um trigger só o autoriza quando a RPC
sinaliza pelo GUC `gaveta.edicao` — mesma técnica do `gaveta.estorno` da
0015. Duas saídas explícitas: cascata (a nota ou a conta indo embora, senão
apagar usuário falharia) e chamada sem `auth.uid()` (chave de serviço; o
anônimo não passa pela política). O mesmo GUC abre o cabeçalho da nota no
`purchases_guard_update` — fora da edição, ela segue sendo histórico.

### Testes

- **166 unitários** (+7: o schema da correção — linha sem vínculo, nota sem
  itens, origem recusada, data e chave).
- **97 de RLS** (+9): um arquivo novo (`tests/rls/editar-compra.test.ts`) com
  o acerto pela diferença, o corte em zero, a devolução do custo, o custo
  digitado à mão sendo respeitado, a nota cancelada, os guards de PATCH e
  DELETE e a venda fechada intocada; mais o acesso cruzado em
  `isolation-extended.test.ts`.
- **e2e**: `tests/e2e/corrigir-nota.spec.ts` (jornada completa, com
  conferência no banco) e um baseline visual novo em
  `compras-visual.spec.ts`, que roda **desktop e celular**. O baseline
  `nota-detalhe` foi regerado: a tela ganhou o botão de corrigir.
- ⚠️ **A suíte de RLS passou a criar 34 usuários descartáveis** (era 33). Foi
  medida e passou; o teto conhecido continua perto — 35 já reprovou por
  limite de taxa. Ao acrescentar teste, criar usuário **uma vez por arquivo**
  e mandar acesso cruzado para `isolation-extended.test.ts`.

## PRÓXIMOS PASSOS ESCOLHIDOS (2026-08-29) — ainda de pé

O plano 08 (nota de compra + Lucro × Custo) está inteiro entregue e em
produção. Estes dois itens foram escolhidos pelo dono como o que vem a
seguir. Nenhum depende de decisão pendente; ordem sugerida abaixo.

### H1 — Editar uma nota de compra já lançada ✅ ENTREGUE (PR #42, `5772da1`)

> Ver a seção **"H1 — Corrigir uma nota de compra já lançada"** acima: o que
> foi entregue, e por que o caminho sugerido aqui (estornar e relançar por
> dentro) foi **trocado** pelo acerto por diferença.

**Por quê.** Hoje o único jeito de corrigir uma nota é **estornar e
relançar** (G2a.1). Funciona e é seguro, mas é ríspido para o caso comum:
um valor digitado errado, um nome de fornecedor trocado, uma data. O dono
já avisou que **quase sempre ajusta valores**, porque o preço final nem
sempre é o impresso na nota.

**O que a edição precisa respeitar** — é aqui que mora a dificuldade, e
não na tela:

- Uma nota lançada **já mexeu em três lugares**: estoque (movimento de
  entrada), custo do produto (`products.cost_price`, método último custo) e
  Financeiro (o gasto vinculado, `purchases.expense_id`). Editar tem de
  refazer os três de forma **atômica**, como a `registrar_compra` faz.
- **Não reescrever a história do custo.** A G1 grava `sale_items.unit_cost`
  como SNAPSHOT no momento da venda. Corrigir o custo de uma compra **não
  pode** alterar vendas já fechadas, senão o fechamento Lucro × Custo de
  dias passados muda sozinho.
- **Nota cancelada não se edita** (`voided_at` preenchido).
- O caminho mais simples e auditável, a avaliar antes de inventar outro:
  uma RPC `editar_compra` que, por dentro, **estorna e relança** numa só
  transação, preservando o `id` da nota. Reaproveita o que já foi provado
  na `estornar_compra` — inclusive o clamp de estoque em zero e a regra de
  só reverter o custo quando ele ainda é o daquela nota.
- Migration aditiva + RLS + testes em `tests/rls/`, como todas as outras.

### H2 — Relatório de compras: por fornecedor e evolução do custo

**Por quê.** Os dados já estão todos gravados desde a G1/G2a — é leitura
pura, sem migration de escrita. Responde duas perguntas que o dono não tem
como responder hoje: *quanto eu compro de cada fornecedor* e *o custo deste
produto está subindo?*

**Escopo sugerido:**

- **Por fornecedor**, num período: total comprado, nº de notas, ticket
  médio, e a lista das notas (com origem — manual, PDF, XML, foto ou IA).
  `purchases.supplier_name` é texto livre, então **agrupar por nome
  normalizado** (mesma normalização de acento/caixa usada em
  `lib/compras/correspondencia.ts`), sem criar cadastro de fornecedor.
- **Evolução do custo por produto**: a série de `purchase_items.unit_cost`
  ao longo do tempo, com a data da nota. Uma tabela simples já entrega o
  essencial; gráfico é bônus.
- Seguir o padrão da G3: **agregar no banco** por função `security invoker`
  com `search_path = ''`, nunca somando no cliente — é o que mantém o
  número exato com qualquer volume e a RLS valendo.
- Notas **canceladas ficam de fora** dos totais.

## Fora da sprint (2026-09-10) — o custo que não corrigia o passado ✅ PR #43

**Merge `e792d23`** (branch `feat/custo-retroativo`), **migration 0021**,
em produção. Queixa do dono: cadastrar o custo depois da venda não tirava o
aviso do Fechamento, e nunca tiraria — o Fechamento lê o **retrato**
`sale_items.unit_cost` (G1/0013), não `products.cost_price`.

O que a 0021 traz: trigger em `products` que preenche os retratos **vazios**
daquele produto quando o custo sai de "em branco"; trigger de guarda em
`sale_items` que só autoriza essa única mudança (a tabela é exposta pelo
PostgREST — sem a trava, um PATCH reescreveria o histórico de lucro);
preenchimento único do que já estava gravado; índice em
`sale_items(product_id)`.

**Preencher, não calcular na leitura** (`coalesce(retrato, custo_atual)`):
assim o lucro de um dia passado não muda toda vez que alguém edita um custo
— que é exatamente o que o retrato existe para evitar.

Medido antes de corrigir: **63 dos 136 itens vendidos sem custo (R$
1.464,90)** — 44 com produto cadastrado, **19 avulsos**. Validação: 171
unitários, 101 de RLS, 99 e2e.

## Cadastrar produto na frente de caixa ✅ ENTREGUE (PR #44, `519eede`)

**Sem migration** (seguem 0001–0021), sem mudança de RLS. **171 unitários** e
**102 e2e** (eram 99) verdes localmente e contra o Preview.

**Por quê.** É a metade que o #43 não alcança: dos 63 itens vendidos sem
custo, **19 são avulsos** — item avulso não tem produto por trás, logo
**nunca** poderá ter custo e fica para sempre no aviso do Fechamento. A
correção da causa é deixar de produzir avulso.

**O que mudou.** A busca do caixa que não acha nada passou a oferecer **duas
saídas**, com o cadastro na frente: *Cadastrar e vender* (nome, código de
barras, preço, custo, estoque e categoria; o produto entra no carrinho já
vinculado) e *Só vender agora* (o avulso de sempre). A tela diz, em cada
caminho, o que ele custa.

**Decisões que não devem ser refeitas:**

- **O avulso continua existindo.** Forçar o cadastro trava o caixa com o
  cliente esperando — e caixa travado é o que faz alguém desistir do sistema.
- **Sem migration.** `criarProdutoRapido` (`app/(app)/produtos/actions.ts`)
  passa pelo **mesmo `productSchema`** e pelas mesmas sincronias de código de
  barras e categorias do cadastro normal; muda só a saída, que devolve o
  produto inteiro em vez de redirecionar. Regra de validação é uma só.
- **Termo que parece código de barras** (8–14 dígitos) já entra no campo do
  código e deixa o nome em branco — mesma solução da entrada por nota.
- **Estoque em branco = a quantidade que está sendo vendida**: é o palpite
  certo para quem acabou de receber a mercadoria (a venda desconta em
  seguida).
- **Categoria criada ali vira opção para o próximo item** sem recarregar a
  tela (`criarTag` + `TagPicker aoCriar`, como na nota).

### Duas corridas antigas da suíte e2e que este PR consertou

Apareceram porque um arquivo novo (`caixa-cadastro.spec.ts`) passou a rodar
**antes** dos outros — não eram regressão:

- **`compras.spec.ts` procurava "a única venda em dinheiro"** do usuário
  descartável. Agora acha a venda **pelo produto da própria spec**, e a spec
  nova apaga as vendas que cria. Regra: teste consulta o que ELE criou, nunca
  "o único registro" do usuário.
- **`setInputFiles` dispara o `change` uma vez só**: com o React ainda sem
  hidratar, o handler não existe, o evento se perde e a leitura da nota nunca
  começa — 150 s esperando um painel que não vem, sem erro na tela. Provado no
  log do servidor (a ação `importarNotaDeArquivo` sequer era chamada). O
  helper `enviarNota` (`tests/e2e/helpers.ts`) espera a hidratação nos 11
  pontos que enviam nota.

## Achados de lógica — varredura de 2026-09-10 ✅ TODOS TRATADOS

Varredura do sistema em produção (caminho do dinheiro, lógica de datas,
limites de consulta), lendo o código **e as funções vivas do banco**. Seis
achados. **Lista completa, com arquivo e linha, em
`docs/10-ACHADOS-DE-LOGICA.md`.**

Atacados em **três PRs**, na ordem do que produzia número errado:

| PR | Achados | Merge | Migration |
|---|---|---|---|
| **#45 — o relógio do lojista** | A | `23612a2` | **0022** (aplicada) |
| **#46 — nada some da tela** | B | `b0b227e` | — |
| **#47 — o que o banco garante** | C, D, E, F | `ea989ab` | **0023** (aplicada) |

| # | Achado | Gravidade |
|---|---|---|
| A | **O dia vira às 21h de Brasília** — as bordas do dia saem no fuso do servidor (UTC na Vercel). Venda da noite cai no relatório do dia seguinte, em todo o Financeiro, Painel, Fechamento e nos filtros do Estoque; no banco, o `current_date` também data despesa, nota e **vencimento do fiado** | Alta |
| B | **Limites silenciosos de consulta** — razão do estoque e histórico de notas mostram só as 100 últimas sem paginação; busca por código no Estoque corta em 200; filtro por categoria despeja ids na URL; catálogo da nota pede 5000 acima do teto do PostgREST; conferência do caixa soma linha por linha no cliente | Alta/Média |
| C | **A taxa da venda vem do cliente** e é gravada como veio, sem conferência contra Preferências — e ela desconta do lucro | Média |
| D | **Estoque cortado em zero, movimento com a quantidade cheia** — a razão deixa de reconstruir o saldo | Média |
| E | **A busca do caixa não escapa curinga** (`%`, `_`), diferente de Produtos e Estoque | Baixa |
| F | **Três limites diferentes para o número de parcelas** (tela 2–12, ação 2–24, banco 1–24) | Baixa |

### As decisões do dono, para não serem refeitas

1. **Achado A — fuso fixo em `America/Sao_Paulo`** para todos, e não
   configurável por conta. Corrigir mudou uma vez os números de dias
   passados: as vendas da noite migraram para o dia certo. Era esperado.
2. **Achado D — saldo de estoque PODE ficar negativo.** Vender 5 com 3 deixa
   o saldo em −2 e o movimento em −5, então somar a razão volta a dar o
   saldo, e o negativo denuncia o inventário furado. O caixa nunca trava —
   travar o caixa com o cliente esperando é o que faz alguém desistir do
   sistema. O check `products_stock_quantity_check` saiu;
   `products_stock_qty_when_tracked` ficou.
3. **Achado F — o limite das parcelas é 2 a 12**, o que a tela realmente
   oferece (e não 24). A verdade vive em `lib/caixa/parcelas.ts`.

### O que ficou de fora, de propósito

- **`estornar_compra` e `editar_compra` continuam cortando o estoque em
  zero** e sinalizando `estoque_parcial`. Ali o corte é decisão tomada e
  **avisada ao usuário na tela** — não é silencioso, que era o defeito do
  achado D. Revê-lo é outra decisão de produto.
- **A busca por código de barras do Estoque continua com teto** (200). Não é
  desleixo: os ids precisam ir na URL, porque a busca é "nome **OU** código"
  e o `or` do PostgREST não aceita filtro de tabela aninhada. Medição contra
  o gateway em 10/09: 200 ids = 7,5 KB e HTTP 200; 1000 = HTTP 400; 2000 =
  **HTTP 414**. Paginar sem teto trocaria corte silencioso por página
  quebrada. Agora o teto **avisa na tela**.

### Gotcha de teste: o limite de auth do Supabase é janela deslizante

A suíte de RLS cria ~35 usuários descartáveis. Isso **passa** numa execução,
mas duas execuções seguidas em poucos minutos estouram
`Request rate limit reached` — o limite conta por janela de tempo, não por
execução. Ao investigar falha, **espaçar as rodadas** (~5 min) antes de
concluir que o código quebrou.

## Desempenho — varredura de 2026-09-16 ✅ ENTREGUE (PRs #48, #49, #50)

O dono sentia "alguns segundos" na busca de produto do caixa. Prognóstico
completo, com as medições, em **`docs/11-PROGNOSTICO-DESEMPENHO.md`**;
script que mede em produção com usuário descartável em
**`scripts/desempenho/`**. A varredura de segurança pedida na sequência
está em **`docs/12-VARREDURA-DE-SEGURANCA-2026-09.md`**.

**A causa, medida:** a função da Vercel rodava em `iad1` (Virgínia) e o
Supabase fica em `sa-east-1` (São Paulo) — cada consulta cruzava o
continente, e o caixa fazia seis em série ao abrir (quatro delas o mesmo
`getUser()`). Banco (0,4 ms) e bundle (75 KB gzip na rota) inocentes.

| PR | O que muda | Merge |
|---|---|---|
| **#48 — região** | `vercel.json` com `regions: ["gru1"]` (Hobby permite uma). Só config. | `e39bd56` |
| **#49 — cascata** | `createClient` e `obterUsuario()` em `React.cache()` (uma validação por requisição); `Promise.all` no caixa, layout e produtos; `findProductByCode` em paralelo com `product_barcodes!inner` | `307338d` |
| **#50 — proxy** | `getClaims()` no proxy (assinatura ES256 verificada localmente, sem rede); `getUser()` continua no layout e, com estado, em `/login`/`/signup` para fechar o laço da sessão revogada | `75869fc` |

| Medida (produção, função quente) | Antes | Depois |
|---|---|---|
| Busca do caixa, última tecla → lista | 557 ms | **265 ms** (220 ms são o debounce) |
| TTFB do caixa | 1,24 s | **0,15 s** |
| TTFB de produtos | 1,56 s | **0,22 s** |
| Navegação interna para o caixa | 1,9–2,4 s | **0,35–0,89 s** |
| Região (`x-vercel-id`) | `gru1::iad1` | `gru1::gru1` |

### Decisões e lições que a próxima sessão não deve refazer

1. **A região é a alavanca.** Antes de qualquer otimização de código, conferir
   `x-vercel-id`: se a função não está onde o banco está, nada mais importa.
2. **`getClaims()` só no proxy; `getUser()` no layout.** A conferência
   com estado (sessão apagada, conta removida) tem de existir em algum
   lugar por página, e o layout é esse lugar. Em `/login` e `/signup` o
   proxy também confere com estado e limpa os cookies mortos — sem isso a
   sessão revogada virava `ERR_TOO_MANY_REDIRECTS` (provado antes de
   corrigir). O `CLAUDE.md` (regra 3) e o `docs/05` foram alinhados.
3. **Não baixar o catálogo para o navegador.** Faria a busca instantânea,
   mas muda a dinâmica (preço alterado em outro aparelho demora a aparecer).
   Só se, depois disto, ainda incomodar.
4. **Medir com o mesmo script antes e depois**, uma mudança por vez.

## Busca sem acento, por pedaço e com erro de digitação (2026-11-16/18) ✅ PR #62

Pedido do dono, nos dois sistemas: a busca não achava pelo sobrenome, pela
referência nem sem o acento, e depois — com autorização para instalar o que
fosse preciso — que achasse "de alguma forma" mesmo com erro de digitação.
O FiadoApp recebeu a MESMA regra (`lib/busca.ts` de lá, PR #32 do
`fiadoapp-v2`).

**O que mudou** (regra única em `lib/db/busca.ts`):

| Camada | Como | Onde |
|---|---|---|
| Exato | cada palavra contida no nome, em qualquer ordem e posição, sem acento — `imatch` do PostgREST com classes de vogal (`[aáàâãä]`) | caixa, Produtos, Estoque, nota de compra |
| Parecido | distância de edição com troca de vizinhas (1 erro até 7 letras, 2 depois) e grafias que soam igual (s/z, ph/f, th/t, y/i, k/c, ce/se, letra dobrada); o banco pré-seleciona por trigramas | caixa (completa as 8 sugestões), Produtos e Estoque (só quando nada bate, com aviso) |
| Cliente do fiado | a lista inteira vem uma vez e filtra na tela, com as duas camadas, por nome, sobrenome **ou referência** | seletor da venda a prazo no caixa |

**Migration 0025** (aplicada e conferida no catálogo em 18/11): extensões
`unaccent` e `pg_trgm` no schema `extensions`, `texto_de_busca()` imutável,
índice de trigramas sobre o nome sem acento e a RPC `produtos_parecidos`
(SECURITY INVOKER, `setof products`, sem o papel anônimo). Provado por HTTP:
acha com erro de digitação, outra conta não vê nada, sem sessão dá 401 — e
há teste disso em `tests/rls/isolation-extended.test.ts`.

**Varredura visual** (telas com nome comprido, celular e computador): nome
sem espaço — comum em nota fiscal — não quebrava a linha e dava rolagem
lateral em Produtos, Estoque, carrinho e sugestões do caixa e na nota
(`wrap-anywhere`). Alvos de toque abaixo de 44px (os links "Voltar…", "Ver
no FiadoApp", a lixeira do a-receber e o logo do topo) cresceram sem mover
o layout (padding com margem negativa, ou `::after`).

### Decisões que a próxima sessão não deve refazer

1. **A pontuação fica dentro da palavra no filtro exato**: "50%" acha o
   "50%" do nome, não tudo com "50" (achado E de `docs/10`). Pelo mesmo
   motivo, no parecido a palavra de até 2 letras só casa inteira e número
   repetido não encolhe ("500" não vira "50").
2. **O Enter do caixa continua exato** (nome inteiro, só sem acento e sem
   caixa): ele põe o produto no carrinho sem confirmar, e parecido ali
   seria vender a coisa errada.
3. **Parecido nas listas só quando nada bate**, e a tela diz "escrito
   assim"; nas sugestões, ele só completa o que faltou.
4. **Sem coluna nova em `products`**: o índice é de expressão. O exato não
   depende da 0025 — se ela sumisse, só o parecido pararia.

### Testes

Unitários de busca (`tests/busca-sem-acento.test.ts`, 26), 9 e2e em
`busca-sem-acento.spec.ts` — todos reprovam no código antigo —, e os de
RLS da RPC nova.

## Incidente de 30/12/2026 — painéis travados no carregamento ✅ PR #63

Os painéis dos dois apps paravam no carregamento — o FiadoApp na animação,
o Gaveta nem nela — para **qualquer conta** (reproduzido com conta
descartável), sem nenhum erro no servidor: a Vercel registrou zero erros em 7
dias, e Supabase, Auth e banco respondiam normalmente.

**Causa:** o navegador bloqueava os scripts do próprio app pela CSP
(`strict-dynamic`) — no HTML servido, só 1 de 15 `<script>` tinha o nonce. O
Next 16 tira o nonce do header `Content-Security-Policy` da REQUISIÇÃO
(`parseRequestHeaders`, em app-render), e o `proxy.ts` só o punha na
resposta. O mesmo deploy que passava nos testes de produção em 18/11 parou
em dezembro, sem mudança nossa: a plataforma deixou de entregar a CSP ao
render. O login seguia funcionando porque o formulário envia sem script.

**Correção:** a CSP também na requisição, como no guia de CSP do Next —
`6442bd4` aqui, `b99b26f` no FiadoApp (#33). Provado em produção nos dois
apps, computador e celular. **Guarda:** `tests/e2e/csp-nonce.spec.ts` (todo
script com o nonce certo; nenhum bloqueio de CSP no console) — reprova no
deploy quebrado de 18/11, passa na produção e no `next dev`.

**Lição:** tela presa sem erro no servidor → olhar o console do navegador
primeiro. Os service workers não guardam página, então o PWA pegou o
conserto na hora.

## Modo Moderno — painel em blocos (2027-01-01) ✅ mesclado em 02/01/2027 (gaveta#66 `1d44eef`, fiadoapp-v2#37 `d0a8334`)

> **O que ainda falta adequar** (diálogos de comprovante e espelho, telas que
> só herdaram as peças, detalhes do protótipo) e o **CSS antigo publicado na
> produção do FiadoApp** estão no `docs/15-MODERNO-PENDENCIAS.md`, com a
> ordem sugerida. Produção do Gaveta conferida em 02/01: os 20 testes do
> Moderno e a guarda da CSP passam contra gaveta-erp.vercel.app.

Pedido do dono depois de ver os protótipos de layout: dos três conceitos,
ficou o **Painel em Blocos**, como uma **terceira opção** de modo de exibição
nos DOIS apps. Simples e Minimalista continuam exatamente como eram e
continuam selecionáveis; o Moderno é escolhido em Preferências (por
aparelho) ou na tela de escolha da primeira visita no celular.

**Como funciona** (igual nos dois apps):

- O cookie do modo (`gaveta_ui_mode` / `fiado_ui_mode`) aceita `moderno`;
  as constantes moram em `lib/ui-mode/modos.ts` (sem nada de servidor).
- No celular, o Moderno **reaproveita a estrutura do Minimalista** — a
  variante `minimal:` vale para os dois (`[data-ui-mode="minimalista"]` e
  `[data-ui-mode="moderno"]`) —, com o visual em blocos por cima. A variante
  nova `moderno:` é só dele.
- No computador ele muda a casca, que vem do servidor: menu lateral com os
  nomes, "Buscar tudo" no topo (Ctrl+K) e a ação principal (Abrir a frente
  de caixa / Nova venda). Por isso entrar ou sair do Moderno faz
  `router.refresh()`; trocar entre Simples e Minimalista segue só CSS.
- Cores: fundo neutro `#f5f6f7`, cartão branco, a cor da marca só no que é
  ação; no escuro, a paleta de sempre. Letra de dados (Space Grotesk,
  `preload: false`) só em títulos e números, e só baixada no Moderno.
- Painel do Gaveta: 4 números iguais, faturamento com Hoje / 7 dias / Mês e
  número que rola, "Como pagaram", vendas a prazo do caixa, despesas de 30
  dias, 4 atalhos iguais e as últimas vendas. Painel do FiadoApp: a busca
  rápida (pedido de 2026-07-11), A receber / Vendas ativas / Inadimplentes /
  Clientes, "Pagas e em aberto" do mês (mesma conta da Analytics), maiores
  saldos e 4 atalhos iguais.
- "Buscar tudo": produto (Gaveta) ou cliente (FiadoApp), ações e telas, com
  a regra de busca de sempre (sem acento, por pedaço, com erro de digitação).

**Migration 0026** (só Gaveta, aplicada e conferida no catálogo em
01/01/2027): `resumo_por_forma` e `vendas_por_hora`, SECURITY INVOKER,
`search_path` vazio e sem o papel anônimo (regra 5.1). O FiadoApp não
precisou de migration.

**Achados de passagem, corrigidos para todos os modos:** a pré-visualização
do comprovante em Preferências calculava "agora" no servidor (na hora em que
ele carregou o arquivo) e de novo no navegador — o texto não batia e o React
refazia a tela (erro de hidratação); alvos abaixo de 44px (caixas do
comprovante e "Limpar filtros" do Estoque no Gaveta; o X do anúncio e
"Selecionar todas" do Relatório no FiadoApp); e o contorno de foco duplo dentro do campo de busca, porque o
`*:focus-visible` global fica fora das camadas do Tailwind e vence
`focus-visible:outline-none` — quem precisa tirar usa estilo direto.

### Segunda rodada (01/01/2027, à noite): o Moderno em todas as telas

O dono testou o Preview e recusou: "a única coisa que muda no modo moderno
é um pouco da fonte e alguns blocos na página inicial". Pediu o protótipo
inteiro — a mesma forma de expor os elementos em **todas** as telas —, só
no Moderno, com os outros modos iguais. Feito nos dois apps:

- **Letra base de 16 px** no Moderno (`html[data-ui-mode="moderno"]
  { font-size: 100% }`, respeitando quem aumenta a letra do aparelho): é a
  densidade do protótipo. Os outros modos seguem com 18 px. Por isso o alvo
  do Moderno é `min-h-11` (44 px), nunca `h-10`.
- **Peças comuns** em `components/app/moderno/estilos.ts` (classes: bloco,
  lista num cartão só, item, chip, segmentado, botões, campo) e `pecas.tsx`
  (`Cabecalho` com a linha-resumo da tela, `Voltar`, `Etiqueta` de
  situação, `Vazio`, `AbasLinks`; no FiadoApp também `Avatar`). Os tons das
  etiquetas (`--tom-*`), o trilho e a marca clara (`--marca-*`) só existem
  no Moderno.
- **Primitivos**: `Input` e `Textarea` ganham o campo do protótipo e o
  `Button` ganha raio de 12 px e alvo de 44 px, tudo com `moderno:` (não
  vale nos outros modos). Três regras fora das camadas, só no Moderno,
  pegam o cartão clássico (`.bg-card.ring-foreground/10`), as listas
  suspensas e o peso do título — é o que deixa os formulários no mesmo
  desenho sem reescrever cada um.
- **Telas com desenho próprio**: a página lê o cookie no servidor
  (`getUiModeFromCookie`) e, no Moderno, devolve a sua versão, com os MESMOS
  dados, ações e regras; componente de cliente recebe `moderno` como
  propriedade (o `PosClient`, o `StockRow`, os filtros). Gaveta: Caixa
  (ações do caixa no topo com o esperado na gaveta, pagamento em rádios à
  vista, item avulso direto, desconto por link, total preso no rodapé do
  celular), Produtos (grade de cartões, categorias em chips que somam),
  Estoque (abas Produtos / Movimentações / Notas de compra, recortes em
  chips, "Mais filtros" recolhido e um "Ajustar" por produto que abre
  Receber entrada ou Corrigir o total), Financeiro (abas em segmentado,
  números em blocos, Resumo com as formas de pagamento em barras pela RPC
  da 0026), Configurações em lista e o painel com "Na gaveta". FiadoApp:
  Clientes (a receber no cabeçalho, chips Com débito / Atrasados / Acima
  do limite / Sem débito, inicial numa lista), Cliente (o saldo em
  destaque, Receber / Cobrar / Espelho / Nova venda numa fileira),
  Vendas (começa nas em aberto, chips de situação e de origem),
  Inadimplentes com o Cobrar em cada linha, Nova venda e formulários em
  cartões, Relatórios e Analytics em blocos.
- **Sem migration nova**: a 0026 já tinha tudo o que as telas pedem.

### Decisões que a próxima sessão não deve refazer

1. **O Moderno não substitui nada**: é a terceira opção. Simples e
   Minimalista não mudam (a suíte completa e as fotos de referência provam).
2. **No Moderno as telas têm o desenho do protótipo**, mas a lógica é uma
   só: dados, Server Actions e regras ficam onde estavam; muda só o que a
   tela devolve. Tela nova precisa dos dois desenhos.
3. **Cor de dado deriva da marca ou é cinza** (`--dado-*`), com legenda de
   nome, porcentagem e valor: nada de paleta de arco-íris (pedido do dono).
4. **Nada escondido numa lista suspensa onde o protótipo mostra botões**
   (forma de pagamento, tema, recortes), e todo botão do Moderno tem o
   nome visível contido no nome acessível (os rádios de pagamento dizem
   "Débito" e o leitor de tela ouve "Cartão de débito").

### Testes

Gaveta: `tests/e2e/modo-moderno-visual.spec.ts` (computador e celular) —
painel, busca, navegação, venda no caixa, troca de modo e **todas as 21
telas** nos temas claro e escuro (rolagem lateral, alvos de 44px, contraste
AA), mais 9 unitários das contas do painel. FiadoApp:
`tests/e2e/modo-moderno.spec.ts` (12: as 16 telas em computador e celular,
claro e escuro, a escolha da primeira visita e uma venda de verdade) e os
unitários de contraste do Moderno e das contas do painel.

## Evoluções pós-MVP (fora do escopo das 9 fases)

- ~~**Preferências do usuário — taxas por forma de pagamento.**~~ ✅ **JÁ
  ENTREGUE** na migration `0004_preferences_and_fees.sql`: as taxas ficam em
  Configurações, a venda grava `sales.fee_amount`, e o fechamento Lucro ×
  Custo (G3) desconta essas taxas do LUCRO. Este item ficou aqui como "não
  implementar agora" depois de já ter sido feito — corrigido em 2026-08-29
  para não induzir a refazer.

## Configuração de painel pós-deploy

- **Site URL e Redirect URLs de produção** no painel Supabase: além de
  `http://localhost:3000` (dev), incluir a URL da Vercel
  (`https://gaveta-erp.vercel.app`) e o `/auth/callback` correspondente.

> Decisão (2026-06-21): templates de e-mail customizados, SMTP próprio e
> reativação de "Confirm email" estão **fora do escopo**. O app usa os e-mails
> padrão do Supabase (suficiente para reset de senha).

## Entrega pós-MVP: experiência mobile (2026-07-12)

Padrão mobile do FiadoApp v2 (spec `fiadoapp-v2/docs/05-MOBILE-UI-SPEC.md`)
replicado e validado pelo dono:

- **PR #16** (merge `05745cd`): modo Simples organizado no mobile (nav em
  grade 2 colunas), modo **Minimalista opt-in** por aparelho (cookie
  `gaveta_ui_mode` + variant CSS `minimal` + barra inferior + tela de
  escolha + seção em Preferências), escala densa validada, e fix do
  `noopener` (o Fechar do preview de comprovante voltou a funcionar).
- **PR #17** (merge `96437c8`): comprovante direto no celular — o caixa e o
  Financeiro perguntam **PDF/Imagem** e geram o arquivo no aparelho com
  share nativo (`components/receipt/emissor-comprovante.tsx` +
  `lib/receipt/data.ts` como loader único); compartilhar texto puro foi
  removido; rodapé do formulário de produto padronizado (h-12 text-base).

Gotcha de lint: `react-hooks/immutability` barra `document.cookie =` dentro
de componente — içar para função de módulo.

## Ecossistema Gaveta ⇄ FiadoApp (2026-07-12)

Pontes opt-in com o FiadoApp (estratégia aprovada pelo dono; cada ponte
nasce DESLIGADA, com liga/desliga próprio na página `/ecossistema`). A
tabela compartilhada `ecossistema_prefs` (criada por migrations do
FiadoApp, aplicadas ao banco comum) guarda as flags por usuário.

- **Descoberta** (PR #18, merge `6dc2771`): página `/ecossistema` + card em
  Configurações + anúncio dispensável no Painel (cookie
  `gaveta_ecossistema_anuncio`).
- **Estágio 1 — app switcher** (PR #19, merge `4db47fc`): botão/atalho para
  o FiadoApp no header e no menu "Mais", **opt-in** via toggle
  `ecossistema_prefs.switcher_ativo`.
- **Estágio 2 — marca única** (PR #20, merge `0f1472b`): toggle
  `marca_unica`; com a ponte ligada, salvar nome/logo grava nos dois apps
  (`profiles` ↔ `fiado_preferencias`, logo = mesmo arquivo do bucket
  compartilhado). **Política de retorno**: desativar restaura a marca
  anterior de cada app (backup em `ecossistema_prefs`, guarda
  `removerLogoSeguro` em `lib/ecossistema-server.ts`).

- **Integração "Fiado no PDV"** (2026-07-13) — **fundiu os Estágios 3+4+5**
  num fluxo só (sem tela de "caderno" isolada; o seletor de cliente vive no
  bloco de venda a prazo do caixa). Entregue em 5 fases:
  - **Fase 1** (PR #21, merge `8e27f36`): forma de pagamento "Venda a Prazo
    (Fiado)" no caixa (opt-in via `fiado_pdv_ativo`), combobox de clientes do
    FiadoApp + cadastro inline; migration 0011 (`'fiado'` no `payment_method`,
    `sales.fiado_venda_id`, RPC-ponte `registrar_venda_fiado` — cria o
    a-receber no FiadoApp + a venda `'fiado'` com baixa de estoque, atômico).
  - **Fase 2** (PR #22, merge `2017e50`): financeiro reflete o fiado (sem
    migration). `sales_summary` exclui `'fiado'` via `CAIXA_PAYMENT_METHODS`
    (financeiro E dashboard — corrige double-count); bloco "A receber via
    FiadoApp" (badge + link); realização por pagamento (`pago_em`).
  - **Fase 3** (PR #23, merge `0eeaddd`): exclusão consistente. RPC-ponte
    `excluir_venda_fiado` (migration 0012) remove os dois lados e estorna
    estoque (reusa `set_sale_status`); botão de excluir no bloco a-receber.
  - **Fase 4** (PR #24, merge `74f5a61`): desativar a ponte pede senha
    (reauth) + Manter/Excluir as vendas a prazo. Sem migration.

Componentes reutilizáveis: `eco-toggle.tsx`, `fiado-pdv-toggle.tsx` (toggle
com desativação protegida), `lib/ecossistema-server.ts` e
`lib/financeiro/fiado.ts` (leituras do fiado no financeiro). **As RPCs-ponte
que escrevem em `sales`/`fiado_vendas` vivem nas migrations do GAVETA**
(0011, 0012); o FiadoApp é dono de `ecossistema_prefs`/`fiado_*`. Contábil:
venda a prazo = a receber, entra no faturamento só quando paga no FiadoApp
(base caixa, projeção em tempo de leitura). Gotchas: `react-hooks/immutability`
barra `document.cookie =` em componente; opt-in é regra; **o `useEffect` de
foco do `ConfirmDialog` não pode ter `onClose`/`pending` nas deps** (rouba o
foco de campos ao digitar — corrigido, depende só de `[open]`). Badges de
referência ao FiadoApp = vermelho/coral + logo (`FiadoappBadge`).

## Nota de compra + Lucro × Custo (plano `docs/08-PLANO-NOTAS-DE-COMPRA-E-LUCRO-CUSTO.md`)

Ordem decidida pelo dono (revisada em jul/2026, decisão 7 = custo zero):
**G1 → G2a → G2b → G3 → (G2c opcional)**.

- **G1 — Fundação de custo** (2026-08-27, PR #26, merge `e845d51`): migration **0013**
  (`products.cost_price`, `sale_items.unit_cost`, ambas aditivas e opcionais,
  com check `>= 0`) + `register_sale` gravando o **snapshot** do custo em cada
  item vendido com `product_id` (item avulso → null). A venda a prazo herda o
  snapshot de graça: `registrar_venda_fiado` chama `register_sale`. Método de
  custo = **último custo** (decisão 3 do plano). UI: campo "Preço de custo
  (opcional)" no cadastro/edição de produto (`CurrencyInput`, vazio = custo não
  informado) e exibição discreta na lista de produtos. Testes:
  `tests/product-cost-price.test.ts` (Zod) e `tests/rls/cost-snapshot.test.ts`
  (snapshot à vista/fiado, imutabilidade histórica, isolamento por usuário).
  Nada de relatório aqui — o fechamento Lucro × Custo é a G3.

- **G2a — Núcleo de compras (entrada manual)** (2026-08-27, PR #27, merge
  `8ea1523`): migration **0014**
  — tabelas `purchases` (índice único parcial em `(user_id, access_key)` →
  mesma nota não entra duas vezes) e `purchase_items` (custo daquela compra
  preservado), tipo `'purchase'` em `stock_movements` e a RPC transacional
  **`registrar_compra(p_purchase, p_itens)`**: numa única transação grava a
  nota + itens, entra o estoque, aplica o **último custo** em
  `products.cost_price`, cria produtos novos (com `product_barcodes`) e lança
  o **gasto automático** em `expenses`/`insumos` na data da compra (decisão 4).
  Qualquer erro → nada é gravado. UI: `/estoque/compras/nova` (cabeçalho da
  nota + busca de produto **reusando as actions do PDV** + cadastro do produto
  novo na hora + confirmação com resumo), histórico em `/estoque/compras` e
  detalhe em `/estoque/compras/[id]`. Sem edição/exclusão de nota nesta fase —
  por isso `purchases`/`purchase_items` têm só políticas de SELECT e INSERT
  (**gotcha**: sem política de UPDATE, a RPC precisa somar o total ANTES de
  inserir a nota; um `update` pós-insert é silenciosamente ignorado pela RLS).
  Testes: `tests/purchase-validation.test.ts` (Zod) e `tests/rls/compras.test.ts`
  (grava tudo junto, produto novo com código, nota duplicada recusada, falha
  atômica não deixa rastro, isolamento por usuário). A extração de PDF/XML é a
  G2b.

- **G2a.1 — Estorno de compra** (2026-08-28, PR #29, merge `1cfb1ca`;
  migration **0015**): cancelar a nota lançada por engano sem apagar o
  histórico. `purchases` ganha `voided_at` (null = ativa) e `expense_id` — o
  vínculo com o gasto automático em `insumos`, que antes não existia (com
  backfill das notas já lançadas quando o casamento é inequívoco); por isso a
  `registrar_compra` passou a inserir o gasto **antes** da nota, para o id
  entrar já no insert. RPC **`estornar_compra(p_purchase_id)`**: numa única
  transação tira o estoque que entrou (movimento `'void'` com quantidade
  negativa), devolve o **último custo** ao da compra ativa anterior, remove o
  gasto e marca a nota. Regras de borda: se parte da mercadoria já saiu, o
  estoque baixa só até zerar (`stock_quantity >= 0`) e o retorno sinaliza
  `estoque_parcial`; custo digitado à mão depois da nota é respeitado;
  produtos criados pela nota **não** são apagados (podem já ter venda).
  A tabela ganhou política de UPDATE — necessária para a RPC — e, junto,
  um **trigger** (`purchases_guard_update`) que só deixa mudar o
  cancelamento e exige que ele venha da RPC (GUC local à transação): sem
  isso um `PATCH` direto na API marcaria a nota como cancelada deixando
  estoque e financeiro intactos. O índice único da chave de acesso passou a
  valer só entre notas **ativas**, então cancelar a nota errada libera
  relançar a mesma nota corrigida. UI: botão "Cancelar esta nota" no detalhe,
  com diálogo explicando os três efeitos, e selo "Cancelada" no detalhe e na
  lista (total riscado). Testes: `tests/rls/estorno-compra.test.ts` (9 casos)
  + 2 e2e funcionais e 2 visuais (desktop e celular).

- **G2b — Extração gratuita (PDF-texto + XML)** (2026-08-28, PR #30,
  merge `59562eb`; **sem migration**): a nota entra por arquivo e a tela da
  G2a vira a **tela de conferência**. Custo zero, tudo no próprio servidor —
  o documento não é enviado para nenhum serviço de terceiros (decisão 7).
  - `lib/compras/nfe-xml.ts` (via exata): `fast-xml-parser` sobre
    `nfeProc`/`NFe`/`infNFe`; chave pelo `Id` ou pelo `protNFe`, emitente,
    `dhEmi`, itens por `qCom`/`vUnCom` (unidade **comercial**, não a
    tributável) e `cEAN` — `"SEM GTIN"` vira sem código. Entidades do
    documento **não** são expandidas (XXE).
  - `lib/compras/danfe-pdf.ts` (via tolerante): `unpdf` (pdf.js empacotado,
    sem dependências). Reconstrói as **linhas visuais** pela posição dos
    fragmentos (agrupa por Y, ordena por X) em vez de concatenar o texto na
    ordem do arquivo, e reconhece a linha de item ancorada em **NCM + CFOP**,
    com ou sem a coluna de CST. PDF que é só imagem cai fora com aviso claro.
  - `lib/compras/numeros.ts`: **o formato do número é informado por quem
    chama**, nunca adivinhado — `"5.499"` vale 5,499 no XML e 5.499 no DANFE.
  - `lib/compras/correspondencia.ts`: motor **EAN → nome → novo**. A
    semelhança de nomes usa **Dice** sobre as palavras significativas, porque
    a descrição da nota costuma ser mais detalhada que o nome do cadastro
    ("ARROZ TIPO 1 5KG" × "Arroz 5kg" casa; "ARROZ INTEGRAL 1KG" × "Arroz
    5kg" não). Limiar 0,5.
  - `import-actions.ts`: sessão, **rate limit próprio** (`importar-nota`),
    limite de 8 MB e detecção de formato pelo **conteúdo** — não pela
    extensão nem pelo `type` do navegador. Duas consultas resolvem a nota
    inteira (códigos de barras + catálogo), sem uma ida ao banco por item.
  - UI: bloco "Tem o arquivo da nota?"; cada item com selo **Já cadastrado /
    Parecido — confira / Produto novo**, a descrição original ao lado para
    comparar, botão "não é este" no sugerido, e o **preço de venda agora
    editável na própria linha** (o arquivo traz o custo, nunca o preço).
    Importar sobre itens já digitados pergunta antes. A origem (`pdf`/`xml`)
    fica registrada na nota. **Nada é gravado sem a confirmação humana.**
  - `next.config.ts`: `serverActions.bodySizeLimit` (o padrão de 1 MB não
    comporta um DANFE de várias páginas).
  - Testes: `tests/nota-extracao-xml.test.ts`, `tests/nota-extracao-pdf.test.ts`
    (DANFE sintético montado com o `jspdf` que o app já usa) e
    `tests/nota-correspondencia.test.ts` — 38 casos; e2e
    `tests/e2e/importar-nota.spec.ts` (5) com conferência no banco, mais o
    visual da tela de conferência em desktop e celular.

- **G3 — Fechamento Lucro × Custo** (2026-08-28, PR #31, merge `670e9f5`;
  migration **0016**, só de LEITURA): a pergunta que motivou toda a linha de
  custo — do dinheiro que ENTROU, quanto guardar para repor a mercadoria e
  quanto é lucro. Regime caixa.
  - `lucro_custo_summary(from, to, methods)` e `produtos_sem_custo(...)`:
    agregação no banco, no padrão de `sales_summary`/`expenses_summary`
    (exatas com qualquer volume). Leem `fiado_*` só com `select`, como o
    `lib/financeiro/fiado.ts` já fazia — nada em fiado_* é escrito.
  - Regras (cada uma com teste): **taxa de cartão e desconto saem do LUCRO,
    nunca do custo** (o valor de recompra é intocável); **item sem custo não
    entra no split** — é sinalizado, não chutado, e a tela avisa que o lucro
    está por cima; **venda a prazo entra no dia da QUITAÇÃO**, rateada pelo
    que foi pago (o rateio é por venda, não por pagamento, então a soma das
    parcelas fecha exata); venda estornada sai do fechamento.
  - UI: aba **Fechamento** no Financeiro com o filtro de período existente,
    dois números grandes em linguagem direta (sem "CMV" nem "margem bruta" —
    há teste), lista do "informar custo" ligando ao cadastro do produto, e
    atalho a partir do fechamento de caixa. Cada bloco é uma `region`
    nomeada: melhora o leitor de tela e é por esse nome que o teste acha o
    valor.
  - **Decisão de conteúdo**: a linha informativa de despesas EXCLUI as
    compras de mercadoria (`insumos`) e explica isso — somá-las descontaria
    o mesmo dinheiro duas vezes (uma como custo de recompra, outra como
    gasto).
  - Testes: `tests/lucro-custo.test.ts` (8), `tests/rls/lucro-custo.test.ts`
    (12, incluindo o rateio do fiado), `tests/e2e/fechamento.spec.ts` (6,
    medindo a VARIAÇÃO que cada venda causa na tela) e
    `tests/e2e/fechamento-visual.spec.ts` (3: desktop, celular e Minimalista).

- **G2c — Leitura de nota de papel por OCR** (2026-08-29, PR #33, merge
  `5501a61`; **sem migration**): o caminho de quando não existe PDF-texto
  nem XML. Entrega deliberadamente modesta, e a tela diz isso.
  - **A medição que definiu o escopo**: numa digitalização real de ~90 DPI, o
    Tesseract lê as DESCRIÇÕES de forma utilizável e os NÚMEROS não
    (`3) 7300) — 7acof`), com confiança ~50%; ampliar e binarizar não mudou
    nada (49 → 51). Então a via devolve só a **lista de nomes**, com
    quantidade 1 e **custo em branco**. Chutar número seria pior.
  - Descoberta do mesmo teste: o documento nem era um DANFE, era **espelho de
    pedido** (sem CFOP). Por isso o OCR usa âncora própria — no
    reconhecimento as colunas não são confiáveis, mas **o nome vem em caixa
    alta e o lixo em minúsculas**; e só procura DENTRO do bloco de produtos,
    devolvendo vazio em vez de lixo quando não acha o bloco.
  - `danfe.ts` (novo): a interpretação saiu de `danfe-pdf.ts`. Qualquer
    leitor monta as mesmas "linhas visuais" e cai na mesma lógica.
  - `imagem.ts`: cinza, contraste, ampliação bilinear e Otsu em JS puro.
    Amplia **antes** de binarizar — na ordem inversa a interpolação devolve
    cinza na borda das letras.
  - `ocr-imagem.ts`: PDF digitalizado tem a foto embutida, então
    `extractImages` evita depender de rasterizador nativo. `tesseract.js` por
    import dinâmico. Recusa imagem incompleta ANTES de subir o OCR (PNG
    exige assinatura completa + IHDR; JPEG, SOI e EOI).
  - **Gotchas de produção, achados pelos logs do Preview** (o local não
    reproduz): `serverExternalPackages` para o worker se achar, e
    `outputFileTracingIncludes` com o **fecho inteiro** de dependências do
    tesseract.js (15 pacotes) — o rastreador não enxerga nada a partir de um
    worker carregado por caminho em tempo de execução.
  - Testes: `tests/nota-imagem.test.ts` e `tests/nota-ocr-nomes.test.ts`
    (30 casos) + e2e que gera a "foto" por screenshot no próprio navegador —
    nota de ninguém entra neste repositório, que é público.

- **G2d — Leitura de nota por IA de visão** (2026-08-29, PR #34, merge
  `83c5b30`; migration **0017**): a via mais forte para nota de PAPEL — e a
  única que manda o arquivo para FORA da infraestrutura do Gaveta.
  - **Fase de teste, liberada só para a conta do dono**, por **variável de
    ambiente** (`IA_VISAO_LIBERADA_PARA`), nunca por coluna no banco: as
    tabelas são expostas pela API, então uma flag de privilégio gravável pelo
    próprio usuário poderia ser auto-concedida. A checagem é feita **na
    server action**; esconder o botão é só conveniência.
  - Nunca dispara sozinha: é um botão separado, com diálogo dizendo que o
    arquivo sai do Gaveta e o que a nota contém. A ordem das vias continua
    XML → PDF-texto → OCR local → IA.
  - **Modelo escolhido por medição** na nota real do dono, com resultado
    IDÊNTICO nos três: `gemini-3.5-flash-lite` (4,9s), `gemini-2.5-flash`
    (17,4s), `gemini-3.7-flash` (67,7s). Ganho sobre o OCR local: 13 itens
    com nomes **e** valores, contra só nomes.
  - **A saída passa por Zod de novo**, mesmo com esquema estruturado na API:
    o esquema garante o FORMATO, não o VALOR. Valor fora de faixa é
    descartado em vez de entrar no estoque.
  - **Conferência de coerência**: a soma das linhas é comparada com o total
    impresso na nota, e a tela avisa quando não fecha. É o sinal mais barato
    de leitura incoerente — um modelo que inventou número dificilmente
    produz linhas que fecham no total.
  - Migration 0017: origem `'ia'` em `purchases.source` (constraint **e** a
    validação dentro da `registrar_compra`), para dar rastreabilidade — se um
    número errado chegar aos livros, dá para saber que veio de leitura
    automática.
  - Limite de taxa próprio (4/min, contra 10/min da importação normal):
    cada chamada consome cota da conta do dono.
  - Testes: `tests/nota-ia-visao.test.ts` (14 casos de validação da resposta
    e da liberação) + `tests/e2e/ia-visao.spec.ts`. O teste do **fechado por
    padrão** roda sempre; o da leitura de verdade roda na sequência do
    `docs/09` §5.1, porque o id do usuário descartável só existe depois do
    `setup`.

- **Correção — nota digitalizada derrubava a página** (2026-08-29, PR #35,
  merge `0165634`): um PDF de digitalização devolvia "This page couldn't
  load" em produção. Três defeitos empilhados:
  1. **O pdf.js consome o buffer que recebe** — transfere-o para o próprio
     worker e o `Uint8Array` de origem fica com zero byte. O Gaveta lê o
     mesmo PDF duas vezes (texto e, na falta dele, imagem), então a segunda
     leitura pegava um buffer detached: `DataCloneError`. Cada leitura passou
     a levar a sua cópia (`copiaParaPdfJs`).
  2. **Erro não previsto em Server Action derruba a PÁGINA**, não só a ação —
     a pessoa perdia o que já tinha digitado. As duas portas de importação
     ganharam rede de segurança; a extração de imagem não lança mais.
  3. **O OCR morria em folha A4** com `RangeError: Too many properties to
     enumerate`: o tesseract.js monta a árvore de blocos/palavras/símbolos e
     ela não atravessa o canal do worker. Passou a pedir só o texto, e o teto
     de pixels caiu de 6 Mpx para 3 Mpx (medido: 2000×2993 falha,
     1400×2095 lê). No mesmo movimento, `escalaSegura` passou a **encolher**
     imagem grande demais em vez de devolvê-la intacta — foto de celular de
     página inteira ia direto para o OCR e o derrubava.

  Resultado: numa digitalização real, a via gratuita foi de 0 para 4 nomes
  reconhecidos. Faltava teste com **PDF sem camada de texto** (só existia
  imagem solta e PDF com texto); agora existe.

### Validação da G2a (protocolo `docs/09-PROTOCOLO-DE-VALIDACAO.md`)

Sessão de 2026-08-27 (PRs #27 e #28, merge `00330f8`), sem funcionalidade nova:

- **Funcional** (`tests/e2e/compras.spec.ts`, 11 testes): roda logado como
  **usuário descartável** (criado no `auth.setup.ts`, apagado no
  `auth.teardown.ts` — nunca a conta do dono) e confere **na UI e no banco**:
  navegação Estoque → nota, data futura e chave <44 dígitos recusadas pelo
  servidor, chave colada com espaços aceita, item existente por nome e por
  código já com o último custo, produto novo exigindo preço de venda,
  quantidade inválida barrada, total recalculando, resumo da confirmação,
  os **quatro efeitos** (estoque somado, `cost_price` da nota,
  `stock_movements` tipo `purchase`, `expenses` em `insumos` na data),
  nota duplicada recusada, histórico/detalhe, e a **regressão do PDV**
  (venda à vista e venda a prazo via ponte FiadoApp, com o snapshot
  `unit_cost` vindo do custo da nota).
- **Visual** (`tests/e2e/compras-visual.spec.ts`): projetos `desktop`
  (Desktop Chrome) e `mobile` (Pixel 7), nos modos Simples e Minimalista —
  sem rolagem horizontal, alvos ≥44px no conteúdo e regressão de screenshot
  (`toHaveScreenshot`) com estado semeado fixo.
- **Infra**: `playwright.config.ts` aceita `BASE_URL` (sem ela, sobe o
  `npm run dev`; com ela, usa o alvo externo e desliga o webServer) e
  `VERCEL_AUTOMATION_BYPASS_SECRET` para Previews com Vercel Authentication.
  Rodar contra o Preview:
  `BASE_URL=https://... VERCEL_AUTOMATION_BYPASS_SECRET=... npm run test:e2e`.
  Os baselines de screenshot têm sufixo de plataforma (`-win32`): outro SO
  gera o seu próprio na primeira execução.

**Encerramento da sprint (2026-08-27).** Entregues e em produção: G1
(fundação de custo), G2a (núcleo de compras) e a infraestrutura de validação
(e2e com usuário descartável, visual desktop/mobile com contraste AA, e o
mesmo suíte rodando contra o Preview — 33 testes verdes lá). Migrations
0001–0014 aplicadas. Regra de merge e ritual de encerramento atualizados no
`docs/09` (§3.6, §4 e §6). **Próxima sessão: G2a.1 (estorno de compra — exige
migration, porque `purchases` só tem políticas de SELECT/INSERT) ou G2b
(extração gratuita de PDF-texto/XML).** O ponto de partida detalhado está na
memória do projeto (`sprint-handoff`).
