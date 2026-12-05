BEGIN;

ALTER TABLE public.collection_posts
  ALTER COLUMN waste_type TYPE text;

COMMIT;
