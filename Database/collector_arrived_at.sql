ALTER TABLE public.collection_posts
  ADD COLUMN IF NOT EXISTS collector_arrived_at TIMESTAMPTZ;
