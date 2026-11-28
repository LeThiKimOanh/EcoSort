ALTER TABLE public.collection_posts
  ADD COLUMN IF NOT EXISTS collector_latitude NUMERIC(10, 7),
  ADD COLUMN IF NOT EXISTS collector_longitude NUMERIC(10, 7),
  ADD COLUMN IF NOT EXISTS collector_location_at TIMESTAMPTZ;
