-- Phase 1: Indexes, Updated-At Triggers, Immutability & Auth User Provisioning

-- Performance Indexes on Foreign Keys, Status & Date Columns
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_agent_tier ON profiles(agent_tier_id);

CREATE INDEX idx_services_category_available ON services(category_id, is_available, sort_order);
CREATE INDEX idx_services_featured ON services(is_featured, is_available) WHERE is_featured = true;
CREATE INDEX idx_services_fulfilment ON services(fulfilment_type, is_available);

CREATE INDEX idx_wallet_tx_wallet_created ON wallet_transactions(wallet_id, created_at DESC);
CREATE INDEX idx_wallet_tx_user_created ON wallet_transactions(user_id, created_at DESC);
CREATE INDEX idx_wallet_tx_order ON wallet_transactions(order_id) WHERE order_id IS NOT NULL;

CREATE INDEX idx_funding_user_created ON funding_requests(user_id, created_at DESC);
CREATE INDEX idx_funding_status_created ON funding_requests(status, created_at DESC);

CREATE INDEX idx_orders_user_created ON orders(user_id, created_at DESC);
CREATE INDEX idx_orders_status_created ON orders(status, created_at DESC);
CREATE INDEX idx_orders_service_created ON orders(service_id, created_at DESC);
CREATE INDEX idx_orders_staff_status ON orders(assigned_staff_id, status) WHERE assigned_staff_id IS NOT NULL;
CREATE INDEX idx_orders_source_created ON orders(source, created_at DESC);
CREATE INDEX idx_orders_api_client ON orders(api_client_id, created_at DESC) WHERE api_client_id IS NOT NULL;

CREATE INDEX idx_order_history_order ON order_status_history(order_id, created_at ASC);
CREATE INDEX idx_order_files_order ON order_files(order_id, created_at ASC);
CREATE INDEX idx_vtu_tx_order ON vtu_transactions(order_id, created_at DESC);
CREATE INDEX idx_vtu_tx_status ON vtu_transactions(status, created_at DESC);

CREATE INDEX idx_beneficiaries_user_type ON beneficiaries(user_id, type);
CREATE INDEX idx_agent_apps_user_status ON agent_applications(user_id, status);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_audit_logs_actor_created ON audit_logs(actor_id, created_at DESC);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);

CREATE INDEX idx_api_clients_status ON api_clients(status);
CREATE INDEX idx_api_keys_client ON api_keys(api_client_id, is_active);
CREATE INDEX idx_api_req_logs_client_created ON api_request_logs(api_client_id, created_at DESC);
CREATE INDEX idx_webhook_endpoints_client ON webhook_endpoints(api_client_id, is_active);
CREATE INDEX idx_webhook_deliveries_retry ON webhook_deliveries(status, next_retry_at)
  WHERE status IN ('pending', 'retrying');
CREATE INDEX idx_webhook_deliveries_client ON webhook_deliveries(api_client_id, created_at DESC);
CREATE INDEX idx_idempotency_expires ON idempotency_keys(expires_at);

-- Updated-at Trigger Function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_services_updated_at BEFORE UPDATE ON services
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_wallets_updated_at BEFORE UPDATE ON wallets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_funding_updated_at BEFORE UPDATE ON funding_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_api_clients_updated_at BEFORE UPDATE ON api_clients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_vtu_tx_updated_at BEFORE UPDATE ON vtu_transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_agent_apps_updated_at BEFORE UPDATE ON agent_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_settings_updated_at BEFORE UPDATE ON settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_webhook_endpoints_updated_at BEFORE UPDATE ON webhook_endpoints
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Immutability Guard on Ledger & Audit Logs
CREATE OR REPLACE FUNCTION public.prevent_row_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Rows in table % are immutable and cannot be modified or deleted', TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER trg_wallet_transactions_immutable
  BEFORE UPDATE OR DELETE ON wallet_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_row_mutation();

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_row_mutation();

-- Automatic Profile & Wallet Provisioning on Supabase Auth Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.wallets (user_id, balance_kobo)
  VALUES (NEW.id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
