import fs from "fs";
import path from "path";

const outDir = path.join(process.cwd(), "public", "images", "cards");
fs.mkdirSync(outDir, { recursive: true });

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const THEMES = {
  waec: {
    bg1: "#0f2c6b",
    bg2: "#1e40af",
    accent: "#fbbf24",
    badge: "WAEC",
    emblem: "WAEC",
    pillBg: "#fef3c7",
    pillText: "#92400e",
  },
  neco: {
    bg1: "#064e3b",
    bg2: "#047857",
    accent: "#6ee7b7",
    badge: "NECO",
    emblem: "NECO",
    pillBg: "#d1fae5",
    pillText: "#065f46",
  },
  nabteb: {
    bg1: "#1e293b",
    bg2: "#334155",
    accent: "#38bdf8",
    badge: "NABTEB",
    emblem: "NABTEB",
    pillBg: "#e0f2fe",
    pillText: "#075985",
  },
  nbais: {
    bg1: "#134e4a",
    bg2: "#0f766e",
    accent: "#fcd34d",
    badge: "NBAIS",
    emblem: "NBAIS",
    pillBg: "#fef3c7",
    pillText: "#92400e",
  },
  jamb: {
    bg1: "#052e16",
    bg2: "#166534",
    accent: "#f59e0b",
    badge: "JAMB",
    emblem: "JAMB",
    pillBg: "#dcfce7",
    pillText: "#166534",
  },
  cac: {
    bg1: "#042f2e",
    bg2: "#065f46",
    accent: "#f59e0b",
    badge: "CAC · RC / BN",
    emblem: "CAC",
    pillBg: "#fef3c7",
    pillText: "#92400e",
  },
  nimc: {
    bg1: "#064e3b",
    bg2: "#059669",
    accent: "#fde68a",
    badge: "NIMC · NIN",
    emblem: "NIN",
    pillBg: "#ecfdf5",
    pillText: "#065f46",
  },
  bvn: {
    bg1: "#0f172a",
    bg2: "#1d4ed8",
    accent: "#93c5fd",
    badge: "NIBSS · BVN",
    emblem: "BVN",
    pillBg: "#dbeafe",
    pillText: "#1e3a8a",
  },
  gov: {
    bg1: "#064e3b",
    bg2: "#115e59",
    accent: "#fbbf24",
    badge: "GOV · TRAVEL",
    emblem: "NG",
    pillBg: "#fef3c7",
    pillText: "#92400e",
  },
  admissions: {
    bg1: "#1e1b4b",
    bg2: "#3730a3",
    accent: "#fbbf24",
    badge: "ADMISSIONS",
    emblem: "UNI",
    pillBg: "#e0e7ff",
    pillText: "#312e81",
  },
  telecom: {
    bg1: "#064e3b",
    bg2: "#0f766e",
    accent: "#facc15",
    badge: "MTN · AIRTEL · GLO · 9MOBILE",
    emblem: "4G/5G",
    pillBg: "#fef9c3",
    pillText: "#854d0e",
  },
  power: {
    bg1: "#1c1917",
    bg2: "#78350f",
    accent: "#fbbf24",
    badge: "DISCO · PREPAID / POSTPAID",
    emblem: "POWER",
    pillBg: "#fef3c7",
    pillText: "#92400e",
  },
  cable: {
    bg1: "#0c4a6e",
    bg2: "#0369a1",
    accent: "#38bdf8",
    badge: "DSTV · GOTV · STARTIMES",
    emblem: "TV",
    pillBg: "#e0f2fe",
    pillText: "#075985",
  },
  office: {
    bg1: "#1e293b",
    bg2: "#0f766e",
    accent: "#a7f3d0",
    badge: "OFFICE · PRO",
    emblem: "DOCS",
    pillBg: "#d1fae5",
    pillText: "#065f46",
  },
};

