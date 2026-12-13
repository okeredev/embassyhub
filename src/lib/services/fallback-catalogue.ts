import type {
  AnnouncementBannerSetting,
  BrandSetting,
  ServiceFieldSchema,
  RequiredDocumentSpec,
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
  tagline: "Nigeria's Trusted Online Cyber Café & Digital Services Platform",
  support_email: "support@embassyhub.ng",
  support_phone: "+234 800 000 0000",
  whatsapp_number: "2348000000000",
  address: "Alakahia, Port Harcourt, Rivers State, Nigeria",
};

export const FALLBACK_BANNER: AnnouncementBannerSetting = {
  enabled: true,
  text: "2026 JAMB e-PINs (With & Without Mock), WAEC, NECO, CAC & VTU Bills available 24/7. Agents get wholesale rates!",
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
      "Instant WAEC, NECO, NABTEB, NBAIS result checker PINs and WAEC GCE registration cards.",
    icon: "GraduationCap",
    image_url: "/images/cards/cat-exam-pins.svg",
    sort_order: 1,
    is_active: true,
  },
  {
    id: "cat-jamb",
    name: "JAMB Services",
    slug: "jamb-services",
    description:
      "JAMB e-PINs (UTME With/Without Mock, Direct Entry, Trial Mock), O'Level upload, admission printing & regularisation.",
    icon: "BookOpenCheck",
    image_url: "/images/cards/cat-jamb-services.svg",
    sort_order: 2,
    is_active: true,
  },
  {
    id: "cat-cac",
    name: "CAC Business Registration",
    slug: "cac-services",
    description:
      "Corporate Affairs Commission Business Name, Ltd Company, NGO registration, Annual Returns & Status Reports.",
    icon: "Building2",
    image_url: "/images/cards/cat-cac-services.svg",
    sort_order: 3,
    is_active: true,
  },
  {
    id: "cat-nimc",
    name: "NIMC / NIN Identity Services",
    slug: "nimc-identity",
    description:
      "NIN enrolment assistance, NIN modifications (name, DOB, phone, address), premium slip printing, validation & lost NIN recovery.",
    icon: "IdCard",
    image_url: "/images/cards/cat-nimc-identity.svg",
    sort_order: 4,
    is_active: true,
  },
  {
    id: "cat-bvn",
    name: "BVN & Banking Identity",
    slug: "bvn-services",
    description:
      "Dedicated BVN retrieval & verification slip, BVN modification guidance, and BVN–NIN linkage validation.",
    icon: "ShieldCheck",
    image_url: "/images/cards/cat-bvn-services.svg",
    sort_order: 5,
    is_active: true,
  },
  {
    id: "cat-gov",
    name: "Government & Travel",
    slug: "government-services",
    description:
      "FIRS/JTB TIN registration, Nigerian International Passport assistance, NYSC mobilization & call-up letter printing.",
    icon: "Landmark",
    image_url: "/images/cards/cat-government-services.svg",
    sort_order: 6,
    is_active: true,
  },
  {
    id: "cat-adm",
    name: "Admissions & Digital Certificates",
    slug: "admissions",
    description:
      "Post-UTME forms, university/polytechnic applications, Remita school fee payments, and WAEC/NECO/NABTEB digital certificates.",
    icon: "School",
    image_url: "/images/cards/cat-admissions.svg",
    sort_order: 7,
    is_active: true,
  },
  {
    id: "cat-vtu",
    name: "Telecom & Utility Bills",
    slug: "telecom-bills",
    description:
      "Instant MTN, Airtel, Glo & 9mobile airtime and data bundles, electricity meter tokens & DStv/GOtv/Startimes TV renewals.",
    icon: "Smartphone",
    image_url: "/images/cards/cat-telecom-bills.svg",
    sort_order: 8,
    is_active: true,
  },
  {
    id: "cat-office",
    name: "Office & Cyber Café Services",
    slug: "office-services",
    description:
      "Professional document typing, color/B&W printing & binding, and ATS-optimized CV writing.",
    icon: "FileText",
    image_url: "/images/cards/cat-office-services.svg",
    sort_order: 9,
    is_active: true,
  },
];

const catBySlug = Object.fromEntries(
  FALLBACK_CATEGORIES.map((c) => [c.slug, c])
);
const nowIso = "2026-12-13T00:00:00.000Z";

interface SeedSpec {
  catSlug: string;
  name: string;
  slug: string;
  short: string;
  desc: string;
  cust: number;
  agent: number;
  cost: number;
  featured?: boolean;
  auto?: boolean;
  fallback?: boolean;
  vtuCode?: string | null;
  vtuType?: string | null;
  eta: string;
  fields: ServiceFieldSchema[];
  docs?: RequiredDocumentSpec[];
}

