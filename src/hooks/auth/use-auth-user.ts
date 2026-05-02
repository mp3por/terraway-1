import { userSig } from "@/components/signals";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";

/**
 * Returns the current authenticated user (never null).
 *
 * Must be used inside a component rendered within AuthProvider,
 * which guarantees userSig is populated before children mount.
 */

export function useAuthUser(): AuthUser {
  const user = userSig.value;
  if (!user) {
    throw new Error("useAuthUser must be used within AuthProvider");
  }
  return user;
}
