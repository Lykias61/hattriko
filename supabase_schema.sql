-- HatTriko Supabase profile and ranked-rating schema.
-- Run this file in the Supabase SQL editor. It is safe to run repeatedly.

begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  email text not null unique,
  elo_rating integer not null default 1000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_elo_rating_nonnegative check (elo_rating >= 0)
);

create table if not exists public.ranked_elo_claims (
  match_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  is_winner boolean not null,
  rating_delta integer,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (match_id, user_id),
  constraint ranked_elo_claims_match_id_length check (char_length(match_id) between 1 and 128)
);

-- These additions also make a partially-created profiles table repairable.
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists elo_rating integer default 1000;
alter table public.profiles add column if not exists created_at timestamptz default now();
alter table public.profiles add column if not exists updated_at timestamptz default now();
alter table public.ranked_elo_claims add column if not exists rating_delta integer;

-- The backend calculates a signed result change. NULL remains allowed only so
-- unclaimed rows created by an older deployment can still be migrated safely.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.ranked_elo_claims'::regclass
      and conname = 'ranked_elo_claims_delta_direction'
  ) then
    alter table public.ranked_elo_claims
      add constraint ranked_elo_claims_delta_direction check (
        rating_delta is null
        or (is_winner and rating_delta between 1 and 100)
        or (not is_winner and rating_delta between -100 and -1)
      );
  end if;
end;
$$;

-- Backfill before creating unique indexes. Repeated metadata usernames receive
-- a stable UUID fallback, so an old project can be migrated without data loss.
with raw_candidates as (
  select
    auth_user.id,
    coalesce(
      nullif(btrim(auth_user.raw_user_meta_data ->> 'username'), ''),
      nullif(split_part(coalesce(auth_user.email, ''), '@', 1), ''),
      'Oyuncu-' || left(auth_user.id::text, 8)
    ) as raw_username,
    coalesce(
      nullif(lower(btrim(auth_user.email)), ''),
      auth_user.id::text || '@users.hattriko.invalid'
    ) as profile_email,
    coalesce(auth_user.created_at, now()) as profile_created_at
  from auth.users as auth_user
  where not exists (
    select 1 from public.profiles as existing where existing.id = auth_user.id
  )
),
candidates as (
  select
    raw.id,
    coalesce(
      nullif(left(regexp_replace(raw.raw_username, '[[:cntrl:]]', '', 'g'), 80), ''),
      'Oyuncu-' || left(raw.id::text, 8)
    ) as profile_username,
    raw.profile_email,
    raw.profile_created_at
  from raw_candidates as raw
),
ranked_candidates as (
  select
    candidate.*,
    row_number() over (
      partition by lower(candidate.profile_username)
      order by candidate.profile_created_at, candidate.id
    ) as username_number
  from candidates as candidate
)
insert into public.profiles (id, username, email, elo_rating, created_at, updated_at)
select
  candidate.id,
  case
    when candidate.username_number > 1
      or exists (
        select 1
        from public.profiles as existing
        where lower(existing.username) = lower(candidate.profile_username)
      )
    then 'Oyuncu-' || candidate.id::text
    else candidate.profile_username
  end,
  candidate.profile_email,
  1000,
  candidate.profile_created_at,
  now()
from ranked_candidates as candidate
on conflict (id) do nothing;

update public.profiles
set username = 'Oyuncu-' || left(id::text, 8)
where username is null or btrim(username) = '';

-- auth.users is the canonical e-mail source. UUID-based fallbacks keep phone-
-- only or legacy rows valid without inventing a shared placeholder address.
update public.profiles as profile
set email = coalesce(
  nullif(lower(btrim(auth_user.email)), ''),
  profile.id::text || '@users.hattriko.invalid'
)
from auth.users as auth_user
where auth_user.id = profile.id;

update public.profiles
set email = id::text || '@users.hattriko.invalid'
where email is null or btrim(email) = '';

update public.profiles
set username = left(btrim(username), 80),
    email = lower(btrim(email)),
    elo_rating = greatest(0, coalesce(elo_rating, 1000)),
    created_at = coalesce(created_at, now()),
    updated_at = coalesce(updated_at, now());

