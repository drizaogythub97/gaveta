-- 0026 — Painel em blocos (modo Moderno)
--
-- O painel do modo Moderno troca entre Hoje, 7 dias e Mês sem recarregar a
-- página e mostra, para cada período, quanto entrou por forma de pagamento e
-- um gráfico de barras (por hora no dia, por dia no resto). Com o que existia,
-- isso custava uma chamada de `sales_summary` por forma de pagamento e por
-- período (doze ao todo), ou buscar as vendas linha a linha, que o PostgREST
-- corta em 1000 e deixaria o gráfico errado num dia movimentado.
--
-- Duas funções pequenas resolvem com números exatos:
--
-- 1. `resumo_por_forma`: total, taxas e quantidade de vendas concluídas de
--    cada forma de pagamento num intervalo. O app soma as formas do caixa
--    (tudo menos 'fiado', que é venda a prazo e entra quando for paga).
-- 2. `vendas_por_hora`: o faturamento de cada hora do relógio da loja num
--    intervalo (o dia de hoje). Sem 'fiado', pelo mesmo motivo.
--
-- As duas seguem as regras das outras consultas do painel:
-- - SECURITY INVOKER e o filtro por `auth.uid()`: rodam como quem chama, com a
--   RLS de `sales` valendo; cada conta só vê as próprias vendas.
-- - `search_path` vazio e nomes qualificados, como nas demais.
-- - Nascem sem o papel anônimo (regra 5.1 do CLAUDE.md): revoke de PUBLIC e
--   de anon. O privilégio padrão do schema não muda, por causa do FiadoApp,
--   que divide este banco (ver a 0024).

create or replace function public.resumo_por_forma(
  p_from timestamptz,
  p_to timestamptz
)
returns table (
  payment_method text,
  total numeric,
  taxas numeric,
  vendas bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    s.payment_method::text,
    coalesce(sum(s.total), 0)::numeric(12,2),
    coalesce(sum(s.fee_amount), 0)::numeric(12,2),
    count(*)
  from public.sales s
  where s.user_id = auth.uid()
    and s.status = 'completed'
    and s.created_at >= p_from
    and s.created_at <= p_to
  group by s.payment_method;
$$;

create or replace function public.vendas_por_hora(
  p_from timestamptz,
  p_to timestamptz,
  p_tz text default 'America/Sao_Paulo'
)
returns table (
  hora integer,
  total numeric,
  vendas integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    extract(hour from (s.created_at at time zone p_tz))::integer,
    coalesce(sum(s.total), 0)::numeric(12,2),
    count(*)::integer
  from public.sales s
  where s.user_id = auth.uid()
    and s.status = 'completed'
    and s.payment_method <> 'fiado'
    and s.created_at >= p_from
    and s.created_at <= p_to
  group by 1;
$$;

revoke execute on function public.resumo_por_forma(timestamptz, timestamptz) from public, anon;
revoke execute on function public.vendas_por_hora(timestamptz, timestamptz, text) from public, anon;
