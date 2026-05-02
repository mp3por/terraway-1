-- Re-add trigger to auto-set updated_at on UPDATE when not explicitly passed.
-- When application passes updated_at (e.g. for rollbacks), the passed value is preserved.

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger AS $$
BEGIN
  -- Only set to now() when updated_at was not explicitly included in the UPDATE
  IF NEW.updated_at IS NOT DISTINCT FROM OLD.updated_at THEN
    NEW.updated_at = now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_profile_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();
