-- Core schema, access rules, and aggregate views for the to-do app.
-- All user-facing access is enforced by row level security in this migration.

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lists_owner_id_idx on public.lists (owner_id);

create table if not exists public.list_shares (
  list_id uuid not null references public.lists (id) on delete cascade,
  email text not null check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  created_at timestamptz not null default now(),
  primary key (list_id, email)
);

create index if not exists list_shares_email_idx on public.list_shares (lower(email));

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  is_done boolean not null default false,
  completed_at timestamptz,
  due_date date,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_list_position_idx
  on public.items (list_id, is_done, position, created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists lists_set_updated_at on public.lists;
create trigger lists_set_updated_at
  before update on public.lists
  for each row execute function public.set_updated_at();

drop trigger if exists items_set_updated_at on public.items;
create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

create or replace function public.normalize_share_email()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.email = lower(btrim(new.email));
  return new;
end;
$$;

drop trigger if exists list_shares_normalize_email on public.list_shares;
create trigger list_shares_normalize_email
  before insert or update on public.list_shares
  for each row execute function public.normalize_share_email();

-- Security-definer helpers keep the share policies non-recursive.
create or replace function public.is_list_owner(p_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lists as l
    where l.id = p_list_id
      and l.owner_id = (select auth.uid())
  );
$$;

create or replace function public.can_access_list(p_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lists as l
    where l.id = p_list_id
      and (
        l.owner_id = (select auth.uid())
        or exists (
          select 1
          from public.list_shares as s
          where s.list_id = l.id
            and s.email = lower(coalesce(auth.jwt() ->> 'email', ''))
        )
      )
  );
$$;

alter table public.lists enable row level security;
alter table public.list_shares enable row level security;
alter table public.items enable row level security;

drop policy if exists "lists_select_accessible" on public.lists;
create policy "lists_select_accessible"
  on public.lists for select
  to authenticated
  using (public.can_access_list(id));

drop policy if exists "lists_insert_own" on public.lists;
create policy "lists_insert_own"
  on public.lists for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "lists_update_own" on public.lists;
create policy "lists_update_own"
  on public.lists for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "lists_delete_own" on public.lists;
create policy "lists_delete_own"
  on public.lists for delete
  to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "shares_select_owner_or_recipient" on public.list_shares;
create policy "shares_select_owner_or_recipient"
  on public.list_shares for select
  to authenticated
  using (
    public.is_list_owner(list_id)
    or email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "shares_insert_owner" on public.list_shares;
create policy "shares_insert_owner"
  on public.list_shares for insert
  to authenticated
  with check (public.is_list_owner(list_id));

drop policy if exists "shares_delete_owner" on public.list_shares;
create policy "shares_delete_owner"
  on public.list_shares for delete
  to authenticated
  using (public.is_list_owner(list_id));

drop policy if exists "items_select_accessible" on public.items;
create policy "items_select_accessible"
  on public.items for select
  to authenticated
  using (public.can_access_list(list_id));

drop policy if exists "items_insert_accessible" on public.items;
create policy "items_insert_accessible"
  on public.items for insert
  to authenticated
  with check (public.can_access_list(list_id));

drop policy if exists "items_update_accessible" on public.items;
create policy "items_update_accessible"
  on public.items for update
  to authenticated
  using (public.can_access_list(list_id))
  with check (public.can_access_list(list_id));

drop policy if exists "items_delete_accessible" on public.items;
create policy "items_delete_accessible"
  on public.items for delete
  to authenticated
  using (public.can_access_list(list_id));

-- One row per accessible list, with counts computed under the caller's RLS.
create or replace view public.list_overviews
with (security_invoker = true)
as
select
  l.id,
  l.owner_id,
  l.name,
  l.created_at,
  l.updated_at,
  count(i.id)::integer as item_count,
  count(i.id) filter (where not i.is_done)::integer as open_item_count
from public.lists as l
left join public.items as i on i.list_id = l.id
group by l.id;

-- Atomic reorder. RLS on public.items applies because the function is invoker.
create or replace function public.reorder_items(p_list_id uuid, p_item_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.items as i
  set position = u.ordinality - 1
  from unnest(p_item_ids) with ordinality as u(id, ordinality)
  where i.id = u.id
    and i.list_id = p_list_id;
$$;

revoke all on table public.lists from anon;
revoke all on table public.list_shares from anon;
revoke all on table public.items from anon;
revoke all on table public.list_overviews from anon;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.lists to authenticated;
grant select, insert, delete on table public.list_shares to authenticated;
grant select, insert, update, delete on table public.items to authenticated;
grant select on table public.list_overviews to authenticated;

revoke all on function public.is_list_owner(uuid) from public;
revoke all on function public.can_access_list(uuid) from public;
revoke all on function public.reorder_items(uuid, uuid[]) from public;
grant execute on function public.is_list_owner(uuid) to authenticated;
grant execute on function public.can_access_list(uuid) to authenticated;
grant execute on function public.reorder_items(uuid, uuid[]) to authenticated;
-- The original list select policy asked a security-definer helper to re-read the
-- lists table. That helper cannot see a row created by the same INSERT ... RETURNING
-- statement, so owner inserts with `.select()` failed RLS. Checking ownership
-- directly on the row fixes inserts while keeping shared-list reads in one helper.

create or replace function public.is_list_shared_with_me(p_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.list_shares as s
    where s.list_id = p_list_id
      and s.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "lists_select_accessible" on public.lists;
create policy "lists_select_accessible"
  on public.lists for select
  to authenticated
  using (
    owner_id = (select auth.uid())
    or public.is_list_shared_with_me(id)
  );

revoke all on function public.is_list_shared_with_me(uuid) from public;
grant execute on function public.is_list_shared_with_me(uuid) to authenticated;
