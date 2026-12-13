import {
  SANDBOX_CABLE_BOUQUETS,
  SANDBOX_DATA_PLANS,
} from "./sandbox";
import type {
  IVtuProvider,
  VtuCableBouquet,
  VtuDataPlan,
  VtuFulfilRequest,
  VtuFulfilResult,
  VtuVerifyCustomerResult,
} from "./types";

const VTPASS_DATA_SERVICE_IDS: Record<string, string> = {
  mtn: "mtn-data",
  airtel: "airtel-data",
  glo: "glo-data",
  "9mobile": "etisalat-data",
};

const VTPASS_EXAM_SERVICE_IDS: Record<string, string> = {
  waec: "waec",
  "waec-registration": "waec-registration",
  neco: "neco",
  nabteb: "nabteb",
  nbais: "nbais",
  "jamb-utme-no-mock": "jamb",
  "jamb-utme-with-mock": "jamb",
  "jamb-de": "jamb",
  "jamb-trial-mock": "jamb",
};

export class VtpassVtuProvider implements IVtuProvider {
  readonly name = "vtpass" as const;

  private get baseUrl() {
    return (
      process.env.VTPASS_BASE_URL || "https://sandbox.vtpass.com/api"
    ).replace(/\/$/, "");
  }

  private get hasCreds() {
    return Boolean(
      process.env.VTPASS_API_KEY &&
        process.env.VTPASS_PUBLIC_KEY &&
        process.env.VTPASS_SECRET_KEY
    );
  }

  private getHeaders(method: "GET" | "POST"): Record<string, string> {
    const base: Record<string, string> = {
      "Content-Type": "application/json",
      "api-key": process.env.VTPASS_API_KEY || "",
    };
    if (method === "GET") {
      base["public-key"] = process.env.VTPASS_PUBLIC_KEY || "";
    } else {
      base["secret-key"] = process.env.VTPASS_SECRET_KEY || "";
    }
    return base;
  }

  async getDataPlans(network?: string): Promise<VtuDataPlan[]> {
    if (!this.hasCreds) {
      return network
        ? SANDBOX_DATA_PLANS.filter((p) => p.network === network.toLowerCase())
        : SANDBOX_DATA_PLANS;
    }

    const networks = network
      ? [network.toLowerCase()]
      : ["mtn", "airtel", "glo", "9mobile"];
    const results: VtuDataPlan[] = [];

    for (const net of networks) {
      const serviceID = VTPASS_DATA_SERVICE_IDS[net];
      if (!serviceID) continue;
      try {
        const res = await fetch(
          `${this.baseUrl}/service-variations?serviceID=${encodeURIComponent(serviceID)}`,
          {
            headers: this.getHeaders("GET"),
            next: { revalidate: 300 },
          }
        );
        const json = await res.json();
        const variations = json?.content?.variations;
        if (Array.isArray(variations)) {
          for (const v of variations) {
            const costKobo = Math.round(Number(v.variation_amount || 0) * 100);
            if (costKobo <= 0) continue;
            results.push({
              code: String(v.variation_code),
              network: net,
              name: String(v.name),
              validity: "As stated",
              priceKobo: Math.round(costKobo * 1.05),
              agentPriceKobo: Math.round(costKobo * 1.02),
              costPriceKobo: costKobo,
            });
          }
        }
      } catch {
        // fallback for network if VTpass unreachable
      }
    }

    if (results.length === 0) {
      return network
        ? SANDBOX_DATA_PLANS.filter((p) => p.network === network.toLowerCase())
        : SANDBOX_DATA_PLANS;
    }
    return results;
  }

  async getCableBouquets(provider?: string): Promise<VtuCableBouquet[]> {
    if (!this.hasCreds) {
      return provider
        ? SANDBOX_CABLE_BOUQUETS.filter(
            (b) => b.provider === provider.toLowerCase()
          )
        : SANDBOX_CABLE_BOUQUETS;
    }

    const providers = provider
      ? [provider.toLowerCase()]
      : ["dstv", "gotv", "startimes"];
    const results: VtuCableBouquet[] = [];

    for (const prov of providers) {
      try {
        const res = await fetch(
          `${this.baseUrl}/service-variations?serviceID=${encodeURIComponent(prov)}`,
          {
            headers: this.getHeaders("GET"),
            next: { revalidate: 300 },
          }
        );
        const json = await res.json();
        const variations = json?.content?.variations;
        if (Array.isArray(variations)) {
          for (const v of variations) {
            const costKobo = Math.round(Number(v.variation_amount || 0) * 100);
            if (costKobo <= 0) continue;
            results.push({
              code: String(v.variation_code),
              provider: prov,
              name: String(v.name),
              priceKobo: Math.round(costKobo * 1.02),
              agentPriceKobo: costKobo,
              costPriceKobo: costKobo,
            });
          }
        }
      } catch {
        // fallback
      }
    }

    if (results.length === 0) {
      return provider
        ? SANDBOX_CABLE_BOUQUETS.filter(
            (b) => b.provider === provider.toLowerCase()
          )
        : SANDBOX_CABLE_BOUQUETS;
    }
    return results;
  }

