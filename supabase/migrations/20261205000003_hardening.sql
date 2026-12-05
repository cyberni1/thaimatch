-- ThaiMatch: advisor fixes

alter function public.photos_limit() set search_path = public;
alter function public.flag_money() set search_path = public;
alter function public.age_of(date) set search_path = public;

-- internal helpers: not callable over the API
revoke execute on function public.blocked_between(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.create_match_on_mutual_like() from public, anon, authenticated;
-- used inside RLS policies, so authenticated keeps execute; anon does not
revoke execute on function public.is_participant(uuid) from public, anon;
revoke execute on function public.is_verified() from public, anon;
grant execute on function public.is_participant(uuid), public.is_verified() to authenticated;

-- covering indexes for foreign keys
create index if not exists blocks_blocked_idx on public.blocks (blocked);
create index if not exists match_notes_match_idx on public.match_notes (match_id);
create index if not exists matches_user_b_idx on public.matches (user_b);
create index if not exists messages_sender_idx on public.messages (sender);
create index if not exists reports_reporter_idx on public.reports (reporter);
create index if not exists reports_target_idx on public.reports (target);
create index if not exists swipes_target_idx on public.swipes (target);
create index if not exists verifications_user_idx on public.verifications (user_id);

-- evaluate auth.uid() once per statement
alter policy "own profile: read" on public.profiles using ((select auth.uid()) = id);
alter policy "own profile: insert" on public.profiles with check ((select auth.uid()) = id);
alter policy "own profile: update" on public.profiles using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
alter policy "own photos: all" on public.photos using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "own swipes: read" on public.swipes using ((select auth.uid()) = swiper);
alter policy "own swipes: insert" on public.swipes with check ((select auth.uid()) = swiper);
alter policy "participants: read" on public.matches using ((select auth.uid()) in (user_a, user_b));
alter policy "participants: unmatch" on public.matches using ((select auth.uid()) in (user_a, user_b));
alter policy "verified participants: send" on public.messages
  with check (sender = (select auth.uid()) and public.is_participant(match_id) and public.is_verified());
alter policy "recipient: mark read" on public.messages
  using (public.is_participant(match_id) and sender <> (select auth.uid()));
alter policy "owner only" on public.match_notes
  using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner and public.is_participant(match_id));
alter policy "own blocks" on public.blocks using ((select auth.uid()) = blocker) with check ((select auth.uid()) = blocker);
alter policy "insert own reports" on public.reports with check ((select auth.uid()) = reporter);
alter policy "own verifications: read" on public.verifications using ((select auth.uid()) = user_id);
alter policy "own verifications: insert" on public.verifications with check ((select auth.uid()) = user_id and status = 'pending');
