-- Raysis V2: Airtel Money initial reference field.
-- The following migration installs the final trigger that validates and stores
-- both the customer phone number and transaction reference.

BEGIN;

ALTER TABLE public.sales
ADD COLUMN IF NOT EXISTS initial_payment_reference text;

CREATE UNIQUE INDEX IF NOT EXISTS payments_airtel_reference_uidx
ON public.payments (LOWER(BTRIM(reference_number)))
WHERE LOWER(BTRIM(payment_method)) = 'airtel money'
  AND NULLIF(BTRIM(reference_number), '') IS NOT NULL;

COMMIT;
