-- Endurecimento de segurança (21/12/2026)
-- Rode no SQL Editor do Supabase (ou via `supabase db push`).
--
-- Contexto: as rotas de API passaram a usar SEMPRE a service role (que ignora
-- RLS). A chave "anon" é pública (NEXT_PUBLIC_*), então qualquer pessoa pode
-- chamar o Supabase direto com ela. Por isso o "anon" não pode ter nenhuma
-- policy de escrita nem de leitura nessas tabelas.

-- 1) Briefings: remove o INSERT público (bypassava validação, rate limit e e-mail)
drop policy if exists "Permitir insercao publica de briefings" on public.pc_briefings;
drop policy if exists "Permitir insercao publica de solicitacoes de manutencao" on public.manutencao_briefings;

alter table public.pc_briefings enable row level security;
alter table public.manutencao_briefings enable row level security;

revoke all on public.pc_briefings from anon, authenticated;
revoke all on public.manutencao_briefings from anon, authenticated;

-- 2) Limites de tamanho nos campos livres (defesa em profundidade)
alter table public.pc_briefings drop constraint if exists pc_briefings_text_len;
alter table public.pc_briefings
  add constraint pc_briefings_text_len check (
    char_length(nome) <= 300 and char_length(contato) <= 300
    and char_length(coalesce(specs_atuais, '')) <= 300
    and char_length(coalesce(objetivo_outros, '')) <= 300
    and char_length(coalesce(jogos_casuais, '')) <= 300
    and char_length(coalesce(jogos_competitivos, '')) <= 300
    and char_length(coalesce(orcamento_faixa, '')) <= 300
    and char_length(coalesce(prazo_compra, '')) <= 300
  ) not valid;

alter table public.manutencao_briefings drop constraint if exists manutencao_briefings_text_len;
alter table public.manutencao_briefings
  add constraint manutencao_briefings_text_len check (
    char_length(nome) <= 300 and char_length(contato) <= 300
    and char_length(coalesce(outro_detalhe, '')) <= 300
  ) not valid;

-- 3) Feedbacks: a tabela não tinha migration no repositório. Remove QUALQUER
--    policy existente (inclusive INSERT/SELECT para anon) e deixa o acesso só
--    pela API (service role). Ajuste os nomes de coluna se os seus forem outros.
do $$
declare pol record;
begin
  if to_regclass('public.feedbacks') is not null then
    execute 'alter table public.feedbacks enable row level security';

    for pol in select policyname from pg_policies where schemaname = 'public' and tablename = 'feedbacks'
    loop
      execute format('drop policy %I on public.feedbacks', pol.policyname);
    end loop;

    execute 'revoke all on public.feedbacks from anon, authenticated';

    begin
      execute 'alter table public.feedbacks drop constraint if exists feedbacks_rating_range';
      execute 'alter table public.feedbacks drop constraint if exists feedbacks_text_len';
      execute 'alter table public.feedbacks add constraint feedbacks_rating_range check (rating between 1 and 5) not valid';
      execute 'alter table public.feedbacks add constraint feedbacks_text_len check (char_length(comment) <= 500 and char_length(service) <= 60 and char_length(name) <= 80) not valid';
    exception
      when duplicate_object then null;
      when undefined_column then raise notice 'feedbacks: colunas diferentes do esperado, constraints não criadas';
    end;
  end if;
end $$;
