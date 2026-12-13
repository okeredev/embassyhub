-- Add image_url support for categories and services
ALTER TABLE public.service_categories
  ADD COLUMN IF NOT EXISTS image_url TEXT;

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS image_url TEXT;

UPDATE public.service_categories
SET image_url = CASE slug
  WHEN 'exam-pins' THEN '/images/svc-exam-pins.jpg'
  WHEN 'jamb-services' THEN '/images/svc-jamb.jpg'
  WHEN 'cac-services' THEN '/images/svc-cac.jpg'
  WHEN 'nimc-identity' THEN '/images/svc-nimc.jpg'
  WHEN 'government-services' THEN '/images/svc-government.jpg'
  WHEN 'admissions' THEN '/images/svc-admissions.jpg'
  WHEN 'telecom-bills' THEN '/images/svc-telecom.jpg'
  WHEN 'office-services' THEN '/images/svc-office.svg'
  ELSE '/images/hero-banner.jpg'
END;

UPDATE public.services s
SET image_url = CASE
  WHEN s.slug LIKE 'jamb-epin-%' THEN '/images/svc-jamb-pin.jpg'
  WHEN s.slug IN ('electricity-bill-payment', 'cable-tv-subscription') THEN '/images/svc-bills.jpg'
  WHEN s.slug IN ('airtime-topup', 'data-bundles') THEN '/images/svc-telecom.jpg'
  ELSE c.image_url
END
FROM public.service_categories c
WHERE s.category_id = c.id;
