-- Phase 1: Row Level Security (RLS) Policies on All 23 Tables & Privilege Guards

-- Prevent non-admin users from mutating their own role, tier, or suspension status
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user NOT IN ('postgres', 'service_role', 'supabase_admin') AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.agent_tier_id IS DISTINCT FROM OLD.agent_tier_id
       OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Cannot modify privileged profile fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_profile_privileged_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- Enable RLS on all 23 tables
ALTER TABLE agent_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE vtu_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_request_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_endpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_buckets ENABLE ROW LEVEL SECURITY;

-- 1. agent_tiers
CREATE POLICY "Public can read agent tiers" ON agent_tiers
  FOR SELECT USING (true);
CREATE POLICY "Admins manage agent tiers" ON agent_tiers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. profiles
CREATE POLICY "Users read own profile and staff/admin read all" ON profiles
  FOR SELECT USING (auth.uid() = id OR public.is_staff_or_admin());
CREATE POLICY "Users update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Admins manage all profiles" ON profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. service_categories
CREATE POLICY "Public read active categories" ON service_categories
  FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Admins manage categories" ON service_categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. services
CREATE POLICY "Public read services" ON services
  FOR SELECT USING (true);
CREATE POLICY "Admins manage services" ON services
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. wallets (read-only for owner/admin; mutations strictly via SECURITY DEFINER RPCs)
CREATE POLICY "Users read own wallet" ON wallets
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 6. wallet_transactions (immutable; read-only for owner/admin)
CREATE POLICY "Users read own wallet transactions" ON wallet_transactions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- 7. funding_requests
CREATE POLICY "Users read own funding requests" ON funding_requests
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users insert own bank transfer funding requests" ON funding_requests
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND method = 'bank_transfer'
    AND status = 'pending'
  );
CREATE POLICY "Admins manage funding requests" ON funding_requests
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 8. api_clients
CREATE POLICY "Users read own api client" ON api_clients
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users apply for api client" ON api_clients
  FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "Admins manage api clients" ON api_clients
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 9. orders (created via RPC; read by owner or staff/admin; updated by staff/admin)
CREATE POLICY "Users read own orders and staff/admin read all" ON orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_staff_or_admin());
CREATE POLICY "Staff and admins update orders" ON orders
  FOR UPDATE USING (public.is_staff_or_admin()) WITH CHECK (public.is_staff_or_admin());
CREATE POLICY "Admins delete orders" ON orders
  FOR DELETE USING (public.is_admin());

-- 10. order_status_history
CREATE POLICY "Read order status history for own orders or staff/admin" ON order_status_history
  FOR SELECT USING (
    public.is_staff_or_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );
CREATE POLICY "Staff and admins insert order history" ON order_status_history
  FOR INSERT WITH CHECK (public.is_staff_or_admin());

-- 11. order_files
CREATE POLICY "Read order files for own orders or staff/admin" ON order_files
  FOR SELECT USING (
    public.is_staff_or_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );
CREATE POLICY "Upload order documents or staff results" ON order_files
  FOR INSERT WITH CHECK (
    (
      file_kind = 'customer_document'
      AND uploaded_by = auth.uid()
      AND EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
    )
    OR (public.is_staff_or_admin() AND uploaded_by = auth.uid())
  );

-- 12. vtu_transactions
CREATE POLICY "Admins read vtu transactions" ON vtu_transactions
  FOR SELECT USING (public.is_admin());

-- 13. beneficiaries
CREATE POLICY "Users manage own beneficiaries" ON beneficiaries
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins read beneficiaries" ON beneficiaries
  FOR SELECT USING (public.is_admin());

-- 14. agent_applications
CREATE POLICY "Users read own agent applications" ON agent_applications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users submit agent application" ON agent_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "Admins manage agent applications" ON agent_applications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 15. notifications
CREATE POLICY "Users read own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users mark own notifications read" ON notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins manage notifications" ON notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 16. settings
CREATE POLICY "Public read public settings" ON settings
  FOR SELECT USING (is_public = true OR public.is_admin());
CREATE POLICY "Admins manage settings" ON settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 17. audit_logs
CREATE POLICY "Admins read audit logs" ON audit_logs
  FOR SELECT USING (public.is_admin());

-- 18. api_keys
CREATE POLICY "Owners manage own api keys" ON api_keys
  FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.api_clients c WHERE c.id = api_client_id AND c.user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.api_clients c WHERE c.id = api_client_id AND c.user_id = auth.uid() AND c.status = 'approved')
  );

-- 19. api_request_logs
CREATE POLICY "Owners and admins read api request logs" ON api_request_logs
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.api_clients c WHERE c.id = api_client_id AND c.user_id = auth.uid())
  );

-- 20. webhook_endpoints
CREATE POLICY "Owners manage own webhook endpoints" ON webhook_endpoints
  FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.api_clients c WHERE c.id = api_client_id AND c.user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.api_clients c WHERE c.id = api_client_id AND c.user_id = auth.uid() AND c.status = 'approved')
  );

-- 21. webhook_deliveries
CREATE POLICY "Owners and admins read webhook deliveries" ON webhook_deliveries
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.api_clients c WHERE c.id = api_client_id AND c.user_id = auth.uid())
  );

-- 22. idempotency_keys (admin / service_role only)
CREATE POLICY "Admins read idempotency keys" ON idempotency_keys
  FOR SELECT USING (public.is_admin());

-- 23. rate_limit_buckets (admin / service_role only)
CREATE POLICY "Admins read rate limit buckets" ON rate_limit_buckets
  FOR SELECT USING (public.is_admin());
