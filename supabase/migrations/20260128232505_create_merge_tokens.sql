-- Create merge_tokens table for secure anonymous-to-existing user merge
-- These tokens are server-issued and stored server-side to ensure only the
-- specific anonymous user who requested the token can merge their data.

create table public.merge_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  anonymous_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes')
);

-- Index for fast token lookup during merge
create index idx_merge_tokens_token on public.merge_tokens(token);

-- Index for cleanup of expired tokens
create index idx_merge_tokens_expires on public.merge_tokens(expires_at);

-- Enable RLS with NO policies = only service_role can access
-- This is intentional: merge tokens should never be accessible from the client
alter table public.merge_tokens enable row level security;

-- Function to clean up expired tokens (can be called periodically via pg_cron or manually)
create or replace function public.cleanup_expired_merge_tokens()
returns void as $$
begin
  delete from public.merge_tokens where expires_at < now();
end;
$$ language plpgsql security definer;

-- Add comment for documentation
comment on table public.merge_tokens is 'Server-issued tokens for secure anonymous user data merge during login flow';
comment on column public.merge_tokens.token is 'Random 64-character hex token';
comment on column public.merge_tokens.anonymous_user_id is 'The anonymous user who will have their data merged';
comment on column public.merge_tokens.expires_at is 'Token expires 10 minutes after creation';
