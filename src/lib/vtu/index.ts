import type { IVtuProvider, VtuCableBouquet, VtuDataPlan } from "./types";

const BASE_PLANS: VtuDataPlan[] = [
  { code: "mtn-500mb-sme", network: "mtn", name: "MTN 500MB SME (30 Days)", validity: "30 Days", priceKobo: 18000, agentPriceKobo: 16500, costPriceKobo: 15000 },
  { code: "mtn-1gb-sme", network: "mtn", name: "MTN 1GB SME (30 Days)", validity: "30 Days", priceKobo: 32000, agentPriceKobo: 29500, costPriceKobo: 27000 },
  { code: "mtn-2gb-sme", network: "mtn", name: "MTN 2GB SME (30 Days)", validity: "30 Days", priceKobo: 62000, agentPriceKobo: 58000, costPriceKobo: 54000 },
  { code: "mtn-5gb-cg", network: "mtn", name: "MTN 5GB Corporate (30 Days)", validity: "30 Days", priceKobo: 150000, agentPriceKobo: 142000, costPriceKobo: 135000 },
  { code: "airtel-1gb-cg", network: "airtel", name: "Airtel 1GB Corporate (30 Days)", validity: "30 Days", priceKobo: 33000, agentPriceKobo: 30500, costPriceKobo: 28000 },
  { code: "airtel-2gb-cg", network: "airtel", name: "Airtel 2GB Corporate (30 Days)", validity: "30 Days", priceKobo: 65000, agentPriceKobo: 60000, costPriceKobo: 56000 },
  { code: "glo-1.35gb", network: "glo", name: "Glo 1.35GB Data (14 Days)", validity: "14 Days", priceKobo: 50000, agentPriceKobo: 47000, costPriceKobo: 44000 },
  { code: "glo-2.9gb", network: "glo", name: "Glo 2.9GB Data (30 Days)", validity: "30 Days", priceKobo: 100000, agentPriceKobo: 95000, costPriceKobo: 90000 },
  { code: "9mobile-1.5gb", network: "9mobile", name: "9mobile 1.5GB (30 Days)", validity: "30 Days", priceKobo: 100000, agentPriceKobo: 94000, costPriceKobo: 88000 },
];

const BASE_CABLE: VtuCableBouquet[] = [
  { code: "dstv-padi", provider: "dstv", name: "DStv Padi (Monthly)", priceKobo: 360000, agentPriceKobo: 353000, costPriceKobo: 348000 },
  { code: "dstv-yanga", provider: "dstv", name: "DStv Yanga (Monthly)", priceKobo: 510000, agentPriceKobo: 500000, costPriceKobo: 492000 },
  { code: "dstv-confam", provider: "dstv", name: "DStv Confam (Monthly)", priceKobo: 930000, agentPriceKobo: 912000, costPriceKobo: 898000 },
  { code: "gotv-jinja", provider: "gotv", name: "GOtv Jinja (Monthly)", priceKobo: 330000, agentPriceKobo: 323000, costPriceKobo: 318000 },
  { code: "gotv-jolli", provider: "gotv", name: "GOtv Jolli (Monthly)", priceKobo: 485000, agentPriceKobo: 475000, costPriceKobo: 468000 },
  { code: "startimes-basic", provider: "startimes", name: "Startimes Basic (Monthly)", priceKobo: 330000, agentPriceKobo: 322000, costPriceKobo: 315000 },
];

let activeProviderPromise: (() => Promise<IVtuProvider>) | null = null;

export function registerVtuProviderFactory(factory: () => Promise<IVtuProvider>) {
  activeProviderPromise = factory;
}

export async function getVtuProvider(forceSandbox = false): Promise<IVtuProvider> {
  if (!forceSandbox && activeProviderPromise) {
    return activeProviderPromise();
  }

  return {
    name: "sandbox",
    async getDataPlans(network) {
      if (!network) return BASE_PLANS;
      return BASE_PLANS.filter((p) => p.network === network.toLowerCase());
    },
    async getCableBouquets(provider) {
      if (!provider) return BASE_CABLE;
      return BASE_CABLE.filter((b) => b.provider === provider.toLowerCase());
    },
    async verifyMeter(params) {
      return {
        valid: params.meterNumber.length >= 6,
        customerName: "SANDBOX METER CUSTOMER",
        address: "12 Port Harcourt Rd, Rivers State",
        meterType: params.meterType,
      };
    },
    async verifySmartcard(params) {
      return {
        valid: params.smartcardNumber.length >= 6,
        customerName: "SANDBOX CABLE CUSTOMER",
        currentBouquet: `${params.provider.toUpperCase()} Yanga`,
      };
    },
    async fulfil(req) {
      return {
        success: true,
        providerReference: `SBX-${req.requestId}`,
        deliveryData: {
          mode: "sandbox",
          pin: "SBX-8492-1920-4412",
          serial: "WRN260000123",
        },
        deliverySummary: "PIN: SBX-8492-1920-4412 (Sandbox)",
      };
    },
  };
}
