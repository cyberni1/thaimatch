-- super like removed again (keep it simple); rewind stays.
drop function if exists public.swipe(uuid, boolean, boolean);
create or replace function public.swipe(target_id uuid, like_it boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare mid uuid; me uuid := auth.uid();
begin
  if me is null or target_id is null or like_it is null then raise exception 'invalid'; end if;
  insert into public.swipes (swiper, target, liked) values (me, target_id, like_it)
    on conflict (swiper, target) do nothing;
  select id into mid from public.matches
   where user_a = least(me, target_id) and user_b = greatest(me, target_id);
  return mid;
end $$;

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

alter table public.swipes drop column if exists super;

revoke execute on function public.swipe(uuid, boolean) from public, anon;
grant execute on function public.swipe(uuid, boolean) to authenticated;
