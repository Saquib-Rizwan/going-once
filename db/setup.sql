-- Going Once: saved careers. Paste all of this into Supabase > SQL Editor and press Run. Safe to run again.
create table if not exists public.saves (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('solo','room')),
  title text not null default '' check (length(title) <= 60),
  data text not null check (length(data) <= 3000000),
  rev bigint not null default 1,
  at timestamptz not null default now(),
  primary key (user_id, kind)
);

-- Everyone can reach only their own saves
alter table public.saves enable row level security;
drop policy if exists "own saves" on public.saves;
create policy "own saves" on public.saves for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.saves from anon;
grant select, insert, update, delete on public.saves to authenticated;

-- Saves only if nothing newer is there. Returns the new number, or nothing if another device saved first
create or replace function public.put_save(k text, d text, b bigint, t text default '')
returns bigint language plpgsql security invoker set search_path = '' as $$
declare r bigint;
begin
  if b = 0 then
    insert into public.saves (kind, title, data) values (k, left(t, 60), d)
      on conflict (user_id, kind) do nothing returning rev into r;
  else
    update public.saves set data = d, title = left(t, 60), rev = rev + 1, at = now()
      where user_id = auth.uid() and kind = k and rev = b returning rev into r;
  end if;
  return r;
end $$;
revoke all on function public.put_save(text, text, bigint, text) from public, anon;
grant execute on function public.put_save(text, text, bigint, text) to authenticated;
