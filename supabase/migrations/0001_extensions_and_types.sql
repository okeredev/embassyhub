-- Phase 1: Extensions and Custom Types for EmbassyHub
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- User roles (RBAC)
CREATE TYPE user_role AS ENUM ('customer', 'agent', 'staff', 'admin');

-- Service & Order types
CREATE TYPE fulfilment_type AS ENUM ('automatic', 'manual');
CREATE TYPE order_status AS ENUM ('submitted', 'processing', 'completed', 'failed', 'refunded');
CREATE TYPE order_source AS ENUM ('web', 'api');

-- Wallet & Funding types
CREATE TYPE wallet_tx_type AS ENUM ('credit', 'debit');
CREATE TYPE wallet_tx_category AS ENUM (
  'paystack_funding',
  'bank_transfer',
  'order_payment',
  'order_refund',
  'admin_adjustment',
  'api_order_payment'
);
CREATE TYPE funding_method AS ENUM ('paystack', 'bank_transfer');
CREATE TYPE funding_status AS ENUM ('pending', 'approved', 'rejected', 'completed', 'failed');

-- VTU & Applications
CREATE TYPE vtu_status AS ENUM ('pending', 'success', 'failed', 'reversed');
CREATE TYPE application_status AS ENUM ('pending', 'approved', 'rejected');

-- Public Reseller API & Webhooks
CREATE TYPE api_client_status AS ENUM ('pending', 'approved', 'suspended', 'rejected');
CREATE TYPE api_environment AS ENUM ('live', 'test');
CREATE TYPE webhook_delivery_status AS ENUM ('pending', 'delivered', 'retrying', 'failed');
