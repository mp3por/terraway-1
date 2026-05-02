/// <reference types="vitest/globals" />
/**
 * ProfileContent Component Tests
 *
 * Tests that ProfileContent (a composition shell) correctly:
 * - Calls useSignals on render
 * - Configures FCard with title, description, className, and footer
 * - Shows AvatarUpload always
 * - Shows ProfileForm always
 * - Shows PasswordForm only when canChangePassword (email provider + confirmed email)
 * - Shows SignOutButton in footer only for registered (non-anonymous) users
 * - Shows FLink + FButton for back-to-home in footer always
 * - Shows FBadge when user is anonymous
 * - Shows member-since div with displayDate
 *
 * All child components are mocked. We assert on call parameters and data-testid hierarchy.
 */
import { render, screen, within } from "@testing-library/react";

const {
  mockFCard,
  mockFButton,
  mockFLink,
  mockAvatarUpload,
  mockProfileForm,
  mockPasswordForm,
  mockSignOutButton,
  mockFBadge,
  mockUseSignals,
  mockUseAuthUser,
  mockUseAuthProfile,
  mockUserIsAnonymous,
  mockUserHasEmailProvider,
  mockDisplayDate,
  mockGetRouteHref,
} = vi.hoisted(() => ({
  mockFCard: vi.fn(({ testid, children, footer }: any) => (
    <div data-testid={testid}>
      <div data-testid="fcard-content">{children}</div>
      {footer && <div data-testid="fcard-footer">{footer}</div>}
    </div>
  )),
  mockFButton: vi.fn((props: any) => <div data-testid={props.testid} />),
  mockFLink: vi.fn(({ testid, children }: any) => <div data-testid={testid}>{children}</div>),
  mockAvatarUpload: vi.fn(() => <div data-testid="avatar-upload" />),
  mockProfileForm: vi.fn(() => <div data-testid="profile-form-component" />),
  mockPasswordForm: vi.fn(() => <div data-testid="password-form-component" />),
  mockSignOutButton: vi.fn(() => <div data-testid="sign-out-button-component" />),
  mockFBadge: vi.fn(({ testid, children }: any) => <div data-testid={testid}>{children}</div>),
  mockUseSignals: vi.fn(),
  mockUseAuthUser: vi.fn(() => ({
    id: "user-1",
    email: "test@example.com",
    emailConfirmedAt: new Date("2024-01-01") as Date | null,
    isAnonymous: false,
    identities: [{ provider: "email" }],
  })),
  mockUseAuthProfile: vi.fn(() => ({
    fullName: "John Doe",
    avatarUrl: "https://example.com/avatar.jpg",
    createdAt: new Date("2024-01-15"),
  })),
  mockUserIsAnonymous: vi.fn(() => false),
  mockUserHasEmailProvider: vi.fn(() => true),
  mockDisplayDate: vi.fn(() => "Jan 15, 2024"),
  mockGetRouteHref: vi.fn(() => "/bg"),
}));