function renderTelecomLogos(theme) {
  if (theme !== "telecom") return "";
  return `
  <g transform="translate(56, 368)">
    <rect x="0" y="0" width="76" height="36" rx="10" fill="#facc15"/>
    <text x="38" y="23" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="#111827">MTN</text>
    <rect x="88" y="0" width="84" height="36" rx="10" fill="#dc2626"/>
    <text x="130" y="23" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="#ffffff">airtel</text>
    <rect x="184" y="0" width="70" height="36" rx="10" fill="#16a34a"/>
    <text x="219" y="23" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="15" font-weight="800" fill="#ffffff">glo</text>
    <rect x="266" y="0" width="94" height="36" rx="10" fill="#064e3b" stroke="#84cc16" stroke-width="1.5"/>
    <text x="313" y="23" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="700" fill="#bef264">9mobile</text>
  </g>`;
}

function renderCableLogos(theme) {
  if (theme !== "cable") return "";
  return `
  <g transform="translate(56, 368)">
    <rect x="0" y="0" width="90" height="36" rx="10" fill="#0284c7"/>
    <text x="45" y="23" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="#ffffff">DStv</text>
    <rect x="102" y="0" width="90" height="36" rx="10" fill="#16a34a"/>
    <text x="147" y="23" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="#ffffff">GOtv</text>
    <rect x="204" y="0" width="116" height="36" rx="10" fill="#ea580c"/>
    <text x="262" y="23" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="14" font-weight="800" fill="#ffffff">StarTimes</text>
  </g>`;
}

function renderEmblem(t) {
  return `
  <g transform="translate(612, 162)">
    <circle cx="72" cy="72" r="70" fill="rgba(255,255,255,0.10)" stroke="${t.accent}" stroke-opacity="0.7" stroke-width="2.5"/>
    <circle cx="72" cy="72" r="56" fill="rgba(255,255,255,0.08)" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="6 4"/>
    <text x="72" y="79" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="${t.emblem.length > 4 ? 21 : 26}" font-weight="900" letter-spacing="1" fill="#ffffff">${esc(t.emblem)}</text>
  </g>`;
}

function wrapTitle(title) {
  if (title.length <= 20) return [title, ""];
  const words = title.split(" ");
  let l1 = "";
  let l2 = "";
  for (const w of words) {
    if ((l1 + " " + w).trim().length <= 20) l1 = (l1 + " " + w).trim();
    else l2 = (l2 + " " + w).trim();
  }
  return [l1, l2];
}

function makeCardSvg({ slug, theme, title, subtitle, tag, modeLabel }) {
  const t = THEMES[theme];
  const [line1, line2] = wrapTitle(title);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" fill="none">
  <defs>
    <linearGradient id="bg_${slug}" x1="0" y1="0" x2="800" y2="500" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="glass_${slug}" x1="30" y1="30" x2="770" y2="470" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.14"/>
    </linearGradient>
    <linearGradient id="sheen_${slug}" x1="0" y1="0" x2="500" y2="500" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.30"/>
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <rect width="800" height="500" fill="url(#bg_${slug})"/>
  <circle cx="710" cy="80" r="190" fill="${t.accent}" fill-opacity="0.18"/>
  <circle cx="90" cy="450" r="170" fill="#ffffff" fill-opacity="0.08"/>

  <rect x="28" y="28" width="744" height="444" rx="28" fill="url(#glass_${slug})" stroke="#ffffff" stroke-opacity="0.36" stroke-width="1.5"/>
  <path d="M28 56 C28 40 40 28 56 28 H490 L260 472 H56 C40 472 28 460 28 444 V56 Z" fill="url(#sheen_${slug})"/>

  <rect x="56" y="56" width="${Math.max(120, t.badge.length * 10.5 + 32)}" height="34" rx="17" fill="${t.pillBg}"/>
  <text x="72" y="78" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="800" letter-spacing="0.8" fill="${t.pillText}">${esc(t.badge)}</text>

  <rect x="578" y="56" width="164" height="34" rx="17" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.3)" stroke-width="1"/>
  <text x="660" y="78" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff">${esc(modeLabel)}</text>

  <text x="56" y="174" font-family="Inter, system-ui, sans-serif" font-size="38" font-weight="800" fill="#ffffff" letter-spacing="-0.8">${esc(line1)}</text>
  ${line2 ? `<text x="56" y="222" font-family="Inter, system-ui, sans-serif" font-size="36" font-weight="800" fill="${t.accent}" letter-spacing="-0.6">${esc(line2)}</text>` : ""}

  <text x="56" y="${line2 ? 272 : 228}" font-family="Inter, system-ui, sans-serif" font-size="19" font-weight="500" fill="rgba(255,255,255,0.88)">${esc(subtitle)}</text>

  <rect x="56" y="${line2 ? 300 : 260}" width="${Math.min(480, Math.max(190, tag.length * 10.5 + 36))}" height="38" rx="12" fill="rgba(0,0,0,0.28)" stroke="${t.accent}" stroke-opacity="0.5" stroke-width="1"/>
  <text x="74" y="${line2 ? 325 : 285}" font-family="Inter, system-ui, sans-serif" font-size="15" font-weight="700" fill="${t.accent}">${esc(tag)}</text>

  ${renderEmblem(t)}
  ${renderTelecomLogos(theme)}
  ${renderCableLogos(theme)}

  <line x1="56" y1="426" x2="744" y2="426" stroke="#ffffff" stroke-opacity="0.16"/>
  <text x="56" y="452" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="600" fill="rgba(255,255,255,0.72)">EmbassyHub · Verified Digital Services &amp; API</text>
  <text x="744" y="452" text-anchor="end" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="700" fill="${t.accent}">₦ Naira Wallet</text>
