/// <reference types="vitest/globals" />
/**
 * UserMustSetPasswordBanner Component Tests
 *
 * Tests that UserMustSetPasswordBanner correctly:
 * - Renders nothing when the user does not need to set a password
 * - Renders a banner div with translated text when password must be set
 * - Calls useAuthUser to get the current user
 * - Calls useAuthProfile to get the current profile
 * - Calls userMustSetPassword with both user and profile to determine visibility
 * - Uses useTranslations("auth.banners") for the banner text
 *
 * All dependencies are mocked: useAuthUser, useAuthProfile, userMustSetPassword,
 * useTranslations, useSignals. We assert on call parameters and behavior.
 */
import { render, screen } from "@testing-library/react";
import { UserMustSetPasswordBanner } from "./user-must-set-password-banner";

// ── Hoisted mocks ──────────────────────────────────────────────────────────

const { mockUseAuthUser, mockUseAuthProfile, mockUserMustSetPassword, mockT, mockUseSignals } = vi.hoisted(() => ({
  mockUseAuthUser: vi.fn(),
  mockUseAuthProfile: vi.fn(),
  mockUserMustSetPassword: vi.fn(),
  mockT: vi.fn((key: string) => key),
  mockUseSignals: vi.fn(),
}));

// ── Mock modules ────────────────────────────────────────────────────────────

vi.mock("@/hooks/auth/use-auth-user", () => ({
  useAuthUser: mockUseAuthUser,
}));

vi.mock("@/hooks/auth/use-auth-profile", () => ({
  useAuthProfile: mockUseAuthProfile,
}));

vi.mock("@shared/auth/user_must_set_password", () => ({
  userMustSetPassword: mockUserMustSetPassword,
}));

vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));

vi.mock("next-intl", () => ({
  useTranslations: () => mockT,
}));

// ── Tests ───────────────────────────────────────────────────────────────────

const FAKE_USER = { id: "user-1", email: "test@test.com" };
const FAKE_PROFILE = { id: "user-1", needsPassword: true };

describe("UserMustSetPasswordBanner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuthUser.mockReturnValue(FAKE_USER);
    mockUseAuthProfile.mockReturnValue(FAKE_PROFILE);
    mockUserMustSetPassword.mockReturnValue(false);
  });

  it("calls useSignals on render", () => {
    render(<UserMustSetPasswordBanner />);

    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("renders nothing when user does not need to set password", () => {
    mockUserMustSetPassword.mockReturnValue(false);

    const { container } = render(<UserMustSetPasswordBanner />);

    expect(container.innerHTML).toBe("");
  });

  it("calls useAuthUser to get the current user", () => {
    render(<UserMustSetPasswordBanner />);

    expect(mockUseAuthUser).toHaveBeenCalled();
  });

  it("calls useAuthProfile to get the current profile", () => {
    render(<UserMustSetPasswordBanner />);

    expect(mockUseAuthProfile).toHaveBeenCalled();
  });

  it("calls userMustSetPassword with both profile and user", () => {
    render(<UserMustSetPasswordBanner />);

    expect(mockUserMustSetPassword).toHaveBeenCalledWith({
      profile: FAKE_PROFILE,
      user: FAKE_USER,
    });
  });

  it("renders a banner div when password must be set", () => {
    mockUserMustSetPassword.mockReturnValue(true);

    render(<UserMustSetPasswordBanner />);

    expect(screen.getByTestId("must-set-password-banner")).toBeInTheDocument();
  });

  it("uses the setPassword translation key from auth.banners namespace", () => {
    mockUserMustSetPassword.mockReturnValue(true);

    render(<UserMustSetPasswordBanner />);

    expect(mockT).toHaveBeenCalledWith("setPassword");
  });
});
