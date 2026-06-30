-- =============================================================================
-- Security & performance hardening migration
-- (claimFirstAdmin protection, transaction_number uniqueness, search indexes,
--  grouped receipt counts RPC, private storage bucket enforcement)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Admin audit log + atomic, race-safe "claim first admin" RPC
-- -----------------------------------------------------------------------------

CREATE TABLE public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  performed_by_email TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.admin_audit_logs TO authenticated;
GRANT ALL ON public.admin_audit_logs TO service_role;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view admin audit logs"
ON public.admin_audit_logs FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Atomically: check that no admin exists yet, insert the role, and write
-- the audit log entry — all inside one transaction, guarded by an advisory
-- lock so two concurrent calls can't both "win" the race.
-- SECURITY DEFINER + execute restricted to service_role only: this function
-- is only ever called from the server (supabaseAdmin), never directly from
-- a browser session, even though the secret check itself happens in app code.
CREATE OR REPLACE FUNCTION public.claim_first_admin(_user_id uuid, _email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_exists boolean;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('claim_first_admin'));

  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') INTO admin_exists;
  IF admin_exists THEN
    RETURN false;
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'admin');

  INSERT INTO public.admin_audit_logs (action, performed_by, performed_by_email, metadata)
  VALUES ('first_admin_claimed', _user_id, _email, jsonb_build_object('via', 'claimFirstAdmin'));

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_first_admin(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_first_admin(uuid, text) TO service_role;

-- -----------------------------------------------------------------------------
-- 2) Prevent transaction_number reuse across receipts
-- -----------------------------------------------------------------------------
-- Application code already checks for duplicates before inserting (with a
-- friendly Arabic error message); this constraint is the second line of
-- defense that closes the race between that check and the insert.

ALTER TABLE public.payment_receipts
  ADD CONSTRAINT payment_receipts_transaction_number_unique UNIQUE (transaction_number);

-- -----------------------------------------------------------------------------
-- 3) Search performance: trigram indexes for the ilike-based admin search
--    (listReceipts searches order_number, customer_name, customer_phone,
--    customer_email, transaction_number)
-- -----------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS orders_order_number_trgm_idx
  ON public.orders USING GIN (order_number gin_trgm_ops);
CREATE INDEX IF NOT EXISTS orders_customer_name_trgm_idx
  ON public.orders USING GIN (customer_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS orders_customer_phone_trgm_idx
  ON public.orders USING GIN (customer_phone gin_trgm_ops);
CREATE INDEX IF NOT EXISTS orders_customer_email_trgm_idx
  ON public.orders USING GIN (customer_email gin_trgm_ops);
CREATE INDEX IF NOT EXISTS payment_receipts_transaction_number_trgm_idx
  ON public.payment_receipts USING GIN (transaction_number gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- 4) Grouped receipt counts in one round trip (replaces 4 separate count()
--    calls previously made by fetchCounts in admin.functions.ts)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.payment_receipts_counts()
RETURNS TABLE (approval_status public.approval_status, count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT approval_status, count(*) AS count
  FROM public.payment_receipts
  GROUP BY approval_status;
$$;

REVOKE EXECUTE ON FUNCTION public.payment_receipts_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.payment_receipts_counts() TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5) Ensure the payment receipts storage bucket is private (idempotent).
--    No bucket-creation migration existed in this repo prior to this change
--    (the bucket was created out-of-band via the dashboard/Lovable Cloud);
--    this statement is a no-op if the bucket doesn't exist yet, and forces
--    public = false if it does.
-- -----------------------------------------------------------------------------

UPDATE storage.buckets SET public = false WHERE id = 'payment-receipts';
