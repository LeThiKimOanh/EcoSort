-- Normalize collection_posts.status (and collection_status when present) to four workflow values:
-- WAITING_COLLECTOR | COLLECTING | COMPLETED | CANCELLED
BEGIN;

ALTER TABLE public.collection_posts
  DROP CONSTRAINT IF EXISTS collection_posts_status_check;

UPDATE public.collection_posts
SET status = 'WAITING_COLLECTOR'
WHERE status IN ('OPEN', 'PENDING_USER_CONFIRM')
   OR status IS NULL;

UPDATE public.collection_posts
SET status = 'COLLECTING'
WHERE status IN ('ASSIGNED', 'COLLECTED');

UPDATE public.collection_posts
SET status = 'CANCELLED'
WHERE status IN ('REJECTED');

UPDATE public.collection_posts
SET status = 'WAITING_COLLECTOR'
WHERE status NOT IN (
  'WAITING_COLLECTOR',
  'COLLECTING',
  'COMPLETED',
  'CANCELLED'
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'collection_posts'
      AND column_name = 'collection_status'
  ) THEN
    UPDATE public.collection_posts
    SET collection_status = 'WAITING_COLLECTOR'
    WHERE collection_status IN ('OPEN', 'PENDING_USER_CONFIRM');

    UPDATE public.collection_posts
    SET collection_status = 'COLLECTING'
    WHERE collection_status IN ('ASSIGNED', 'COLLECTED');

    UPDATE public.collection_posts
    SET collection_status = status
    WHERE collection_status IS NULL AND status IS NOT NULL;

    UPDATE public.collection_posts
    SET collection_status = 'WAITING_COLLECTOR'
    WHERE collection_status IS NULL;

    UPDATE public.collection_posts
    SET collection_status = 'CANCELLED'
    WHERE collection_status IN ('REJECTED');

    UPDATE public.collection_posts
    SET collection_status = 'WAITING_COLLECTOR'
    WHERE collection_status NOT IN (
      'WAITING_COLLECTOR',
      'COLLECTING',
      'COMPLETED',
      'CANCELLED'
    );
  END IF;
END $$;

ALTER TABLE public.collection_posts
  ALTER COLUMN status SET DEFAULT 'WAITING_COLLECTOR';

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

COMMIT;
