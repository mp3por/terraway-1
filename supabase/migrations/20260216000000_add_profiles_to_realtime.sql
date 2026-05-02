-- Add profiles table to supabase_realtime publication for cross-device sync
alter publication supabase_realtime add table public.profiles;
