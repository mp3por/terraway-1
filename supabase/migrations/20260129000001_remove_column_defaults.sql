-- Remove all column defaults (except id fields)
-- This ensures all values are explicitly set in application code,
-- making the logic clearer and more predictable.

-- ============================================
-- profiles table
-- ============================================

-- Remove default from created_at
ALTER TABLE public.profiles ALTER COLUMN created_at DROP DEFAULT;

-- Remove default from updated_at
ALTER TABLE public.profiles ALTER COLUMN updated_at DROP DEFAULT;

-- Update handle_new_user trigger to explicitly set timestamps
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  now_utc timestamptz := now();
BEGIN
  INSERT INTO public.profiles (id, email, full_name, created_at, updated_at)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name', now_utc, now_utc);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Remove the auto-update trigger for updated_at (must be explicit in code)
DROP TRIGGER IF EXISTS on_profile_updated ON public.profiles;
DROP FUNCTION IF EXISTS public.handle_updated_at();

-- ============================================
-- merge_tokens table
-- ============================================

-- Remove default from created_at
ALTER TABLE public.merge_tokens ALTER COLUMN created_at DROP DEFAULT;

-- Remove default from expires_at
ALTER TABLE public.merge_tokens ALTER COLUMN expires_at DROP DEFAULT;
