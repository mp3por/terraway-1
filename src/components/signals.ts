import { signal } from "@preact/signals-react";
import type { AuthUser } from "@shared/domain/auth_user/auth_user";
import type { Profile } from "@shared/domain/profile/profile";

export const userSig = signal<AuthUser | null>(null);
export const profileSig = signal<Profile | null>(null);
