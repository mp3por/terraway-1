"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSignals } from "@preact/signals-react/runtime";
import { GetProfileResponseDataSuccess } from "@/app/api/profile/route";
import { profileSig, userSig } from "@/components/signals";
import { FButton } from "@/components/f_ui/f_button";
import { apiClient, getApiErrorMessage } from "@client/api/client";
import { createSupabaseBrowserClient } from "@client/supabase/client_browser";
import { AUTH_SESSION_REFRESH_QUERY_PARAM } from "@shared/auth/session_refresh_query";
import { authUserFromAuth, type AuthUser } from "@shared/domain/auth_user/auth_user";
import { profileFromApi } from "@shared/domain/profile/profile_api";
import type { User } from "@supabase/supabase-js";

const PROFILE_REFETCH_THROTTLE_MS = 5 * 60 * 1000; // 5 minutes (visibility)
const REALTIME_REFETCH_DEBOUNCE_MS = 3000; // 3 seconds - avoid loop from GET updating last_activity_at

export function AuthProvider({ children }: { children: React.ReactNode }) {
  useSignals();
  const [isReady, setIsReady] = useState(false);
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialized = useRef(false);
  const refreshHandledKey = useRef<string | null>(null);
  const lastProfileFetchAtRef = useRef(0);
  const profile = profileSig.value;
  const user = userSig.value;

  // 1) Handle ?refresh=1 reactively and remove it via router.replace
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (!params.has(AUTH_SESSION_REFRESH_QUERY_PARAM)) return;

    const key = `${pathname}?${params.toString()}`;
    if (refreshHandledKey.current === key) return;
    refreshHandledKey.current = key;

    let cancelled = false;

    (async () => {
      if (cancelled) return;
      await supabase.auth.refreshSession();
      if (cancelled) return;

      params.delete(AUTH_SESSION_REFRESH_QUERY_PARAM);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, pathname, router, supabase]);

  // 2) Initialize auth and subscribe; return cleanup correctly
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    let profileChannel: ReturnType<typeof supabase.channel> | null = null;

    const subscribeToProfileChannel = (userId: string) => {
      if (profileChannel) {
        void supabase.removeChannel(profileChannel);
        profileChannel = null;
      }
      if (cancelled) return;
      profileChannel = supabase
        .channel(`profile:${userId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "profiles",
            filter: `id=eq.${userId}`,
          },
          () => {
            if (cancelled) return;
            // Skip if we just fetched - GET /api/profile updates last_activity_at, causing our own Realtime event
            if (Date.now() - lastProfileFetchAtRef.current < REALTIME_REFETCH_DEBOUNCE_MS) return;
            void fetchProfile().catch(console.error);
          }
        )
        .subscribe();
    };

    const fetchProfile = async () => {
      try {
        const profileRes = await apiClient.get<GetProfileResponseDataSuccess>("/api/profile");
        profileSig.value = profileFromApi(profileRes.data.data.profile);
        lastProfileFetchAtRef.current = Date.now();
      } catch (err) {
        throw new Error(getApiErrorMessage(err, "Failed to fetch profile"));
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible" || cancelled) return;
      if (Date.now() - lastProfileFetchAtRef.current < PROFILE_REFETCH_THROTTLE_MS) return;
      void fetchProfile().catch(console.error);
    };

    const ensureUser = async (u: User | null): Promise<AuthUser | null> => {
      if (cancelled) return null;
      if (u) return authUserFromAuth(u);
      const { data } = await supabase.auth.signInAnonymously();
      if (!data.user) throw new Error("Failed to get or create user");
      return authUserFromAuth(data.user);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    (async () => {
      const { data } = await supabase.auth.getUser();
      const currentUser = await ensureUser(data.user);

      if (cancelled) return;

      // set initial state immediately
      userSig.value = currentUser;
      await fetchProfile();
      setIsReady(true);

      const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (cancelled) return;

        const newUser = await ensureUser(session?.user ?? null);
        userSig.value = newUser;
        await fetchProfile();
        if (!cancelled && newUser) {
          subscribeToProfileChannel(newUser.id);
        }

        setIsReady(true);
      });

      unsubscribe = () => sub.subscription.unsubscribe();

      if (!cancelled && currentUser) {
        subscribeToProfileChannel(currentUser.id);
      }
    })();

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      unsubscribe?.();
      if (profileChannel) {
        void supabase.removeChannel(profileChannel);
      }
    };
  }, [supabase]);

  if (!isReady) {
    return <div>Loading...</div>;
  }

  return (
    <>
      {process.env.NODE_ENV === "development" && (
        <div className="flex flex-col gap-2">
          <FButton
            testid="dev-refresh-session-button"
            onClick={() => {
              void supabase.auth.refreshSession();
            }}
            label="Refresh Session"
          />
          <div>User: {JSON.stringify(user)}</div>
          <div>Profile: {JSON.stringify(profile)}</div>
        </div>
      )}

      {children}
    </>
  );
}