</svg>`;
}

const CARDS = [
  // Exam Pins
  { slug: "waec-result-checker-pin", theme: "waec", title: "WAEC Scratch Card", subtitle: "WASSCE Result Checker PIN & Serial", tag: "Instant e-PIN Delivery", modeLabel: "INSTANT VTU" },
  { slug: "neco-result-checker-pin", theme: "neco", title: "NECO Result Token", subtitle: "Official SSCE & BECE Result Checker", tag: "Instant Token + Serial", modeLabel: "INSTANT VTU" },
  { slug: "nabteb-result-checker-pin", theme: "nabteb", title: "NABTEB Scratch Card", subtitle: "Technical & Business Exam Result PIN", tag: "Instant e-PIN Delivery", modeLabel: "INSTANT VTU" },
  { slug: "nbais-result-checker-pin", theme: "nbais", title: "NBAIS Scratch Card", subtitle: "Arabic & Islamic Studies Result PIN", tag: "Instant e-PIN Delivery", modeLabel: "INSTANT VTU" },
  { slug: "waec-gce-pin", theme: "waec", title: "WAEC GCE Reg PIN", subtitle: "Private Candidate Registration e-PIN", tag: "Official Registration PIN", modeLabel: "INSTANT VTU" },

  // JAMB Services
  { slug: "jamb-epin-utme-no-mock", theme: "jamb", title: "JAMB e-PIN (UTME Without Mock)", subtitle: "Official UTME Registration e-PIN", tag: "Standard UTME · No Mock", modeLabel: "INSTANT VTU" },
  { slug: "jamb-epin-utme-with-mock", theme: "jamb", title: "JAMB e-PIN (UTME With Mock)", subtitle: "UTME Registration + Official Mock Exam", tag: "Includes JAMB Mock Exam", modeLabel: "INSTANT VTU" },
  { slug: "jamb-epin-direct-entry", theme: "jamb", title: "JAMB e-PIN (Direct Entry)", subtitle: "For OND, HND, NCE, JUPEB & IJMB", tag: "Direct Entry Registration", modeLabel: "INSTANT VTU" },
  { slug: "jamb-epin-trial-mock", theme: "jamb", title: "JAMB Trial-Testing Mock e-PIN", subtitle: "Practice Mock e-PIN for Candidates", tag: "Trial-Testing Mock Exam", modeLabel: "INSTANT VTU" },
  { slug: "jamb-original-result-printing", theme: "jamb", title: "JAMB Original Result Printing", subtitle: "Official Colored Result Slip with Photo", tag: "PDF Delivered to Dashboard", modeLabel: "STAFF / API" },
  { slug: "jamb-admission-letter-printing", theme: "jamb", title: "JAMB Admission Letter Printing", subtitle: "Candidate & Institution Clearance Copies", tag: "Official CAPS Admission PDF", modeLabel: "STAFF / API" },
  { slug: "jamb-olevel-upload", theme: "jamb", title: "JAMB O'Level Upload", subtitle: "Upload WAEC / NECO / NABTEB to CAPS", tag: "1 or 2 Sittings · CAPS Sync", modeLabel: "STAFF / API" },
  { slug: "jamb-change-of-course-institution", theme: "jamb", title: "Change of Course / Institution", subtitle: "Data Correction & Confirmation Slip", tag: "1st & 2nd Choice Updates", modeLabel: "STAFF / API" },
  { slug: "jamb-check-admission-status", theme: "jamb", title: "Check JAMB Admission Status", subtitle: "Live CAPS Status Check & Screenshot", tag: "Verified CAPS Status Report", modeLabel: "STAFF / API" },
  { slug: "jamb-olevel-result-screenshot", theme: "jamb", title: "O'Level Result Screenshot", subtitle: "Proof of Uploaded Grades on JAMB CAPS", tag: "Screening Clearance Proof", modeLabel: "STAFF / API" },
  { slug: "jamb-retrieve-reg-number", theme: "jamb", title: "Retrieve JAMB Reg Number", subtitle: "Recover Lost Registration Number (Any Year)", tag: "Fast Candidate Lookup", modeLabel: "STAFF / API" },
  { slug: "jamb-retrieve-profile-code", theme: "jamb", title: "Retrieve JAMB Profile Code", subtitle: "Recover Your 10-Digit JAMB Profile Code", tag: "NIN-Linked Code Retrieval", modeLabel: "STAFF / API" },
  { slug: "jamb-retrieve-phone-email", theme: "jamb", title: "Retrieve Phone / Email", subtitle: "Recover Linked JAMB Portal Contact", tag: "e-Facility Account Lookup", modeLabel: "STAFF / API" },
  { slug: "jamb-password-reset", theme: "jamb", title: "JAMB Password Reset", subtitle: "Restore Access to JAMB e-Facility Portal", tag: "Account Recovery Help", modeLabel: "STAFF / API" },
  { slug: "jamb-otp-by-email", theme: "jamb", title: "JAMB OTP by Email", subtitle: "CAPS Authentication Code Retrieval", tag: "Email Verification Support", modeLabel: "STAFF / API" },
  { slug: "jamb-transfer-approval-accept-admission", theme: "jamb", title: "Transfer Approval / Accept Admission", subtitle: "Accept Admission or Approve Programme Transfer", tag: "Urgent CAPS Action", modeLabel: "STAFF / API" },
  { slug: "jamb-print-indemnity-form", theme: "jamb", title: "Print JAMB Indemnity Form", subtitle: "Official Indemnity Form Preparation", tag: "Ready-to-Sign PDF", modeLabel: "STAFF / API" },
  { slug: "jamb-reprinting", theme: "jamb", title: "JAMB Slip Reprinting", subtitle: "UTME Exam Schedule, Venue & Seat Slip", tag: "Print-Ready PDF Slip", modeLabel: "STAFF / API" },
  { slug: "jamb-regularisation", theme: "jamb", title: "JAMB Regularisation", subtitle: "Late Entry Mobilization & NYSC Record Sync", tag: "Full Institutional Filing", modeLabel: "STAFF / API" },

  // CAC
  { slug: "cac-business-name-registration", theme: "cac", title: "CAC Business Name Registration", subtitle: "Sole Proprietorship & Partnership Filing", tag: "Certificate + Status Report", modeLabel: "STAFF / API" },
  { slug: "cac-company-ltd-registration", theme: "cac", title: "CAC Company (Ltd) Registration", subtitle: "Private Limited Liability Incorporation", tag: "MEMART + Certificate + TIN", modeLabel: "STAFF / API" },
  { slug: "cac-ngo-trustees-registration", theme: "cac", title: "CAC NGO / Trustees Registration", subtitle: "Foundations, Churches, Clubs & Associations", tag: "Incorporated Trustees", modeLabel: "STAFF / API" },
  { slug: "cac-annual-returns-filing", theme: "cac", title: "CAC Annual Returns Filing", subtitle: "Keep Your Entity Status Active on Portal", tag: "Compliance Filing", modeLabel: "STAFF / API" },
  { slug: "cac-search-status-report", theme: "cac", title: "CAC Search / Status Report", subtitle: "Certified Entity Verification & Extract", tag: "Official CAC Verification", modeLabel: "STAFF / API" },

  // NIMC / NIN
  { slug: "nin-registration", theme: "nimc", title: "NIN Enrolment Assistance", subtitle: "Pre-Enrolment & NIMC Center Scheduling", tag: "New NIN Registration", modeLabel: "STAFF / API" },
  { slug: "nin-modification", theme: "nimc", title: "NIN Modification (Name / DOB / Phone)", subtitle: "Official NIMC Data Correction Service", tag: "Name · Date of Birth · Address", modeLabel: "STAFF / API" },
  { slug: "nin-slip-printing", theme: "nimc", title: "NIN Premium / Improved Slip", subtitle: "Official QR-Coded Plastic-Ready NIN Slip", tag: "High-Res PDF Printout", modeLabel: "STAFF / API" },
  { slug: "nin-verification-validation", theme: "nimc", title: "NIN Verification & Validation", subtitle: "Fix Record Not Found & Validate Clearance", tag: "JAMB · Passport · Bank Sync", modeLabel: "STAFF / API" },
  { slug: "retrieve-lost-nin", theme: "nimc", title: "Retrieve Lost NIN", subtitle: "Recover Forgotten 11-Digit NIN & Slip", tag: "Fast Identity Recovery", modeLabel: "STAFF / API" },

  // BVN Services (Separate Category!)
  { slug: "bvn-retrieval", theme: "bvn", title: "BVN Retrieval & Slip", subtitle: "Recover Forgotten Bank Verification Number", tag: "NIBSS Verification Printout", modeLabel: "STAFF / API" },
  { slug: "bvn-modification", theme: "bvn", title: "BVN Modification Assistance", subtitle: "Name, DOB & Phone Update Documentation", tag: "Bank Alignment Support", modeLabel: "STAFF / API" },
  { slug: "bvn-nin-validation", theme: "bvn", title: "BVN–NIN Linkage Check", subtitle: "Align BVN & NIN Records for Banking", tag: "CBN Compliance Check", modeLabel: "STAFF / API" },

  // Government & Travel
  { slug: "tin-registration-retrieval", theme: "gov", title: "TIN Registration / Retrieval", subtitle: "FIRS & JTB Individual or Corporate TIN", tag: "Official TIN Certificate", modeLabel: "STAFF / API" },
  { slug: "international-passport-assistance", theme: "gov", title: "International Passport Assistance", subtitle: "NIS Online Form, Payment & Biometric Slot", tag: "32 & 64 Pages · Fresh/Renewal", modeLabel: "STAFF / API" },
  { slug: "nysc-registration-assistance", theme: "gov", title: "NYSC Mobilization Registration", subtitle: "Senate List Check & Green Card Printing", tag: "Prospective Corps Members", modeLabel: "STAFF / API" },
  { slug: "nysc-call-up-letter-printing", theme: "gov", title: "NYSC Call-Up Letter Printing", subtitle: "Orientation Camp Call-Up & Addendum PDF", tag: "Clean Print-Ready PDF", modeLabel: "STAFF / API" },

  // Admissions & Digital Certificates
  { slug: "post-utme-forms", theme: "admissions", title: "Post-UTME Screening Forms", subtitle: "All Nigerian Universities & Polytechnics", tag: "Error-Free Online Filing", modeLabel: "STAFF / API" },
  { slug: "university-polytechnic-application-forms", theme: "admissions", title: "Admission Application Forms", subtitle: "Part-Time, HND, JUPEB, PG & Nursing", tag: "Nationwide Institutions", modeLabel: "STAFF / API" },
  { slug: "school-fee-payment-assistance", theme: "admissions", title: "School Fee & Remita Payment", subtitle: "Acceptance Fee, Tuition & RRR Invoices", tag: "Official Payment Receipt", modeLabel: "STAFF / API" },
  { slug: "waec-digital-certificate", theme: "waec", title: "WAEC Digital Certificate", subtitle: "Retrieve & Download Official WAEC E-Cert", tag: "Authentic Digital Certificate", modeLabel: "STAFF / API" },
  { slug: "neco-digital-certificate", theme: "neco", title: "NECO Digital Certificate", subtitle: "Retrieve & Download Official NECO E-Cert", tag: "Authentic Digital Certificate", modeLabel: "STAFF / API" },
  { slug: "nabteb-digital-certificate", theme: "nabteb", title: "NABTEB Digital Certificate", subtitle: "Retrieve Official NABTEB E-Certificate", tag: "Authentic Digital Certificate", modeLabel: "STAFF / API" },

  // Telecom & Bills
  { slug: "airtime-topup", theme: "telecom", title: "Instant Airtime Top-Up", subtitle: "VTU Recharge with Agent Cashback", tag: "Zero Extra Charges", modeLabel: "INSTANT VTU" },
  { slug: "data-bundles", theme: "telecom", title: "Cheap Data Subscriptions", subtitle: "SME, Corporate Gifting & Direct Data", tag: "Best Wholesale Rates", modeLabel: "INSTANT VTU" },
  { slug: "electricity-bill-payment", theme: "power", title: "Electricity Bill Payment", subtitle: "Instant Prepaid Tokens & Postpaid Bills", tag: "Live Meter Verification", modeLabel: "INSTANT VTU" },
  { slug: "cable-tv-subscription", theme: "cable", title: "Cable TV Subscription", subtitle: "Instant Bouquet Renewal with IUC Check", tag: "Live Smartcard Lookup", modeLabel: "INSTANT VTU" },

  // Office
  { slug: "document-typing", theme: "office", title: "Document Typing & Formatting", subtitle: "Letters, Projects, Manuscripts & Tables", tag: "Word (.docx) + PDF Delivery", modeLabel: "STAFF / API" },
  { slug: "document-printing", theme: "office", title: "Document Printing & Dispatch", subtitle: "Crisp B&W, Color & Spiral Binding", tag: "Pickup or Local Delivery", modeLabel: "STAFF / API" },
  { slug: "cv-writing", theme: "office", title: "Professional CV / Resume", subtitle: "ATS-Optimized CV & Cover Letter", tag: "Editable Word + PDF", modeLabel: "STAFF / API" },

  // Category Cards
  { slug: "cat-exam-pins", theme: "waec", title: "Exam Scratch Cards", subtitle: "WAEC, NECO, NABTEB, NBAIS & GCE PINs", tag: "Instant PIN & Serial Delivery", modeLabel: "5 SERVICES" },
  { slug: "cat-jamb-services", theme: "jamb", title: "JAMB Online Services", subtitle: "UTME With/Without Mock, DE & CAPS", tag: "19 Instant & Assisted Services", modeLabel: "19 SERVICES" },
  { slug: "cat-cac-services", theme: "cac", title: "CAC Business Filings", subtitle: "Business Name, Ltd, NGO & Annual Returns", tag: "Accredited Corporate Filing", modeLabel: "5 SERVICES" },
  { slug: "cat-nimc-identity", theme: "nimc", title: "NIMC / NIN Identity", subtitle: "NIN Slip, Validation, Modification & Recovery", tag: "Dedicated NIN Services", modeLabel: "5 SERVICES" },
  { slug: "cat-bvn-services", theme: "bvn", title: "BVN & Bank Identity", subtitle: "BVN Retrieval, Modification & NIN Alignment", tag: "Dedicated BVN Services", modeLabel: "3 SERVICES" },
  { slug: "cat-government-services", theme: "gov", title: "Government & NYSC", subtitle: "Passport, FIRS TIN & NYSC Mobilization", tag: "Guided Official Processing", modeLabel: "4 SERVICES" },
  { slug: "cat-admissions", theme: "admissions", title: "School Admissions", subtitle: "Post-UTME, Remita & Digital Certificates", tag: "Universities & Exam Bodies", modeLabel: "6 SERVICES" },
  { slug: "cat-telecom-bills", theme: "telecom", title: "Telecom & Utility Bills", subtitle: "Airtime, Data, Electricity & Cable TV", tag: "Instant 24/7 Automation", modeLabel: "4 SERVICES" },
  { slug: "cat-office-services", theme: "office", title: "Office & Cyber Cafe", subtitle: "Typing, Color Printing & ATS CV Writing", tag: "Fast Professional Turnaround", modeLabel: "3 SERVICES" },
];

for (const card of CARDS) {
  const svg = makeCardSvg(card);
  fs.writeFileSync(path.join(outDir, `${card.slug}.svg`), svg, "utf8");
}

console.log(`Generated ${CARDS.length} service & category mirror-glass SVG cards.`);
