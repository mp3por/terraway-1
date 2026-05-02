/// <reference types="vitest/globals" />
/**
 * AuthProvider Component Tests
 *
 * Tests that AuthProvider correctly:
 * - Calls useSignals on render
 * - Shows "Loading..." until auth initialization completes
 * - Renders children after initialization
 * - Calls supabase.auth.getUser() to get the current user on mount
 * - Falls back to signInAnonymously() when no user exists
 * - Sets userSig.value via authUserFromAuth after getting/creating user
 * - Fetches profile from API and sets profileSig.value via profileFromApi
 * - Subscribes to onAuthStateChange
 * - Subscribes to Realtime profile channel for the current user
 * - Cleans up subscriptions on unmount (auth listener, profile channel, visibilitychange)
 *
 * All dependencies are mocked: createSupabaseBrowserClient, apiClient, authUserFromAuth,
 * profileFromApi, useSignals, signals, Next.js hooks (useRouter, usePathname, useSearchParams),
 * and FButton. We assert on call parameters and behavior, not dependency internals.
 */
import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import { AuthProvider } from "./auth-provider";

// ── Hoisted mocks ──────────────────────────────────────────────────────────

const {
  mockGetUser,
  mockSignInAnonymously,
  mockRefreshSession,
  mockOnAuthStateChange,
  mockChannel,
  mockRemoveChannel,
  mockRouterReplace,
  mockAuthUserFromAuth,
  mockProfileFromApi,
  mockApiClientGet,
  mockUserSig,
  mockProfileSig,
  mockUnsubscribe,
  mockChannelOn,
  mockChannelSubscribe,
  mockUseSignals,
} = vi.hoisted(() => {
  const mockUnsubscribe = vi.fn();
  const mockChannelSubscribe = vi.fn();
  const mockChannelOn = vi.fn();

  // Channel mock needs to return itself for chaining
  const channelInstance = {
    on: mockChannelOn,
    subscribe: mockChannelSubscribe,
  };
  mockChannelOn.mockReturnValue(channelInstance);
  mockChannelSubscribe.mockReturnValue(channelInstance);

  return {
    mockGetUser: vi.fn(),
    mockSignInAnonymously: vi.fn(),
    mockRefreshSession: vi.fn(),
    mockOnAuthStateChange: vi.fn(),
    mockChannel: vi.fn(() => channelInstance),
    mockRemoveChannel: vi.fn(),
    mockRouterReplace: vi.fn(),
    mockAuthUserFromAuth: vi.fn(),
    mockProfileFromApi: vi.fn(),
    mockApiClientGet: vi.fn(),
    mockUserSig: { value: null },
    mockProfileSig: { value: null },
    mockUnsubscribe,
    mockChannelOn,
    mockChannelSubscribe,
    mockUseSignals: vi.fn(),
  };
});

// ── Mock modules ────────────────────────────────────────────────────────────

vi.mock("@client/supabase/client_browser", () => ({
  createSupabaseBrowserClient: () => ({
    auth: {
      getUser: mockGetUser,
      signInAnonymously: mockSignInAnonymously,
      refreshSession: mockRefreshSession,
      onAuthStateChange: mockOnAuthStateChange,
    },
    channel: mockChannel,
    removeChannel: mockRemoveChannel,
  }),
}));

vi.mock("@client/api/client", () => ({
  apiClient: { get: mockApiClientGet },
  getApiErrorMessage: (_err: unknown, fallback: string) => fallback,
}));

vi.mock("@shared/domain/auth_user/auth_user", () => ({
  authUserFromAuth: mockAuthUserFromAuth,
}));

vi.mock("@shared/domain/profile/profile_api", () => ({
  profileFromApi: mockProfileFromApi,
}));

vi.mock("@/components/signals", () => ({
  userSig: mockUserSig,
  profileSig: mockProfileSig,
}));

vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));