  async verifyMeter(params: {
    disco: string;
    meterNumber: string;
    meterType: "prepaid" | "postpaid";
  }): Promise<VtuVerifyCustomerResult> {
    if (!this.hasCreds) {
      return { valid: false, customerName: "" };
    }
    try {
      const res = await fetch(`${this.baseUrl}/merchant-verify`, {
        method: "POST",
        headers: this.getHeaders("POST"),
        body: JSON.stringify({
          billersCode: params.meterNumber,
          serviceID: params.disco,
          type: params.meterType,
        }),
      });
      const json = await res.json();
      const name = json?.content?.Customer_Name;
      return {
        valid: Boolean(name),
        customerName: String(name || ""),
        address: String(json?.content?.Address || ""),
        meterType: params.meterType,
        raw: json,
      };
    } catch {
      return { valid: false, customerName: "" };
    }
  }

  async verifySmartcard(params: {
    provider: string;
    smartcardNumber: string;
  }): Promise<VtuVerifyCustomerResult> {
    if (!this.hasCreds) {
      return { valid: false, customerName: "" };
    }
    try {
      const res = await fetch(`${this.baseUrl}/merchant-verify`, {
        method: "POST",
        headers: this.getHeaders("POST"),
        body: JSON.stringify({
          billersCode: params.smartcardNumber,
          serviceID: params.provider,
        }),
      });
      const json = await res.json();
      const name = json?.content?.Customer_Name;
      return {
        valid: Boolean(name),
        customerName: String(name || ""),
        currentBouquet: String(json?.content?.Current_Bouquet || ""),
        raw: json,
      };
    } catch {
      return { valid: false, customerName: "" };
    }
  }

  async fulfil(request: VtuFulfilRequest): Promise<VtuFulfilResult> {
    if (!this.hasCreds) {
      return {
        success: false,
        errorMessage: "VTpass credentials are not configured",
      };
    }

    const payload: Record<string, unknown> = {
      request_id: request.requestId,
    };

    switch (request.serviceType) {
      case "airtime": {
        const net = String(request.formData.network || "mtn").toLowerCase();
        payload.serviceID = net === "9mobile" ? "etisalat" : net;
        payload.amount = Number(request.formData.amount_ngn);
        payload.phone = String(request.formData.phone);
        break;
      }
      case "data": {
        const net = String(request.formData.network || "mtn").toLowerCase();
        payload.serviceID = VTPASS_DATA_SERVICE_IDS[net] || "mtn-data";
        payload.billersCode = String(request.formData.phone);
        payload.variation_code = String(request.formData.plan_code);
        payload.phone = String(request.formData.phone);
        break;
      }
      case "electricity": {
        payload.serviceID = String(request.formData.disco);
        payload.billersCode = String(request.formData.meter_number);
        payload.variation_code = String(request.formData.meter_type || "prepaid");
        payload.amount = Number(request.formData.amount_ngn);
        payload.phone = String(request.formData.phone);
        break;
      }
      case "cable": {
        payload.serviceID = String(request.formData.provider);
        payload.billersCode = String(request.formData.smartcard_number);
        payload.variation_code = String(request.formData.bouquet_code);
        payload.phone = String(request.formData.phone);
        payload.subscription_type = "change";
        break;
      }
      case "exam_pin": {
        payload.serviceID =
          VTPASS_EXAM_SERVICE_IDS[request.providerCode] || request.providerCode;
        payload.variation_code =
          request.providerCode === "waec" ? "waecdirect" : request.providerCode;
        payload.quantity = request.quantity;
        payload.phone = String(request.formData.phone || "08000000000");
        break;
      }
      case "jamb_pin": {
        payload.serviceID = "jamb";
        payload.variation_code =
          request.providerCode === "jamb-utme-with-mock"
            ? "utme-mock"
            : request.providerCode === "jamb-de"
              ? "de"
              : "utme-no-mock";
        payload.billersCode = String(request.formData.profile_code);
        payload.phone = String(request.formData.phone || "08000000000");
        break;
      }
    }

    try {
      const res = await fetch(`${this.baseUrl}/pay`, {
        method: "POST",
        headers: this.getHeaders("POST"),
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      const code = String(json?.code || "");
      const status = String(json?.content?.transactions?.status || "");

      if (code === "000" || status === "delivered") {
        const tokenOrPin =
          json?.purchased_code ||
          json?.Pin ||
          json?.mainToken ||
          json?.cards?.[0]?.Pin ||
          "";
        return {
          success: true,
          providerReference: String(
            json?.content?.transactions?.transactionId || request.requestId
          ),
          deliveryData: {
            token: tokenOrPin || undefined,
            cards: json?.cards || undefined,
            units: json?.units || undefined,
            purchased_code: json?.purchased_code || undefined,
          },
          deliverySummary: tokenOrPin
            ? `Delivered: ${String(tokenOrPin)}`
            : String(json?.response_description || "Transaction delivered"),
          rawResponse: json,
        };
      }

      return {
        success: false,
        errorMessage:
          String(json?.response_description || "VTpass transaction failed"),
        rawResponse: json,
      };
    } catch (err) {
      return {
        success: false,
        errorMessage:
          err instanceof Error ? err.message : "VTpass connection error",
      };
    }
  }
}
