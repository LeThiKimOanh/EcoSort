-- Migration: Offer-based collection transaction flow
-- Adds post lifecycle statuses and collector offers table

BEGIN;

ALTER TABLE public.collection_posts
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(32) NOT NULL DEFAULT 'cash';

ALTER TABLE public.collection_posts
  ADD COLUMN IF NOT EXISTS cancel_reason TEXT;

ALTER TABLE public.collection_posts
  ALTER COLUMN status SET DEFAULT 'WAITING_COLLECTOR';

ALTER TABLE public.collection_posts
  DROP CONSTRAINT IF EXISTS collection_posts_status_check;

ALTER TABLE public.collection_posts
  ADD CONSTRAINT collection_posts_status_check
  CHECK (
    status IN (
      'WAITING_COLLECTOR',
      'COLLECTING',
      'COMPLETED',
      'CANCELLED'
    )
  );

CREATE TABLE IF NOT EXISTS public.collection_post_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.collection_posts(id) ON DELETE CASCADE,
  collector_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collection_post_offers_post
  ON public.collection_post_offers(post_id);

CREATE INDEX IF NOT EXISTS idx_collection_post_offers_collector
  ON public.collection_post_offers(collector_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS uq_collection_post_offer_post_collector
  ON public.collection_post_offers(post_id, collector_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_collection_post_offer_single_pending
  ON public.collection_post_offers(post_id)
  WHERE status = 'pending';

COMMIT;
