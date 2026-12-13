-- Phase 1: Role Helpers & Atomic Wallet/Order/Rate-Limit RPC Functions

CREATE OR REPLACE FUNCTION public.is_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND role = 'admin' AND is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = uid AND role IN ('staff', 'admin') AND is_suspended = false
  );
$$;

-- Atomic Wallet Credit (Idempotent by reference)
CREATE OR REPLACE FUNCTION public.credit_wallet(
  p_user_id UUID,
  p_amount_kobo BIGINT,
  p_category wallet_tx_category,
  p_reference TEXT,
  p_description TEXT,
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_actor_id UUID DEFAULT NULL,
  p_order_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing wallet_transactions%ROWTYPE;
  v_wallet wallets%ROWTYPE;
  v_after BIGINT;
  v_tx_id UUID;
BEGIN
  IF p_amount_kobo IS NULL OR p_amount_kobo <= 0 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT: Credit amount must be positive';
  END IF;

  SELECT * INTO v_existing
  FROM public.wallet_transactions
  WHERE reference = p_reference;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'transaction_id', v_existing.id,
      'wallet_id', v_existing.wallet_id,
      'balance_before_kobo', v_existing.balance_before_kobo,
      'balance_after_kobo', v_existing.balance_after_kobo,
      'already_processed', true
    );
  END IF;

  SELECT * INTO v_wallet
  FROM public.wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'WALLET_NOT_FOUND: Wallet does not exist for user %', p_user_id;
  END IF;

  v_after := v_wallet.balance_kobo + p_amount_kobo;

  UPDATE public.wallets
  SET balance_kobo = v_after
  WHERE id = v_wallet.id;

  INSERT INTO public.wallet_transactions (
    wallet_id, user_id, type, category, amount_kobo,
    balance_before_kobo, balance_after_kobo, reference,
    order_id, description, metadata, created_by
  )
  VALUES (
    v_wallet.id, p_user_id, 'credit', p_category, p_amount_kobo,
    v_wallet.balance_kobo, v_after, p_reference,
    p_order_id, p_description, COALESCE(p_metadata, '{}'::jsonb), p_actor_id
  )
  RETURNING id INTO v_tx_id;

  RETURN jsonb_build_object(
    'transaction_id', v_tx_id,
    'wallet_id', v_wallet.id,
    'balance_before_kobo', v_wallet.balance_kobo,
    'balance_after_kobo', v_after,
    'already_processed', false
  );
END;
$$;

-- Atomic Direct Wallet Debit (e.g. Admin Adjustment)
CREATE OR REPLACE FUNCTION public.debit_wallet_direct(
  p_user_id UUID,
  p_amount_kobo BIGINT,
  p_category wallet_tx_category,
  p_reference TEXT,
  p_description TEXT,
  p_metadata JSONB DEFAULT '{}'::jsonb,
  p_actor_id UUID DEFAULT NULL,
  p_order_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing wallet_transactions%ROWTYPE;
  v_wallet wallets%ROWTYPE;
  v_after BIGINT;
  v_tx_id UUID;
BEGIN
  IF p_amount_kobo IS NULL OR p_amount_kobo <= 0 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT: Debit amount must be positive';
  END IF;

  SELECT * INTO v_existing
  FROM public.wallet_transactions
  WHERE reference = p_reference;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'transaction_id', v_existing.id,
      'wallet_id', v_existing.wallet_id,
      'balance_before_kobo', v_existing.balance_before_kobo,
      'balance_after_kobo', v_existing.balance_after_kobo,
      'already_processed', true
    );
  END IF;

  SELECT * INTO v_wallet
  FROM public.wallets
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'WALLET_NOT_FOUND';
  END IF;

  IF v_wallet.balance_kobo < p_amount_kobo THEN
    RAISE EXCEPTION 'INSUFFICIENT_BALANCE: Available % kobo, required % kobo', v_wallet.balance_kobo, p_amount_kobo;
  END IF;

  v_after := v_wallet.balance_kobo - p_amount_kobo;

  UPDATE public.wallets
  SET balance_kobo = v_after
  WHERE id = v_wallet.id;

  INSERT INTO public.wallet_transactions (
    wallet_id, user_id, type, category, amount_kobo,
    balance_before_kobo, balance_after_kobo, reference,
    order_id, description, metadata, created_by
  )
  VALUES (
    v_wallet.id, p_user_id, 'debit', p_category, p_amount_kobo,
    v_wallet.balance_kobo, v_after, p_reference,
    p_order_id, p_description, COALESCE(p_metadata, '{}'::jsonb), p_actor_id
  )
  RETURNING id INTO v_tx_id;

  RETURN jsonb_build_object(
    'transaction_id', v_tx_id,
    'wallet_id', v_wallet.id,
    'balance_before_kobo', v_wallet.balance_kobo,
    'balance_after_kobo', v_after,
    'already_processed', false
  );
