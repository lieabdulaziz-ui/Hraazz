
-- Enums
CREATE TYPE public.payment_method AS ENUM ('jeeb', 'kuraimi');
CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'rejected', 'refunded');
CREATE TYPE public.order_status AS ENUM ('pending_payment', 'paid', 'preparing', 'completed', 'cancelled');
CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected', 'reupload_requested');
CREATE TYPE public.app_role AS ENUM ('admin', 'staff');

-- Updated-at helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ORDERS
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT ('HRZ-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text,'-','') from 1 for 6))),
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT NOT NULL,
  customer_note TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
  currency TEXT NOT NULL DEFAULT 'YER',
  payment_method public.payment_method,
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  order_status public.order_status NOT NULL DEFAULT 'pending_payment',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER orders_set_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX orders_created_idx ON public.orders (created_at DESC);
CREATE INDEX orders_payment_status_idx ON public.orders (payment_status);

-- PAYMENT RECEIPTS
CREATE TABLE public.payment_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method public.payment_method NOT NULL,
  transaction_number TEXT NOT NULL,
  receipt_path TEXT NOT NULL, -- storage path in private bucket
  receipt_mime TEXT,
  customer_notes TEXT,
  admin_notes TEXT,
  approval_status public.approval_status NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.payment_receipts TO authenticated;
GRANT ALL ON public.payment_receipts TO service_role;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER payment_receipts_set_updated_at
BEFORE UPDATE ON public.payment_receipts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX payment_receipts_order_idx ON public.payment_receipts (order_id);
CREATE INDEX payment_receipts_approval_idx ON public.payment_receipts (approval_status);
CREATE INDEX payment_receipts_txn_idx ON public.payment_receipts (transaction_number);
CREATE INDEX payment_receipts_created_idx ON public.payment_receipts (created_at DESC);

-- USER ROLES + has_role function
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

-- POLICIES
-- user_roles: a user can see their own roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- orders: admins and staff can view/update; nobody else
CREATE POLICY "Staff can view orders"
ON public.orders FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admins can update orders"
ON public.orders FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- payment_receipts: admins and staff can view; admins can update
CREATE POLICY "Staff can view receipts"
ON public.payment_receipts FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'staff'));

CREATE POLICY "Admins can update receipts"
ON public.payment_receipts FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Merchant accounts (configurable instructions shown on payment page)
CREATE TABLE public.merchant_accounts (
  method public.payment_method PRIMARY KEY,
  account_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  instructions TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.merchant_accounts TO authenticated, anon;
GRANT ALL ON public.merchant_accounts TO service_role;
ALTER TABLE public.merchant_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read merchant accounts"
ON public.merchant_accounts FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Admins can manage merchant accounts"
ON public.merchant_accounts FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.merchant_accounts (method, account_name, account_number, instructions) VALUES
  ('jeeb', 'حراز كوفي', '777000000', 'افتح تطبيق Jeeb واختر تحويل، ثم أدخل الرقم وحوّل المبلغ الإجمالي.'),
  ('kuraimi', 'حراز كوفي', '777000000', 'افتح تطبيق الكريمي موبايل واختر تحويل بين الحسابات، ثم أدخل الرقم وحوّل المبلغ.');