const SERVICE_SPECS: SeedSpec[] = [
  // 1. EXAM SCRATCH CARDS & PINS
  {
    catSlug: "exam-pins",
    name: "WAEC Result Checker Scratch Card PIN",
    slug: "waec-result-checker-pin",
    short: "Instant WAEC scratch card PIN and serial number to check WASSCE results.",
    desc: "Purchase an official WAEC Result Checker e-PIN & Serial Number delivered immediately on screen, by email, WhatsApp, and order history. Works for May/June and Nov/Dec WASSCE results.",
    cust: 380000, agent: 360000, cost: 345000, featured: true, auto: true, fallback: true,
    vtuCode: "waec", vtuType: "exam_pin", eta: "Instant",
    fields: [{ name: "candidate_name", label: "Candidate Full Name (Optional)", type: "text", required: false, placeholder: "For your receipt record" }],
  },
  {
    catSlug: "exam-pins",
    name: "NECO Result Checker Token",
    slug: "neco-result-checker-pin",
    short: "Instant NECO SSCE & BECE result checker token delivered immediately.",
    desc: "Official NECO Result Checker Token valid for checking NECO SSCE Internal, External, and BECE results on results.neco.gov.ng.",
    cust: 140000, agent: 125000, cost: 115000, featured: true, auto: true, fallback: true,
    vtuCode: "neco", vtuType: "exam_pin", eta: "Instant",
    fields: [{ name: "candidate_name", label: "Candidate Full Name (Optional)", type: "text", required: false }],
  },
  {
    catSlug: "exam-pins",
    name: "NABTEB Result Checker Scratch Card PIN",
    slug: "nabteb-result-checker-pin",
    short: "Instant NABTEB scratch card PIN and serial number for exam results.",
    desc: "Authentic NABTEB Result Checker e-PIN and serial number delivered instantaneously after wallet checkout.",
    cust: 130000, agent: 115000, cost: 100000, auto: true, fallback: true,
    vtuCode: "nabteb", vtuType: "exam_pin", eta: "Instant",
    fields: [{ name: "candidate_name", label: "Candidate Full Name (Optional)", type: "text", required: false }],
  },
  {
    catSlug: "exam-pins",
    name: "NBAIS Result Checker Scratch Card PIN",
    slug: "nbais-result-checker-pin",
    short: "Instant NBAIS result checker PIN for Arabic & Islamic Studies exams.",
    desc: "Verified NBAIS result checker card PIN & serial delivered straight to your dashboard and email.",
    cust: 150000, agent: 135000, cost: 120000, auto: true, fallback: true,
    vtuCode: "nbais", vtuType: "exam_pin", eta: "Instant",
    fields: [{ name: "candidate_name", label: "Candidate Full Name (Optional)", type: "text", required: false }],
  },
  {
    catSlug: "exam-pins",
    name: "WAEC GCE Registration PIN",
    slug: "waec-gce-pin",
    short: "Official WAEC GCE private candidate registration PIN.",
    desc: "WAEC GCE (First & Second Series) registration e-PIN for private candidates registering on the WAEC portal.",
    cust: 2850000, agent: 2780000, cost: 2720000, auto: true, fallback: true,
    vtuCode: "waec-registration", vtuType: "exam_pin", eta: "Instant",
    fields: [
      { name: "candidate_name", label: "Candidate Full Name", type: "text", required: true },
      { name: "phone", label: "Candidate Phone Number", type: "tel", required: true },
    ],
  },

  // 2. JAMB SERVICES (e-PINs including With Mock + Full Manual Suite)
  {
    catSlug: "jamb-services",
    name: "JAMB e-PIN (UTME Without Mock)",
    slug: "jamb-epin-utme-no-mock",
    short: "Official JAMB UTME registration e-PIN without Mock exam.",
    desc: "Instant JAMB UTME e-PIN vend linked directly to your 10-digit JAMB Profile Code (excluding optional Mock examination).",
    cust: 620000, agent: 600000, cost: 585000, featured: true, auto: true, fallback: true,
    vtuCode: "jamb-utme-no-mock", vtuType: "jamb_pin", eta: "Instant",
    fields: [
      { name: "profile_code", label: "JAMB Profile Code (10 digits)", type: "text", required: true, placeholder: "5501234567", pattern: "^[0-9]{10}$", helpText: "Text NIN to 55019 or 66019 to get your Profile Code" },
      { name: "phone", label: "Registered Phone Number", type: "tel", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB e-PIN (UTME With Mock)",
    slug: "jamb-epin-utme-with-mock",
    short: "Official JAMB UTME registration e-PIN including JAMB Mock examination.",
    desc: "Instant JAMB UTME e-PIN including the official JAMB Mock Examination fee, vended directly to your 10-digit JAMB Profile Code.",
    cust: 770000, agent: 750000, cost: 735000, featured: true, auto: true, fallback: true,
    vtuCode: "jamb-utme-with-mock", vtuType: "jamb_pin", eta: "Instant",
    fields: [
      { name: "profile_code", label: "JAMB Profile Code (10 digits)", type: "text", required: true, placeholder: "5501234567", pattern: "^[0-9]{10}$" },
      { name: "phone", label: "Registered Phone Number", type: "tel", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB e-PIN (Direct Entry)",
    slug: "jamb-epin-direct-entry",
    short: "Official JAMB Direct Entry (DE) e-PIN for OND, HND, NCE, JUPEB & IJMB.",
    desc: "Instant JAMB Direct Entry e-PIN bound to your 10-digit JAMB Profile Code for Direct Entry university admission.",
    cust: 570000, agent: 550000, cost: 535000, auto: true, fallback: true,
    vtuCode: "jamb-de", vtuType: "jamb_pin", eta: "Instant",
    fields: [
      { name: "profile_code", label: "JAMB Profile Code (10 digits)", type: "text", required: true, pattern: "^[0-9]{10}$" },
      { name: "phone", label: "Registered Phone Number", type: "tel", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB e-PIN (Trial-Testing Mock)",
    slug: "jamb-epin-trial-mock",
    short: "JAMB Trial-Testing Mock exam e-PIN for prospective UTME candidates.",
    desc: "Instant JAMB Trial-Testing Mock e-PIN bound to your 10-digit JAMB Profile Code for early CBT practice.",
    cust: 350000, agent: 330000, cost: 315000, auto: true, fallback: true,
    vtuCode: "jamb-trial-mock", vtuType: "jamb_pin", eta: "Instant",
    fields: [{ name: "profile_code", label: "JAMB Profile Code (10 digits)", type: "text", required: true, pattern: "^[0-9]{10}$" }],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB Original Result Printing",
    slug: "jamb-original-result-printing",
    short: "Official colored JAMB Original Result slip with candidate passport.",
    desc: "We generate and deliver your official colored JAMB Original Result Slip PDF required for Post-UTME and university screening.",
    cust: 250000, agent: 200000, cost: 150000, vtuCode: "jamb-original-result", vtuType: "jamb_service", eta: "30 - 60 mins",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "exam_year", label: "Exam Year", type: "number", required: true, placeholder: "2026" },
      { name: "full_name", label: "Candidate Full Name", type: "text", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB Admission Letter Printing",
    slug: "jamb-admission-letter-printing",
    short: "Official JAMB Admission Letter (Candidate & Institution copies) in PDF.",
    desc: "Fast processing and delivery of your official JAMB Admission Letter PDF required for school clearance and NYSC mobilization.",
    cust: 250000, agent: 200000, cost: 150000, vtuCode: "jamb-admission-letter", vtuType: "jamb_service", eta: "30 - 60 mins",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "exam_year", label: "Exam Year", type: "number", required: true },
      { name: "institution", label: "Admitted Institution", type: "text", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB O'Level Upload (WAEC/NECO/NABTEB to CAPS)",
    slug: "jamb-olevel-upload",
    short: "Upload your 1 or 2 sittings O'Level grades directly to JAMB CAPS.",
    desc: "Mandatory for admission! Our accredited operators upload your WAEC, NECO, or NABTEB results to JAMB CAPS and send upload confirmation proof.",
    cust: 150000, agent: 110000, cost: 70000, featured: true, vtuCode: "jamb-olevel-upload", vtuType: "jamb_service", eta: "15 - 45 mins",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "profile_code", label: "JAMB Profile Code", type: "text", required: true },
      { name: "jamb_email", label: "JAMB Portal Email", type: "email", required: true },
      { name: "sittings", label: "Number of Sittings", type: "select", required: true, options: ["One Sitting", "Two Sittings"] },
    ],
    docs: [
      { key: "olevel_result", label: "WAEC / NECO / NABTEB Result Slip (1st Sitting)", required: true },
      { key: "olevel_result_2", label: "2nd Sitting Result Slip (if Two Sittings)", required: false },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB Change of Course / Institution",
    slug: "jamb-change-of-course-institution",
    short: "Modify your 1st/2nd choice institution or programme on JAMB portal.",
    desc: "Accredited processing of JAMB Change of Course or Institution (Data Correction) with official confirmation printout.",
    cust: 400000, agent: 360000, cost: 300000, vtuCode: "jamb-change-course", vtuType: "jamb_service", eta: "1 - 3 hours",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "jamb_email", label: "JAMB Portal Email", type: "email", required: true },
      { name: "new_institution", label: "New Choice Institution", type: "text", required: true },
      { name: "new_course", label: "New Choice Course", type: "text", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "Check JAMB Admission Status",
    slug: "jamb-check-admission-status",
    short: "Check live JAMB CAPS admission status and receive screenshot proof.",
    desc: "We inspect your JAMB CAPS admission status (Admitted, Admission in Progress, or Not Admitted) and send clear screenshot proof.",
    cust: 50000, agent: 35000, cost: 10000, vtuCode: "jamb-check-status", vtuType: "jamb_service", eta: "15 - 30 mins",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "jamb_email", label: "JAMB Portal Email", type: "email", required: true },
      { name: "jamb_password", label: "JAMB Portal Password (or leave blank for OTP)", type: "text", required: false },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB O'Level Result Screenshot (CAPS)",
    slug: "jamb-olevel-result-screenshot",
    short: "Verify and capture screenshot of uploaded O'Level grades on JAMB CAPS.",
    desc: "Confirm your WAEC/NECO grades are reflecting accurately on JAMB CAPS prior to Post-UTME screening.",
    cust: 70000, agent: 50000, cost: 20000, vtuCode: "jamb-olevel-screenshot", vtuType: "jamb_service", eta: "15 - 30 mins",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "jamb_email", label: "JAMB Portal Email", type: "email", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "Retrieve JAMB Registration Number",
    slug: "jamb-retrieve-reg-number",
    short: "Recover a lost or forgotten JAMB Registration Number from any exam year.",
    desc: "Retrieve your exact past or current JAMB registration number using your full name, exam year, date of birth and state of origin.",
    cust: 200000, agent: 160000, cost: 100000, vtuCode: "jamb-retrieve-reg", vtuType: "jamb_service", eta: "1 - 4 hours",
    fields: [
      { name: "full_name", label: "Candidate Full Name", type: "text", required: true },
      { name: "exam_year", label: "Exam Year", type: "number", required: true },
      { name: "date_of_birth", label: "Date of Birth", type: "date", required: true },
      { name: "state_of_origin", label: "State of Origin", type: "text", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "Retrieve JAMB Profile Code",
    slug: "jamb-retrieve-profile-code",
    short: "Recover your 10-digit JAMB Profile Code linked to your NIN & phone.",
    desc: "Fast recovery of your existing 10-digit JAMB Profile Code when SMS shortcodes fail.",
    cust: 100000, agent: 75000, cost: 30000, vtuCode: "jamb-retrieve-profile-code", vtuType: "jamb_service", eta: "30 - 60 mins",
    fields: [
      { name: "nin", label: "National Identification Number (NIN)", type: "text", required: true, pattern: "^[0-9]{11}$" },
      { name: "phone", label: "Registered Phone Number", type: "tel", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "Retrieve JAMB Phone No. / Email",
    slug: "jamb-retrieve-phone-email",
    short: "Recover the phone number or email address attached to your JAMB profile.",
    desc: "Find out which email address or phone number is linked to your JAMB e-Facility account.",
    cust: 150000, agent: 120000, cost: 70000, vtuCode: "jamb-retrieve-contact", vtuType: "jamb_service", eta: "1 - 3 hours",
    fields: [
      { name: "reg_number", label: "JAMB Reg Number or Profile Code", type: "text", required: true },
      { name: "full_name", label: "Candidate Full Name", type: "text", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB Password Reset",
    slug: "jamb-password-reset",
    short: "Reset your JAMB e-Facility portal login password.",
    desc: "Assistance resetting your JAMB e-Facility password when locked out or not receiving password reset emails.",
    cust: 150000, agent: 120000, cost: 60000, vtuCode: "jamb-password-reset", vtuType: "jamb_service", eta: "30 - 60 mins",
    fields: [
      { name: "jamb_email", label: "JAMB Portal Email", type: "email", required: true },
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB OTP by Email",
    slug: "jamb-otp-by-email",
    short: "Obtain your JAMB CAPS OTP authentication code via email.",
    desc: "Retrieve your JAMB CAPS OTP authentication code smoothly when SIM access is delayed or unavailable.",
    cust: 150000, agent: 120000, cost: 70000, vtuCode: "jamb-otp-email", vtuType: "jamb_service", eta: "30 - 60 mins",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "jamb_email", label: "JAMB Email Address", type: "email", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB Transfer Approval / Accept Admission",
    slug: "jamb-transfer-approval-accept-admission",
    short: "Approve programme transfer or accept admission offer on JAMB CAPS.",
    desc: "Immediate acceptance of JAMB CAPS admission or programme transfer approval so your admission letter becomes printable.",
    cust: 100000, agent: 80000, cost: 40000, vtuCode: "jamb-caps-accept", vtuType: "jamb_service", eta: "15 - 45 mins",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "jamb_email", label: "JAMB Portal Email", type: "email", required: true },
      { name: "action_type", label: "Action Required", type: "select", required: true, options: ["Accept Admission", "Approve Transfer", "Both"] },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "Print JAMB Indemnity Form",
    slug: "jamb-print-indemnity-form",
    short: "Generate and print official JAMB Indemnity Form for regularisation.",
    desc: "Preparation and clean PDF delivery of your official JAMB Indemnity Form ready for signing and institutional stamp.",
    cust: 200000, agent: 160000, cost: 100000, vtuCode: "jamb-indemnity-form", vtuType: "jamb_service", eta: "1 - 2 hours",
    fields: [
      { name: "reg_number", label: "JAMB Registration Number", type: "text", required: true },
      { name: "full_name", label: "Full Name", type: "text", required: true },
      { name: "institution", label: "Institution", type: "text", required: true },
    ],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB Slip Reprinting",
    slug: "jamb-reprinting",
    short: "Reprint JAMB UTME exam slip showing date, CBT centre & time.",
    desc: "Fast retrieval and print-ready PDF delivery of your UTME exam notification slip or registration slip.",
    cust: 100000, agent: 75000, cost: 30000, vtuCode: "jamb-reprint", vtuType: "jamb_service", eta: "15 - 30 mins",
    fields: [{ name: "reg_or_phone", label: "JAMB Reg Number, Profile Code, or Phone", type: "text", required: true }],
  },
  {
    catSlug: "jamb-services",
    name: "JAMB Regularisation (Late Entry)",
    slug: "jamb-regularisation",
    short: "Complete JAMB regularisation for candidates admitted without UTME/DE.",
    desc: "Full JAMB Regularisation filing and tracking for graduates preparing for NYSC mobilization or official JAMB admission records.",
    cust: 1500000, agent: 1350000, cost: 1100000, vtuCode: "jamb-regularisation", vtuType: "jamb_service", eta: "24 - 72 hours",
    fields: [
      { name: "full_name", label: "Full Name", type: "text", required: true },
      { name: "institution", label: "Institution Attended", type: "text", required: true },
      { name: "matric_number", label: "Matriculation Number", type: "text", required: true },
      { name: "admission_year", label: "Year of Admission", type: "number", required: true },
      { name: "course", label: "Course of Study", type: "text", required: true },
    ],
    docs: [
      { key: "school_admission_letter", label: "School Admission Letter", required: true },
      { key: "passport_photo", label: "Passport Photograph", required: true },
    ],
  },

  // 3. CAC SERVICES
  {
    catSlug: "cac-services",
    name: "CAC Business Name Registration",
    slug: "cac-business-name-registration",
    short: "Register your sole proprietorship or partnership enterprise with CAC.",
    desc: "Complete CAC Business Name registration including name reservation, filing, Certificate of Registration, and Status Report.",
    cust: 2800000, agent: 2500000, cost: 2100000, featured: true, vtuCode: "cac-bn", vtuType: "cac_service", eta: "3 - 7 business days",
    fields: [
      { name: "proposed_name_1", label: "Proposed Business Name (Option 1)", type: "text", required: true },
      { name: "proposed_name_2", label: "Proposed Business Name (Option 2)", type: "text", required: true },
      { name: "nature_of_business", label: "Nature of Business", type: "textarea", required: true },
      { name: "business_address", label: "Full Business Address", type: "textarea", required: true },
      { name: "proprietor_nin", label: "Proprietor NIN", type: "text", required: true, pattern: "^[0-9]{11}$" },
    ],
    docs: [
      { key: "valid_id", label: "Proprietor Valid ID (NIN / Passport / Voter Card)", required: true },
      { key: "passport_photo", label: "Passport Photograph", required: true },
      { key: "signature", label: "Clear Signature on White Paper", required: true },
    ],
  },
  {
    catSlug: "cac-services",
    name: "CAC Company (Ltd) Registration",
    slug: "cac-company-ltd-registration",
    short: "Incorporate a Private Company Limited by Shares (1M Share Capital).",
    desc: "End-to-end CAC Private Limited Company incorporation including Name Reservation, MEMART, Status Report, and Certificate of Incorporation.",
    cust: 6500000, agent: 6000000, cost: 5200000, vtuCode: "cac-ltd", vtuType: "cac_service", eta: "5 - 10 business days",
    fields: [
      { name: "proposed_name_1", label: "Proposed Company Name 1", type: "text", required: true },
      { name: "proposed_name_2", label: "Proposed Company Name 2", type: "text", required: true },
      { name: "share_capital", label: "Share Capital (NGN)", type: "number", required: true, placeholder: "1000000" },
      { name: "directors_details", label: "Directors & Shareholders Details", type: "textarea", required: true },
      { name: "registered_address", label: "Registered Office Address", type: "textarea", required: true },
    ],
    docs: [
      { key: "director_ids", label: "Valid IDs of All Directors & Shareholders", required: true },
      { key: "director_signatures", label: "Signatures of Directors/Shareholders", required: true },
    ],
  },
  {
    catSlug: "cac-services",
    name: "CAC NGO / Incorporated Trustees Registration",
    slug: "cac-ngo-trustees-registration",
    short: "Register NGOs, Foundations, Churches, Clubs & Associations with CAC.",
    desc: "Full CAC Incorporated Trustees registration including name availability, newspaper publication guidance, constitution, and certificate.",
    cust: 14500000, agent: 13500000, cost: 11500000, vtuCode: "cac-ngo", vtuType: "cac_service", eta: "3 - 6 weeks",
    fields: [
      { name: "proposed_name_1", label: "Proposed Organization Name 1", type: "text", required: true },
      { name: "proposed_name_2", label: "Proposed Organization Name 2", type: "text", required: true },
      { name: "aims_objectives", label: "Aims and Objectives", type: "textarea", required: true },
      { name: "trustees_info", label: "Trustees, Chairman & Secretary Details", type: "textarea", required: true },
    ],
    docs: [
      { key: "trustee_ids", label: "IDs & Passports of Trustees", required: true },
      { key: "minutes_of_meeting", label: "Signed Minutes Appointing Trustees", required: false },
    ],
  },
  {
    catSlug: "cac-services",
    name: "CAC Annual Returns Filing",
    slug: "cac-annual-returns-filing",
    short: "File current or overdue CAC Annual Returns to keep your status Active.",
    desc: "Maintain Active compliance status on the CAC public portal by filing annual returns accurately.",
    cust: 1800000, agent: 1600000, cost: 1250000, vtuCode: "cac-annual-returns", vtuType: "cac_service", eta: "2 - 5 business days",
    fields: [
      { name: "rc_or_bn_number", label: "RC / BN / IT Number", type: "text", required: true },
      { name: "entity_name", label: "Registered Entity Name", type: "text", required: true },
      { name: "years_to_file", label: "Year(s) to File", type: "text", required: true, placeholder: "e.g. 2024, 2025" },
    ],
    docs: [{ key: "cac_certificate", label: "Existing CAC Certificate or Status Report", required: true }],
  },
  {
    catSlug: "cac-services",
    name: "CAC Search / Status Report",
    slug: "cac-search-status-report",
    short: "Official CAC entity verification, search & certified status report.",
    desc: "Verify directors, proprietors, ownership structure, and compliance status of any registered Nigerian entity.",
    cust: 750000, agent: 650000, cost: 450000, vtuCode: "cac-search", vtuType: "cac_service", eta: "2 - 24 hours",
    fields: [
      { name: "rc_or_bn_number", label: "RC / BN / IT Number", type: "text", required: true },
      { name: "entity_name", label: "Business or Company Name", type: "text", required: true },
    ],
  },

  // 4. NIMC / NIN IDENTITY SERVICES (Dedicated solely to NIN!)
  {
    catSlug: "nimc-identity",
    name: "NIN Registration Assistance",
    slug: "nin-registration",
    short: "NIMC National Identification Number pre-enrolment & center scheduling.",
    desc: "Accurate pre-enrolment form preparation and NIMC centre scheduling for new NIN enrolment.",
    cust: 300000, agent: 250000, cost: 150000, vtuCode: "nin-register", vtuType: "nin_service", eta: "24 - 48 hours",
    fields: [
      { name: "full_name", label: "Applicant Full Name", type: "text", required: true },
      { name: "date_of_birth", label: "Date of Birth", type: "date", required: true },
      { name: "state_lga", label: "State & LGA of Residence", type: "text", required: true },
      { name: "phone", label: "Phone Number", type: "tel", required: true },
    ],
    docs: [{ key: "birth_cert", label: "Birth Certificate or Declaration of Age", required: false }],
  },
  {
    catSlug: "nimc-identity",
    name: "NIN Modification (Name, Date of Birth, Phone, Address)",
    slug: "nin-modification",
    short: "Official NIMC modification for Name, Date of Birth, Phone or Address.",
    desc: "Correct errors on your NIMC NIN record (Name spelling, DOB, Phone number, or Residential Address) with tracking slip.",
    cust: 1200000, agent: 1050000, cost: 850000, vtuCode: "nin-modify", vtuType: "nin_service", eta: "3 - 14 business days",
    fields: [
      { name: "nin", label: "11-Digit NIN", type: "text", required: true, pattern: "^[0-9]{11}$" },
      { name: "modification_type", label: "Field to Modify", type: "select", required: true, options: ["Name Correction", "Date of Birth", "Phone Number", "Residential Address"] },
      { name: "current_value", label: "Current Value on NIN", type: "text", required: true },
      { name: "corrected_value", label: "Desired New Value", type: "text", required: true },
    ],
    docs: [
      { key: "supporting_doc", label: "Supporting Document (Birth Cert / Affidavit / Newspaper)", required: true },
      { key: "nin_slip", label: "Current NIN Slip", required: true },
    ],
  },
  {
    catSlug: "nimc-identity",
    name: "NIN Slip / Premium Slip Printing",
    slug: "nin-slip-printing",
    short: "Download and print official NIMC Improved or Premium QR-coded NIN Slip.",
    desc: "High-resolution official NIMC Premium / Improved NIN Slip PDF delivered ready for lamination or PVC card printing.",
    cust: 150000, agent: 100000, cost: 60000, featured: true, vtuCode: "nin-slip", vtuType: "nin_service", eta: "15 - 30 mins",
    fields: [
      { name: "nin", label: "11-Digit NIN", type: "text", required: true, pattern: "^[0-9]{11}$" },
      { name: "slip_type", label: "Slip Format", type: "select", required: true, options: ["Premium NIN Slip (QR Code)", "Improved NIN Slip", "Standard Long Slip"] },
    ],
  },
  {
    catSlug: "nimc-identity",
    name: "NIN Verification / Validation",
    slug: "nin-verification-validation",
    short: "Validate NIN records for JAMB, passport, banking or SIM linkage.",
    desc: "Resolve 'NIN Not Validated / Record Not Found' errors and generate official NIMC verification clearance.",
    cust: 200000, agent: 160000, cost: 100000, vtuCode: "nin-verify", vtuType: "nin_service", eta: "1 - 6 hours",
    fields: [
      { name: "nin", label: "11-Digit NIN", type: "text", required: true, pattern: "^[0-9]{11}$" },
      { name: "full_name", label: "Full Name", type: "text", required: true },
      { name: "purpose", label: "Validation Purpose", type: "select", required: true, options: ["JAMB Registration", "International Passport", "Bank Linkage", "General Validation"] },
    ],
  },
  {
    catSlug: "nimc-identity",
    name: "Retrieve Lost NIN",
    slug: "retrieve-lost-nin",
    short: "Recover your forgotten or misplaced 11-digit NIN and slip.",
    desc: "Lost your NIN slip and cannot access your registered SIM? Retrieve your NIN number and printable slip quickly.",
    cust: 250000, agent: 200000, cost: 120000, vtuCode: "nin-retrieve", vtuType: "nin_service", eta: "1 - 4 hours",
    fields: [
      { name: "full_name", label: "Full Name", type: "text", required: true },
      { name: "date_of_birth", label: "Date of Birth", type: "date", required: true },
      { name: "phone_used", label: "Phone Number Used During Enrolment", type: "tel", required: true },
    ],
  },

  // 5. BVN & BANKING IDENTITY (Cleanly Separated From NIMC/NIN!)
  {
    catSlug: "bvn-services",
    name: "BVN Retrieval & Verification Slip",
    slug: "bvn-retrieval",
    short: "Retrieve your Bank Verification Number (BVN) and print NIBSS slip.",
    desc: "Dedicated BVN recovery service to retrieve your 11-digit Bank Verification Number and generate a clean verification slip.",
    cust: 200000, agent: 160000, cost: 100000, vtuCode: "bvn-retrieve", vtuType: "bvn_service", eta: "1 - 4 hours",
    fields: [
      { name: "full_name", label: "Full Name", type: "text", required: true },
      { name: "date_of_birth", label: "Date of Birth", type: "date", required: true },
      { name: "phone", label: "Registered Bank Phone Number", type: "tel", required: true },
    ],
  },
  {
    catSlug: "bvn-services",
    name: "BVN Modification Assistance",
    slug: "bvn-modification",
    short: "Documentation prep & guidance for BVN name, DOB or phone update.",
    desc: "Complete bank letter preparation, affidavit/supporting document review, and NIBSS/bank alignment support for BVN updates.",
    cust: 500000, agent: 420000, cost: 250000, vtuCode: "bvn-modify", vtuType: "bvn_service", eta: "24 - 48 hours",
    fields: [
      { name: "bvn", label: "11-Digit BVN", type: "text", required: true, pattern: "^[0-9]{11}$" },
      { name: "bank_name", label: "Enrolling Bank Name", type: "text", required: true },
      { name: "modification_details", label: "Fields to Update (Name / DOB / Phone)", type: "textarea", required: true },
    ],
    docs: [
      { key: "nin_slip", label: "NIN Slip", required: true },
      { key: "supporting_doc", label: "Birth Certificate or Sworn Affidavit", required: true },
    ],
  },
  {
    catSlug: "bvn-services",
    name: "BVN–NIN Linkage & Compliance Check",
    slug: "bvn-nin-validation",
    short: "Verify BVN–NIN alignment to resolve CBN bank account restrictions.",
    desc: "Cross-check name, date of birth, and phone matching between your BVN and NIN records for smooth bank compliance.",
    cust: 150000, agent: 120000, cost: 70000, vtuCode: "bvn-nin-check", vtuType: "bvn_service", eta: "30 - 90 mins",
    fields: [
      { name: "bvn", label: "11-Digit BVN", type: "text", required: true, pattern: "^[0-9]{11}$" },
      { name: "nin", label: "11-Digit NIN", type: "text", required: true, pattern: "^[0-9]{11}$" },
    ],
  },

  // 6. GOVERNMENT & TRAVEL
  {
    catSlug: "government-services",
    name: "TIN Registration / Retrieval",
    slug: "tin-registration-retrieval",
    short: "FIRS / JTB Tax Identification Number (Individual or Business) & PDF.",
    desc: "Fast processing or retrieval of your official JTB/FIRS Tax Identification Number (TIN) certificate in PDF.",
    cust: 450000, agent: 380000, cost: 250000, vtuCode: "tin-service", vtuType: "gov_service", eta: "1 - 24 hours",
    fields: [
      { name: "tin_type", label: "TIN Category", type: "select", required: true, options: ["Individual (NIN/BVN)", "Registered Business / Company (CAC)"] },
      { name: "full_or_business_name", label: "Full Name or Registered Business Name", type: "text", required: true },
      { name: "id_number", label: "NIN or CAC RC/BN Number", type: "text", required: true },
      { name: "email", label: "Email Address", type: "email", required: true },
    ],
    docs: [{ key: "supporting_doc", label: "NIN Slip or CAC Certificate", required: true }],
  },
  {
    catSlug: "government-services",
    name: "International Passport Application Assistance",
    slug: "international-passport-assistance",
    short: "NIS Nigerian International Passport online form, payment & capture slot.",
    desc: "Accurate NIS Passport online application (32/64 pages, 5/10 years), NIN alignment verification, and capture appointment scheduling.",
    cust: 1000000, agent: 850000, cost: 500000, vtuCode: "nis-passport", vtuType: "gov_service", eta: "2 - 6 hours",
    fields: [
      { name: "application_type", label: "Application Type", type: "select", required: true, options: ["Fresh Application", "Renewal / Reissue", "Data Correction"] },
      { name: "booklet_type", label: "Booklet Type", type: "select", required: true, options: ["32 Pages (5 Years)", "64 Pages (5 Years)", "64 Pages (10 Years)"] },
      { name: "nin", label: "11-Digit NIN", type: "text", required: true, pattern: "^[0-9]{11}$" },
      { name: "preferred_office", label: "Preferred Immigration Office / State", type: "text", required: true },
    ],
    docs: [
      { key: "nin_slip", label: "NIN Slip", required: true },
      { key: "birth_cert", label: "Birth Certificate / NPC Attestation", required: true },
    ],
  },
  {
    catSlug: "government-services",
    name: "NYSC Registration Assistance",
    slug: "nysc-registration-assistance",
    short: "Online NYSC mobilization registration, biometric prep & Green Card.",
    desc: "Error-free NYSC mobilization portal registration, senate list verification, and Green Card PDF delivery.",
    cust: 400000, agent: 320000, cost: 200000, vtuCode: "nysc-register", vtuType: "gov_service", eta: "1 - 3 hours",
    fields: [
      { name: "institution", label: "Graduating Institution", type: "text", required: true },
      { name: "matric_number", label: "Matriculation Number", type: "text", required: true },
      { name: "jamb_reg", label: "JAMB Registration Number", type: "text", required: true },
      { name: "nin", label: "11-Digit NIN", type: "text", required: true, pattern: "^[0-9]{11}$" },
    ],
    docs: [
      { key: "passport_photo", label: "White-Background Passport Photo", required: true },
      { key: "statement_of_result", label: "Statement of Result / Notification", required: true },
    ],
  },
  {
    catSlug: "government-services",
    name: "NYSC Call-Up Letter Printing",
    slug: "nysc-call-up-letter-printing",
    short: "Download and format your official NYSC Orientation Camp Call-Up Letter.",
    desc: "Fast retrieval and print-ready PDF delivery of your NYSC Call-Up Letter & Addendum.",
    cust: 100000, agent: 75000, cost: 30000, vtuCode: "nysc-callup", vtuType: "gov_service", eta: "15 - 30 mins",
    fields: [
      { name: "nysc_email", label: "NYSC Portal Email", type: "email", required: true },
      { name: "call_up_or_state_code", label: "NYSC Reference / Portal Note", type: "text", required: true },
    ],
  },

  // 7. ADMISSIONS & DIGITAL CERTIFICATES
  {
    catSlug: "admissions",
    name: "Post-UTME Forms (All Institutions)",
    slug: "post-utme-forms",
    short: "University & Polytechnic Post-UTME screening form registration.",
    desc: "Complete Post-UTME screening filing for UNILAG, UNIPORT, UNN, UI, OAU, ABU, LASU, FUTO, RSUST, and all Nigerian institutions.",
    cust: 350000, agent: 280000, cost: 200000, vtuCode: "post-utme", vtuType: "admission_service", eta: "1 - 3 hours",
    fields: [
      { name: "institution", label: "Target Institution", type: "text", required: true },
      { name: "jamb_reg", label: "JAMB Registration Number", type: "text", required: true },
      { name: "jamb_score", label: "UTME Score", type: "number", required: true },
      { name: "course", label: "Course of Choice", type: "text", required: true },
    ],
    docs: [
      { key: "jamb_slip", label: "JAMB Result Slip", required: true },
      { key: "olevel_result", label: "WAEC/NECO Result", required: true },
      { key: "passport_photo", label: "Passport Photograph", required: true },
    ],
  },
  {
    catSlug: "admissions",
    name: "University / Polytechnic Application Forms",
    slug: "university-polytechnic-application-forms",
    short: "Part-Time, Pre-Degree, JUPEB, IJMB, HND, Postgraduate & Nursing forms.",
    desc: "Online admission application processing for Part-Time, HND, JUPEB, Postgraduate, and College of Nursing programmes.",
    cust: 400000, agent: 320000, cost: 200000, vtuCode: "uni-poly-form", vtuType: "admission_service", eta: "2 - 6 hours",
    fields: [
      { name: "institution", label: "Institution Name", type: "text", required: true },
      { name: "programme_level", label: "Programme Type", type: "select", required: true, options: ["Part-Time / Weekend", "HND", "Pre-Degree / JUPEB / IJMB", "Postgraduate (PGD/MSc/PhD)", "Nursing / Health Tech"] },
      { name: "course", label: "Desired Programme", type: "text", required: true },
    ],
    docs: [
      { key: "credentials", label: "Academic Credentials / Transcripts", required: true },
      { key: "passport_photo", label: "Passport Photograph", required: true },
    ],
  },
  {
    catSlug: "admissions",
    name: "School Fee & Remita Payment Assistance",
    slug: "school-fee-payment-assistance",
    short: "Acceptance fees, tuition, hostel & Remita RRR invoice settlement.",
    desc: "Safe generation and payment of university Remita RRR invoices, acceptance fees, and tuition receipts.",
    cust: 250000, agent: 200000, cost: 100000, vtuCode: "school-fee-rrr", vtuType: "admission_service", eta: "30 - 90 mins",
    fields: [
      { name: "institution", label: "Institution", type: "text", required: true },
      { name: "matric_or_jamb", label: "Matric / JAMB Number", type: "text", required: true },
      { name: "rrr_number", label: "Remita RRR (if already generated)", type: "text", required: false },
      { name: "payment_purpose", label: "Payment Purpose", type: "text", required: true, placeholder: "Acceptance Fee / Tuition" },
    ],
    docs: [{ key: "invoice", label: "School Portal Fee Invoice (Optional)", required: false }],
  },
  {
    catSlug: "admissions",
    name: "WAEC Digital Certificate",
    slug: "waec-digital-certificate",
    short: "Access, verify and download your official WAEC Digital Certificate PDF.",
    desc: "Retrieve your authentic WAEC Digital Certificate directly from the WAEC Digital Certificate platform.",
    cust: 850000, agent: 780000, cost: 650000, vtuCode: "waec-digicert", vtuType: "admission_service", eta: "1 - 6 hours",
    fields: [
      { name: "exam_number", label: "WAEC Examination Number", type: "text", required: true },
      { name: "exam_year", label: "Exam Year", type: "number", required: true },
      { name: "exam_type", label: "Exam Diet", type: "select", required: true, options: ["May/June (School)", "Nov/Dec (Private/GCE)"] },
    ],
  },
  {
    catSlug: "admissions",
    name: "NECO Digital Certificate",
    slug: "neco-digital-certificate",
    short: "Retrieve and download your official NECO Digital Certificate PDF.",
    desc: "Official retrieval and verification of your NECO SSCE or BECE digital certificate.",
    cust: 850000, agent: 780000, cost: 650000, vtuCode: "neco-digicert", vtuType: "admission_service", eta: "1 - 6 hours",
    fields: [
      { name: "exam_number", label: "NECO Examination Number", type: "text", required: true },
      { name: "exam_year", label: "Exam Year", type: "number", required: true },
    ],
  },
  {
    catSlug: "admissions",
    name: "NABTEB Digital Certificate",
    slug: "nabteb-digital-certificate",
    short: "Retrieve and download your official NABTEB Digital Certificate.",
    desc: "Official assistance accessing and downloading your verified NABTEB digital certificate.",
    cust: 850000, agent: 780000, cost: 650000, vtuCode: "nabteb-digicert", vtuType: "admission_service", eta: "1 - 6 hours",
    fields: [
      { name: "exam_number", label: "NABTEB Examination Number", type: "text", required: true },
      { name: "exam_year", label: "Exam Year", type: "number", required: true },
    ],
  },

  // 8. TELECOM & UTILITY BILLS
  {
    catSlug: "telecom-bills",
    name: "Airtime Top-Up (MTN, Airtel, Glo, 9mobile)",
    slug: "airtime-topup",
    short: "Instant VTU airtime recharge for all Nigerian networks with agent discount.",
    desc: "Instant airtime top-up for MTN, Airtel, Glo and 9mobile delivered straight to any Nigerian phone number.",
    cust: 10000, agent: 9800, cost: 9600, auto: true, vtuCode: "airtime", vtuType: "airtime", eta: "Instant",
    fields: [
      { name: "network", label: "Mobile Network", type: "select", required: true, options: ["mtn", "airtel", "glo", "9mobile"] },
      { name: "phone", label: "Recipient Phone Number", type: "tel", required: true, placeholder: "08012345678", pattern: "^0[789][01][0-9]{8}$" },
      { name: "amount_ngn", label: "Amount (NGN)", type: "number", required: true, placeholder: "500" },
    ],
  },
  {
    catSlug: "telecom-bills",
    name: "Data Bundles (MTN, Airtel, Glo, 9mobile)",
    slug: "data-bundles",
    short: "Cheap SME, Corporate Gifting & Direct data plans fetched live from VTU.",
    desc: "Browse live MTN, Airtel, Glo and 9mobile data plans with instant automatic delivery.",
    cust: 50000, agent: 47500, cost: 45000, featured: true, auto: true, vtuCode: "data", vtuType: "data", eta: "Instant",
    fields: [
      { name: "network", label: "Mobile Network", type: "select", required: true, options: ["mtn", "airtel", "glo", "9mobile"] },
      { name: "plan_code", label: "Data Plan", type: "data_plan", required: true },
      { name: "phone", label: "Recipient Phone Number", type: "tel", required: true, placeholder: "08012345678", pattern: "^0[789][01][0-9]{8}$" },
    ],
  },
  {
    catSlug: "telecom-bills",
    name: "Electricity Bill Payment (Prepaid & Postpaid)",
    slug: "electricity-bill-payment",
    short: "Instant electricity tokens for all Nigerian DisCos with meter verification.",
    desc: "Pay Prepaid or Postpaid electricity bills across IKEDC, EKEDC, AEDC, IBEDC, PHED, JED, KAEDCO, KEDCO, EEDC, BEDC, YEDC & Aba Power.",
    cust: 100000, agent: 98500, cost: 97500, auto: true, vtuCode: "electricity", vtuType: "electricity", eta: "Instant",
    fields: [
      { name: "disco", label: "Electricity DisCo", type: "select", required: true, options: ["ikeja-electric", "eko-electric", "abuja-electric", "ibadan-electric", "portharcourt-electric", "jos-electric", "kaduna-electric", "kano-electric", "enugu-electric", "benin-electric", "yola-electric", "aba-electric"] },
      { name: "meter_type", label: "Meter Type", type: "select", required: true, options: ["prepaid", "postpaid"] },
      { name: "meter_number", label: "Meter Number", type: "text", required: true },
      { name: "amount_ngn", label: "Amount (NGN)", type: "number", required: true, placeholder: "5000" },
      { name: "phone", label: "Customer Phone Number", type: "tel", required: true },
    ],
  },
  {
    catSlug: "telecom-bills",
    name: "Cable TV Subscription (DStv, GOtv, Startimes)",
    slug: "cable-tv-subscription",
    short: "Renew DStv, GOtv & Startimes bouquets instantly with IUC verification.",
    desc: "Instant Cable TV bouquet renewal with live smartcard/IUC customer name verification before checkout.",
    cust: 350000, agent: 343000, cost: 338000, auto: true, vtuCode: "cable", vtuType: "cable", eta: "Instant",
    fields: [
      { name: "provider", label: "Cable Provider", type: "select", required: true, options: ["dstv", "gotv", "startimes"] },
      { name: "smartcard_number", label: "Smartcard / IUC Number", type: "text", required: true },
      { name: "bouquet_code", label: "Bouquet / Package", type: "cable_plan", required: true },
      { name: "phone", label: "Customer Phone Number", type: "tel", required: true },
    ],
  },

  // 9. OFFICE SERVICES
  {
    catSlug: "office-services",
    name: "Document Typing & Formatting",
    slug: "document-typing",
    short: "Fast, accurate typing of letters, projects, manuscripts, and tables.",
    desc: "Upload handwritten notes or scanned pages; receive cleanly formatted Word (.docx) and PDF files.",
    cust: 150000, agent: 120000, cost: 50000, eta: "2 - 12 hours",
    fields: [
      { name: "page_count", label: "Estimated Page Count", type: "number", required: true },
      { name: "output_format", label: "Preferred Output Format", type: "select", required: true, options: ["PDF + Word (.docx)", "PDF Only", "Word (.docx) Only"] },
      { name: "instructions", label: "Formatting Instructions", type: "textarea", required: true },
    ],
    docs: [{ key: "source_document", label: "Handwritten / Scanned Source File", required: true }],
  },
  {
    catSlug: "office-services",
    name: "Document Printing & Delivery / Pickup",
    slug: "document-printing",
    short: "Crisp black-and-white or full-color printing ready for pickup or dispatch.",
    desc: "Upload PDF or Word documents for high-quality printing, spiral binding, and pickup or rider delivery.",
    cust: 100000, agent: 80000, cost: 35000, eta: "1 - 4 hours",
    fields: [
      { name: "print_type", label: "Print Type", type: "select", required: true, options: ["Black & White", "Full Color", "Spiral Bound Color"] },
      { name: "copies", label: "Number of Copies", type: "number", required: true },
      { name: "delivery_address", label: "Pickup or Delivery Address", type: "textarea", required: true },
    ],
    docs: [{ key: "print_file", label: "Document to Print (PDF / Image)", required: true }],
  },
  {
    catSlug: "office-services",
    name: "Professional CV / Resume Writing",
    slug: "cv-writing",
    short: "ATS-friendly Nigerian & international CV + Cover Letter crafted by experts.",
    desc: "Stand out to employers and scholarship boards with a tailored, ATS-optimized CV delivered in editable Word and PDF formats.",
    cust: 500000, agent: 400000, cost: 200000, eta: "12 - 24 hours",
    fields: [
      { name: "target_role", label: "Target Job Role / Industry", type: "text", required: true },
      { name: "experience_level", label: "Career Level", type: "select", required: true, options: ["Entry Level / NYSC", "Mid-Level (2-5 yrs)", "Senior / Executive", "Academic / Scholarship"] },
      { name: "career_summary", label: "Education, Work History & Skills", type: "textarea", required: true },
    ],
    docs: [{ key: "old_cv", label: "Existing CV (Optional)", required: false }],
  },
];

export const FALLBACK_SERVICES: ServiceRecord[] = SERVICE_SPECS.map((s, idx) => {
  const cat = catBySlug[s.catSlug];
  return {
    id: `svc-${s.slug}`,
    category_id: cat.id,
    name: s.name,
    slug: s.slug,
    short_description: s.short,
    description: s.desc,
    customer_price_kobo: s.cust,
    agent_price_kobo: s.agent,
    cost_price_kobo: s.cost,
    is_available: true,
    is_featured: Boolean(s.featured),
    fulfilment_type: s.auto ? "automatic" : "manual",
    allow_manual_fallback: Boolean(s.fallback),
    vtu_provider_code: s.vtuCode ?? null,
    vtu_service_type: s.vtuType ?? null,
    image_url: `/images/cards/${s.slug}.svg`,
    form_schema: s.fields,
    required_documents: s.docs || [],
    estimated_time: s.eta,
    sort_order: idx + 1,
    created_at: nowIso,
    updated_at: nowIso,
    category: {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon,
    },
  };
});
