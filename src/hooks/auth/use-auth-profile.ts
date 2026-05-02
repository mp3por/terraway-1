import { profileSig } from "@/components/signals";
import type { Profile } from "@shared/domain/profile/profile";

/**
 * Returns the current user profile (never null).
 *
 * Must be used inside a component rendered within AuthProvider,
 * which guarantees profileSig is populated before children mount.
 */

export function useAuthProfile(): Profile {
  const profile = profileSig.value;
  if (!profile) {
    throw new Error("useAuthProfile must be used within AuthProvider");
  }
  return profile;
}
