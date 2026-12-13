-- Add image_url support for categories and services
ALTER TABLE public.service_categories
  ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS image_url TEXT;

UPDATE public.service_categories
SET image_url = '/images/cards/cat-' || slug || '.svg';

UPDATE public.services
SET image_url = '/images/cards/' || slug || '.svg';
