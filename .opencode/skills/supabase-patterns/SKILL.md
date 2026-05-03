---
name: supabase-patterns
description: Load this skill when working with Supabase — RLS policies, migrations, storage, client creation, and auth patterns specific to this project.
---

# Supabase Patterns for Foodobox

## Client creation

This project uses three Supabase client types, each in its own file:

| Client | File | Use case |
|--------|------|----------|
| Server Endpoint | `@server/supabase/client_server_endpoint.ts` | API endpoint handlers — `createSupabaseServerEndpointClientOrThrow()` returns `{ supabase, applyCookies }` |
| Server Admin | `@server/supabase/client_server_admin.ts` | Bypass RLS — `createSupabaseAdminClientOrThrow()` |
| Server Components | `@server/supabase/client_server_components.ts` | React Server Components — `createClient()` |
| Browser | `@client/supabase/client_browser.ts` | Client components — `createClient()` |

**Injection rule**: Services and repositories receive the client as a parameter (`{ client }` or `{ adminClient }`). They never create clients internally.

## RLS patterns

Every table must have RLS enabled:

```sql
alter table public.<table_name> enable row level security;
```

### Common policy patterns

```sql
-- Users read their own data
create policy "<table>: select own"
  on public.<table_name> for select
  using (auth.uid() = user_id);

-- Users insert their own data
create policy "<table>: insert own"
  on public.<table_name> for insert
  with check (auth.uid() = user_id);

-- Users update their own data
create policy "<table>: update own"
  on public.<table_name> for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Users delete their own data
create policy "<table>: delete own"
  on public.<table_name> for delete
  using (auth.uid() = user_id);
```

### Storage policies

Use folder-based isolation:

```sql
-- Storage: users can upload to their own folder
create policy "storage: upload own"
  on storage.objects for insert
  with check (
    bucket_id = '<bucket>'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
```

## Migration conventions

- **File naming**: `YYYYMMDD_<description>.sql` (e.g. `20250301_create_vendors.sql`)
- **One concern per file**: Don't mix unrelated changes
- **Required columns**: `created_at timestamptz default now() not null`, `updated_at timestamptz default now() not null`
- **Table naming**: `snake_case`, plural (`user_profiles`, `food_boxes`)
- **Column naming**: `snake_case` (`created_at`, `user_id`)
- **Foreign keys**: `{table_singular}_id` (`user_id`, `order_id`)
- **Apply with**: `supabase migration up` — NEVER `supabase db reset` (it deletes data)
- **Rollback comments**: Include SQL comments explaining how to reverse the migration

## Auth patterns

- Anonymous sign-in is supported — users can browse and later merge into a registered account
- `getCurrentAuthUserServerEndpointRepository({ client })` returns `AuthUser` or throws `UnauthorizedUserServerEndpointError`
- `userIsNotAnonymousOrThrow(user)` — use in services when the operation requires a non-anonymous user
- Auth user is mapped from Supabase `User` to domain `AuthUser` at the boundary — never use Supabase `User` type in application code

## Error handling for Supabase queries

```typescript
const { data, error } = await client.from("table").select().eq("id", id).single();
if (error) {
  if (error.code === "PGRST116") throw new NotFoundError("Entity not found");
  throw error;
}
// When .single() succeeds and error is null, data is guaranteed non-null
```

## Environment variables

```
# Public (browser-safe)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

# Server-only (NEVER expose to client)
SUPABASE_SERVICE_ROLE_KEY=
```
