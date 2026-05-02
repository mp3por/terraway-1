import { CreateSupabaseAdminClientError } from "@server/supabase/client_server_admin";
import { CreateSupabaseServerRouteClientError, UnauthorizedUserServerRouteError } from "@server/supabase/client_server_route";
import { MergeAnonymousUserIntoUserError } from "@shared/errors/merge_anonymous_user_into_user_error";
import { NotFoundError } from "@shared/errors/not_found_error";
import { UserMustBeAnonymousError } from "@shared/errors/user_must_be_anonymous_error";
import { UserMustNotBeAnonymousError } from "@shared/errors/user_must_not_be_anonymous_error";
import { ValidationError } from "@shared/errors/validation_error";

export function errorToStatus(error: Error): number {
  if (error instanceof ValidationError) return 400;
  if (error instanceof UserMustBeAnonymousError) return 400;
  if (error instanceof UserMustNotBeAnonymousError) return 400;
  if (error instanceof NotFoundError) return 404;
  if (error instanceof UnauthorizedUserServerRouteError) return 401;
  if (error instanceof CreateSupabaseServerRouteClientError) return 500;
  if (error instanceof CreateSupabaseAdminClientError) return 500;
  if (error instanceof MergeAnonymousUserIntoUserError) return 400;
  return 500;
}