-- One-time correction for the legacy account created before username casing
-- was preserved. The case-insensitive unique index guarantees one match.
update public.profiles
set username = 'Lykias61'
where lower(username) = 'lykias61'
  and username <> 'Lykias61';

-- Preserve the oldest display name/address and repair only later duplicates.
-- Full UUID suffixes make the repaired values stable across repeated runs.
with duplicate_usernames as (
  select
    id,
    row_number() over (
      partition by lower(username)
      order by created_at, id
    ) as duplicate_number
  from public.profiles
)
update public.profiles as profile
set username = left(profile.username, 39) || '-' || profile.id::text
from duplicate_usernames as duplicate
where duplicate.id = profile.id
  and duplicate.duplicate_number > 1;

with duplicate_emails as (
  select
    id,
    row_number() over (
      partition by lower(email)
      order by created_at, id
    ) as duplicate_number
  from public.profiles
)
update public.profiles as profile
set email = 'duplicate-' || profile.id::text || '@users.hattriko.invalid'
from duplicate_emails as duplicate
where duplicate.id = profile.id
  and duplicate.duplicate_number > 1;

alter table public.profiles alter column username set not null;
alter table public.profiles alter column email set not null;
alter table public.profiles alter column elo_rating set default 1000;
alter table public.profiles alter column elo_rating set not null;
alter table public.profiles alter column created_at set default now();
alter table public.profiles alter column created_at set not null;
alter table public.profiles alter column updated_at set default now();
alter table public.profiles alter column updated_at set not null;

create unique index if not exists profiles_email_lower_key
  on public.profiles (lower(email));
create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_elo_rating_nonnegative'
  ) then
    alter table public.profiles
      add constraint profiles_elo_rating_nonnegative check (elo_rating >= 0);
  end if;
end
$$;

