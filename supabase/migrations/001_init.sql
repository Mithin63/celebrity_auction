-- Cine Auction - Supabase PostgreSQL Schema & Atomic Bidding RPCs
-- Run this migration in your Supabase SQL Editor to enable cloud Supabase mode.

create extension if not exists "pgcrypto";

-- 1. Celebrities Master Table
create table if not exists public.celebrities (
  id text primary key,
  name text not null,
  category text not null,
  industry text not null,
  highest_movie text not null,
  highest_collection_cr numeric not null,
  movie_year integer not null,
  base_price_cr numeric not null,
  photo_url text default '',
  box_office_source text not null,
  is_disputed_or_estimated boolean default false,
  box_office_note text,
  tagline text,
  popular_movies jsonb default '[]'::jsonb,
  career_info text,
  is_active boolean default true,
  production_budget_cr numeric,
  india_net_cr numeric,
  india_gross_cr numeric,
  overseas_gross_cr numeric,
  verdict text,
  last_updated text default '2026-12-15',
  created_at timestamptz default now()
);

-- 1b. Movies Financial Master Table (2026 Box Office & Budgets)
create table if not exists public.movies (
  id text primary key,
  movie_name text not null,
  release_year integer not null,
  industry text not null,
  production_budget_cr numeric,
  worldwide_gross_cr numeric not null,
  india_net_cr numeric,
  india_gross_cr numeric,
  overseas_gross_cr numeric,
  verdict text not null,
  source text not null,
  last_updated text not null default '2026-12-15',
  is_estimated_or_disputed boolean default false,
  is_provisional boolean default false,
  financial_note text,
  lead_cast jsonb default '[]'::jsonb,
  director text,
  created_at timestamptz default now()
);

-- 2. Auction Rooms Table
create table if not exists public.auction_rooms (
  code text primary key,
  name text not null,
  host_player_id text not null,
  status text not null default 'lobby',
  is_single_player_demo boolean default false,
  settings jsonb not null,
  lot_queue jsonb not null default '[]'::jsonb,
  unsold_queue jsonb not null default '[]'::jsonb,
  current_lot_index integer not null default 0,
  current_lot jsonb,
  version integer not null default 1,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Room Players Table
create table if not exists public.room_players (
  id text primary key,
  room_code text not null references public.auction_rooms(code) on delete cascade,
  name text not null,
  team_name text not null,
  team_logo text not null,
  movie_title text not null,
  is_host boolean default false,
  is_ready boolean default false,
  is_spectator boolean default false,
  is_ai boolean default false,
  starting_budget_cr numeric not null,
  spent_cr numeric not null default 0,
  remaining_budget_cr numeric not null,
  connected boolean default true,
  joined_at timestamptz default now()
);

-- 4. Room Celebrity Lots State Table
create table if not exists public.room_lots (
  room_code text not null references public.auction_rooms(code) on delete cascade,
  celebrity_id text not null,
  status text not null default 'Available',
  current_bid_cr numeric not null default 0,
  sold_to_player_id text,
  sold_price_cr numeric,
  round integer not null default 1,
  primary key (room_code, celebrity_id)
);

-- 5. Bid History Table
create table if not exists public.bid_history (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.auction_rooms(code) on delete cascade,
  celebrity_id text not null,
  celebrity_name text not null,
  player_id text not null,
  player_name text not null,
  team_name text not null,
  amount_cr numeric not null,
  round integer not null default 1,
  created_at timestamptz default now()
);

-- Enable Realtime
alter publication supabase_realtime add table public.auction_rooms;
alter publication supabase_realtime add table public.room_players;
alter publication supabase_realtime add table public.room_lots;
alter publication supabase_realtime add table public.bid_history;
alter publication supabase_realtime add table public.movies;

-- Atomic Bid Placement RPC with Row-Level Lock (prevents race conditions)
create or replace function public.place_bid_atomic(
  p_room_code text,
  p_player_id text,
  p_celebrity_id text,
  p_bid_amount_cr numeric,
  p_celebrity_name text
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_room record;
  v_player record;
  v_lot jsonb;
  v_countdown_sec integer;
  v_now_ms bigint;
  v_min_next numeric;
begin
  select * into v_room from public.auction_rooms where code = p_room_code for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Room not found');
  end if;

  if v_room.status not in ('live', 'unsold_round') then
    return jsonb_build_object('ok', false, 'error', 'Auction is not live');
  end if;

  v_lot := v_room.current_lot;
  if v_lot is null or (v_lot->>'celebrityId') <> p_celebrity_id then
    return jsonb_build_object('ok', false, 'error', 'This celebrity is not the active lot');
  end if;

  v_now_ms := (extract(epoch from now()) * 1000)::bigint;
  if (v_lot->>'timerEndsAt') is not null and v_now_ms > (v_lot->>'timerEndsAt')::bigint then
    return jsonb_build_object('ok', false, 'error', 'Auction countdown has ended. Lot is closing.');
  end if;

  select * into v_player from public.room_players where id = p_player_id and room_code = p_room_code for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Player not in room');
  end if;

  if v_player.is_spectator then
    return jsonb_build_object('ok', false, 'error', 'Spectators cannot bid');
  end if;

  if (v_lot->>'highestBidderId') = p_player_id then
    return jsonb_build_object('ok', false, 'error', 'You already hold the highest bid');
  end if;

  if (v_lot->>'highestBidderId') is null then
    v_min_next := (v_lot->>'startingPriceCr')::numeric;
  else
    v_min_next := (v_lot->>'currentBidCr')::numeric + 1;
  end if;

  if p_bid_amount_cr < v_min_next then
    return jsonb_build_object('ok', false, 'error', 'Bid must be at least ₹' || v_min_next || ' Cr');
  end if;

  if p_bid_amount_cr > v_player.remaining_budget_cr then
    return jsonb_build_object('ok', false, 'error', 'Insufficient remaining budget');
  end if;

  v_countdown_sec := coalesce((v_room.settings->>'countdownSeconds')::integer, 15);

  v_lot := jsonb_set(v_lot, '{currentBidCr}', to_jsonb(p_bid_amount_cr));
  v_lot := jsonb_set(v_lot, '{highestBidderId}', to_jsonb(p_player_id));
  v_lot := jsonb_set(v_lot, '{highestBidderName}', to_jsonb(v_player.name));
  v_lot := jsonb_set(v_lot, '{highestBidderTeam}', to_jsonb(v_player.team_name));
  v_lot := jsonb_set(v_lot, '{timerEndsAt}', to_jsonb(v_now_ms + v_countdown_sec * 1000));
  v_lot := jsonb_set(v_lot, '{bidCount}', to_jsonb(coalesce((v_lot->>'bidCount')::integer, 0) + 1));

  update public.auction_rooms
    set current_lot = v_lot,
        version = version + 1,
        updated_at = now()
    where code = p_room_code;

  update public.room_lots
    set current_bid_cr = p_bid_amount_cr
    where room_code = p_room_code and celebrity_id = p_celebrity_id;

  insert into public.bid_history(room_code, celebrity_id, celebrity_name, player_id, player_name, team_name, amount_cr, round)
  values (p_room_code, p_celebrity_id, p_celebrity_name, p_player_id, v_player.name, v_player.team_name, p_bid_amount_cr, coalesce((v_lot->>'round')::integer, 1));

  return jsonb_build_object('ok', true, 'currentLot', v_lot);
end;
$$;
