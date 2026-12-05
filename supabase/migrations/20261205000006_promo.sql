-- promo profiles for marketing footage: only visible to accounts with promo_viewer.
-- not grantable to clients (column grants on profiles stay unchanged).
alter table public.profiles add column if not exists promo boolean not null default false;
alter table public.profiles add column if not exists promo_viewer boolean not null default false;

create or replace function public.discover(lim int default 20) returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid())
  select public.card(p, me.location)
    from public.profiles p, me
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
   order by p.verified desc, p.last_active desc
   limit least(greatest(coalesce(lim, 20), 1), 50);
$$;

create or replace function public.nearby(km int default 5) returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid())
  select public.card(p, me.location)
    from public.profiles p, me
   where km in (1, 5, 15)
     and me.radar_visible and not me.paused and me.location is not null
     and p.id <> me.id
     and (not p.promo or me.promo_viewer)
     and p.radar_visible and not p.paused and p.location is not null
     and p.last_active > now() - interval '7 days'
     and p.gender = any (me.show_me)
     and me.gender = any (p.show_me)
     and not public.blocked_between(me.id, p.id)
     and extensions.st_dwithin(p.location, me.location, km * 1000)
   order by extensions.st_distance(p.location, me.location)
   limit 60;
$$;

create or replace function public.get_profile(uid uuid) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select public.card(p, me.location)
    from public.profiles p, public.profiles me
   where p.id = uid and me.id = auth.uid()
     and not public.blocked_between(me.id, p.id)
     and (not p.promo or me.promo_viewer)
     and (not p.paused or exists (select 1 from public.matches m
            where m.user_a = least(me.id, p.id) and m.user_b = greatest(me.id, p.id)));
$$;
