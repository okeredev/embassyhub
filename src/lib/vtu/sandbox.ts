import crypto from "crypto";
import type {
  IVtuProvider,
  VtuCableBouquet,
  VtuDataPlan,
  VtuFulfilRequest,
  VtuFulfilResult,
  VtuVerifyCustomerResult,
} from "./types";

export const SANDBOX_DATA_PLANS: VtuDataPlan[] = [
  { code: "mtn-500mb-sme", network: "mtn", name: "MTN 500MB SME (30 Days)", validity: "30 Days", priceKobo: 18000, agentPriceKobo: 16500, costPriceKobo: 15000 },
  { code: "mtn-1gb-sme", network: "mtn", name: "MTN 1GB SME (30 Days)", validity: "30 Days", priceKobo: 32000, agentPriceKobo: 29500, costPriceKobo: 27000 },
  { code: "mtn-2gb-sme", network: "mtn", name: "MTN 2GB SME (30 Days)", validity: "30 Days", priceKobo: 62000, agentPriceKobo: 58000, costPriceKobo: 54000 },
  { code: "mtn-5gb-cg", network: "mtn", name: "MTN 5GB Corporate (30 Days)", validity: "30 Days", priceKobo: 150000, agentPriceKobo: 142000, costPriceKobo: 135000 },
  { code: "mtn-10gb-cg", network: "mtn", name: "MTN 10GB Corporate (30 Days)", validity: "30 Days", priceKobo: 290000, agentPriceKobo: 275000, costPriceKobo: 260000 },
  { code: "airtel-1gb-cg", network: "airtel", name: "Airtel 1GB Corporate (30 Days)", validity: "30 Days", priceKobo: 33000, agentPriceKobo: 30500, costPriceKobo: 28000 },
  { code: "airtel-2gb-cg", network: "airtel", name: "Airtel 2GB Corporate (30 Days)", validity: "30 Days", priceKobo: 65000, agentPriceKobo: 60000, costPriceKobo: 56000 },
  { code: "airtel-5gb-cg", network: "airtel", name: "Airtel 5GB Corporate (30 Days)", validity: "30 Days", priceKobo: 155000, agentPriceKobo: 148000, costPriceKobo: 140000 },
  { code: "glo-1.35gb", network: "glo", name: "Glo 1.35GB Data (14 Days)", validity: "14 Days", priceKobo: 50000, agentPriceKobo: 47000, costPriceKobo: 44000 },
  { code: "glo-2.9gb", network: "glo", name: "Glo 2.9GB Data (30 Days)", validity: "30 Days", priceKobo: 100000, agentPriceKobo: 95000, costPriceKobo: 90000 },
  { code: "9mobile-1.5gb", network: "9mobile", name: "9mobile 1.5GB (30 Days)", validity: "30 Days", priceKobo: 100000, agentPriceKobo: 94000, costPriceKobo: 88000 },
  { code: "9mobile-4.5gb", network: "9mobile", name: "9mobile 4.5GB (30 Days)", validity: "30 Days", priceKobo: 200000, agentPriceKobo: 190000, costPriceKobo: 180000 },
];

export const SANDBOX_CABLE_BOUQUETS: VtuCableBouquet[] = [
  { code: "dstv-padi", provider: "dstv", name: "DStv Padi (Monthly)", priceKobo: 360000, agentPriceKobo: 353000, costPriceKobo: 348000 },
  { code: "dstv-yanga", provider: "dstv", name: "DStv Yanga (Monthly)", priceKobo: 510000, agentPriceKobo: 500000, costPriceKobo: 492000 },
  { code: "dstv-confam", provider: "dstv", name: "DStv Confam (Monthly)", priceKobo: 930000, agentPriceKobo: 912000, costPriceKobo: 898000 },
  { code: "dstv-compact", provider: "dstv", name: "DStv Compact (Monthly)", priceKobo: 1570000, agentPriceKobo: 1540000, costPriceKobo: 1515000 },
  { code: "gotv-jinja", provider: "gotv", name: "GOtv Jinja (Monthly)", priceKobo: 330000, agentPriceKobo: 323000, costPriceKobo: 318000 },
  { code: "gotv-jolli", provider: "gotv", name: "GOtv Jolli (Monthly)", priceKobo: 485000, agentPriceKobo: 475000, costPriceKobo: 468000 },
  { code: "gotv-max", provider: "gotv", name: "GOtv Max (Monthly)", priceKobo: 720000, agentPriceKobo: 705000, costPriceKobo: 695000 },
  { code: "startimes-nova", provider: "startimes", name: "Startimes Nova (Monthly)", priceKobo: 190000, agentPriceKobo: 185000, costPriceKobo: 180000 },
  { code: "startimes-basic", provider: "startimes", name: "Startimes Basic (Monthly)", priceKobo: 330000, agentPriceKobo: 322000, costPriceKobo: 315000 },
  { code: "startimes-classic", provider: "startimes", name: "Startimes Classic (Monthly)", priceKobo: 550000, agentPriceKobo: 538000, costPriceKobo: 525000 },
];

function randomDigits(len: number): string {
  let out = "";
  while (out.length < len) {
    out += String(crypto.randomInt(0, 10));
  }
  return out.slice(0, len);
}

export class SandboxVtuProvider implements IVtuProvider {
  readonly name = "sandbox" as const;

  async getDataPlans(network?: string): Promise<VtuDataPlan[]> {
    if (!network) return SANDBOX_DATA_PLANS;
    return SANDBOX_DATA_PLANS.filter((p) => p.network === network.toLowerCase());
  }