-- Remove objects from the project's former starter schema before installing
-- HatTriko's restricted trigger and policies.
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_username text;
begin
  profile_username := nullif(btrim(new.raw_user_meta_data ->> 'username'), '');
  if profile_username is null then
    profile_username := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
  end if;
  if profile_username is null then
    profile_username := 'Oyuncu-' || left(new.id::text, 8);
  end if;

  profile_username := left(regexp_replace(profile_username, '[[:cntrl:]]', '', 'g'), 80);
  if btrim(profile_username) = '' then
    profile_username := 'Oyuncu-' || left(new.id::text, 8);
  end if;

  insert into public.profiles (id, username, email, elo_rating)
  values (
    new.id,
    profile_username,
    coalesce(nullif(lower(btrim(new.email)), ''), new.id::text || '@users.hattriko.invalid'),
    1000
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_hat_triko on auth.users;
create trigger on_auth_user_created_hat_triko
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

alter table public.profiles enable row level security;
alter table public.ranked_elo_claims enable row level security;

drop policy if exists "Herkes profilleri görebilir" on public.profiles;
drop policy if exists "Kullanıcı kendi profilini güncelleyebilir" on public.profiles;
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists profiles_update_own on public.profiles;

-- Clients can read only their own profile. Usernames are immutable after
-- registration; ELO writes are available solely through the constrained
-- security-definer RPC below.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
revoke all on table public.ranked_elo_claims from anon, authenticated;

create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_username is not null
    and char_length(btrim(p_username)) between 3 and 24
    and not exists (
      select 1
      from public.profiles as profile
      where lower(profile.username) = lower(btrim(p_username))
    );
$$;

create or replace function public.resolve_login_email(p_username text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select profile.email
  from public.profiles as profile
  where p_username is not null
    and char_length(btrim(p_username)) between 3 and 80
    and lower(profile.username) = lower(btrim(p_username))
  limit 1;
$$;

-- An authenticated user may permanently delete only their own account. No
-- user-id parameter is accepted; auth.uid() is read from the verified JWT.
-- Deleting auth.users cascades to profiles and ranked_elo_claims through the
-- foreign keys declared above.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  requesting_user_id uuid := auth.uid();
begin
  if requesting_user_id is null then
    raise exception 'Oturum gerekli.' using errcode = '28000';
  end if;

  delete from auth.users
  where id = requesting_user_id;

  if not found then
    raise exception 'Kullanıcı hesabı bulunamadı.' using errcode = 'P0002';
  end if;
end;
$$;

-- Remove the former unrestricted boolean overload if an earlier schema draft
-- was ever applied. A match can now be scored only from a backend-issued claim.
drop function if exists public.apply_match_elo(boolean);

create or replace function public.apply_match_elo(p_match_id text)
returns table (point_change integer, new_elo integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  claim_is_winner boolean;
  claim_rating_delta integer;
  rating_before integer;
  rating_after integer;
  requested_delta integer;
begin
  if current_user_id is null then
    raise exception 'Oturum gerekli.' using errcode = '28000';
  end if;
  if p_match_id is null or btrim(p_match_id) = '' or char_length(p_match_id) > 128 then
    raise exception 'Geçerli bir match_id gerekli.' using errcode = '22023';
  end if;

  select profile.elo_rating
  into rating_before
  from public.profiles as profile
  where profile.id = current_user_id
  for update;

  if not found then
    raise exception 'Kullanıcı profili bulunamadı.' using errcode = 'P0002';
  end if;

  -- Always lock the profile before its claims. The recovery RPC uses the same
  -- order, preventing concurrent tabs from deadlocking or applying twice.
  select claim.is_winner, claim.rating_delta
  into claim_is_winner, claim_rating_delta
  from public.ranked_elo_claims as claim
  where claim.match_id = p_match_id
    and claim.user_id = current_user_id
    and claim.claimed_at is null
  for update;

  if not found then
    raise exception 'Bu maç için kullanılabilir ELO claim bulunamadı.' using errcode = 'P0002';
  end if;

  if claim_rating_delta is not null then
    requested_delta := claim_rating_delta;
  elsif claim_is_winner then
    -- Compatibility fallback for a still-unclaimed row from an older backend.
    requested_delta := 18 + floor(random() * 7)::integer;
  else
    requested_delta := -(15 + floor(random() * 6)::integer);
  end if;
  rating_after := greatest(0, rating_before + requested_delta);

  update public.profiles
  set elo_rating = rating_after,
      updated_at = now()
  where id = current_user_id;

  update public.ranked_elo_claims
  set claimed_at = now()
  where match_id = p_match_id
    and user_id = current_user_id;

  return query select rating_after - rating_before, rating_after;
end;
$$;

-- Recover every result that was safely recorded by the backend but could not
-- be claimed because the browser closed or lost its connection after a match.
create or replace function public.apply_pending_match_elos()
returns table (matches_applied integer, point_change integer, new_elo integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  rating_before integer;
  rating_after integer;
  pending_count integer;
  pending_delta integer;
begin
  if current_user_id is null then
    raise exception 'Oturum gerekli.' using errcode = '28000';
  end if;

  select profile.elo_rating
  into rating_before
  from public.profiles as profile
  where profile.id = current_user_id
  for update;

  if not found then
    raise exception 'Kullanıcı profili bulunamadı.' using errcode = 'P0002';
  end if;

  -- Fill only legacy unclaimed rows that predate server-calculated deltas.
  update public.ranked_elo_claims as claim
  set rating_delta = case
    when claim.is_winner then 18 + floor(random() * 7)::integer
    else -(15 + floor(random() * 6)::integer)
  end
  where claim.user_id = current_user_id
    and claim.claimed_at is null
    and claim.rating_delta is null;

  perform 1
  from public.ranked_elo_claims as claim
  where claim.user_id = current_user_id
    and claim.claimed_at is null
  for update;

  select count(*)::integer, coalesce(sum(claim.rating_delta), 0)::integer
  into pending_count, pending_delta
  from public.ranked_elo_claims as claim
  where claim.user_id = current_user_id
    and claim.claimed_at is null;

  rating_after := greatest(0, rating_before + pending_delta);

  if pending_count > 0 then
    update public.profiles
    set elo_rating = rating_after,
        updated_at = now()
    where id = current_user_id;

    update public.ranked_elo_claims
    set claimed_at = now()
    where user_id = current_user_id
      and claimed_at is null;
  end if;

  return query select pending_count, rating_after - rating_before, rating_after;
end;
$$;

create or replace function public.get_ranked_leaderboard(p_limit integer default 20)
returns table (
  rank_position bigint,
  username text,
  elo_rating integer,
  wins bigint,
  losses bigint,
  matches_played bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with match_stats as (
    select
      claim.user_id,
      count(*) filter (where claim.is_winner) as wins,
      count(*) filter (where not claim.is_winner) as losses,
      count(*) as matches_played
    from public.ranked_elo_claims as claim
    group by claim.user_id
  ), ranked_profiles as (
    select
      profile.username,
      profile.elo_rating,
      coalesce(stat.wins, 0) as wins,
      coalesce(stat.losses, 0) as losses,
      coalesce(stat.matches_played, 0) as matches_played
    from public.profiles as profile
    left join match_stats as stat on stat.user_id = profile.id
  )
  select
    row_number() over (order by ranked.elo_rating desc, ranked.wins desc, lower(ranked.username)),
    ranked.username,
    ranked.elo_rating,
    ranked.wins,
    ranked.losses,
    ranked.matches_played
  from ranked_profiles as ranked
  order by ranked.elo_rating desc, ranked.wins desc, lower(ranked.username)
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

create or replace function public.get_my_ranked_stats()
returns table (wins bigint, losses bigint, matches_played bigint, win_rate numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*) filter (where claim.is_winner) as wins,
    count(*) filter (where not claim.is_winner) as losses,
    count(*) as matches_played,
    case
      when count(*) = 0 then 0
      else round(100.0 * count(*) filter (where claim.is_winner) / count(*), 1)
    end as win_rate
  from public.ranked_elo_claims as claim
  where claim.user_id = auth.uid();
$$;

create or replace function public.get_my_ranked_history(p_limit integer default 10)
returns table (
  match_id text,
  is_winner boolean,
  rating_delta integer,
  opponent_username text,
  played_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    own_claim.match_id,
    own_claim.is_winner,
    coalesce(own_claim.rating_delta, 0),
    opponent_profile.username,
    own_claim.created_at
  from public.ranked_elo_claims as own_claim
  join public.ranked_elo_claims as opponent_claim
    on opponent_claim.match_id = own_claim.match_id
   and opponent_claim.user_id <> own_claim.user_id
  join public.profiles as opponent_profile on opponent_profile.id = opponent_claim.user_id
  where own_claim.user_id = auth.uid()
  order by own_claim.created_at desc
  limit least(greatest(coalesce(p_limit, 10), 1), 50);
$$;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
revoke all on function public.is_username_available(text) from public;
revoke all on function public.resolve_login_email(text) from public;
revoke all on function public.delete_own_account() from public, anon;
revoke all on function public.apply_match_elo(text) from public, anon;
revoke all on function public.apply_pending_match_elos() from public, anon;
revoke all on function public.get_ranked_leaderboard(integer) from public;
revoke all on function public.get_my_ranked_stats() from public, anon;
revoke all on function public.get_my_ranked_history(integer) from public, anon;
grant execute on function public.is_username_available(text) to anon, authenticated;
grant execute on function public.resolve_login_email(text) to anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;
grant execute on function public.apply_match_elo(text) to authenticated;
grant execute on function public.apply_pending_match_elos() to authenticated;
grant execute on function public.get_ranked_leaderboard(integer) to anon, authenticated;
grant execute on function public.get_my_ranked_stats() to authenticated;
grant execute on function public.get_my_ranked_history(integer) to authenticated;

-- Ranked kanalları private Realtime Broadcast/Presence kullanır. Konu adları
-- tahmin edilemeyen maç UUID'siyle `room_<room_id>` biçimindedir. Misafir özel
-- odaları public kanal kullandığı için Dashboard > Realtime Settings altında
-- "Allow public access" açık kalmalıdır.
drop policy if exists hattriko_room_realtime_read on realtime.messages;
create policy hattriko_room_realtime_read
  on realtime.messages
  for select
  to authenticated
  using (
    left((select realtime.topic()), 5) = 'room_'
    and realtime.messages.extension in ('broadcast', 'presence')
  );

drop policy if exists hattriko_room_realtime_write on realtime.messages;
create policy hattriko_room_realtime_write
  on realtime.messages
  for insert
  to authenticated
  with check (
    left((select realtime.topic()), 5) = 'room_'
    and realtime.messages.extension in ('broadcast', 'presence')
  );

commit;
