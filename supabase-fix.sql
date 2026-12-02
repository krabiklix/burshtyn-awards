-- Run this once in Supabase SQL Editor to ensure votes can only be cast
-- by the signed-in user, for a nominee belonging to that category.
drop policy if exists "Users can vote" on public.votes;
create policy "Users can vote"
on public.votes
for insert
to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.nominees n
    where n.id = nominee_id
      and n.category_id = votes.category_id
  )
);
