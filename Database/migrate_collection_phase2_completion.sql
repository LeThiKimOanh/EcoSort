-- Phase 2: collector complete + resident confirm completion
BEGIN;

ALTER TABLE public.collection_posts
  ADD COLUMN IF NOT EXISTS collector_completed_at TIMESTAMPTZ;

ALTER TABLE public.collection_posts
  ADD COLUMN IF NOT EXISTS resident_confirmed_at TIMESTAMPTZ;

COMMIT;
