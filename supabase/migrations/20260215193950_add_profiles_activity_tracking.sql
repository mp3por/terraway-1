-- Add last_activity_at to profiles for tracking user activity
-- Used to identify inactive anonymous users for cleanup (better than last_sign_in_at)

ALTER TABLE public.profiles ADD COLUMN last_activity_at timestamptz;

-- Backfill existing rows with updated_at as best approximation
UPDATE public.profiles SET last_activity_at = updated_at WHERE last_activity_at IS NULL;

-- Update handle_new_user to set last_activity_at on new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  now_utc timestamptz := now();
BEGIN
  INSERT INTO public.profiles (id, email, full_name, created_at, updated_at, last_activity_at)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name', now_utc, now_utc, now_utc);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC to get inactive anonymous user IDs for cleanup endpoint
-- Returns users who are: anonymous, no email identity, inactive 30+ days (or never active)
CREATE OR REPLACE FUNCTION public.get_inactive_anonymous_user_ids()
RETURNS uuid[] AS $$
  SELECT COALESCE(array_agg(u.id), ARRAY[]::uuid[])
  FROM auth.users u
  INNER JOIN public.profiles p ON p.id = u.id
  WHERE u.is_anonymous = true
    AND u.email_confirmed_at IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM auth.identities i
      WHERE i.user_id = u.id AND i.provider = 'email'
    )
    AND (p.last_activity_at < now() - interval '30 days' OR p.last_activity_at IS NULL);
$$ LANGUAGE sql SECURITY DEFINER;