  async getCableBouquets(provider?: string): Promise<VtuCableBouquet[]> {
    if (!provider) return SANDBOX_CABLE_BOUQUETS;
    return SANDBOX_CABLE_BOUQUETS.filter((b) => b.provider === provider.toLowerCase());
  }

  async verifyMeter(params: {
    disco: string;
    meterNumber: string;
    meterType: "prepaid" | "postpaid";
  }): Promise<VtuVerifyCustomerResult> {
    if (!params.meterNumber || params.meterNumber === "0000000000" || params.meterNumber.length < 6) {
      return { valid: false, customerName: "" };
    }
    return {
      valid: true,
      customerName: `CHINEDU OKAFOR (${params.disco.toUpperCase()})`,
      address: "Plot 14 Uniport Road, Alakahia, Rivers State",
      meterType: params.meterType,
    };
  }

  async verifySmartcard(params: {
    provider: string;
    smartcardNumber: string;
  }): Promise<VtuVerifyCustomerResult> {
    if (
      !params.smartcardNumber ||
      params.smartcardNumber === "0000000000" ||
      params.smartcardNumber.length < 6
    ) {
      return { valid: false, customerName: "" };
    }
    return {
      valid: true,
      customerName: `AMAKA NWOSU (${params.provider.toUpperCase()})`,
      currentBouquet: `${params.provider.toUpperCase()} Standard`,
    };
  }

  async fulfil(request: VtuFulfilRequest): Promise<VtuFulfilResult> {
    // Deterministic failure hook for QA & Sandbox testing
    if (
      request.formData.phone === "08000000000" ||
      request.formData.candidate_name === "FAIL_TEST" ||
      request.formData.meter_number === "0000000000" ||
      request.formData.smartcard_number === "0000000000"
    ) {
      return {
        success: false,
        errorMessage: "Simulated VTU failure for testing",
        rawResponse: { status: "failed", code: "SANDBOX_SIMULATED_FAILURE" },
      };
    }

    const ref = `SBX-${randomDigits(10)}`;

    switch (request.serviceType) {
      case "exam_pin": {
        const pins = Array.from({ length: request.quantity }, () => ({
          pin: `${randomDigits(4)}-${randomDigits(4)}-${randomDigits(4)}`,
          serial: `SN${request.providerCode.toUpperCase().slice(0, 3)}${randomDigits(7)}`,
        }));
        const first = pins[0];
        return {
          success: true,
          providerReference: ref,
          deliveryData: {
            exam: request.providerCode.toUpperCase(),
            pin: first.pin,
            serial: first.serial,
            pins,
          },
          deliverySummary: `PIN: ${first.pin} (Serial: ${first.serial})`,
          rawResponse: { status: "delivered", ref, pins },
        };
      }

      case "jamb_pin": {
        const pin = `JMB-${randomDigits(4)}-${randomDigits(4)}-${randomDigits(4)}`;
        return {
          success: true,
          providerReference: ref,
          deliveryData: {
            pin,
            profile_code: request.formData.profile_code,
            product: request.providerCode,
          },
          deliverySummary: `JAMB e-PIN: ${pin} (Profile: ${request.formData.profile_code})`,
          rawResponse: { status: "delivered", ref, pin },
        };
      }

      case "airtime": {
        return {
          success: true,
          providerReference: ref,
          deliveryData: {
            network: String(request.formData.network || "").toUpperCase(),
            phone: request.formData.phone,
            amount_ngn: request.formData.amount_ngn,
          },
          deliverySummary: `₦${request.formData.amount_ngn} ${String(request.formData.network || "").toUpperCase()} airtime sent to ${request.formData.phone}`,
          rawResponse: { status: "delivered", ref },
        };
      }

      case "data": {
        const plan = SANDBOX_DATA_PLANS.find(
          (p) => p.code === request.formData.plan_code
        );
        return {
          success: true,
          providerReference: ref,
          deliveryData: {
            network: String(request.formData.network || "").toUpperCase(),
            phone: request.formData.phone,
            plan: plan?.name || request.formData.plan_code,
          },
          deliverySummary: `${plan?.name || request.formData.plan_code} delivered to ${request.formData.phone}`,
          rawResponse: { status: "delivered", ref },
        };
      }

      case "electricity": {
        const token = `${randomDigits(4)}-${randomDigits(4)}-${randomDigits(4)}-${randomDigits(4)}-${randomDigits(4)}`;
        const units = `${((Number(request.formData.amount_ngn) || 1000) / 68).toFixed(1)} kWh`;
        return {
          success: true,
          providerReference: ref,
          deliveryData: {
            token,
            units,
            disco: request.formData.disco,
            meter_number: request.formData.meter_number,
            meter_type: request.formData.meter_type,
          },
          deliverySummary: `Token: ${token} (${units}) for meter ${request.formData.meter_number}`,
          rawResponse: { status: "delivered", ref, token, units },
        };
      }

      case "cable": {
        const bq = SANDBOX_CABLE_BOUQUETS.find(
          (b) => b.code === request.formData.bouquet_code
        );
        return {
          success: true,
          providerReference: ref,
          deliveryData: {
            provider: String(request.formData.provider || "").toUpperCase(),
            smartcard_number: request.formData.smartcard_number,
            bouquet: bq?.name || request.formData.bouquet_code,
          },
          deliverySummary: `${bq?.name || request.formData.bouquet_code} activated on ${request.formData.smartcard_number}`,
          rawResponse: { status: "delivered", ref },
        };
      }
    }
  }
}
