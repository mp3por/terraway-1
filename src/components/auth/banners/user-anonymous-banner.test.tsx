/// <reference types="vitest/globals" />
/**
 * UserAnonymousBanner Component Tests
 *
 * Tests that UserAnonymousBanner correctly:
 * - Renders nothing when the user is not anonymous
 * - Renders a banner div with translated text when the user is anonymous
 * - Calls useAuthUser to get the current user
 * - Calls userIsAnonymous with the user to determine visibility
 * - Passes correct href to the register Link (via getRouteHref)
 * - Passes correct href to the login Link (via getRouteHref)
 * - Uses useTranslations("auth.banners") for all text
 *
 * All dependencies are mocked: useAuthUser, userIsAnonymous, useLocale, useTranslations,
 * getRouteHref, useSignals, Link. We assert on call parameters and behavior.
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { UserAnonymousBanner } from "./user-anonymous-banner";

// ── Hoisted mocks ──────────────────────────────────────────────────────────

const { mockUseAuthUser, mockUserIsAnonymous, mockGetRouteHref, mockT, mockUseSignals } = vi.hoisted(() => ({
  mockUseAuthUser: vi.fn(),
  mockUserIsAnonymous: vi.fn(),
  mockGetRouteHref: vi.fn((params: { route: string; locale: string }) => `/${params.locale}/${params.route}`),
  mockT: vi.fn((key: string) => key),
  mockUseSignals: vi.fn(),
}));

// ── Mock modules ────────────────────────────────────────────────────────────

vi.mock("@/hooks/auth/use-auth-user", () => ({
  useAuthUser: mockUseAuthUser,
}));

vi.mock("@shared/auth/user_is_anonymous", () => ({
  userIsAnonymous: mockUserIsAnonymous,
}));

vi.mock("@shared/routes", () => ({
  getRouteHref: mockGetRouteHref,
}));

vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));

vi.mock("next-intl", () => ({
  useLocale: () => "bg",
  useTranslations: () => mockT,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href} data-testid="mock-link">
      {children}
    </a>
  ),
}));

// ── Tests ───────────────────────────────────────────────────────────────────

const FAKE_USER = { id: "user-1", isAnonymous: true };

describe("UserAnonymousBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuthUser.mockReturnValue(FAKE_USER);
    mockUserIsAnonymous.mockReturnValue(false);
  });

  it("calls useSignals on render", () => {
    render(<UserAnonymousBanner />);

    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("renders nothing when user is not anonymous", () => {
    mockUserIsAnonymous.mockReturnValue(false);

    const { container } = render(<UserAnonymousBanner />);

    expect(container.innerHTML).toBe("");
  });

  it("calls useAuthUser to get the current user", () => {
    render(<UserAnonymousBanner />);

    expect(mockUseAuthUser).toHaveBeenCalled();
  });

  it("calls userIsAnonymous with the user from useAuthUser", () => {
    render(<UserAnonymousBanner />);

    expect(mockUserIsAnonymous).toHaveBeenCalledWith({ user: FAKE_USER });
  });

  it("renders a banner div when user is anonymous", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<UserAnonymousBanner />);

    const banner = screen.getByTestId("anonymous-banner");
    expect(banner).toBeInTheDocument();
    expect(banner.textContent).toContain("anonymous");
  });

  it("renders register and login links with correct hrefs", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<UserAnonymousBanner />);

    const links = screen.getAllByTestId("mock-link");
    expect(links).toHaveLength(2);

    // Register link
    expect(links[0]).toHaveAttribute("href", "/bg/register");
    // Login link
    expect(links[1]).toHaveAttribute("href", "/bg/login");
  });

  it("calls getRouteHref with correct route params for register and login", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<UserAnonymousBanner />);

    expect(mockGetRouteHref).toHaveBeenCalledWith({ route: "register", locale: "bg" });
    expect(mockGetRouteHref).toHaveBeenCalledWith({ route: "login", locale: "bg" });
  });

  it("uses translation keys from auth.banners namespace", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<UserAnonymousBanner />);

    expect(mockT).toHaveBeenCalledWith("anonymous");
    expect(mockT).toHaveBeenCalledWith("anonymousRegister");
    expect(mockT).toHaveBeenCalledWith("anonymousOr");
    expect(mockT).toHaveBeenCalledWith("anonymousLogin");
  });
});
