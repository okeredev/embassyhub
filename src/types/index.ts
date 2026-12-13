export type UserRole = "customer" | "agent" | "staff" | "admin";
export type FulfilmentType = "automatic" | "manual";
export type OrderStatus =
  | "submitted"
  | "processing"
  | "completed"
  | "failed"
  | "refunded";
export type OrderSource = "web" | "api";
export type WalletTxType = "credit" | "debit";
export type WalletTxCategory =
  | "paystack_funding"
  | "bank_transfer"
  | "order_payment"
  | "order_refund"
  | "admin_adjustment"
  | "api_order_payment";
export type FundingMethod = "paystack" | "bank_transfer";
export type FundingStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "completed"
  | "failed";
export type ApiClientStatus = "pending" | "approved" | "suspended" | "rejected";
export type ApiEnvironment = "live" | "test";
export type WebhookDeliveryStatus =
  | "pending"
  | "delivered"
  | "retrying"
  | "failed";

export type ServiceFieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "email"
  | "tel"
  | "date"
  | "data_plan"
  | "cable_plan";

export interface ServiceFieldSchema {
  name: string;
  label: string;
  type: ServiceFieldType;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  pattern?: string;
  options?: string[];
}

export interface RequiredDocumentSpec {
  key: string;
  label: string;
  required: boolean;
  accept?: string[];
}

export interface BankAccountSetting {
  id: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  is_active: boolean;
}

export interface BrandSetting {
  name: string;
  tagline: string;
  support_email: string;
  support_phone: string;
  whatsapp_number: string;
  address: string;
}

export interface AnnouncementBannerSetting {
  enabled: boolean;
  text: string;
  variant: "info" | "warning" | "success";
  link_text?: string;
  link_href?: string;
}

export interface PaystackConfigSetting {
  fee_pass_through: boolean;
  fee_percent: number;
  flat_fee_kobo: number;
  flat_threshold_kobo: number;
  fee_cap_kobo: number;
  min_funding_kobo: number;
  max_funding_kobo: number;
}

export interface VtuPolicySetting {
  active_provider: "sandbox" | "vtpass" | "clubkonnect";
  on_failure: "refund" | "route_to_manual";
  sandbox_mode: boolean;
}

export interface ServiceRecord {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  customer_price_kobo: number;
  agent_price_kobo: number;
  cost_price_kobo: number;
  is_available: boolean;
  is_featured: boolean;
  fulfilment_type: FulfilmentType;
  allow_manual_fallback: boolean;
  vtu_provider_code: string | null;
  vtu_service_type: string | null;
  image_url: string | null;
  form_schema: ServiceFieldSchema[];
  required_documents: RequiredDocumentSpec[];
  estimated_time: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
  } | null;
}

export interface ProfileRecord {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  agent_tier_id: string | null;
  is_suspended: boolean;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentTierRecord {
  id: string;
  name: string;
  slug: string;
  discount_type:
    | "tier_price"
    | "percentage_off_agent"
    | "percentage_off_customer";
  discount_value: number;
  description: string | null;
  is_default: boolean;
  created_at: string;
}
