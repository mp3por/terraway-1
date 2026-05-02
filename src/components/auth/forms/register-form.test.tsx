/// <reference types="vitest/globals" />
/**
 * RegisterForm component tests
 *
 * Verifies RegisterForm wires f_ui (`FCard`, `FForm`, `FButton`, `FLink`), calls
 * `useSignals`, delegates submit to `performRegister`, surfaces errors from the
 * service result, and mirrors the login form layout and test ids. Dependencies
 * are mocked; assertions use `toMatchObject` and `within(...).getByTestId()`.
 */
import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RegisterForm } from "./register-form";

const {
  mockFCard,
  mockFButton,
  mockFForm,
  mockFLink,
  mockUseForm,
  mockUseSignals,
  mockZodResolver,
  mockUseAuthUser,
  mockUseAuthProfile,
  mockUserIsAnonymous,
  mockGetRouteHref,
  mockGoToRoute,
  mockToast,
  mockPerformRegister,
} = vi.hoisted(() => {
  const mockForm = {
    handleSubmit: vi.fn((handler: (data: { email: string; fullName: string }) => void) => (e?: React.FormEvent) => {
      e?.preventDefault?.();
      handler({ email: "test@test.com", fullName: "Test User" });
    }),
    control: {},
    formState: { isSubmitting: false },
  };
  return {
    mockPerformRegister: vi.fn(),
    mockFCard: vi.fn(({ testid, children, footer }: { testid: string; children: React.ReactNode; footer?: React.ReactNode }) => (
      <div data-testid={testid}>
        {children}
        {footer}
      </div>
    )),
    mockFButton: vi.fn((props: { testid: string; loading?: boolean }) => <div data-testid={props.testid} />),
    mockFForm: vi.fn(
      ({ form, onSubmit, testId }: { form: typeof mockForm; onSubmit: (data: { email: string; fullName: string }) => void; testId: string }) => (
        <form
          data-testid={testId}
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit(onSubmit)(e);
          }}
        >
          <button type="submit" data-testid="register-form-2-submit">
            Submit
          </button>
        </form>
      )
    ),
    mockUseForm: vi.fn(() => mockForm),
    mockUseSignals: vi.fn(),
    mockZodResolver: vi.fn((schema: unknown) => schema),
    mockUseAuthUser: vi.fn(() => ({ id: "user-1", isAnonymous: false })),
    mockUseAuthProfile: vi.fn(() => null),
    mockUserIsAnonymous: vi.fn(() => false),
    mockGetRouteHref: vi.fn((params: { route: string }) => `/${params.route}`),
    mockGoToRoute: vi.fn(),
    mockToast: { success: vi.fn(), error: vi.fn() },
    mockFLink: vi.fn(({ testid, href, children }: { testid: string; href: string; children: React.ReactNode }) => (
      <a data-testid={testid} href={href}>
        {children}
      </a>
    )),
  };
});

vi.mock("@/components/f_ui/f_card", () => ({ FCard: mockFCard }));
vi.mock("@/components/f_ui/f_button", () => ({ FButton: mockFButton }));
vi.mock("@/components/f_ui/f_form", () => ({ FForm: mockFForm }));
vi.mock("react-hook-form", () => ({ useForm: mockUseForm }));
vi.mock("@hookform/resolvers/zod", () => ({ zodResolver: mockZodResolver }));
vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));
vi.mock("@shared/validations/register_form_data_schema", () => ({
  registerFormDataSchema: {},
  RegisterFormData: {},
}));
vi.mock("@/hooks/auth/use-auth-user", () => ({ useAuthUser: mockUseAuthUser }));
vi.mock("@/hooks/auth/use-auth-profile", () => ({ useAuthProfile: mockUseAuthProfile }));
vi.mock("@shared/auth/user_is_anonymous", () => ({ userIsAnonymous: mockUserIsAnonymous }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: mockToast }));
vi.mock("@/components/f_ui/f_link", () => ({ FLink: mockFLink }));
vi.mock("@shared/routes", () => ({
  getRouteHref: mockGetRouteHref,
  goToRoute: mockGoToRoute,
}));
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (namespace: string) => {
    const translations: Record<string, Record<string, string>> = {
      "auth.register": {
        title: "Create Your Account",
        description: "Add email to save your data permanently",
        fullName: "Full Name",
        fullNamePlaceholder: "John Doe",
        email: "Email",
        emailPlaceholder: "you@example.com",
        createAccount: "Create Account",
        hasAccount: "Already have an account?",
        login: "Login",
        successToast: "Successfully created account",
        errorFallback: "Failed to create account",
        anonymousNotice: "You're currently browsing as a guest - {userId}.",
      },
    };
    const ns = translations[namespace] ?? {};
    return (key: string, params?: Record<string, string>) => {
      let value = ns[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          value = value.replace(`{${k}}`, v);
        }
      }
      return value;
    };
  },
}));
vi.mock("@client/auth/register_handler_browser", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@client/auth/register_handler_browser")>();
  return {
    ...actual,
    performRegister: mockPerformRegister,
  };
});