END;
$$;

-- Atomic Wallet Debit + Order Creation (Single DB Transaction)
CREATE OR REPLACE FUNCTION public.debit_wallet_and_create_order(
  p_user_id UUID,
  p_service_id UUID,
  p_order_number TEXT,
  p_source order_source,
  p_api_client_id UUID,
  p_client_reference TEXT,
  p_is_sandbox BOOLEAN,
  p_fulfilment_type fulfilment_type,
  p_unit_price_kobo BIGINT,
  p_cost_price_kobo BIGINT,
  p_quantity INTEGER,
  p_form_data JSONB,
  p_tx_reference TEXT,
  p_description TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet wallets%ROWTYPE;
  v_total_kobo BIGINT;
  v_after_kobo BIGINT;
  v_order_id UUID;
  v_tx_category wallet_tx_category;
BEGIN
  IF p_quantity IS NULL OR p_quantity < 1 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY';
  END IF;

  v_total_kobo := p_unit_price_kobo * p_quantity;

  IF NOT p_is_sandbox THEN
    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'WALLET_NOT_FOUND';
    END IF;

    IF v_wallet.balance_kobo < v_total_kobo THEN
      RAISE EXCEPTION 'INSUFFICIENT_BALANCE: Available % kobo, required % kobo', v_wallet.balance_kobo, v_total_kobo;
    END IF;

    v_after_kobo := v_wallet.balance_kobo - v_total_kobo;

    UPDATE public.wallets
    SET balance_kobo = v_after_kobo
    WHERE id = v_wallet.id;
  ELSE
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = p_user_id;
    v_after_kobo := COALESCE(v_wallet.balance_kobo, 0);
  END IF;

  INSERT INTO public.orders (
    order_number, user_id, service_id, source, api_client_id,
    client_reference, is_sandbox, status, fulfilment_type,
    quantity, unit_price_kobo, cost_price_kobo, total_amount_kobo, form_data
  )
  VALUES (
    p_order_number, p_user_id, p_service_id, p_source, p_api_client_id,
    p_client_reference, p_is_sandbox, 'submitted', p_fulfilment_type,
    p_quantity, p_unit_price_kobo, p_cost_price_kobo, v_total_kobo, COALESCE(p_form_data, '{}'::jsonb)
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_status_history (order_id, from_status, to_status, note, changed_by)
  VALUES (v_order_id, NULL, 'submitted', 'Order submitted', p_user_id);

  IF NOT p_is_sandbox AND v_total_kobo > 0 THEN
    v_tx_category := CASE WHEN p_source = 'api' THEN 'api_order_payment' ELSE 'order_payment' END;

    INSERT INTO public.wallet_transactions (
      wallet_id, user_id, type, category, amount_kobo,
      balance_before_kobo, balance_after_kobo, reference,
      order_id, description, metadata, created_by
    )
    VALUES (
      v_wallet.id, p_user_id, 'debit', v_tx_category, v_total_kobo,
      v_wallet.balance_kobo, v_after_kobo, p_tx_reference,
      v_order_id, p_description, jsonb_build_object('order_number', p_order_number, 'source', p_source), p_user_id
    );
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', p_order_number,
    'total_amount_kobo', v_total_kobo,
    'balance_after_kobo', v_after_kobo
  );
END;
$$;

-- Atomic Order Refund to Wallet (Idempotent)
CREATE OR REPLACE FUNCTION public.refund_order_to_wallet(
  p_order_id UUID,
  p_reason TEXT,
  p_actor_id UUID DEFAULT NULL,
  p_allow_completed BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order orders%ROWTYPE;
  v_credit JSONB;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;

  IF v_order.status = 'refunded' THEN
    RETURN jsonb_build_object('already_refunded', true, 'order_id', v_order.id, 'amount_kobo', v_order.total_amount_kobo);
  END IF;

  IF v_order.status = 'completed' AND NOT p_allow_completed THEN
    RAISE EXCEPTION 'ORDER_ALREADY_COMPLETED';
  END IF;

  IF NOT v_order.is_sandbox AND v_order.total_amount_kobo > 0 THEN
    v_credit := public.credit_wallet(
      v_order.user_id,
      v_order.total_amount_kobo,
      'order_refund',
      'refund_' || v_order.id::text,
      'Refund for order ' || v_order.order_number || ': ' || COALESCE(p_reason, 'Order failed'),
      jsonb_build_object('order_number', v_order.order_number, 'reason', p_reason),
      p_actor_id,
      v_order.id
    );
  END IF;

  UPDATE public.orders
  SET
    status = 'refunded',
    failure_reason = COALESCE(failure_reason, p_reason),
    refunded_at = now()
  WHERE id = v_order.id;

  INSERT INTO public.order_status_history (order_id, from_status, to_status, note, changed_by)
  VALUES (v_order.id, v_order.status, 'refunded', COALESCE(p_reason, 'Refunded to wallet'), p_actor_id);

  RETURN jsonb_build_object(
    'already_refunded', false,
    'order_id', v_order.id,
    'amount_kobo', v_order.total_amount_kobo,
    'credit', COALESCE(v_credit, '{}'::jsonb)
  );
END;
$$;

-- Atomic Bank Transfer Approval
CREATE OR REPLACE FUNCTION public.approve_funding_request(
  p_funding_id UUID,
  p_actor_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req funding_requests%ROWTYPE;
  v_credit JSONB;
BEGIN
  SELECT * INTO v_req
  FROM public.funding_requests
  WHERE id = p_funding_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FUNDING_REQUEST_NOT_FOUND';
  END IF;

  IF v_req.status <> 'pending' THEN
    RETURN jsonb_build_object('already_reviewed', true, 'status', v_req.status);
  END IF;

  v_credit := public.credit_wallet(
    v_req.user_id,
    v_req.amount_kobo,
    'bank_transfer',
    'bank_' || v_req.reference,
    'Bank transfer wallet funding (' || v_req.reference || ')',
    jsonb_build_object('funding_request_id', v_req.id, 'sender_name', v_req.sender_name),
    p_actor_id,
    NULL
  );

  UPDATE public.funding_requests
  SET
    status = 'approved',
    reviewed_by = p_actor_id,
    reviewed_at = now()
  WHERE id = v_req.id;

  RETURN jsonb_build_object(
    'already_reviewed', false,
    'funding_request_id', v_req.id,
    'credit', v_credit
  );
END;
$$;

-- Serverless Sliding-Window Rate Limiter
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_bucket_key TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER DEFAULT 60
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_row rate_limit_buckets%ROWTYPE;
  v_reset TIMESTAMPTZ;
BEGIN
  INSERT INTO public.rate_limit_buckets (bucket_key, window_start, request_count)
  VALUES (p_bucket_key, v_now, 1)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    window_start = CASE
      WHEN rate_limit_buckets.window_start + make_interval(secs => p_window_seconds) <= v_now
      THEN v_now
      ELSE rate_limit_buckets.window_start
    END,
    request_count = CASE
      WHEN rate_limit_buckets.window_start + make_interval(secs => p_window_seconds) <= v_now
      THEN 1
      ELSE rate_limit_buckets.request_count + 1
    END
  RETURNING * INTO v_row;

  v_reset := v_row.window_start + make_interval(secs => p_window_seconds);

  RETURN jsonb_build_object(
    'allowed', v_row.request_count <= p_limit,
    'current_count', v_row.request_count,
    'limit', p_limit,
    'remaining', GREATEST(0, p_limit - v_row.request_count),
    'reset_epoch', EXTRACT(EPOCH FROM v_reset)::BIGINT
  );
END;
$$;

-- Lock down privileged RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.credit_wallet(UUID, BIGINT, wallet_tx_category, TEXT, TEXT, JSONB, UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.debit_wallet_direct(UUID, BIGINT, wallet_tx_category, TEXT, TEXT, JSONB, UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.debit_wallet_and_create_order(UUID, UUID, TEXT, order_source, UUID, TEXT, BOOLEAN, fulfilment_type, BIGINT, BIGINT, INTEGER, JSONB, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.refund_order_to_wallet(UUID, TEXT, UUID, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.approve_funding_request(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.credit_wallet(UUID, BIGINT, wallet_tx_category, TEXT, TEXT, JSONB, UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.debit_wallet_direct(UUID, BIGINT, wallet_tx_category, TEXT, TEXT, JSONB, UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.debit_wallet_and_create_order(UUID, UUID, TEXT, order_source, UUID, TEXT, BOOLEAN, fulfilment_type, BIGINT, BIGINT, INTEGER, JSONB, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.refund_order_to_wallet(UUID, TEXT, UUID, BOOLEAN) TO service_role;
GRANT EXECUTE ON FUNCTION public.approve_funding_request(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
