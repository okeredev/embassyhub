export type VtuServiceType =
  | "exam_pin"
  | "jamb_pin"
  | "airtime"
  | "data"
  | "electricity"
  | "cable";

export interface VtuDataPlan {
  code: string;
  network: string;
  name: string;
  validity: string;
  priceKobo: number;
  agentPriceKobo: number;
  costPriceKobo: number;
}

export interface VtuCableBouquet {
  code: string;
  provider: string;
  name: string;
  priceKobo: number;
  agentPriceKobo: number;
  costPriceKobo: number;
}

export interface VtuVerifyCustomerResult {
  valid: boolean;
  customerName: string;
  address?: string;
  meterType?: string;
  currentBouquet?: string;
  raw?: Record<string, unknown>;
}

export interface VtuFulfilRequest {
  requestId: string;
  serviceType: VtuServiceType;
  providerCode: string;
  quantity: number;
  amountKobo: number;
  formData: Record<string, string | number>;
}

export interface VtuFulfilResult {
  success: boolean;
  providerReference?: string;
  deliveryData?: Record<string, unknown>;
  deliverySummary?: string;
  rawResponse?: Record<string, unknown>;
  errorMessage?: string;
}

export interface IVtuProvider {
  readonly name: "sandbox" | "vtpass" | "clubkonnect";
  getDataPlans(network?: string): Promise<VtuDataPlan[]>;
  getCableBouquets(provider?: string): Promise<VtuCableBouquet[]>;
  verifyMeter(params: {
    disco: string;
    meterNumber: string;
    meterType: "prepaid" | "postpaid";
  }): Promise<VtuVerifyCustomerResult>;
  verifySmartcard(params: {
    provider: string;
    smartcardNumber: string;
  }): Promise<VtuVerifyCustomerResult>;
  fulfil(request: VtuFulfilRequest): Promise<VtuFulfilResult>;
}