vi.mock("@/components/f_ui/f_button", () => ({
  FButton: ({ label, ...props }: { label: React.ReactNode; [k: string]: unknown }) => <button {...props}>{label}</button>,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockRouterReplace }),
  usePathname: () => "/bg/profile",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/app/api/profile/route", () => ({}));

// ── Helpers ─────────────────────────────────────────────────────────────────

const FAKE_SUPABASE_USER = { id: "user-123", email: "test@test.com" };
const FAKE_AUTH_USER = { id: "user-123", email: "test@test.com", isAnonymous: false };
const FAKE_PROFILE = { id: "user-123", fullName: "Test User" };
const FAKE_PROFILE_API = { id: "user-123", fullName: "Test User" };

function setupDefaultMocks() {
  mockGetUser.mockResolvedValue({ data: { user: FAKE_SUPABASE_USER }, error: null });
  mockSignInAnonymously.mockResolvedValue({ data: { user: FAKE_SUPABASE_USER }, error: null });
  mockRefreshSession.mockResolvedValue({ data: {}, error: null });
  mockAuthUserFromAuth.mockReturnValue(FAKE_AUTH_USER);
  mockProfileFromApi.mockReturnValue(FAKE_PROFILE);
  mockApiClientGet.mockResolvedValue({ data: { data: { profile: FAKE_PROFILE_API } } });
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: mockUnsubscribe } },
  });
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe("AuthProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset chainable returns after clearAllMocks clears them
    const channelInstance = { on: mockChannelOn, subscribe: mockChannelSubscribe };
    mockChannelOn.mockReturnValue(channelInstance);
    mockChannelSubscribe.mockReturnValue(channelInstance);
    mockChannel.mockReturnValue(channelInstance);

    mockUserSig.value = null;
    mockProfileSig.value = null;
    setupDefaultMocks();
  });

  it("calls useSignals on render", async () => {
    setupDefaultMocks();
    await act(async () => {
      render(
        <AuthProvider>
          <div data-testid="child">child</div>
        </AuthProvider>
      );
    });
    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("shows Loading... before auth initialization completes", () => {
    // Make getUser never resolve so initialization stays pending
    mockGetUser.mockReturnValue(new Promise(() => {}));

    render(
      <AuthProvider>
        <div data-testid="child">Content</div>
      </AuthProvider>
    );

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByTestId("child")).not.toBeInTheDocument();
  });

  it("renders children after successful initialization", async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <div data-testid="child">Content</div>
        </AuthProvider>
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("child")).toBeInTheDocument();
    });
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
  });

  it("calls supabase.auth.getUser() on mount", async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
    });

    await waitFor(() => {
      expect(mockGetUser).toHaveBeenCalledTimes(1);
    });
  });

  it("maps the Supabase user via authUserFromAuth and sets userSig", async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
    });

    await waitFor(() => {
      expect(mockAuthUserFromAuth).toHaveBeenCalledWith(FAKE_SUPABASE_USER);
      expect(mockUserSig.value).toBe(FAKE_AUTH_USER);
    });
  });

  it("calls signInAnonymously when getUser returns no user", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

    await act(async () => {
      render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
    });

    await waitFor(() => {
      expect(mockSignInAnonymously).toHaveBeenCalledTimes(1);
      expect(mockAuthUserFromAuth).toHaveBeenCalledWith(FAKE_SUPABASE_USER);
    });
  });

  it("fetches profile via apiClient.get and sets profileSig", async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
    });

    await waitFor(() => {
      expect(mockApiClientGet).toHaveBeenCalledWith("/api/profile");
      expect(mockProfileFromApi).toHaveBeenCalledWith(FAKE_PROFILE_API);
      expect(mockProfileSig.value).toBe(FAKE_PROFILE);
    });
  });

  it("subscribes to onAuthStateChange after initialization", async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
    });

    await waitFor(() => {
      expect(mockOnAuthStateChange).toHaveBeenCalledTimes(1);
      expect(mockOnAuthStateChange).toHaveBeenCalledWith(expect.any(Function));
    });
  });

  it("subscribes to Realtime profile channel for the current user", async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
    });

    await waitFor(() => {
      expect(mockChannel).toHaveBeenCalledWith("profile:user-123");
      expect(mockChannelOn).toHaveBeenCalledWith(
        "postgres_changes",
        expect.objectContaining({
          event: "*",
          schema: "public",
          table: "profiles",
          filter: "id=eq.user-123",
        }),
        expect.any(Function)
      );
      expect(mockChannelSubscribe).toHaveBeenCalled();
    });
  });

  it("unsubscribes from auth listener on unmount", async () => {
    let unmount: () => void;
    await act(async () => {
      const result = render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
      unmount = result.unmount;
    });

    // Wait for initialization to complete
    await waitFor(() => {
      expect(mockOnAuthStateChange).toHaveBeenCalledTimes(1);
    });

    act(() => {
      unmount!();
    });

    expect(mockUnsubscribe).toHaveBeenCalled();
  });

  it("removes Realtime profile channel on unmount", async () => {
    let unmount: () => void;
    await act(async () => {
      const result = render(
        <AuthProvider>
          <div>Child</div>
        </AuthProvider>
      );
      unmount = result.unmount;
    });

    await waitFor(() => {
      expect(mockChannel).toHaveBeenCalled();
    });

    act(() => {
      unmount!();
    });

    expect(mockRemoveChannel).toHaveBeenCalled();
  });
});
