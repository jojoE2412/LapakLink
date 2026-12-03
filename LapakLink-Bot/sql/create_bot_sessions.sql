create table if not exists public.bot_sessions (
  chat_id text primary key,
  session jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.bot_sessions enable row level security;
revoke all on table public.bot_sessions from anon, authenticated;
grant select, insert, update, delete on table public.bot_sessions to service_role;
