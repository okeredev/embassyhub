-- Phase 1: Seed Data for EmbassyHub (Categories, All 50+ Services, Agent Tiers, Settings)

-- 1. Agent Tiers
INSERT INTO public.agent_tiers (name, slug, discount_type, discount_value, description, is_default)
VALUES
  ('Standard Agent', 'standard-agent', 'tier_price', 0, 'Standard reseller pricing across all products and services', true),
  ('Gold Reseller', 'gold-reseller', 'percentage_off_agent', 3.00, '3% extra discount below standard agent prices for high-volume resellers', false),
  ('Platinum Partner', 'platinum-partner', 'percentage_off_agent', 5.00, '5% extra discount below standard agent prices for enterprise partners', false)
ON CONFLICT (slug) DO NOTHING;

-- 2. Default System Settings
INSERT INTO public.settings (key, value, description, is_public)
VALUES
  (
    'brand',
    '{"name": "EmbassyHub", "tagline": "Your Trusted Nigerian Digital Services & Cyber Cafe Platform", "support_email": "support@embassyhub.ng", "support_phone": "+234 800 000 0000", "whatsapp_number": "2348000000000", "address": "Alakahia, Port Harcourt, Rivers State, Nigeria"}'::jsonb,
    'Public brand and contact details',
    true
  ),
  (
    'announcement_banner',
    '{"enabled": true, "text": "2026 JAMB & WAEC e-PINs are available for instant delivery! Agents enjoy up to 10% wholesale discounts.", "variant": "info", "link_text": "Explore Services", "link_href": "/services"}'::jsonb,
    'Top sitewide announcement banner',
    true
  ),
  (
    'bank_accounts',
    '[
      {"id": "bank-1", "bank_name": "Moniepoint MFB", "account_name": "EmbassyHub Digital Services", "account_number": "8012345678", "is_active": true},
      {"id": "bank-2", "bank_name": "GTBank (Guaranty Trust Bank)", "account_name": "EmbassyHub Digital Services", "account_number": "0123456789", "is_active": true}
    ]'::jsonb,
    'Business bank accounts shown for manual transfer wallet funding',
    true
  ),
  (
    'paystack_config',
    '{"fee_pass_through": true, "fee_percent": 1.5, "flat_fee_kobo": 10000, "flat_threshold_kobo": 250000, "fee_cap_kobo": 200000, "min_funding_kobo": 50000, "max_funding_kobo": 50000000}'::jsonb,
    'Paystack funding fee pass-through and limits',
    true
  ),
  (
    'vtu_policy',
    '{"active_provider": "sandbox", "on_failure": "refund", "sandbox_mode": true}'::jsonb,
    'VTU automatic fulfilment provider and failure policy (refund | route_to_manual)',
    false
  ),
  (
    'notification_templates',
    '{
      "order_submitted": "Your order {{order_number}} ({{service_name}}) has been received and queued.",
      "order_processing": "Good news! Your order {{order_number}} ({{service_name}}) is now being processed.",
      "order_completed": "Your order {{order_number}} ({{service_name}}) is completed! Check your dashboard for your pin/result.",
      "order_failed": "Your order {{order_number}} ({{service_name}}) could not be completed: {{reason}}.",
      "order_refunded": "Order {{order_number}} has been refunded ({{amount}}) back to your wallet."
    }'::jsonb,
    'Email and WhatsApp notification templates',
    false
  )
ON CONFLICT (key) DO NOTHING;

-- 3. Service Categories (8 Core Categories)
INSERT INTO public.service_categories (name, slug, description, icon, sort_order, is_active)
VALUES
  ('Exam Scratch Cards & PINs', 'exam-pins', 'Instant WAEC, NECO, NABTEB, NBAIS result checker PINs and WAEC GCE cards.', 'GraduationCap', 1, true),
  ('JAMB Services', 'jamb-services', 'JAMB e-PINs, O-Level upload, change of course/institution, printing, and regularisation.', 'BookOpenCheck', 2, true),
  ('CAC Business Registration', 'cac-services', 'Corporate Affairs Commission business name, Ltd company, NGO registration and annual returns.', 'Building2', 3, true),
  ('NIMC & Identity (NIN / BVN)', 'nimc-identity', 'NIN registration, modifications, premium slip printing, validation and BVN retrieval.', 'IdCard', 4, true),
  ('Government & Travel', 'government-services', 'TIN registration, international passport assistance, NYSC registration and call-up letter.', 'Landmark', 5, true),
  ('School Admissions', 'admissions', 'Post-UTME forms, university/polytechnic applications, school fee payments and digital certificates.', 'School', 6, true),
  ('Telecom & Utility Bills', 'telecom-bills', 'Instant airtime, data bundles, electricity prepaid/postpaid tokens and Cable TV subscriptions.', 'Smartphone', 7, true),
  ('Office & Cyber Cafe Services', 'office-services', 'Professional document typing, high-quality printing and ATS-ready CV writing.', 'FileText', 8, true)
ON CONFLICT (slug) DO NOTHING;

