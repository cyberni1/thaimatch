-- ThaiMatch: initial schema
-- Privacy model: the profiles table is readable only by its owner. Other users
-- see profiles exclusively through security-definer RPCs that return safe
-- columns and a rounded distance, never the stored location.

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  birthdate date not null check (birthdate <= (current_date - interval '18 years')),
  gender text not null check (gender in ('w', 'm', 'lb')),
  height smallint check (height between 140 and 210),
  job text, nat text, edu text, look text,
  rel text, rel_imp text, kids text, want_kids text, smoke text, drink text,
  langs text[] not null default '{}',
  tags text[] not null default '{}' check (cardinality(tags) <= 5),
  in_th boolean not null default false,
  th_city text,
  stay text,
  -- search preferences
  show_me text[] not null default '{w,lb}',
  age_min smallint not null default 18 check (age_min >= 18),
  age_max smallint not null default 60 check (age_max <= 99),
  max_km smallint not null default 30 check (max_km between 1 and 200),
  only_verified boolean not null default false,
  -- app settings
  ui_lang text not null default 'en' check (ui_lang in ('th', 'en')),
  auto_translate boolean not null default true,
  radar_visible boolean not null default true,
  paused boolean not null default false,
  -- set by the server only
  verified boolean not null default false,
  location extensions.geography (point),
  last_active timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index profiles_location_idx on public.profiles using gist (location);

alter table public.profiles enable row level security;
create policy "own profile: read" on public.profiles for select using (auth.uid() = id);
create policy "own profile: insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile: update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- clients may not change verified/location/last_active directly:
-- column grants only work after the table-wide grant is revoked
revoke insert, update on public.profiles from authenticated, anon;
grant insert (id, name, birthdate, gender, height, job, nat, edu, look, rel, rel_imp, kids, want_kids, smoke, drink, langs, tags, in_th, th_city, stay, show_me, age_min, age_max, max_km, only_verified, ui_lang, auto_translate, radar_visible, paused) on public.profiles to authenticated;
grant update (name, birthdate, gender, height, job, nat, edu, look, rel, rel_imp, kids, want_kids, smoke, drink, langs, tags, in_th, th_city, stay, show_me, age_min, age_max, max_km, only_verified, ui_lang, auto_translate, radar_visible, paused) on public.profiles to authenticated;

-- ---------------------------------------------------------------- photos
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  path text not null,
  position smallint not null check (position between 0 and 4),
  created_at timestamptz not null default now(),
  unique (user_id, position) deferrable initially deferred
);
alter table public.photos enable row level security;
create policy "own photos: all" on public.photos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.photos_limit() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.photos where user_id = new.user_id) >= 5 then
    raise exception 'max 5 photos';
  end if;
  return new;
end $$;
create trigger photos_limit before insert on public.photos for each row execute function public.photos_limit();

-- ---------------------------------------------------------------- swipes & matches
create table public.swipes (
  swiper uuid not null references public.profiles (id) on delete cascade,
  target uuid not null references public.profiles (id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (swiper, target),
  check (swiper <> target)
);
alter table public.swipes enable row level security;
create policy "own swipes: read" on public.swipes for select using (auth.uid() = swiper);
create policy "own swipes: insert" on public.swipes for insert with check (auth.uid() = swiper);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);
alter table public.matches enable row level security;
create policy "participants: read" on public.matches for select using (auth.uid() in (user_a, user_b));
create policy "participants: unmatch" on public.matches for delete using (auth.uid() in (user_a, user_b));

create or replace function public.create_match_on_mutual_like() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.liked and exists (
    select 1 from public.swipes s where s.swiper = new.target and s.target = new.swiper and s.liked
  ) then
    insert into public.matches (user_a, user_b)
    values (least(new.swiper, new.target), greatest(new.swiper, new.target))
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger swipes_match after insert on public.swipes for each row execute function public.create_match_on_mutual_like();

-- ---------------------------------------------------------------- messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  sender uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  lang text,
  translations jsonb not null default '{}',
  flagged_money boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_match_idx on public.messages (match_id, created_at);
alter table public.messages enable row level security;

create or replace function public.is_participant(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.matches where id = m and auth.uid() in (user_a, user_b));
$$;

create or replace function public.is_verified() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select verified from public.profiles where id = auth.uid()), false);
$$;

create policy "participants: read messages" on public.messages for select using (public.is_participant(match_id));
-- only verified users may write (verification rule from the concept)
create policy "verified participants: send" on public.messages for insert
  with check (sender = auth.uid() and public.is_participant(match_id) and public.is_verified());
create policy "recipient: mark read" on public.messages for update
  using (public.is_participant(match_id) and sender <> auth.uid());
revoke update on public.messages from authenticated, anon;
grant update (read_at) on public.messages to authenticated;

-- money / scam keywords in Thai and English
create or replace function public.flag_money() returns trigger language plpgsql as $$
begin
  new.flagged_money := new.body ~* '(money|western union|visa|promptpay|bank|transfer|send.*cash|crypto|bitcoin|เงิน|โอน|พร้อมเพย์|บัญชี)';
  return new;
end $$;
create trigger messages_flag before insert on public.messages for each row execute function public.flag_money();

alter publication supabase_realtime add table public.messages;

-- ---------------------------------------------------------------- private notes per match
create table public.match_notes (
  owner uuid not null references public.profiles (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  grade smallint check (grade between 1 and 3),
  favorite boolean not null default false,
  note text check (char_length(note) <= 200),
  updated_at timestamptz not null default now(),
  primary key (owner, match_id)
);
alter table public.match_notes enable row level security;
create policy "owner only" on public.match_notes for all
  using (auth.uid() = owner) with check (auth.uid() = owner and public.is_participant(match_id));

-- ---------------------------------------------------------------- safety
create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
alter table public.blocks enable row level security;
create policy "own blocks" on public.blocks for all using (auth.uid() = blocker) with check (auth.uid() = blocker);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles (id) on delete cascade,
  target uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('money', 'fake', 'abuse', 'underage', 'other')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "insert own reports" on public.reports for insert with check (auth.uid() = reporter);

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  pose text not null,
  selfie_path text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  score real,
  created_at timestamptz not null default now()
);
alter table public.verifications enable row level security;
create policy "own verifications: read" on public.verifications for select using (auth.uid() = user_id);
create policy "own verifications: insert" on public.verifications for insert with check (auth.uid() = user_id and status = 'pending');
