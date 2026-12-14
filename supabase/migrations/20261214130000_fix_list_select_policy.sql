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
