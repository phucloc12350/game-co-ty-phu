-- Schema cho web game Cờ Tỷ Phú (Supabase Postgres + Realtime)
-- Chạy script này một lần trong Supabase SQL Editor.

create table if not exists public.rooms (
  code text primary key,
  host_id text not null,
  status text not null check (status in ('WAITING', 'PLAYING', 'FINISHED')),
  state jsonb not null,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

-- Bật Supabase Realtime cho bảng rooms
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;
end $$;

-- RLS mở phù hợp kiến trúc không đăng nhập (định danh bằng playerId UUID lưu localStorage)
alter table public.rooms enable row level security;

drop policy if exists "rooms_select_all" on public.rooms;
create policy "rooms_select_all" on public.rooms for select using (true);

drop policy if exists "rooms_insert_all" on public.rooms;
create policy "rooms_insert_all" on public.rooms for insert with check (true);

drop policy if exists "rooms_update_all" on public.rooms;
create policy "rooms_update_all" on public.rooms for update using (true);