vi.mock("@/components/f_ui/f_card", () => ({ FCard: mockFCard }));
vi.mock("@/components/f_ui/f_button", () => ({ FButton: mockFButton }));
vi.mock("@/components/f_ui/f_link", () => ({ FLink: mockFLink }));
vi.mock("@/components/profile/avatar-upload", () => ({ AvatarUpload: mockAvatarUpload }));
vi.mock("@/components/profile/profile-form", () => ({ ProfileForm: mockProfileForm }));
vi.mock("@/components/profile/password-form", () => ({ PasswordForm: mockPasswordForm }));
vi.mock("@/components/profile/sign-out-button", () => ({ SignOutButton: mockSignOutButton }));
vi.mock("@/components/f_ui/f_badge", () => ({ FBadge: mockFBadge }));
vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));
vi.mock("@/hooks/auth/use-auth-user", () => ({ useAuthUser: mockUseAuthUser }));
vi.mock("@/hooks/auth/use-auth-profile", () => ({ useAuthProfile: mockUseAuthProfile }));
vi.mock("@shared/auth/user_is_anonymous", () => ({ userIsAnonymous: mockUserIsAnonymous }));
vi.mock("@shared/auth/user_has_email_provider", () => ({ userHasEmailProvider: mockUserHasEmailProvider }));
vi.mock("@shared/dates/display_date", () => ({ displayDate: mockDisplayDate }));
vi.mock("@shared/routes", () => ({ getRouteHref: mockGetRouteHref }));
vi.mock("../signals", () => ({ profileSig: { value: null } }));
vi.mock("next-intl", () => ({
  useLocale: () => "bg",
  useTranslations: (namespace: string) => {
    const translations: Record<string, Record<string, string>> = {
      profile: {
        title: "Profile",
        description: "Manage your profile",
        anonymous: "Anonymous user",
        memberSince: "Member since {date}",
      },
      common: {
        backToHome: "Back to Home",
      },
    };
    const ns = translations[namespace] ?? {};
    return (key: string, params?: Record<string, string>) => {
      let val = ns[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          val = val.replace(`{${k}}`, v);
        }
      }
      return val;
    };
  },
}));

import { ProfileContent } from "./profile-content";

