-- Separate BVN from NIMC/NIN & split WAEC/NECO/NABTEB Digital Certificates cleanly

UPDATE public.service_categories
SET
  name = 'NIMC / NIN Identity Services',
  description = 'NIN enrolment assistance, NIN modifications (name, DOB, phone, address), premium slip printing, validation & lost NIN recovery.',
  image_url = '/images/cards/cat-nimc-identity.svg'
WHERE slug = 'nimc-identity';

INSERT INTO public.service_categories (name, slug, description, icon, image_url, sort_order, is_active)
VALUES (
  'BVN & Banking Identity',
  'bvn-services',
  'Dedicated BVN retrieval & verification slip, BVN modification guidance, and BVN-NIN linkage validation.',
  'ShieldCheck',
  '/images/cards/cat-bvn-services.svg',
  5,
  true
)
ON CONFLICT (slug) DO NOTHING;

-- Re-point BVN services cleanly to the dedicated bvn-services category
UPDATE public.services
SET
  category_id = (SELECT id FROM public.service_categories WHERE slug = 'bvn-services'),
  vtu_service_type = COALESCE(vtu_service_type, 'bvn_service')
WHERE slug IN ('bvn-retrieval', 'bvn-modification');

INSERT INTO public.services (
  category_id, name, slug, short_description, description,
  customer_price_kobo, agent_price_kobo, cost_price_kobo,
  is_available, is_featured, fulfilment_type, allow_manual_fallback,
  vtu_provider_code, vtu_service_type, image_url, form_schema, required_documents, estimated_time, sort_order
)
VALUES
  (
    (SELECT id FROM public.service_categories WHERE slug = 'bvn-services'),
    'BVN-NIN Linkage & Compliance Check',
    'bvn-nin-validation',
    'Verify BVN-NIN alignment to resolve CBN bank account restrictions.',
    'Cross-check name, date of birth, and phone matching between your BVN and NIN records for smooth bank compliance.',
    150000, 120000, 70000, true, false, 'manual', false,
    'bvn-nin-check', 'bvn_service', '/images/cards/bvn-nin-validation.svg',
    '[{"name":"bvn","label":"11-Digit BVN","type":"text","required":true,"pattern":"^[0-9]{11}$"},{"name":"nin","label":"11-Digit NIN","type":"text","required":true,"pattern":"^[0-9]{11}$"}]'::jsonb,
    '[]'::jsonb, '30 - 90 mins', 3
  ),
  (
    (SELECT id FROM public.service_categories WHERE slug = 'admissions'),
    'WAEC Digital Certificate',
    'waec-digital-certificate',
    'Access, verify and download your official WAEC Digital Certificate PDF.',
    'Retrieve your authentic WAEC Digital Certificate directly from the WAEC Digital Certificate platform.',
    850000, 780000, 650000, true, false, 'manual', false,
    'waec-digicert', 'admission_service', '/images/cards/waec-digital-certificate.svg',
    '[{"name":"exam_number","label":"WAEC Examination Number","type":"text","required":true},{"name":"exam_year","label":"Exam Year","type":"number","required":true},{"name":"exam_type","label":"Exam Diet","type":"select","required":true,"options":["May/June (School)","Nov/Dec (Private/GCE)"]}]'::jsonb,
    '[]'::jsonb, '1 - 6 hours', 5
  ),
  (
    (SELECT id FROM public.service_categories WHERE slug = 'admissions'),
    'NECO Digital Certificate',
    'neco-digital-certificate',
    'Retrieve and download your official NECO Digital Certificate PDF.',
    'Official retrieval and verification of your NECO SSCE or BECE digital certificate.',
    850000, 780000, 650000, true, false, 'manual', false,
    'neco-digicert', 'admission_service', '/images/cards/neco-digital-certificate.svg',
    '[{"name":"exam_number","label":"NECO Examination Number","type":"text","required":true},{"name":"exam_year","label":"Exam Year","type":"number","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 6 hours', 6
  ),
  (
    (SELECT id FROM public.service_categories WHERE slug = 'admissions'),
    'NABTEB Digital Certificate',
    'nabteb-digital-certificate',
    'Retrieve and download your official NABTEB Digital Certificate.',
    'Official assistance accessing and downloading your verified NABTEB digital certificate.',
    850000, 780000, 650000, true, false, 'manual', false,
    'nabteb-digicert', 'admission_service', '/images/cards/nabteb-digital-certificate.svg',
    '[{"name":"exam_number","label":"NABTEB Examination Number","type":"text","required":true},{"name":"exam_year","label":"Exam Year","type":"number","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 6 hours', 7
  )
ON CONFLICT (slug) DO NOTHING;

-- Feature JAMB e-PIN (UTME With Mock) cleanly on homepage
UPDATE public.services
SET is_featured = true
WHERE slug = 'jamb-epin-utme-with-mock';
