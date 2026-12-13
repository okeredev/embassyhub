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

const CK_NETWORK_MAP: Record<string, string> = {
  mtn: "01",
  glo: "02",
  "9mobile": "03",
  airtel: "04",
};

export class ClubKonnectVtuProvider implements IVtuProvider {
  readonly name = "clubkonnect" as const;

  private get baseUrl() {
    return (
      process.env.CLUBKONNECT_BASE_URL || "https://www.nellobytesystems.com"
    ).replace(/\/$/, "");
  }

  private get userId() {
    return process.env.CLUBKONNECT_USER_ID || "";
  }

  private get apiKey() {
    return process.env.CLUBKONNECT_API_KEY || "";
  }

  private get hasCreds() {
    return Boolean(this.userId && this.apiKey);
  }

  async getDataPlans(network?: string): Promise<VtuDataPlan[]> {
    return network
      ? SANDBOX_DATA_PLANS.filter((p) => p.network === network.toLowerCase())
      : SANDBOX_DATA_PLANS;
  }

  async getCableBouquets(provider?: string): Promise<VtuCableBouquet[]> {
    return provider
      ? SANDBOX_CABLE_BOUQUETS.filter(
          (b) => b.provider === provider.toLowerCase()
        )
      : SANDBOX_CABLE_BOUQUETS;
  }

  async verifyMeter(params: {
    disco: string;
    meterNumber: string;
    meterType: "prepaid" | "postpaid";
  }): Promise<VtuVerifyCustomerResult> {
    if (!this.hasCreds) return { valid: false, customerName: "" };
    try {
      const url = `${this.baseUrl}/APIVerifyElectricityV1.asp?UserID=${encodeURIComponent(this.userId)}&APIKey=${encodeURIComponent(this.apiKey)}&ElectricCompany=${encodeURIComponent(params.disco)}&MeterNo=${encodeURIComponent(params.meterNumber)}`;
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      return {
        valid: Boolean(json?.customer_name),
        customerName: String(json?.customer_name || ""),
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
    if (!this.hasCreds) return { valid: false, customerName: "" };
    try {
      const url = `${this.baseUrl}/APIVerifyCableTVV1.asp?UserID=${encodeURIComponent(this.userId)}&APIKey=${encodeURIComponent(this.apiKey)}&CableTV=${encodeURIComponent(params.provider)}&SmartCardNo=${encodeURIComponent(params.smartcardNumber)}`;
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      return {
        valid: Boolean(json?.customer_name),
        customerName: String(json?.customer_name || ""),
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
        errorMessage: "ClubKonnect credentials are not configured",
      };
    }

    try {
      let endpoint = "";
      if (request.serviceType === "airtime") {
        const netCode =
          CK_NETWORK_MAP[String(request.formData.network || "mtn")] || "01";
        endpoint = `${this.baseUrl}/APIAirtimeV1.asp?UserID=${encodeURIComponent(this.userId)}&APIKey=${encodeURIComponent(this.apiKey)}&MobileNetwork=${netCode}&Amount=${encodeURIComponent(String(request.formData.amount_ngn))}&MobileNumber=${encodeURIComponent(String(request.formData.phone))}&RequestID=${encodeURIComponent(request.requestId)}`;
      } else if (request.serviceType === "data") {
        const netCode =
          CK_NETWORK_MAP[String(request.formData.network || "mtn")] || "01";
        endpoint = `${this.baseUrl}/APIDatabundleV1.asp?UserID=${encodeURIComponent(this.userId)}&APIKey=${encodeURIComponent(this.apiKey)}&MobileNetwork=${netCode}&DataPlan=${encodeURIComponent(String(request.formData.plan_code))}&MobileNumber=${encodeURIComponent(String(request.formData.phone))}&RequestID=${encodeURIComponent(request.requestId)}`;
      } else {
        return {
          success: false,
          errorMessage: `ClubKonnect adapter requires VTpass or custom mapping for ${request.serviceType}`,
        };
      }

      const res = await fetch(endpoint, { cache: "no-store" });
      const json = await res.json();
      if (json?.status === "ORDER_RECEIVED" || json?.statuscode === "100") {
        return {
          success: true,
          providerReference: String(json?.orderid || request.requestId),
          deliveryData: json,
          deliverySummary: `Delivered via ClubKonnect (Ref: ${json?.orderid || request.requestId})`,
          rawResponse: json,
        };
      }

      return {
        success: false,
        errorMessage: String(json?.status || "ClubKonnect transaction failed"),
        rawResponse: json,
      };
    } catch (err) {
      return {
        success: false,
        errorMessage:
          err instanceof Error ? err.message : "ClubKonnect network error",
      };
    }
  }
}
