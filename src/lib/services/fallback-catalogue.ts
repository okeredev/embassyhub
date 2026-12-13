import type {
  AnnouncementBannerSetting,
  BrandSetting,
  ServiceRecord,
} from "@/types";

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export const FALLBACK_BRAND: BrandSetting = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "EmbassyHub",
  tagline: "Your Trusted Nigerian Digital Services & Cyber Café Platform",
  support_email: "support@embassyhub.ng",
  support_phone: "+234 800 000 0000",
  whatsapp_number: "2348000000000",
  address: "Alakahia, Port Harcourt, Rivers State, Nigeria",
};

export const FALLBACK_BANNER: AnnouncementBannerSetting = {
  enabled: true,
  text: "2026 JAMB & WAEC e-PINs are available for instant delivery! Agents enjoy wholesale discounts.",
  variant: "info",
  link_text: "Explore Services",
  link_href: "/services",
};

export const FALLBACK_CATEGORIES: CategoryRecord[] = [
  {
    id: "cat-exam",
    name: "Exam Scratch Cards & PINs",
    slug: "exam-pins",
    description:
      "Instant WAEC, NECO, NABTEB, NBAIS result checker PINs and WAEC GCE cards.",
    icon: "GraduationCap",
    image_url: "/images/svc-exam-pins.jpg",
    sort_order: 1,
    is_active: true,
  },
  {
    id: "cat-jamb",
    name: "JAMB Services",
    slug: "jamb-services",
    description:
      "JAMB e-PINs, O-Level upload, change of course/institution, printing, and regularisation.",
    icon: "BookOpenCheck",
    image_url: "/images/svc-jamb.jpg",
    sort_order: 2,
    is_active: true,
  },
  {
    id: "cat-cac",
    name: "CAC Business Registration",
    slug: "cac-services",
    description:
      "Business name, Ltd company, NGO registration and annual returns.",
    icon: "Building2",
    image_url: "/images/svc-cac.jpg",
    sort_order: 3,
    is_active: true,
  },
  {
    id: "cat-nimc",
    name: "NIMC & Identity (NIN / BVN)",
    slug: "nimc-identity",
    description:
      "NIN registration, modifications, premium slip printing, validation and BVN retrieval.",
    icon: "IdCard",
    image_url: "/images/svc-nimc.jpg",
    sort_order: 4,
    is_active: true,
  },
  {
    id: "cat-gov",
    name: "Government & Travel",
    slug: "government-services",
    description:
      "TIN registration, international passport assistance, NYSC registration and call-up letter.",
    icon: "Landmark",
    image_url: "/images/svc-government.jpg",
    sort_order: 5,
    is_active: true,
  },
  {
    id: "cat-adm",
    name: "School Admissions",
    slug: "admissions",
    description:
      "Post-UTME forms, university/polytechnic applications, school fees and digital certificates.",
    icon: "School",
    image_url: "/images/svc-admissions.jpg",
    sort_order: 6,
    is_active: true,
  },
  {
    id: "cat-vtu",
    name: "Telecom & Utility Bills",
    slug: "telecom-bills",
    description:
      "Instant airtime, data bundles, electricity tokens and Cable TV subscriptions.",
    icon: "Smartphone",
    image_url: "/images/svc-telecom.jpg",
    sort_order: 7,
    is_active: true,
  },
  {
    id: "cat-office",
    name: "Office & Cyber Cafe Services",
    slug: "office-services",
    description:
      "Professional document typing, printing and ATS-ready CV writing.",
    icon: "FileText",
    image_url: "/images/svc-office.svg",
    sort_order: 8,
    is_active: true,
  },
];

const nowIso = "2026-12-13T00:00:00.000Z";

function makeFallbackService(
  partial: Omit<
    ServiceRecord,
    "id" | "created_at" | "updated_at" | "sort_order"
  >,
  index: number
): ServiceRecord {
  return {
    id: `svc-${partial.slug}`,
    sort_order: index + 1,
    created_at: nowIso,
    updated_at: nowIso,
    ...partial,
  };
}

