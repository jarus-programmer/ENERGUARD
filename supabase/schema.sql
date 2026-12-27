create table user_data (
  user_id uuid primary key references auth.users on delete cascade,
  battery jsonb not null,
  devices jsonb not null
);
alter table user_data enable row level security;
grant select, insert, update, delete on user_data to authenticated;
-- każdy widzi i zmienia tylko swój wiersz
create policy "own row" on user_data for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