describe("RegisterForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserIsAnonymous.mockReturnValue(false);
    mockUseAuthProfile.mockReturnValue(null);
  });

  it("calls useSignals on render", () => {
    render(<RegisterForm />);
    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("renders FCard with correct props", () => {
    render(<RegisterForm />);

    expect(mockFCard).toHaveBeenCalled();
    const props = mockFCard.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      title: "Create Your Account",
      testid: "register-form-2",
      description: "Add email to save your data permanently",
      className: "w-full max-w-md",
      contentClassName: "space-y-4",
      footerClassName: "flex flex-col gap-4",
    });
    expect(props?.children).toBeDefined();
    expect(props?.footer).toBeDefined();
  });

  it("renders FForm with correct testId, form, fields, onSubmit, and className", () => {
    render(<RegisterForm />);

    expect(mockFForm).toHaveBeenCalled();
    const props = (mockFForm.mock.calls[0] as unknown[])?.[0] as {
      testId?: string;
      form?: unknown;
      onSubmit?: unknown;
      fields?: Array<{ name: string; label: string; type: string; placeholder?: string }>;
      className?: string;
    };
    expect(props?.testId).toBe("register-form-2-form");
    expect(props?.form).toBeDefined();
    expect(props?.onSubmit).toBeDefined();
    expect(props?.className).toBe("space-y-4");
    expect(props?.fields).toHaveLength(2);
    expect(props?.fields?.[0]).toMatchObject({
      name: "fullName",
      label: "Full Name",
      type: "text",
      placeholder: "John Doe",
    });
    expect(props?.fields?.[1]).toMatchObject({
      name: "email",
      label: "Email",
      type: "email",
      placeholder: "you@example.com",
    });
  });

  it("renders FButton in footer with correct props", () => {
    render(<RegisterForm />);

    expect(mockFButton).toHaveBeenCalled();
    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      testid: "register-button",
      type: "submit",
      label: "Create Account",
      formId: "register-form-2-form",
      className: "w-full",
    });
    expect(props?.loading).toBe(false);
  });

  it("renders FLink with correct testid and href for the login link", () => {
    render(<RegisterForm />);

    expect(mockFLink).toHaveBeenCalled();
    const props = mockFLink.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      testid: "login-link",
      href: "/login",
    });
  });

  it("calls getRouteHref with { route: 'login', locale: 'en' } for the login link", () => {
    render(<RegisterForm />);

    expect(mockGetRouteHref).toHaveBeenCalledWith({ route: "login", locale: "en" });
  });

  it("composes FForm, FButton, and login link inside FCard in the DOM hierarchy", () => {
    render(<RegisterForm />);

    const card = screen.getByTestId("register-form-2");
    expect(within(card).getByTestId("register-form-2-form")).toBeInTheDocument();
    expect(within(card).getByTestId("register-button")).toBeInTheDocument();
    expect(within(card).getByTestId("login-link")).toBeInTheDocument();
  });

  it("renders anonymous notice with expected classes when userIsAnonymous returns true", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<RegisterForm />);

    const card = screen.getByTestId("register-form-2");
    const notice = within(card).getByTestId("register-form-2-anonymous-notice");
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveClass("rounded-md", "bg-amber-50", "p-3", "text-sm", "text-amber-700", "dark:bg-amber-950", "dark:text-amber-300");
  });

  it("does not render anonymous notice when userIsAnonymous returns false", () => {
    mockUserIsAnonymous.mockReturnValue(false);

    render(<RegisterForm />);

    expect(screen.queryByTestId("register-form-2-anonymous-notice")).not.toBeInTheDocument();
  });

  it("renders error div with expected classes when performRegister returns failure", async () => {
    mockPerformRegister.mockResolvedValue({ success: false, error: "Registration failed" });

    const user = userEvent.setup();
    render(<RegisterForm />);

    await user.click(screen.getByTestId("register-form-2-submit"));

    const card = screen.getByTestId("register-form-2");
    const errorEl = within(card).getByTestId("register-form-2-error");
    expect(errorEl).toBeInTheDocument();
    expect(errorEl).toHaveTextContent("Registration failed");
    expect(errorEl).toHaveClass("rounded-md", "bg-red-50", "p-3", "text-sm", "text-red-500", "dark:bg-red-950");
  });

  it("calls performRegister with submitted data on submit", async () => {
    mockPerformRegister.mockResolvedValue({ success: true });

    const user = userEvent.setup();
    render(<RegisterForm />);

    await user.click(screen.getByTestId("register-form-2-submit"));

    expect(mockPerformRegister).toHaveBeenCalledWith({
      data: { email: "test@test.com", fullName: "Test User" },
    });
  });

  it("calls toast.success and goToRoute when submit succeeds", async () => {
    mockPerformRegister.mockResolvedValue({ success: true });

    const user = userEvent.setup();
    render(<RegisterForm />);

    await user.click(screen.getByTestId("register-form-2-submit"));

    expect(mockPerformRegister).toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith("Successfully created account");
    expect(mockGoToRoute).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        route: "profile",
        locale: "en",
        refreshAuthSession: true,
        refreshRoute: true,
      })
    );
  });

  it("pre-fills fullName from profile when available", () => {
    mockUseAuthProfile.mockReturnValue({ fullName: "Existing Name" } as never);

    render(<RegisterForm />);

    expect(mockUseForm).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: expect.objectContaining({
          fullName: "Existing Name",
        }),
      })
    );
  });

  it("calls zodResolver with registerFormDataSchema", () => {
    render(<RegisterForm />);
    expect(mockZodResolver).toHaveBeenCalledWith({});
  });
});