export const FALLBACK_SERVICES: ServiceRecord[] = [
  makeFallbackService(
    {
      category_id: "cat-exam",
      name: "WAEC Result Checker PIN",
      slug: "waec-result-checker-pin",
      short_description:
        "Instant WAEC scratch card PIN and serial number to check WASSCE results.",
      description:
        "Purchase an authentic WAEC Result Checker PIN & Serial Number delivered immediately to your screen, email, WhatsApp, and order history.",
      customer_price_kobo: 380000,
      agent_price_kobo: 360000,
      cost_price_kobo: 345000,
      is_available: true,
      is_featured: true,
      fulfilment_type: "automatic",
      allow_manual_fallback: true,
      vtu_provider_code: "waec",
      vtu_service_type: "exam_pin",
      image_url: "/images/svc-exam-pins.jpg",
      form_schema: [
        {
          name: "candidate_name",
          label: "Candidate Full Name (Optional)",
          type: "text",
          required: false,
          placeholder: "For your receipt record",
        },
      ],
      required_documents: [],
      estimated_time: "Instant",
      category: FALLBACK_CATEGORIES[0],
    },
    0
  ),
  makeFallbackService(
    {
      category_id: "cat-exam",
      name: "NECO Result Checker Token",
      slug: "neco-result-checker-pin",
      short_description:
        "Instant NECO SSCE result checker token delivered immediately.",
      description:
        "Get an official NECO Result Checker Token valid for checking NECO SSCE internal and external results online.",
      customer_price_kobo: 140000,
      agent_price_kobo: 125000,
      cost_price_kobo: 115000,
      is_available: true,
      is_featured: false,
      fulfilment_type: "automatic",
      allow_manual_fallback: true,
      vtu_provider_code: "neco",
      vtu_service_type: "exam_pin",
      image_url: "/images/svc-exam-pins.jpg",
      form_schema: [],
      required_documents: [],
      estimated_time: "Instant",
      category: FALLBACK_CATEGORIES[0],
    },
    1
  ),
  makeFallbackService(
    {
      category_id: "cat-jamb",
      name: "JAMB e-PIN (UTME without Mock)",
      slug: "jamb-epin-utme-no-mock",
      short_description: "Official JAMB UTME e-PIN without Mock exam.",
      description:
        "Instant JAMB UTME e-PIN vend linked directly to your 10-digit JAMB Profile Code.",
      customer_price_kobo: 620000,
      agent_price_kobo: 600000,
      cost_price_kobo: 585000,
      is_available: true,
      is_featured: true,
      fulfilment_type: "automatic",
      allow_manual_fallback: true,
      vtu_provider_code: "jamb-utme-no-mock",
      vtu_service_type: "jamb_pin",
      image_url: "/images/svc-jamb-pin.jpg",
      form_schema: [
        {
          name: "profile_code",
          label: "JAMB Profile Code (10 digits)",
          type: "text",
          required: true,
          placeholder: "5501234567",
          pattern: "^[0-9]{10}$",
        },
        {
          name: "phone",
          label: "Registered Phone Number",
          type: "tel",
          required: true,
        },
      ],
      required_documents: [],
      estimated_time: "Instant",
      category: FALLBACK_CATEGORIES[1],
    },
    2
  ),
  makeFallbackService(
    {
      category_id: "cat-jamb",
      name: "O'Level Upload (WAEC/NECO to JAMB)",
      slug: "jamb-olevel-upload",
      short_description:
        "Upload your WAEC, NECO or NABTEB O'Level results to JAMB CAPS.",
      description:
        "Essential for admission! Our accredited operators upload your 1 or 2 sittings O'Level grades to JAMB CAPS.",
      customer_price_kobo: 150000,
      agent_price_kobo: 110000,
      cost_price_kobo: 70000,
      is_available: true,
      is_featured: true,
      fulfilment_type: "manual",
      allow_manual_fallback: false,
      vtu_provider_code: null,
      vtu_service_type: null,
      image_url: "/images/svc-jamb.jpg",
      form_schema: [
        {
          name: "reg_number",
          label: "JAMB Registration Number",
          type: "text",
          required: true,
        },
        {
          name: "jamb_email",
          label: "JAMB Portal Email",
          type: "email",
          required: true,
        },
      ],
      required_documents: [
        {
          key: "olevel_result",
          label: "WAEC/NECO Result Slip",
          required: true,
        },
      ],
      estimated_time: "15 - 45 mins",
      category: FALLBACK_CATEGORIES[1],
    },
    3
  ),
  makeFallbackService(
    {
      category_id: "cat-cac",
      name: "CAC Business Name Registration",
      slug: "cac-business-name-registration",
      short_description:
        "Register your sole proprietorship or partnership enterprise with CAC.",
      description:
        "Complete CAC Business Name registration including name reservation, Certificate of Registration, and Status Report.",
      customer_price_kobo: 2800000,
      agent_price_kobo: 2500000,
      cost_price_kobo: 2100000,
      is_available: true,
      is_featured: true,
      fulfilment_type: "manual",
      allow_manual_fallback: false,
      vtu_provider_code: null,
      vtu_service_type: null,
      image_url: "/images/svc-cac.jpg",
      form_schema: [
        {
          name: "proposed_name_1",
          label: "Proposed Business Name (Option 1)",
          type: "text",
          required: true,
        },
        {
          name: "proposed_name_2",
          label: "Proposed Business Name (Option 2)",
          type: "text",
          required: true,
        },
      ],
      required_documents: [
        { key: "valid_id", label: "Proprietor Valid ID", required: true },
        { key: "passport_photo", label: "Passport Photo", required: true },
      ],
      estimated_time: "3 - 7 business days",
      category: FALLBACK_CATEGORIES[2],
    },
    4
  ),
  makeFallbackService(
    {
      category_id: "cat-nimc",
      name: "NIN Slip / Premium Slip Printing",
      slug: "nin-slip-printing",
      short_description:
        "Download and print your official NIMC Improved or Premium NIN Slip.",
      description:
        "High-resolution official NIMC Premium / Improved NIN Slip PDF delivered ready for lamination or PVC card printing.",
      customer_price_kobo: 150000,
      agent_price_kobo: 100000,
      cost_price_kobo: 60000,
      is_available: true,
      is_featured: true,
      fulfilment_type: "manual",
      allow_manual_fallback: false,
      vtu_provider_code: null,
      vtu_service_type: null,
      image_url: "/images/svc-nimc.jpg",
      form_schema: [
        {
          name: "nin",
          label: "11-Digit NIN",
          type: "text",
          required: true,
          pattern: "^[0-9]{11}$",
        },
      ],
      required_documents: [],
      estimated_time: "15 - 30 mins",
      category: FALLBACK_CATEGORIES[3],
    },
    5
  ),
  makeFallbackService(
    {
      category_id: "cat-gov",
      name: "International Passport & NYSC Assistance",
      slug: "international-passport-assistance",
      short_description:
        "NIS Passport online application, NIN alignment & capture scheduling.",
      description:
        "Accurate filling of NIS Passport forms, NIN alignment verification, and capture appointment scheduling.",
      customer_price_kobo: 1000000,
      agent_price_kobo: 850000,
      cost_price_kobo: 500000,
      is_available: true,
      is_featured: false,
      fulfilment_type: "manual",
      allow_manual_fallback: false,
      vtu_provider_code: null,
      vtu_service_type: null,
      image_url: "/images/svc-government.jpg",
      form_schema: [
        {
          name: "nin",
          label: "11-Digit NIN",
          type: "text",
          required: true,
          pattern: "^[0-9]{11}$",
        },
      ],
      required_documents: [],
      estimated_time: "2 - 6 hours",
      category: FALLBACK_CATEGORIES[4],
    },
    6
  ),
  makeFallbackService(
    {
      category_id: "cat-adm",
      name: "Post-UTME Forms (All Institutions)",
      slug: "post-utme-forms",
      short_description:
        "University & Polytechnic Post-UTME screening form registration.",
      description:
        "Complete registration for UNILAG, UNIPORT, UNN, UI, OAU, ABU, LASU, FUTO, RSUST, and all Nigerian institutions.",
      customer_price_kobo: 350000,
      agent_price_kobo: 280000,
      cost_price_kobo: 200000,
      is_available: true,
      is_featured: false,
      fulfilment_type: "manual",
      allow_manual_fallback: false,
      vtu_provider_code: null,
      vtu_service_type: null,
      image_url: "/images/svc-admissions.jpg",
      form_schema: [
        {
          name: "institution",
          label: "Target Institution",
          type: "text",
          required: true,
        },
      ],
      required_documents: [],
      estimated_time: "1 - 3 hours",
      category: FALLBACK_CATEGORIES[5],
    },
    7
  ),
  makeFallbackService(
    {
      category_id: "cat-vtu",
      name: "Data Bundles (MTN, Airtel, Glo, 9mobile)",
      slug: "data-bundles",
      short_description:
        "Cheap SME, Corporate Gifting & Direct data plans fetched live from VTU.",
      description:
        "Browse live MTN, Airtel, Glo and 9mobile data plans with instant automatic delivery.",
      customer_price_kobo: 50000,
      agent_price_kobo: 47500,
      cost_price_kobo: 45000,
      is_available: true,
      is_featured: true,
      fulfilment_type: "automatic",
      allow_manual_fallback: false,
      vtu_provider_code: "data",
      vtu_service_type: "data",
      image_url: "/images/svc-telecom.jpg",
      form_schema: [
        {
          name: "network",
          label: "Mobile Network",
          type: "select",
          required: true,
          options: ["mtn", "airtel", "glo", "9mobile"],
        },
        {
          name: "plan_code",
          label: "Data Plan",
          type: "data_plan",
          required: true,
        },
        {
          name: "phone",
          label: "Recipient Phone Number",
          type: "tel",
          required: true,
        },
      ],
      required_documents: [],
      estimated_time: "Instant",
      category: FALLBACK_CATEGORIES[6],
    },
    8
  ),
  makeFallbackService(
    {
      category_id: "cat-vtu",
      name: "Electricity Bill Payment (Prepaid & Postpaid)",
      slug: "electricity-bill-payment",
      short_description:
        "Instant electricity tokens for all Nigerian DisCos with meter verification.",
      description:
        "Pay Prepaid or Postpaid electricity bills across all Nigerian DisCos with instant meter verification.",
      customer_price_kobo: 100000,
      agent_price_kobo: 98500,
      cost_price_kobo: 97500,
      is_available: true,
      is_featured: false,
      fulfilment_type: "automatic",
      allow_manual_fallback: false,
      vtu_provider_code: "electricity",
      vtu_service_type: "electricity",
      image_url: "/images/svc-bills.jpg",
      form_schema: [
        {
          name: "disco",
          label: "Electricity DisCo",
          type: "select",
          required: true,
          options: [
            "ikeja-electric",
            "eko-electric",
            "abuja-electric",
            "portharcourt-electric",
          ],
        },
        {
          name: "meter_type",
          label: "Meter Type",
          type: "select",
          required: true,
          options: ["prepaid", "postpaid"],
        },
        {
          name: "meter_number",
          label: "Meter Number",
          type: "text",
          required: true,
        },
        {
          name: "amount_ngn",
          label: "Amount (NGN)",
          type: "number",
          required: true,
        },
      ],
      required_documents: [],
      estimated_time: "Instant",
      category: FALLBACK_CATEGORIES[6],
    },
    9
  ),
  makeFallbackService(
    {
      category_id: "cat-office",
      name: "Professional CV / Resume Writing",
      slug: "cv-writing",
      short_description:
        "ATS-friendly Nigerian & international CV + Cover Letter crafted by experts.",
      description:
        "Stand out to employers and scholarship boards with a tailored, modern, ATS-optimized CV delivered in editable Word and PDF formats.",
      customer_price_kobo: 500000,
      agent_price_kobo: 400000,
      cost_price_kobo: 200000,
      is_available: true,
      is_featured: false,
      fulfilment_type: "manual",
      allow_manual_fallback: false,
      vtu_provider_code: null,
      vtu_service_type: null,
      image_url: "/images/svc-office.svg",
      form_schema: [
        {
          name: "target_role",
          label: "Target Job Role",
          type: "text",
          required: true,
        },
      ],
      required_documents: [],
      estimated_time: "12 - 24 hours",
      category: FALLBACK_CATEGORIES[7],
    },
    10
  ),
];
