-- THE TIDE — Supabase PostgreSQL Schema & Atomic Market Purchase Function
-- Run this script in your Supabase project's SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Players Table
CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  coins INTEGER NOT NULL DEFAULT 1200 CHECK (coins >= 0),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_players_telegram_id ON public.players (telegram_id);

-- 2. Cards Table
CREATE TABLE IF NOT EXISTS public.cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('attack', 'guard', 'utility')),
  stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_in_deck BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cards_owner_id ON public.cards (owner_id);

-- 3. Market Listings Table
CREATE TABLE IF NOT EXISTS public.market_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES public.cards (id) ON DELETE CASCADE,
  price INTEGER NOT NULL CHECK (price > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_market_listings_status ON public.market_listings (status);
CREATE INDEX IF NOT EXISTS idx_market_listings_card_id ON public.market_listings (card_id);

-- Row-Level Security (RLS)
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_listings ENABLE ROW LEVEL SECURITY;

-- Public read policy for active market listings (backend Express uses Service Role key)
DROP POLICY IF EXISTS "Active market listings are viewable" ON public.market_listings;
CREATE POLICY "Active market listings are viewable"
  ON public.market_listings
  FOR SELECT
  USING (status = 'active');

-- Atomic Marketplace Purchase RPC (handles coin transfer, 5% Dokkaebi Tax, and card ownership)
CREATE OR REPLACE FUNCTION public.execute_market_purchase(
  p_listing_id UUID,
  p_buyer_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_listing RECORD;
  v_buyer_coins INTEGER;
  v_tax INTEGER;
  v_seller_payout INTEGER;
BEGIN
  SELECT id, seller_id, card_id, price, status
    INTO v_listing
    FROM public.market_listings
   WHERE id = p_listing_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Listing not found';
  END IF;

  IF v_listing.status <> 'active' THEN
    RAISE EXCEPTION 'Listing is no longer active';
  END IF;

  IF v_listing.seller_id = p_buyer_id THEN
    RAISE EXCEPTION 'Cannot purchase your own listing';
  END IF;

  SELECT coins
    INTO v_buyer_coins
    FROM public.players
   WHERE id = p_buyer_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Buyer profile not found';
  END IF;

  IF v_buyer_coins < v_listing.price THEN
    RAISE EXCEPTION 'Insufficient coins';
  END IF;

  v_tax := FLOOR(v_listing.price * 0.05);
  v_seller_payout := v_listing.price - v_tax;

  UPDATE public.players
     SET coins = coins - v_listing.price,
         updated_at = now()
   WHERE id = p_buyer_id;

  UPDATE public.players
     SET coins = coins + v_seller_payout,
         updated_at = now()
   WHERE id = v_listing.seller_id;

  UPDATE public.cards
     SET owner_id = p_buyer_id,
         is_in_deck = false
   WHERE id = v_listing.card_id;

  UPDATE public.market_listings
     SET status = 'sold'
   WHERE id = v_listing.id;

  RETURN jsonb_build_object(
    'listingId', v_listing.id,
    'cardId', v_listing.card_id,
    'price', v_listing.price,
    'taxDeducted', v_tax,
    'sellerPayout', v_seller_payout,
    'buyerCoinsRemaining', v_buyer_coins - v_listing.price
  );
END;
$$;
