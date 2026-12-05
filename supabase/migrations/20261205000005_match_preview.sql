-- match list preview: include translations so the last message shows in the viewer's language
create or replace function public.my_matches() returns setof jsonb
language sql stable security definer set search_path = public, extensions as $$
  with me as (select * from public.profiles where id = auth.uid())
  select jsonb_build_object(
      'match_id', m.id,
      'created_at', m.created_at,
      'profile', public.card(p, me.location),
      'grade', n.grade, 'favorite', coalesce(n.favorite, false), 'note', n.note,
      'last', (select jsonb_build_object('body', x.body, 'sender', x.sender, 'created_at', x.created_at, 'translations', x.translations)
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
