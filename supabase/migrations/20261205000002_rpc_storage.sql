-- ThaiMatch: read access for other users via security-definer RPCs + storage

-- ---------------------------------------------------------------- helpers
create or replace function public.age_of(b date) returns int
language sql immutable as $$ select extract(year from age(current_date, b))::int $$;

create or replace function public.blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks
    where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;

-- rounded km, never below 1 (no exact distance → no trilateration)
create or replace function public.fuzzy_km(a extensions.geography, b extensions.geography) returns int
language sql immutable set search_path = public, extensions as $$
  select case when a is null or b is null then null
    else greatest(1, round(extensions.st_distance(a, b) / 1000.0))::int end;
$$;

-- safe public card of a profile; never contains location, birthdate or settings
create or replace function public.card(p public.profiles, viewer_loc extensions.geography) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'name', p.name, 'age', public.age_of(p.birthdate), 'gender', p.gender,
    'height', p.height, 'job', p.job, 'nat', p.nat, 'edu', p.edu, 'look', p.look,
    'rel', p.rel, 'rel_imp', p.rel_imp, 'kids', p.kids, 'want_kids', p.want_kids,
    'smoke', p.smoke, 'drink', p.drink, 'langs', p.langs, 'tags', p.tags,
    'in_th', p.in_th, 'th_city', p.th_city, 'stay', p.stay, 'verified', p.verified,
    'ui_lang', p.ui_lang,
    'active_recently', p.last_active > now() - interval '1 day',
    'km', public.fuzzy_km(p.location, viewer_loc),
    'photos', coalesce((select jsonb_agg(ph.path order by ph.position)
                        from public.photos ph where ph.user_id = p.id), '[]'::jsonb)
  );
$$;
revoke execute on function public.card(public.profiles, extensions.geography) from public, anon, authenticated;

-- ---------------------------------------------------------------- location
-- snapped to 3 decimals (~110 m) before storing
create or replace function public.set_location(lat double precision, lng double precision) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if lat is null or lng is null or lat not between -90 and 90 or lng not between -180 and 180 then
    raise exception 'invalid coordinates';
  end if;
  update public.profiles
     set location = extensions.st_setsrid(extensions.st_makepoint(round(lng::numeric, 3), round(lat::numeric, 3)), 4326)::extensions.geography,
         last_active = now()
   where id = auth.uid();
end $$;

create or replace function public.touch() returns void
language sql security definer set search_path = public as $$
  update public.profiles set last_active = now() where id = auth.uid();
$$;

-- ---------------------------------------------------------------- discover deck
create or replace function public.discover(lim int default 20) returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid())
  select public.card(p, me.location)
    from public.profiles p, me
   where p.id <> me.id
     and not p.paused
     and p.gender = any (me.show_me)
     and me.gender = any (p.show_me)
     and public.age_of(p.birthdate) between me.age_min and me.age_max
     and (not me.only_verified or p.verified)
     and exists (select 1 from public.photos ph where ph.user_id = p.id)
     and not exists (select 1 from public.swipes s where s.swiper = me.id and s.target = p.id)
     and not public.blocked_between(me.id, p.id)
     and (me.location is null or p.location is null
          or extensions.st_dwithin(p.location, me.location, me.max_km * 1000))
   order by p.verified desc, p.last_active desc
   limit least(greatest(coalesce(lim, 20), 1), 50);
$$;

-- ---------------------------------------------------------------- nearby radar
-- reciprocal: only users who are visible themselves can see others
create or replace function public.nearby(km int default 5) returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid())
  select public.card(p, me.location)
    from public.profiles p, me
   where km in (1, 5, 15)
     and me.radar_visible and not me.paused and me.location is not null
     and p.id <> me.id
     and p.radar_visible and not p.paused and p.location is not null
     and p.last_active > now() - interval '7 days'
     and p.gender = any (me.show_me)
     and me.gender = any (p.show_me)
     and not public.blocked_between(me.id, p.id)
     and extensions.st_dwithin(p.location, me.location, km * 1000)
   order by extensions.st_distance(p.location, me.location)
   limit 60;
$$;

-- ---------------------------------------------------------------- matches
create or replace function public.my_matches() returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid())
  select jsonb_build_object(
      'match_id', m.id,
      'created_at', m.created_at,
      'profile', public.card(p, me.location),
      'grade', n.grade, 'favorite', coalesce(n.favorite, false), 'note', n.note,
      'last', (select jsonb_build_object('body', x.body, 'sender', x.sender, 'created_at', x.created_at)
                 from public.messages x where x.match_id = m.id order by x.created_at desc limit 1),
      'unread', (select count(*) from public.messages x
                  where x.match_id = m.id and x.sender <> me.id and x.read_at is null))
    from public.matches m
    join me on me.id in (m.user_a, m.user_b)
    join public.profiles p on p.id = case when m.user_a = me.id then m.user_b else m.user_a end
    left join public.match_notes n on n.owner = me.id and n.match_id = m.id
   where not public.blocked_between(me.id, p.id)
   order by coalesce((select max(x.created_at) from public.messages x where x.match_id = m.id), m.created_at) desc;
$$;

-- single profile: only if matched or discoverable (not blocked, not paused)
create or replace function public.get_profile(uid uuid) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select public.card(p, me.location)
    from public.profiles p, public.profiles me
   where p.id = uid and me.id = auth.uid()
     and not public.blocked_between(me.id, p.id)
     and (not p.paused or exists (select 1 from public.matches m
            where m.user_a = least(me.id, p.id) and m.user_b = greatest(me.id, p.id)));
$$;

-- swipe that tells the client immediately whether it became a match
create or replace function public.swipe(target_id uuid, like_it boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  if auth.uid() is null or target_id is null or like_it is null then raise exception 'invalid'; end if;
  insert into public.swipes (swiper, target, liked) values (auth.uid(), target_id, like_it)
    on conflict (swiper, target) do nothing;
  select id into mid from public.matches
   where user_a = least(auth.uid(), target_id) and user_b = greatest(auth.uid(), target_id);
  return mid;
end $$;

revoke execute on function public.discover(int), public.nearby(int), public.my_matches(),
  public.get_profile(uuid), public.swipe(uuid, boolean), public.set_location(double precision, double precision),
  public.touch() from public, anon;
grant execute on function public.discover(int), public.nearby(int), public.my_matches(),
  public.get_profile(uuid), public.swipe(uuid, boolean), public.set_location(double precision, double precision),
  public.touch() to authenticated;

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
       ('selfies', 'selfies', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- photos: path = <user_id>/<file>; owner writes, signed-in users read (via signed URLs)
create policy "photos: read signed in" on storage.objects for select to authenticated
  using (bucket_id = 'photos');
create policy "photos: own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos: own update" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos: own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- selfies for verification: owner only
create policy "selfies: own read" on storage.objects for select to authenticated
  using (bucket_id = 'selfies' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "selfies: own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'selfies' and (storage.foldername(name))[1] = auth.uid()::text);
