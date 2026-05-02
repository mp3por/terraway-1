/// <reference types="vitest/globals" />
/**
 * UserMustVerifyEmailBanner Component Tests
 *
 * Tests that UserMustVerifyEmailBanner correctly:
 * - Renders nothing when the user does not need email verification
 * - Renders a banner div with translated text when email verification is needed
 * - Calls useAuthUser to get the current user
 * - Calls userNeedsEmailVerification with the user to determine visibility
 * - Uses useTranslations("auth.banners") for the banner text
 *
 * All dependencies are mocked: useAuthUser, userNeedsEmailVerification, useTranslations,
 * useSignals. We assert on call parameters and behavior.
 */
import { render, screen } from "@testing-library/react";
import { UserMustVerifyEmailBanner } from "./user-must-verify-email-banner";

// ── Hoisted mocks ──────────────────────────────────────────────────────────

const { mockUseAuthUser, mockUserNeedsEmailVerification, mockT, mockUseSignals } = vi.hoisted(() => ({
  mockUseAuthUser: vi.fn(),
  mockUserNeedsEmailVerification: vi.fn(),
  mockT: vi.fn((key: string) => key),
  mockUseSignals: vi.fn(),
}));

// ── Mock modules ────────────────────────────────────────────────────────────

vi.mock("@/hooks/auth/use-auth-user", () => ({
  useAuthUser: mockUseAuthUser,
}));

vi.mock("@shared/auth/user_needs_email_verification", () => ({
  userNeedsEmailVerification: mockUserNeedsEmailVerification,
}));

vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));

vi.mock("next-intl", () => ({
  useTranslations: () => mockT,
}));

// ── Tests ───────────────────────────────────────────────────────────────────

const FAKE_USER = { id: "user-1", email: "test@test.com" };

describe("UserMustVerifyEmailBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuthUser.mockReturnValue(FAKE_USER);
    mockUserNeedsEmailVerification.mockReturnValue(false);
  });

  it("calls useSignals on render", () => {
    render(<UserMustVerifyEmailBanner />);

    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("renders nothing when email verification is not needed", () => {
    mockUserNeedsEmailVerification.mockReturnValue(false);

    const { container } = render(<UserMustVerifyEmailBanner />);

    expect(container.innerHTML).toBe("");
  });

  it("calls useAuthUser to get the current user", () => {
    render(<UserMustVerifyEmailBanner />);

    expect(mockUseAuthUser).toHaveBeenCalled();
  });

  it("calls userNeedsEmailVerification with the user", () => {
    render(<UserMustVerifyEmailBanner />);

    expect(mockUserNeedsEmailVerification).toHaveBeenCalledWith({ user: FAKE_USER });
  });

  it("renders a banner div when email verification is needed", () => {
    mockUserNeedsEmailVerification.mockReturnValue(true);

    render(<UserMustVerifyEmailBanner />);

    expect(screen.getByTestId("verify-email-banner")).toBeInTheDocument();
  });

  it("uses the verifyEmail translation key from auth.banners namespace", () => {
    mockUserNeedsEmailVerification.mockReturnValue(true);

    render(<UserMustVerifyEmailBanner />);

    expect(mockT).toHaveBeenCalledWith("verifyEmail");
  });
});