describe("ProfileContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: registered user with email provider and confirmed email
    mockUserIsAnonymous.mockReturnValue(false);
    mockUserHasEmailProvider.mockReturnValue(true);
    mockUseAuthUser.mockReturnValue({
      id: "user-1",
      email: "test@example.com",
      emailConfirmedAt: new Date("2024-01-01"),
      isAnonymous: false,
      identities: [{ provider: "email" }],
    });
  });

  it("calls useSignals on render", () => {
    render(<ProfileContent />);

    expect(mockUseSignals).toHaveBeenCalled();
  });

  // --- FCard configuration ---

  it("renders FCard with correct props", () => {
    render(<ProfileContent />);

    expect(mockFCard).toHaveBeenCalled();
    const props = mockFCard.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      testid: "profile-card",
      title: "Profile",
      description: "Manage your profile",
      className: "w-full max-w-md",
      headerClassName: "text-center",
      contentClassName: "space-y-6",
      footerClassName: "flex flex-col gap-2",
    });
    expect(props?.children).toBeDefined();
    expect(props?.footer).toBeDefined();
  });

  // --- Always-visible children ---

  it("renders AvatarUpload inside FCard content", () => {
    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    expect(within(content).getByTestId("avatar-upload")).toBeInTheDocument();
  });

  it("renders ProfileForm inside FCard content", () => {
    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    expect(within(content).getByTestId("profile-form-component")).toBeInTheDocument();
  });

  it("renders member-since div inside FCard content", () => {
    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    const memberSince = within(content).getByTestId("member-since");
    expect(memberSince).toBeInTheDocument();
    expect(memberSince).toHaveTextContent("Member since Jan 15, 2024");
    expect(memberSince).toHaveClass("text-muted-foreground", "text-center", "text-xs");
  });

  it("calls displayDate with profile createdAt and locale", () => {
    render(<ProfileContent />);

    expect(mockDisplayDate).toHaveBeenCalledWith({
      date: new Date("2024-01-15"),
      locale: "bg",
    });
  });

  // --- Footer ---

  it("renders back-to-home FLink + FButton in footer always", () => {
    render(<ProfileContent />);

    const footer = screen.getByTestId("fcard-footer");
    const link = within(footer).getByTestId("back-to-home-link");
    expect(link).toBeInTheDocument();
    expect(within(link).getByTestId("back-to-home-button")).toBeInTheDocument();

    // Check FLink props
    expect(mockFLink).toHaveBeenCalled();
    const linkProps = mockFLink.mock.calls.find((c: any[]) => c[0]?.testid === "back-to-home-link")?.[0];
    expect(linkProps).toMatchObject({
      testid: "back-to-home-link",
      className: "w-full",
    });

    // Check FButton props
    const btnProps = mockFButton.mock.calls.find((c: any[]) => c[0]?.testid === "back-to-home-button")?.[0];
    expect(btnProps).toMatchObject({
      testid: "back-to-home-button",
      variant: "ghost",
      className: "w-full",
      label: "Back to Home",
    });
  });

  it("calls getRouteHref with home route and locale for back-to-home link", () => {
    render(<ProfileContent />);

    expect(mockGetRouteHref).toHaveBeenCalledWith({ route: "home", locale: "bg" });
  });

  // --- Conditional: registered user ---

  it("renders SignOutButton in footer for registered user", () => {
    mockUserIsAnonymous.mockReturnValue(false);

    render(<ProfileContent />);

    const footer = screen.getByTestId("fcard-footer");
    expect(within(footer).getByTestId("sign-out-button-component")).toBeInTheDocument();
  });

  it("does not render SignOutButton in footer for anonymous user", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<ProfileContent />);

    const footer = screen.getByTestId("fcard-footer");
    expect(within(footer).queryByTestId("sign-out-button-component")).not.toBeInTheDocument();
  });

  // --- Conditional: password form ---

  it("renders PasswordForm when user has email provider and confirmed email", () => {
    mockUserHasEmailProvider.mockReturnValue(true);
    mockUseAuthUser.mockReturnValue({
      id: "user-1",
      email: "test@example.com",
      emailConfirmedAt: new Date("2024-01-01"),
      isAnonymous: false,
      identities: [{ provider: "email" }],
    });

    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    expect(within(content).getByTestId("password-form-component")).toBeInTheDocument();
  });

  it("does not render PasswordForm when user has no email provider", () => {
    mockUserHasEmailProvider.mockReturnValue(false);

    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    expect(within(content).queryByTestId("password-form-component")).not.toBeInTheDocument();
  });

  it("does not render PasswordForm when user has email provider but unconfirmed email", () => {
    mockUserHasEmailProvider.mockReturnValue(true);
    mockUseAuthUser.mockReturnValue({
      id: "user-1",
      email: "test@example.com",
      emailConfirmedAt: null,
      isAnonymous: false,
      identities: [{ provider: "email" }],
    });

    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    expect(within(content).queryByTestId("password-form-component")).not.toBeInTheDocument();
  });

  // --- Conditional: anonymous badge ---

  it("renders FBadge when user is anonymous", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    expect(within(content).getByTestId("anonymous-badge")).toBeInTheDocument();
    expect(mockFBadge).toHaveBeenCalled();
    expect(mockFBadge.mock.calls[0]?.[0]).toMatchObject({
      testid: "anonymous-badge",
      variant: "outline",
    });
  });

  it("does not render FBadge when user is registered", () => {
    mockUserIsAnonymous.mockReturnValue(false);

    render(<ProfileContent />);

    const content = screen.getByTestId("fcard-content");
    expect(within(content).queryByTestId("anonymous-badge")).not.toBeInTheDocument();
  });

  // --- Hook usage ---

  it("calls useAuthUser and useAuthProfile", () => {
    render(<ProfileContent />);

    expect(mockUseAuthUser).toHaveBeenCalled();
    expect(mockUseAuthProfile).toHaveBeenCalled();
  });

  it("calls userIsAnonymous with user from useAuthUser", () => {
    render(<ProfileContent />);

    expect(mockUserIsAnonymous).toHaveBeenCalledWith(expect.objectContaining({ user: expect.objectContaining({ id: "user-1" }) }));
  });

  it("calls userHasEmailProvider with user from useAuthUser", () => {
    render(<ProfileContent />);

    expect(mockUserHasEmailProvider).toHaveBeenCalledWith(expect.objectContaining({ user: expect.objectContaining({ id: "user-1" }) }));
  });
});
