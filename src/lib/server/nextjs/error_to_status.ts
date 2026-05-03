import { CreateSupabaseAdminClientError } from "@server/supabase/client_server_admin";
import { CreateSupabaseServerEndpointClientError, UnauthorizedUserServerEndpointError } from "@server/supabase/client_server_endpoint";
import { NotFoundError } from "@shared/errors/not_found_error";
import { ValidationError } from "@shared/errors/validation_error";

export function errorToStatus(error: Error): number {
  if (error instanceof ValidationError) return 400;
  if (error instanceof NotFoundError) return 404;
  if (error instanceof UnauthorizedUserServerEndpointError) return 401;
  if (error instanceof CreateSupabaseServerEndpointClientError) return 500;
  if (error instanceof CreateSupabaseAdminClientError) return 500;
  return 500;
}