-- 4. Seed All Services (Amounts in Kobo: 1 NGN = 100 kobo)
WITH cats AS (
  SELECT id, slug FROM public.service_categories
)
INSERT INTO public.services (
  category_id, name, slug, short_description, description,
  customer_price_kobo, agent_price_kobo, cost_price_kobo,
  is_available, is_featured, fulfilment_type, allow_manual_fallback,
  vtu_provider_code, vtu_service_type, form_schema, required_documents, estimated_time, sort_order
)
VALUES
  -- ========================
  -- 1. EXAM SCRATCH CARDS & PINS (Automatic + Manual Fallback)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'exam-pins'),
    'WAEC Result Checker PIN',
    'waec-result-checker-pin',
    'Instant WAEC scratch card PIN and serial number to check WASSCE results.',
    'Purchase an authentic WAEC Result Checker PIN & Serial Number delivered immediately to your screen, email, WhatsApp, and order history.',
    380000, 360000, 345000, true, true, 'automatic', true, 'waec', 'exam_pin',
    '[{"name":"candidate_name","label":"Candidate Full Name (Optional)","type":"text","required":false,"placeholder":"For your receipt record"}]'::jsonb,
    '[]'::jsonb, 'Instant', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'exam-pins'),
    'NECO Result Checker Token',
    'neco-result-checker-pin',
    'Instant NECO SSCE result checker token delivered immediately.',
    'Get an official NECO Result Checker Token valid for checking NECO SSCE internal and external results online.',
    140000, 125000, 115000, true, true, 'automatic', true, 'neco', 'exam_pin',
    '[{"name":"candidate_name","label":"Candidate Full Name (Optional)","type":"text","required":false,"placeholder":"For your receipt record"}]'::jsonb,
    '[]'::jsonb, 'Instant', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'exam-pins'),
    'NABTEB Result Checker PIN',
    'nabteb-result-checker-pin',
    'Instant NABTEB scratch card PIN and serial for checking exam results.',
    'Authentic NABTEB Result Checker e-PIN with serial number delivered instantaneously after wallet checkout.',
    130000, 115000, 100000, true, false, 'automatic', true, 'nabteb', 'exam_pin',
    '[{"name":"candidate_name","label":"Candidate Full Name (Optional)","type":"text","required":false}]'::jsonb,
    '[]'::jsonb, 'Instant', 3
  ),
  (
    (SELECT id FROM cats WHERE slug = 'exam-pins'),
    'NBAIS Result Checker PIN',
    'nbais-result-checker-pin',
    'Instant NBAIS result checker PIN for National Board for Arabic & Islamic Studies.',
    'Verified NBAIS result checker card PIN & serial delivered directly to your dashboard and email.',
    150000, 135000, 120000, true, false, 'automatic', true, 'nbais', 'exam_pin',
    '[{"name":"candidate_name","label":"Candidate Full Name (Optional)","type":"text","required":false}]'::jsonb,
    '[]'::jsonb, 'Instant', 4
  ),
  (
    (SELECT id FROM cats WHERE slug = 'exam-pins'),
    'WAEC GCE Registration PIN',
    'waec-gce-pin',
    'Official WAEC GCE private candidate registration PIN.',
    'WAEC GCE (First/Second Series) registration PIN for private candidates registering on the WAEC portal.',
    2850000, 2780000, 2720000, true, false, 'automatic', true, 'waec-registration', 'exam_pin',
    '[{"name":"candidate_name","label":"Candidate Full Name","type":"text","required":true},{"name":"phone","label":"Candidate Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, 'Instant', 5
  ),

  -- ========================
  -- 2. JAMB SERVICES (Automatic e-PINs + Manual Services)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB e-PIN (UTME without Mock)',
    'jamb-epin-utme-no-mock',
    'Official JAMB UTME e-PIN without Mock exam.',
    'Instant JAMB UTME e-PIN vend linked directly to your 10-digit JAMB Profile Code (without Mock examination).',
    620000, 600000, 585000, true, true, 'automatic', true, 'jamb-utme-no-mock', 'jamb_pin',
    '[{"name":"profile_code","label":"JAMB Profile Code (10 digits)","type":"text","required":true,"placeholder":"5501234567","pattern":"^[0-9]{10}$","helpText":"Send NIN to 55019 or 66019 to get your Profile Code"},{"name":"phone","label":"Registered Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, 'Instant', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB e-PIN (UTME with Mock)',
    'jamb-epin-utme-with-mock',
    'Official JAMB UTME e-PIN including Mock examination.',
    'Instant JAMB UTME e-PIN vend including optional JAMB Mock Exam fee, linked to your Profile Code.',
    770000, 750000, 735000, true, false, 'automatic', true, 'jamb-utme-with-mock', 'jamb_pin',
    '[{"name":"profile_code","label":"JAMB Profile Code (10 digits)","type":"text","required":true,"pattern":"^[0-9]{10}$"},{"name":"phone","label":"Registered Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, 'Instant', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB e-PIN (Direct Entry)',
    'jamb-epin-direct-entry',
    'Official JAMB Direct Entry (DE) registration e-PIN.',
    'Instant JAMB Direct Entry e-PIN for OND, HND, NCE, JUPEB and IJMB candidates.',
    570000, 550000, 535000, true, false, 'automatic', true, 'jamb-de', 'jamb_pin',
    '[{"name":"profile_code","label":"JAMB Profile Code (10 digits)","type":"text","required":true,"pattern":"^[0-9]{10}$"},{"name":"phone","label":"Registered Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, 'Instant', 3
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB e-PIN (Trial-Testing Mock)',
    'jamb-epin-trial-mock',
    'JAMB Trial-Testing Mock exam e-PIN for SS1/SS2 & prospective candidates.',
    'Instant JAMB Trial-Testing Mock e-PIN bound to your JAMB Profile Code.',
    350000, 330000, 315000, true, false, 'automatic', true, 'jamb-trial-mock', 'jamb_pin',
    '[{"name":"profile_code","label":"JAMB Profile Code (10 digits)","type":"text","required":true,"pattern":"^[0-9]{10}$"}]'::jsonb,
    '[]'::jsonb, 'Instant', 4
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB Original Result Printing',
    'jamb-original-result-printing',
    'Official colored JAMB Original Result slip with passport photo.',
    'Our staff prints and delivers your official JAMB Original Result PDF directly to your dashboard and email.',
    250000, 200000, 150000, true, true, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"exam_year","label":"Exam Year","type":"number","required":true,"placeholder":"2026"},{"name":"full_name","label":"Candidate Full Name","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '30 - 60 mins', 5
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB Admission Letter Printing',
    'jamb-admission-letter-printing',
    'Official JAMB Admission Letter (Institution & Candidate copies) in PDF.',
    'Fast processing of your official JAMB Admission Letter for university, polytechnic, or college clearance.',
    250000, 200000, 150000, true, true, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"exam_year","label":"Exam Year","type":"number","required":true},{"name":"institution","label":"Admitted Institution","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '30 - 60 mins', 6
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'O''Level Upload (WAEC/NECO to JAMB)',
    'jamb-olevel-upload',
    'Upload your WAEC, NECO or NABTEB O''Level results to JAMB CAPS.',
    'Essential for admission! Our accredited operators upload your 1 or 2 sittings O''Level grades to the JAMB CAPS portal and provide upload confirmation.',
    150000, 110000, 70000, true, true, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"profile_code","label":"JAMB Profile Code","type":"text","required":true},{"name":"jamb_email","label":"JAMB Portal Email","type":"email","required":true},{"name":"sittings","label":"Number of Sittings","type":"select","required":true,"options":["One Sitting","Two Sittings"]}]'::jsonb,
    '[{"key":"olevel_result","label":"WAEC/NECO Result Slip (1st Sitting)","required":true},{"key":"olevel_result_2","label":"WAEC/NECO Result Slip (2nd Sitting, if applicable)","required":false}]'::jsonb,
    '15 - 45 mins', 7
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB Change of Course / Institution',
    'jamb-change-of-course-institution',
    'Modify your 1st/2nd choice institution or programme on JAMB portal.',
    'Accredited processing of JAMB Change of Course or Institution (Data Correction) with official confirmation slip.',
    400000, 360000, 300000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"jamb_email","label":"JAMB Portal Email","type":"email","required":true},{"name":"new_institution","label":"New Choice Institution","type":"text","required":true},{"name":"new_course","label":"New Choice Course","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 3 hours', 8
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'Check JAMB Admission Status',
    'jamb-check-admission-status',
    'Check your admission status on JAMB CAPS and retrieve screenshot proof.',
    'We check your current CAPS admission status (Admitted, Admission in Progress, or Not Admitted) and send a clear screenshot.',
    50000, 35000, 10000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"jamb_email","label":"JAMB Portal Email","type":"email","required":true},{"name":"jamb_password","label":"JAMB Portal Password (or request OTP)","type":"text","required":false}]'::jsonb,
    '[]'::jsonb, '15 - 30 mins', 9
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'O''Level Result Screenshot (JAMB CAPS)',
    'jamb-olevel-result-screenshot',
    'Verify and capture screenshot of uploaded O''Level grades on JAMB CAPS.',
    'Proof that your O''Level results are properly reflecting on JAMB CAPS prior to Post-UTME screening.',
    70000, 50000, 20000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"jamb_email","label":"JAMB Portal Email","type":"email","required":true}]'::jsonb,
    '[]'::jsonb, '15 - 30 mins', 10
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'Retrieve JAMB Registration Number',
    'jamb-retrieve-reg-number',
    'Recover a lost or forgotten JAMB Registration Number from any year.',
    'Lost your old JAMB slip? Provide your full name, exam year, and phone/email so our team retrieves your exact registration number.',
    200000, 160000, 100000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"full_name","label":"Candidate Full Name","type":"text","required":true},{"name":"exam_year","label":"Exam Year","type":"number","required":true},{"name":"date_of_birth","label":"Date of Birth","type":"date","required":true},{"name":"state_of_origin","label":"State of Origin","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 4 hours', 11
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'Retrieve JAMB Profile Code',
    'jamb-retrieve-profile-code',
    'Recover your 10-digit JAMB Profile Code.',
    'Assistance retrieving your existing JAMB Profile Code linked to your NIN and phone number.',
    100000, 75000, 30000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"nin","label":"National Identification Number (NIN)","type":"text","required":true,"pattern":"^[0-9]{11}$"},{"name":"phone","label":"Registered Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, '30 - 60 mins', 12
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'Retrieve JAMB Phone No. / Email',
    'jamb-retrieve-phone-email',
    'Recover the phone number or email address linked to your JAMB profile.',
    'Find out which email address or phone number is attached to your JAMB e-Facility account.',
    150000, 120000, 70000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number or Profile Code","type":"text","required":true},{"name":"full_name","label":"Candidate Full Name","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 3 hours', 13
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB Password Reset',
    'jamb-password-reset',
    'Reset your JAMB e-Facility portal login password.',
    'Get help resetting your JAMB e-Facility password when you are locked out or not receiving reset links.',
    150000, 120000, 60000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"jamb_email","label":"JAMB Portal Email","type":"email","required":true},{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '30 - 60 mins', 14
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB OTP by Email',
    'jamb-otp-by-email',
    'Obtain your JAMB CAPS OTP / authentication code via email.',
    'Retrieval of JAMB CAPS OTP code when SIM access is unavailable or delayed.',
    150000, 120000, 70000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"jamb_email","label":"JAMB Email Address","type":"email","required":true}]'::jsonb,
    '[]'::jsonb, '30 - 60 mins', 15
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB Transfer Approval / Accept Admission',
    'jamb-transfer-approval-accept-admission',
    'Approve programme transfer or accept offered admission on JAMB CAPS.',
    'Prompt acceptance of JAMB CAPS admission or programme transfer approval so your admission letter can be generated.',
    100000, 80000, 40000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"jamb_email","label":"JAMB Portal Email","type":"email","required":true},{"name":"action_type","label":"Action Required","type":"select","required":true,"options":["Accept Admission","Approve Transfer","Both"]}]'::jsonb,
    '[]'::jsonb, '15 - 45 mins', 16
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'Print JAMB Indemnity Form',
    'jamb-print-indemnity-form',
    'Generate and print JAMB Indemnity Form for regularisation/correction.',
    'Preparation and printing of the official JAMB Indemnity Form ready for signing and submission.',
    200000, 160000, 100000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_number","label":"JAMB Registration Number","type":"text","required":true},{"name":"full_name","label":"Full Name","type":"text","required":true},{"name":"institution","label":"Institution","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 2 hours', 17
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB Slip Reprinting',
    'jamb-reprinting',
    'Reprint JAMB UTME exam slip showing date, venue and time.',
    'We reprint your JAMB exam notification slip or registration slip cleanly as a downloadable PDF.',
    100000, 75000, 30000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"reg_or_phone","label":"JAMB Reg Number, Profile Code, or Phone","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '15 - 30 mins', 18
  ),
  (
    (SELECT id FROM cats WHERE slug = 'jamb-services'),
    'JAMB Regularisation (Late Entry)',
    'jamb-regularisation',
    'Complete JAMB regularisation for candidates admitted without UTME/DE.',
    'Full JAMB Regularisation filing and tracking for students seeking NYSC mobilization or official JAMB admission records.',
    1500000, 1350000, 1100000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"full_name","label":"Full Name","type":"text","required":true},{"name":"institution","label":"Institution Attended","type":"text","required":true},{"name":"matric_number","label":"Matriculation Number","type":"text","required":true},{"name":"admission_year","label":"Year of Admission","type":"number","required":true},{"name":"course","label":"Course of Study","type":"text","required":true}]'::jsonb,
    '[{"key":"school_admission_letter","label":"School Admission Letter","required":true},{"key":"passport_photo","label":"Passport Photograph","required":true}]'::jsonb,
    '24 - 72 hours', 19
  ),

  -- ========================
  -- 3. CAC SERVICES (Manual, with document upload)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'cac-services'),
    'CAC Business Name Registration',
    'cac-business-name-registration',
    'Register your sole proprietorship or partnership enterprise with CAC.',
    'Complete CAC Business Name registration including name reservation, filing, Certificate of Registration, and Status Report.',
    2800000, 2500000, 2100000, true, true, 'manual', false, NULL, NULL,
    '[{"name":"proposed_name_1","label":"Proposed Business Name (Option 1)","type":"text","required":true},{"name":"proposed_name_2","label":"Proposed Business Name (Option 2)","type":"text","required":true},{"name":"nature_of_business","label":"Nature of Business","type":"textarea","required":true},{"name":"business_address","label":"Full Business Address","type":"textarea","required":true},{"name":"proprietor_nin","label":"Proprietor NIN","type":"text","required":true,"pattern":"^[0-9]{11}$"}]'::jsonb,
    '[{"key":"valid_id","label":"Proprietor Valid ID (NIN Slip / Passport / Voter Card)","required":true},{"key":"passport_photo","label":"Passport Photograph","required":true},{"key":"signature","label":"Clear Signature on White Paper","required":true}]'::jsonb,
    '3 - 7 business days', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'cac-services'),
    'CAC Company (Ltd) Registration',
    'cac-company-ltd-registration',
    'Incorporate a Private Company Limited by Shares (1M Share Capital).',
    'End-to-end CAC Private Limited Company incorporation including Name Reservation, MEMART, Status Report, and Certificate of Incorporation.',
    6500000, 6000000, 5200000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"proposed_name_1","label":"Proposed Company Name 1","type":"text","required":true},{"name":"proposed_name_2","label":"Proposed Company Name 2","type":"text","required":true},{"name":"share_capital","label":"Share Capital (NGN)","type":"number","required":true,"placeholder":"1000000"},{"name":"directors_details","label":"Directors & Shareholders Details (Names, Emails, Phones, Shares %)","type":"textarea","required":true},{"name":"registered_address","label":"Registered Office Address","type":"textarea","required":true}]'::jsonb,
    '[{"key":"director_ids","label":"Valid IDs of All Directors & Shareholders (Combined PDF or Image)","required":true},{"key":"director_signatures","label":"Signatures of Directors/Shareholders","required":true}]'::jsonb,
    '5 - 10 business days', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'cac-services'),
    'CAC NGO / Incorporated Trustees Registration',
    'cac-ngo-trustees-registration',
    'Register NGOs, Foundations, Churches, Clubs & Associations with CAC.',
    'Full CAC Incorporated Trustees registration including name availability, newspaper publication guidance, constitution, and certificate.',
    14500000, 13500000, 11500000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"proposed_name_1","label":"Proposed Organization Name 1","type":"text","required":true},{"name":"proposed_name_2","label":"Proposed Organization Name 2","type":"text","required":true},{"name":"aims_objectives","label":"Aims and Objectives","type":"textarea","required":true},{"name":"trustees_info","label":"Trustees Names, Chairman & Secretary Details","type":"textarea","required":true}]'::jsonb,
    '[{"key":"trustee_ids","label":"IDs & Passports of Trustees (Combined PDF)","required":true},{"key":"minutes_of_meeting","label":"Signed Minutes of Meeting Appointing Trustees","required":false}]'::jsonb,
    '3 - 6 weeks', 3
  ),
  (
    (SELECT id FROM cats WHERE slug = 'cac-services'),
    'CAC Annual Returns Filing',
    'cac-annual-returns-filing',
    'File overdue or current CAC Annual Returns to keep your status Active.',
    'Keep your business or company compliant and active on the CAC public portal by filing annual returns accurately.',
    1800000, 1600000, 1250000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"rc_or_bn_number","label":"RC / BN / IT Number","type":"text","required":true},{"name":"entity_name","label":"Registered Entity Name","type":"text","required":true},{"name":"years_to_file","label":"Year(s) to File","type":"text","required":true,"placeholder":"e.g. 2024, 2025"}]'::jsonb,
    '[{"key":"cac_certificate","label":"Existing CAC Certificate or Status Report","required":true}]'::jsonb,
    '2 - 5 business days', 4
  ),
  (
    (SELECT id FROM cats WHERE slug = 'cac-services'),
    'CAC Search / Status Report',
    'cac-search-status-report',
    'Official CAC entity verification, search & certified status report.',
    'Verify the authenticity, directors, proprietors, and active compliance status of any registered Nigerian entity.',
    750000, 650000, 450000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"rc_or_bn_number","label":"RC / BN / IT Number","type":"text","required":true},{"name":"entity_name","label":"Business or Company Name","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '2 - 24 hours', 5
  ),

  -- ========================
  -- 4. NIMC / IDENTITY (Manual)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'nimc-identity'),
    'NIN Registration Assistance',
    'nin-registration',
    'Assisted National Identification Number enrolment booking & guidance.',
    'Guidance, pre-enrolment form preparation, and appointment coordination for new NIN registration.',
    300000, 250000, 150000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"full_name","label":"Applicant Full Name","type":"text","required":true},{"name":"date_of_birth","label":"Date of Birth","type":"date","required":true},{"name":"state_lga","label":"State & LGA of Residence","type":"text","required":true},{"name":"phone","label":"Phone Number","type":"tel","required":true}]'::jsonb,
    '[{"key":"birth_cert","label":"Birth Certificate or Declaration of Age","required":false}]'::jsonb,
    '24 - 48 hours', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'nimc-identity'),
    'NIN Modification (Name, DOB, Phone, Address)',
    'nin-modification',
    'Correct errors in your Name, Date of Birth, Phone Number or Address on NIN.',
    'Official NIMC self-service/portal NIN modification request handling with tracking slip.',
    1200000, 1050000, 850000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"nin","label":"11-Digit NIN","type":"text","required":true,"pattern":"^[0-9]{11}$"},{"name":"modification_type","label":"Field to Modify","type":"select","required":true,"options":["Name Correction","Date of Birth","Phone Number","Residential Address"]},{"name":"current_value","label":"Current Value on NIN","type":"text","required":true},{"name":"corrected_value","label":"Desired New Value","type":"text","required":true}]'::jsonb,
    '[{"key":"supporting_doc","label":"Supporting Document (Birth Cert / Affidavit / Newspaper)","required":true},{"key":"nin_slip","label":"Current NIN Slip","required":true}]'::jsonb,
    '3 - 14 business days', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'nimc-identity'),
    'NIN Slip / Premium Slip Printing',
    'nin-slip-printing',
    'Download and print your official NIMC Improved or Premium Plastic-style NIN Slip.',
    'High-resolution official NIMC Premium / Improved NIN Slip PDF delivered ready for lamination or PVC card printing.',
    150000, 100000, 60000, true, true, 'manual', false, NULL, NULL,
    '[{"name":"nin","label":"11-Digit NIN","type":"text","required":true,"pattern":"^[0-9]{11}$"},{"name":"slip_type","label":"Slip Format","type":"select","required":true,"options":["Premium NIN Slip (QR Code)","Improved NIN Slip","Standard Long Slip"]}]'::jsonb,
    '[]'::jsonb, '15 - 30 mins', 3
  ),
  (
    (SELECT id FROM cats WHERE slug = 'nimc-identity'),
    'NIN Verification / Validation',
    'nin-verification-validation',
    'Validate NIN records for banking, JAMB, passport, or SIM linkage.',
    'Fix "NIN Not Validated / Record Not Found" errors and generate NIMC verification clearance.',
    200000, 160000, 100000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"nin","label":"11-Digit NIN","type":"text","required":true,"pattern":"^[0-9]{11}$"},{"name":"full_name","label":"Full Name","type":"text","required":true},{"name":"purpose","label":"Validation Purpose","type":"select","required":true,"options":["JAMB Registration","International Passport","Bank / BVN Linkage","General Validation"]}]'::jsonb,
    '[]'::jsonb, '1 - 6 hours', 4
  ),
  (
    (SELECT id FROM cats WHERE slug = 'nimc-identity'),
    'Retrieve Lost NIN',
    'retrieve-lost-nin',
    'Recover your forgotten or misplaced 11-digit NIN.',
    'Lost your NIN slip and cannot access your registered SIM? Our verified agents help retrieve your NIN and slip.',
    250000, 200000, 120000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"full_name","label":"Full Name","type":"text","required":true},{"name":"date_of_birth","label":"Date of Birth","type":"date","required":true},{"name":"phone_used","label":"Phone Number Used During Enrolment","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 4 hours', 5
  ),
  (
    (SELECT id FROM cats WHERE slug = 'nimc-identity'),
    'BVN Retrieval',
    'bvn-retrieval',
    'Retrieve your Bank Verification Number (BVN) and print slip.',
    'Assistance recovering your lost BVN and generating an official BVN verification printout.',
    200000, 160000, 100000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"full_name","label":"Full Name","type":"text","required":true},{"name":"date_of_birth","label":"Date of Birth","type":"date","required":true},{"name":"phone","label":"Registered Bank Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, '1 - 4 hours', 6
  ),
  (
    (SELECT id FROM cats WHERE slug = 'nimc-identity'),
    'BVN Modification Assistance',
    'bvn-modification',
    'Guidance & documentation prep for BVN name, DOB or phone update.',
    'Complete guidance, bank letter preparation and NIN-alignment check for BVN modifications.',
    500000, 420000, 250000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"bvn","label":"11-Digit BVN","type":"text","required":true,"pattern":"^[0-9]{11}$"},{"name":"modification_details","label":"What Needs to Be Updated","type":"textarea","required":true}]'::jsonb,
    '[{"key":"nin_slip","label":"NIN Slip","required":true},{"key":"supporting_doc","label":"Birth Certificate or Affidavit","required":true}]'::jsonb,
    '24 - 48 hours', 7
  ),

  -- ========================
  -- 5. GOVERNMENT & OTHER (Manual)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'government-services'),
    'TIN Registration / Retrieval',
    'tin-registration-retrieval',
    'FIRS / JTB Tax Identification Number (Individual or Business) & certificate.',
    'Fast processing or retrieval of your official JTB/FIRS Tax Identification Number (TIN) certificate in PDF.',
    450000, 380000, 250000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"tin_type","label":"TIN Category","type":"select","required":true,"options":["Individual (NIN/BVN)","Registered Business / Company (CAC)"]},{"name":"full_or_business_name","label":"Full Name or Registered Business Name","type":"text","required":true},{"name":"id_number","label":"NIN or CAC RC/BN Number","type":"text","required":true},{"name":"email","label":"Email Address","type":"email","required":true}]'::jsonb,
    '[{"key":"supporting_doc","label":"NIN Slip or CAC Certificate","required":true}]'::jsonb,
    '1 - 24 hours', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'government-services'),
    'International Passport Application Assistance',
    'international-passport-assistance',
    'NIS Nigerian International Passport online application, payment & appointment.',
    'Accurate filling of NIS Passport forms (32/64 pages, 5/10 years), NIN alignment verification, and capture appointment scheduling.',
    1000000, 850000, 500000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"application_type","label":"Application Type","type":"select","required":true,"options":["Fresh Application","Renewal / Reissue","Data Correction"]},{"name":"booklet_type","label":"Booklet Type","type":"select","required":true,"options":["32 Pages (5 Years)","64 Pages (5 Years)","64 Pages (10 Years)"]},{"name":"nin","label":"11-Digit NIN","type":"text","required":true,"pattern":"^[0-9]{11}$"},{"name":"preferred_office","label":"Preferred Immigration Office / State","type":"text","required":true}]'::jsonb,
    '[{"key":"nin_slip","label":"NIN Slip","required":true},{"key":"birth_cert","label":"Birth Certificate / NPC Attestation","required":true}]'::jsonb,
    '2 - 6 hours (appointment scheduling)', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'government-services'),
    'NYSC Registration Assistance',
    'nysc-registration-assistance',
    'Online NYSC mobilization registration, biometric prep & green card printing.',
    'Error-free NYSC mobilization portal registration, senate list check, and Green Card PDF delivery.',
    400000, 320000, 200000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"institution","label":"Graduating Institution","type":"text","required":true},{"name":"matric_number","label":"Matriculation Number","type":"text","required":true},{"name":"jamb_reg","label":"JAMB Registration Number","type":"text","required":true},{"name":"nin","label":"11-Digit NIN","type":"text","required":true,"pattern":"^[0-9]{11}$"}]'::jsonb,
    '[{"key":"passport_photo","label":"White-Background Passport Photo","required":true},{"key":"statement_of_result","label":"Statement of Result / Notification","required":true}]'::jsonb,
    '1 - 3 hours', 3
  ),
  (
    (SELECT id FROM cats WHERE slug = 'government-services'),
    'NYSC Call-Up Letter Printing',
    'nysc-call-up-letter-printing',
    'Download and format your official NYSC Orientation Camp Call-Up Letter.',
    'Quick retrieval and clean PDF delivery of your NYSC Call-Up Letter & Addendum.',
    100000, 75000, 30000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"nysc_email","label":"NYSC Portal Email","type":"email","required":true},{"name":"call_up_or_state_code","label":"NYSC Password / Reference Note","type":"text","required":true}]'::jsonb,
    '[]'::jsonb, '15 - 30 mins', 4
  ),

  -- ========================
  -- 6. ADMISSIONS (Manual)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'admissions'),
    'Post-UTME Forms (All Institutions)',
    'post-utme-forms',
    'University & Polytechnic Post-UTME screening form registration.',
    'Complete registration for UNILAG, UNIPORT, UNN, UI, OAU, ABU, LASU, FUTO, RSUST, and all Nigerian universities/polytechnics.',
    350000, 280000, 200000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"institution","label":"Target Institution","type":"text","required":true},{"name":"jamb_reg","label":"JAMB Registration Number","type":"text","required":true},{"name":"jamb_score","label":"UTME Score","type":"number","required":true},{"name":"course","label":"Course of Choice","type":"text","required":true}]'::jsonb,
    '[{"key":"jamb_slip","label":"JAMB Result Slip","required":true},{"key":"olevel_result","label":"WAEC/NECO Result","required":true},{"key":"passport_photo","label":"Passport Photograph","required":true}]'::jsonb,
    '1 - 3 hours', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'admissions'),
    'University / Polytechnic Application Forms',
    'university-polytechnic-application-forms',
    'Part-Time, Pre-Degree, JUPEB, IJMB, HND, Postgraduate & Nursing forms.',
    'Online application assistance for Part-Time, Direct Entry, HND, Jupeb, Postgraduate, and College of Nursing admissions nationwide.',
    400000, 320000, 200000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"institution","label":"Institution Name","type":"text","required":true},{"name":"programme_level","label":"Programme Type","type":"select","required":true,"options":["Part-Time / Weekend","HND","Pre-Degree / JUPEB / IJMB","Postgraduate (PGD/MSc/PhD)","Nursing / Health Tech"]},{"name":"course","label":"Desired Programme","type":"text","required":true}]'::jsonb,
    '[{"key":"credentials","label":"Academic Credentials / Transcripts","required":true},{"key":"passport_photo","label":"Passport Photograph","required":true}]'::jsonb,
    '2 - 6 hours', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'admissions'),
    'School Fee & Remita Payment Assistance',
    'school-fee-payment-assistance',
    'Acceptance fees, school fees, hostel & Remita RRR invoice processing.',
    'Safe generation and settlement of university Remita RRR invoices, acceptance fees, and tuition receipts. (Note: service fee shown; exact school invoice billed separately or noted.)',
    250000, 200000, 100000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"institution","label":"Institution","type":"text","required":true},{"name":"matric_or_jamb","label":"Matric / JAMB Number","type":"text","required":true},{"name":"rrr_number","label":"Remita RRR (if already generated)","type":"text","required":false},{"name":"payment_purpose","label":"Payment Purpose","type":"text","required":true,"placeholder":"Acceptance Fee / Tuition"}]'::jsonb,
    '[{"key":"invoice","label":"School Portal Fee Invoice (Optional)","required":false}]'::jsonb,
    '30 - 90 mins', 3
  ),
  (
    (SELECT id FROM cats WHERE slug = 'admissions'),
    'WAEC / NECO / NABTEB Digital Certificates',
    'exam-digital-certificates',
    'Retrieve and download official WAEC, NECO, or NABTEB Digital Certificates.',
    'Assistance accessing, verifying, and downloading your official WAEC or NECO digital certificate PDF.',
    850000, 780000, 650000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"exam_body","label":"Examination Body","type":"select","required":true,"options":["WAEC","NECO","NABTEB"]},{"name":"exam_number","label":"Examination Number","type":"text","required":true},{"name":"exam_year","label":"Exam Year","type":"number","required":true},{"name":"exam_type","label":"Exam Type","type":"select","required":true,"options":["May/June (School)","Nov/Dec (Private/GCE)"]}]'::jsonb,
    '[]'::jsonb, '1 - 6 hours', 4
  ),

  -- ========================
  -- 7. TELECOM & BILLS (Automatic via VTU)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'telecom-bills'),
    'Airtime Top-Up (MTN, Airtel, Glo, 9mobile)',
    'airtime-topup',
    'Instant VTU airtime recharge for all Nigerian networks with 2% agent discount.',
    'Instant airtime recharge for MTN, Airtel, Glo and 9mobile directly to any Nigerian phone number.',
    10000, 9800, 9600, true, true, 'automatic', false, 'airtime', 'airtime',
    '[{"name":"network","label":"Mobile Network","type":"select","required":true,"options":["mtn","airtel","glo","9mobile"]},{"name":"phone","label":"Recipient Phone Number","type":"tel","required":true,"placeholder":"08012345678","pattern":"^0[789][01][0-9]{8}$"},{"name":"amount_ngn","label":"Amount (NGN)","type":"number","required":true,"placeholder":"500"}]'::jsonb,
    '[]'::jsonb, 'Instant', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'telecom-bills'),
    'Data Bundles (MTN, Airtel, Glo, 9mobile)',
    'data-bundles',
    'Cheap SME, Corporate Gifting & Direct data plans fetched live from VTU.',
    'Browse live MTN, Airtel, Glo and 9mobile data plans with instant automatic delivery.',
    50000, 47500, 45000, true, true, 'automatic', false, 'data', 'data',
    '[{"name":"network","label":"Mobile Network","type":"select","required":true,"options":["mtn","airtel","glo","9mobile"]},{"name":"plan_code","label":"Data Plan","type":"data_plan","required":true},{"name":"phone","label":"Recipient Phone Number","type":"tel","required":true,"placeholder":"08012345678","pattern":"^0[789][01][0-9]{8}$"}]'::jsonb,
    '[]'::jsonb, 'Instant', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'telecom-bills'),
    'Electricity Bill Payment (Prepaid & Postpaid)',
    'electricity-bill-payment',
    'Instant electricity tokens for all Nigerian DisCos with meter verification.',
    'Pay Prepaid or Postpaid electricity bills across IKEDC, EKEDC, AEDC, IBEDC, PHED, JED, KAEDCO, KEDCO, EEDC, BEDC, YEDC, and Aba Power with instant meter name verification.',
    100000, 98500, 97500, true, true, 'automatic', false, 'electricity', 'electricity',
    '[{"name":"disco","label":"Electricity DisCo","type":"select","required":true,"options":["ikeja-electric","eko-electric","abuja-electric","ibadan-electric","portharcourt-electric","jos-electric","kaduna-electric","kano-electric","enugu-electric","benin-electric","yola-electric","aba-electric"]},{"name":"meter_type","label":"Meter Type","type":"select","required":true,"options":["prepaid","postpaid"]},{"name":"meter_number","label":"Meter Number","type":"text","required":true},{"name":"amount_ngn","label":"Amount (NGN)","type":"number","required":true,"placeholder":"5000"},{"name":"phone","label":"Customer Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, 'Instant', 3
  ),
  (
    (SELECT id FROM cats WHERE slug = 'telecom-bills'),
    'Cable TV Subscription (DStv, GOtv, Startimes)',
    'cable-tv-subscription',
    'Renew DStv, GOtv & Startimes bouquets instantly with IUC/Smartcard verification.',
    'Instant Cable TV subscription renewal with live customer name verification before checkout.',
    350000, 343000, 338000, true, false, 'automatic', false, 'cable', 'cable',
    '[{"name":"provider","label":"Cable Provider","type":"select","required":true,"options":["dstv","gotv","startimes"]},{"name":"smartcard_number","label":"Smartcard / IUC Number","type":"text","required":true},{"name":"bouquet_code","label":"Bouquet / Package","type":"cable_plan","required":true},{"name":"phone","label":"Customer Phone Number","type":"tel","required":true}]'::jsonb,
    '[]'::jsonb, 'Instant', 4
  ),

  -- ========================
  -- 8. OFFICE SERVICES (Manual)
  -- ========================
  (
    (SELECT id FROM cats WHERE slug = 'office-services'),
    'Document Typing & Formatting',
    'document-typing',
    'Fast, accurate typing of letters, projects, manuscripts, and tables.',
    'Upload handwritten notes, scanned pages or voice instructions; receive cleanly formatted Word (.docx) and PDF files.',
    150000, 120000, 50000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"page_count","label":"Estimated Page Count","type":"number","required":true},{"name":"output_format","label":"Preferred Output Format","type":"select","required":true,"options":["PDF + Word (.docx)","PDF Only","Word (.docx) Only"]},{"name":"instructions","label":"Formatting Instructions","type":"textarea","required":true}]'::jsonb,
    '[{"key":"source_document","label":"Handwritten / Scanned Source File","required":true}]'::jsonb,
    '2 - 12 hours', 1
  ),
  (
    (SELECT id FROM cats WHERE slug = 'office-services'),
    'Document Printing & Delivery / Pickup',
    'document-printing',
    'Crisp black-and-white or full-color printing ready for pickup or dispatch.',
    'Upload PDF or Word documents for high-quality printing, binding, and local pickup or rider delivery.',
    100000, 80000, 35000, true, false, 'manual', false, NULL, NULL,
    '[{"name":"print_type","label":"Print Type","type":"select","required":true,"options":["Black & White","Full Color","Spiral Bound Color"]},{"name":"copies","label":"Number of Copies","type":"number","required":true},{"name":"delivery_address","label":"Pickup or Delivery Address","type":"textarea","required":true}]'::jsonb,
    '[{"key":"print_file","label":"Document to Print (PDF / Image)","required":true}]'::jsonb,
    '1 - 4 hours', 2
  ),
  (
    (SELECT id FROM cats WHERE slug = 'office-services'),
    'Professional CV / Resume Writing',
    'cv-writing',
    'ATS-friendly Nigerian & international CV + Cover Letter crafted by experts.',
    'Stand out to employers and scholarship boards with a tailored, modern, ATS-optimized CV delivered in editable Word and PDF formats.',
    500000, 400000, 200000, true, true, 'manual', false, NULL, NULL,
    '[{"name":"target_role","label":"Target Job Role / Industry","type":"text","required":true},{"name":"experience_level","label":"Career Level","type":"select","required":true,"options":["Entry Level / NYSC","Mid-Level (2-5 yrs)","Senior / Executive","Academic / Scholarship"]},{"name":"career_summary","label":"Education, Work History & Skills","type":"textarea","required":true}]'::jsonb,
    '[{"key":"old_cv","label":"Existing CV (Optional)","required":false}]'::jsonb,
    '12 - 24 hours', 3
  )
ON CONFLICT (slug) DO NOTHING;
