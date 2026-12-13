export const BRAND_CONFIG = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "EmbassyHub",
  tagline: "Nigeria's Trusted Online Cyber Café & Digital Services Marketplace",
  description:
    "Buy instant WAEC, NECO, NABTEB & JAMB e-PINs, airtime, data, electricity & cable TV, or get fast assistance with CAC, NIN, BVN, passport, NYSC and school admissions.",
  supportEmail: "support@embassyhub.ng",
  supportPhone: "+234 800 000 0000",
  whatsappNumber: "2348000000000",
  officeAddress: "Alakahia, Port Harcourt, Rivers State, Nigeria",
  externalPortals: [
    {
      name: "WAEC Result Portal",
      href: "https://www.waecdirect.org",
      description: "Check WASSCE school & private candidate results",
    },
    {
      name: "NECO Result Portal",
      href: "https://results.neco.gov.ng",
      description: "Check NECO SSCE & BECE results with your token",
    },
    {
      name: "NABTEB Result Portal",
      href: "https://eworld.nabteb.gov.ng",
      description: "Verify and print NABTEB examination results",
    },
    {
      name: "NBAIS Result Portal",
      href: "https://result.nbais.com.ng",
      description: "Check NBAIS examination results online",
    },
    {
      name: "JAMB e-Facility Portal",
      href: "https://efacility.jamb.gov.ng",
      description: "Access JAMB CAPS, admission status & e-services",
    },
  ],
} as const;
