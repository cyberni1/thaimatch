-- messaging no longer requires selfie verification; verification only grants the blue badge
drop policy if exists "verified participants: send" on public.messages;
create policy "participants: send" on public.messages for insert
  with check (sender = (select auth.uid()) and public.is_participant(match_id));
