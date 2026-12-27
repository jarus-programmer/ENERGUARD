-- Uprawnienia do istniejących tabel user_state i community_points.
-- Uruchom w SQL Editor, jeśli aplikacja zgłasza błąd uprawnień lub row-level security.
grant select, insert, update, delete on user_state, community_points to authenticated;
alter table user_state enable row level security;
alter table community_points enable row level security;

drop policy if exists eg_state on user_state;
create policy eg_state on user_state for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists eg_read on community_points;
create policy eg_read on community_points for select to authenticated using (true);
drop policy if exists eg_add on community_points;
create policy eg_add on community_points for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists eg_delete on community_points;
create policy eg_delete on community_points for delete to authenticated using ((select auth.uid()) = user_id);
