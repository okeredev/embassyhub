export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableDef<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      agent_tiers: TableDef<{
        id: string;
        name: string;
        slug: string;
        discount_type: string;
        discount_value: number;
        description: string | null;
        is_default: boolean;
        created_at: string;
      }>;
      profiles: TableDef<{
        id: string;
        email: string;
        full_name: string;
        phone: string;
        role: "customer" | "agent" | "staff" | "admin";
        agent_tier_id: string | null;
        is_suspended: boolean;
        avatar_url: string | null;
        created_at: string;
        updated_at: string;
      }>;
      service_categories: TableDef<{
        id: string;
        name: string;
        slug: string;
        description: string | null;
        icon: string | null;
        image_url: string | null;
        sort_order: number;
        is_active: boolean;
        created_at: string;
      }>;
      services: TableDef<{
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
        fulfilment_type: "automatic" | "manual";
        allow_manual_fallback: boolean;
        vtu_provider_code: string | null;
        vtu_service_type: string | null;
        image_url: string | null;
        form_schema: Json;
        required_documents: Json;
        estimated_time: string;
        sort_order: number;
        created_at: string;
        updated_at: string;
      }>;
      wallets: TableDef<{
        id: string;
        user_id: string;
        balance_kobo: number;
        created_at: string;
        updated_at: string;
      }>;
      wallet_transactions: TableDef<{
        id: string;
        wallet_id: string;
        user_id: string;
        type: "credit" | "debit";
        category:
          | "paystack_funding"
          | "bank_transfer"
          | "order_payment"
          | "order_refund"
          | "admin_adjustment"
          | "api_order_payment";
        amount_kobo: number;
        balance_before_kobo: number;
        balance_after_kobo: number;
        reference: string;
        order_id: string | null;
        description: string;
        metadata: Json;
        created_by: string | null;
        created_at: string;
      }>;
      funding_requests: TableDef<{
        id: string;
        user_id: string;
        wallet_id: string;
        method: "paystack" | "bank_transfer";
        amount_kobo: number;
        fee_kobo: number;
        total_paid_kobo: number;
        reference: string;
        bank_account_label: string | null;
        sender_name: string | null;
        sender_bank: string | null;
        proof_file_path: string | null;
        status: "pending" | "approved" | "rejected" | "completed" | "failed";
        rejection_reason: string | null;
        reviewed_by: string | null;
        reviewed_at: string | null;
        provider_payload: Json;
        created_at: string;
        updated_at: string;
      }>;
      api_clients: TableDef<{
        id: string;
        user_id: string;
        business_name: string;
        website_url: string | null;
        use_case: string;
        status: "pending" | "approved" | "suspended" | "rejected";
        price_tier: "customer" | "agent" | "custom";
        custom_discount_percent: number | null;
        rate_limit_per_minute: number;
        approved_by: string | null;
        approved_at: string | null;
        rejection_reason: string | null;
        created_at: string;
        updated_at: string;
      }>;
      orders: TableDef<{
        id: string;
        order_number: string;
        user_id: string;
        service_id: string;
        source: "web" | "api";
        api_client_id: string | null;
        client_reference: string | null;
        is_sandbox: boolean;
        status: "submitted" | "processing" | "completed" | "failed" | "refunded";
        fulfilment_type: "automatic" | "manual";
        quantity: number;
        unit_price_kobo: number;
        cost_price_kobo: number;
        total_amount_kobo: number;
        form_data: Json;
        delivery_data: Json;
        assigned_staff_id: string | null;
        staff_notes: string | null;
        failure_reason: string | null;
        refunded_at: string | null;
        completed_at: string | null;
        created_at: string;
        updated_at: string;
      }>;
      order_status_history: TableDef<{
        id: string;
        order_id: string;
        from_status:
          | "submitted"
          | "processing"
          | "completed"
          | "failed"
          | "refunded"
          | null;
        to_status:
          | "submitted"
          | "processing"
          | "completed"
          | "failed"
          | "refunded";
        note: string | null;
        changed_by: string | null;
        created_at: string;
      }>;
      order_files: TableDef<{
        id: string;
        order_id: string;
        uploaded_by: string;
        file_kind: "customer_document" | "staff_result";
        document_label: string | null;
        file_name: string;
        mime_type: string;
        file_size_bytes: number;
        storage_bucket: string;
        storage_path: string;
        created_at: string;
      }>;
      vtu_transactions: TableDef<{
        id: string;
        order_id: string;
        provider: string;
        provider_reference: string | null;
        request_id: string;
        service_type: string;
        request_payload: Json;
        response_payload: Json;
        status: "pending" | "success" | "failed" | "reversed";
        error_message: string | null;
        created_at: string;
        updated_at: string;
      }>;
      beneficiaries: TableDef<{
        id: string;
        user_id: string;
        type: "phone" | "meter" | "smartcard";
        label: string;
        identifier: string;
        provider_code: string;
        customer_name: string | null;
        metadata: Json;
        created_at: string;
      }>;
      agent_applications: TableDef<{
        id: string;
        user_id: string;
        business_name: string;
        business_address: string;
        expected_monthly_volume: string | null;
        reason: string;
        status: "pending" | "approved" | "rejected";
        assigned_tier_id: string | null;
        reviewed_by: string | null;
        rejection_reason: string | null;
        reviewed_at: string | null;
        created_at: string;
        updated_at: string;
      }>;
      notifications: TableDef<{
        id: string;
        user_id: string;
        order_id: string | null;
        channel: "in_app" | "email" | "whatsapp";
        event_type: string;
        title: string;
        message: string;
        status: "pending" | "sent" | "failed";
        provider_message_id: string | null;
        is_read: boolean;
        error_message: string | null;
        created_at: string;
      }>;
      settings: TableDef<{
        key: string;
        value: Json;
        description: string | null;
        is_public: boolean;
        updated_by: string | null;
        updated_at: string;
      }>;
      audit_logs: TableDef<{
        id: string;
        actor_id: string | null;
        actor_role: "customer" | "agent" | "staff" | "admin" | null;
        action: string;
        entity_type: string;
        entity_id: string | null;
        reason: string | null;
        old_values: Json | null;
        new_values: Json | null;
        ip_address: string | null;
        user_agent: string | null;
        created_at: string;
      }>;
      api_keys: TableDef<{
        id: string;
        api_client_id: string;
        name: string;
        environment: "live" | "test";
        key_prefix: string;
        key_hash: string;
        scopes: string[];
        ip_whitelist: string[];
        is_active: boolean;
        last_used_at: string | null;
        revoked_at: string | null;
        created_at: string;
      }>;
      api_request_logs: TableDef<{
        id: string;
        api_client_id: string | null;
        api_key_id: string | null;
        environment: "live" | "test" | null;
        method: string;
        path: string;
        status_code: number;
        latency_ms: number;
        ip_address: string | null;
        user_agent: string | null;
        error_code: string | null;
        created_at: string;
      }>;
      webhook_endpoints: TableDef<{
        id: string;
        api_client_id: string;
        url: string;
        signing_secret: string;
        events: string[];
        is_active: boolean;
        created_at: string;
        updated_at: string;
      }>;
      webhook_deliveries: TableDef<{
        id: string;
        webhook_endpoint_id: string;
        api_client_id: string;
        order_id: string | null;
        event_type: string;
        payload: Json;
        attempt_count: number;
        max_attempts: number;
        status: "pending" | "delivered" | "retrying" | "failed";
        response_status: number | null;
        response_body: string | null;
        next_retry_at: string | null;
        last_attempted_at: string | null;
        delivered_at: string | null;
        created_at: string;
      }>;
      idempotency_keys: TableDef<{
        id: string;
        scope: string;
        key: string;
        request_hash: string | null;
        response_status: number | null;
        response_body: Json | null;
        order_id: string | null;
        expires_at: string;
        created_at: string;
      }>;
      rate_limit_buckets: TableDef<{
        bucket_key: string;
        window_start: string;
        request_count: number;
      }>;
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: { uid?: string };
        Returns: boolean;
      };
      is_staff_or_admin: {
        Args: { uid?: string };
        Returns: boolean;
      };
      credit_wallet: {
        Args: {
          p_user_id: string;
          p_amount_kobo: number;
          p_category: string;
          p_reference: string;
          p_description: string;
          p_metadata?: Json;
          p_actor_id?: string | null;
          p_order_id?: string | null;
        };
        Returns: Json;
      };
      debit_wallet_direct: {
        Args: {
          p_user_id: string;
          p_amount_kobo: number;
          p_category: string;
          p_reference: string;
          p_description: string;
          p_metadata?: Json;
          p_actor_id?: string | null;
          p_order_id?: string | null;
        };
        Returns: Json;
      };
      debit_wallet_and_create_order: {
        Args: {
          p_user_id: string;
          p_service_id: string;
          p_order_number: string;
          p_source: "web" | "api";
          p_api_client_id: string | null;
          p_client_reference: string | null;
          p_is_sandbox: boolean;
          p_fulfilment_type: "automatic" | "manual";
          p_unit_price_kobo: number;
          p_cost_price_kobo: number;
          p_quantity: number;
          p_form_data: Json;
          p_tx_reference: string;
          p_description: string;
        };
        Returns: Json;
      };
      refund_order_to_wallet: {
        Args: {
          p_order_id: string;
          p_reason: string;
          p_actor_id?: string | null;
          p_allow_completed?: boolean;
        };
        Returns: Json;
      };
      approve_funding_request: {
        Args: {
          p_funding_id: string;
          p_actor_id: string;
        };
        Returns: Json;
      };
      check_rate_limit: {
        Args: {
          p_bucket_key: string;
          p_limit: number;
          p_window_seconds?: number;
        };
        Returns: Json;
      };
    };
    Enums: {
      user_role: "customer" | "agent" | "staff" | "admin";
      fulfilment_type: "automatic" | "manual";
      order_status:
        | "submitted"
        | "processing"
        | "completed"
        | "failed"
        | "refunded";
      order_source: "web" | "api";
    };
    CompositeTypes: Record<string, never>;
  };
}
