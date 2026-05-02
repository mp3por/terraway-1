/// <reference types="vitest/globals" />
/**
 * SignOutButton Component Tests
 *
 * Tests that SignOutButton correctly:
 * - Calls useSignals on render
 * - Configures FButton with correct testid, variant, className, label, loading state
 * - Calls supabase.auth.signOut on click
 * - Calls goToRoute with correct params after sign out
 *
 * All dependencies are mocked. We assert on call parameters and data-testid hierarchy.
 */
import { act } from "react";
import { render, screen } from "@testing-library/react";

const { mockFButton, mockUseSignals, mockGoToRoute, mockSignOut, mockCreateSupabaseBrowserClient } = vi.hoisted(() => ({
  mockFButton: vi.fn((props: any) => <div data-testid={props.testid} />),
  mockUseSignals: vi.fn(),
  mockGoToRoute: vi.fn(),
  mockSignOut: vi.fn(() => Promise.resolve()),
  mockCreateSupabaseBrowserClient: vi.fn(() => ({ auth: { signOut: vi.fn(() => Promise.resolve()) } })),
}));

vi.mock("@/components/f_ui/f_button", () => ({ FButton: mockFButton }));
vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));
vi.mock("@shared/routes", () => ({ goToRoute: mockGoToRoute }));
vi.mock("@client/supabase/client_browser", () => ({ createSupabaseBrowserClient: mockCreateSupabaseBrowserClient }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("next-intl", () => ({
  useLocale: () => "bg",
  useTranslations: (namespace: string) => {
    const translations: Record<string, Record<string, string>> = {
      profile: {
        signOut: "Sign Out",
        signingOut: "Signing Out...",
      },
    };
    const ns = translations[namespace] ?? {};
    return (key: string) => ns[key] ?? key;
  },
}));

import { SignOutButton } from "./sign-out-button";

describe("SignOutButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset the Supabase client mock to use the tracked signOut
    mockCreateSupabaseBrowserClient.mockReturnValue({ auth: { signOut: mockSignOut } });
  });

  it("calls useSignals on render", () => {
    render(<SignOutButton />);

    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("renders FButton with correct props", () => {
    render(<SignOutButton />);

    expect(mockFButton).toHaveBeenCalled();
    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      testid: "sign-out-button",
      variant: "outline",
      className: "w-full",
      label: "Sign Out",
    });
    expect(props?.loading).toBe(false);
    expect(props?.onClick).toBeDefined();
  });

  it("renders sign-out-button testid in the DOM", () => {
    render(<SignOutButton />);

    expect(screen.getByTestId("sign-out-button")).toBeInTheDocument();
  });

  it("calls supabase.auth.signOut and goToRoute on click", async () => {
    render(<SignOutButton />);

    const props = mockFButton.mock.calls[0]![0]!;

    await act(async () => {
      await props.onClick();
    });

    expect(mockSignOut).toHaveBeenCalled();
    expect(mockGoToRoute).toHaveBeenCalledWith(expect.anything(), { route: "home", locale: "bg", refreshRoute: false });
  });

  it("creates Supabase browser client via useMemo", () => {
    render(<SignOutButton />);

    expect(mockCreateSupabaseBrowserClient).toHaveBeenCalled();
  });
});
