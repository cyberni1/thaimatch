-- super like (3 per day) and rewind of the last swipe.
alter table public.swipes add column if not exists super boolean not null default false;

-- swipes only via rpc, so the daily super limit can't be bypassed
drop policy if exists "own swipes: insert" on public.swipes;

drop function if exists public.swipe(uuid, boolean);
create or replace function public.swipe(target_id uuid, like_it boolean, is_super boolean default false) returns uuid
language plpgsql security definer set search_path = public as $$
declare mid uuid; me uuid := auth.uid(); sup boolean := coalesce(is_super, false) and like_it;
begin
  if me is null or target_id is null or like_it is null then raise exception 'invalid'; end if;
  if sup and (select count(*) from public.swipes
               where swiper = me and super and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'super_limit';
  end if;
  insert into public.swipes (swiper, target, liked, super) values (me, target_id, like_it, sup)
    on conflict (swiper, target) do nothing;
  select id into mid from public.matches
   where user_a = least(me, target_id) and user_b = greatest(me, target_id);
  return mid;
end $$;

-- undo my latest swipe (last 30 min) unless it already made a match; returns the target id
create or replace function public.rewind() returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); t uuid;
begin
  if me is null then raise exception 'invalid'; end if;
  select s.target into t from public.swipes s
   where s.swiper = me and s.created_at > now() - interval '30 minutes'
   order by s.created_at desc limit 1;
  if t is null then return null; end if;
  if exists (select 1 from public.matches m where m.user_a = least(me, t) and m.user_b = greatest(me, t)) then
    return null;
  end if;
  delete from public.swipes where swiper = me and target = t;
  return t;
end $$;

-- people who super-liked me come first and carry super_me
create or replace function public.discover(lim int default 20) returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid())
  select public.card(p, me.location)
         || jsonb_build_object('super_me', sl.target is not null)
    from public.profiles p
    cross join me
    left join public.swipes sl on sl.swiper = p.id and sl.target = me.id and sl.super
   where p.id <> me.id
     and (not p.promo or me.promo_viewer)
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
   order by (sl.target is not null) desc, p.verified desc, p.last_active desc
   limit least(greatest(coalesce(lim, 20), 1), 50);
$$;

revoke execute on function public.swipe(uuid, boolean, boolean), public.rewind() from public, anon;
grant execute on function public.swipe(uuid, boolean, boolean), public.rewind() to authenticated;
