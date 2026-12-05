-- Santuário: tabela de fichas por usuário. Rode no SQL Editor do Supabase.
create table if not exists public.fichas (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated bigint not null default 0,
  primary key (user_id, id)
);
alter table public.fichas enable row level security;
create policy "cada um le as proprias fichas" on public.fichas for select using (auth.uid() = user_id);
create policy "cada um cria as proprias fichas" on public.fichas for insert with check (auth.uid() = user_id);
create policy "cada um altera as proprias fichas" on public.fichas for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "cada um apaga as proprias fichas" on public.fichas for delete using (auth.uid() = user_id);
