ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS ai_enriched_profile jsonb;
