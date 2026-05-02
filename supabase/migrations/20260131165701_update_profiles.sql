-- Add needs_password column to profiles table
ALTER TABLE public.profiles ADD COLUMN needs_password boolean;