-- radius exhausted -> continue with the nearest profiles outside it, step by step by distance.
-- in-radius cards first (as before); cards outside carry beyond=true.
create or replace function public.discover(lim int default 20) returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid()),
  c as (
    select p, me.location as myloc,
           case when me.location is null or p.location is null then null
                else extensions.st_distance(p.location, me.location) end as dist,
           (me.location is null or p.location is null
            or extensions.st_dwithin(p.location, me.location, me.max_km * 1000)) as within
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
  )
  select public.card(c.p, c.myloc) || jsonb_build_object('beyond', not c.within)
    from c
   order by c.within desc,
            case when c.within then (c.p).verified end desc nulls last,
            case when c.within then (c.p).last_active end desc nulls last,
            c.dist asc nulls last
   limit least(greatest(coalesce(lim, 20), 1), 50);
$$;
