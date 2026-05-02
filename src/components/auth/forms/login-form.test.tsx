/// <reference types="vitest/globals" />
/**
 * LoginForm2 Component Tests
 *
 * Tests that LoginForm2 correctly:
 * - Calls useSignals on render
 * - Configures FCard with the right title, description, testid, children, and footer
 * - Configures FForm with correct testId, form, fields (email + password), onSubmit, and className
 * - Configures FButton in footer with correct testid, type, label, formId, loading, and className
 * - Composes FForm, FButton, and Register Link inside FCard in the correct DOM hierarchy
 * - Calls getRouteHref with { route: "register" } for the Register link
 * - Renders anonymous notice when userIsAnonymous returns true
 * - Renders error div when submit fails (performLogin returns error)
 *
 * All dependencies are mocked (FCard, FButton, FForm, useForm, useSignals, zodResolver,
 * useAuthUser, userIsAnonymous, useRouter, createSupabaseBrowserClient, toast, apiClient,
 * performLogin, FLink, getRouteHref, goToRoute). We assert on call parameters and data-testid hierarchy.
 * We do not assert on dependency internals; those are verified by their own test suites.
 */
import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "./login-form";

const {
  mockFCard,
  mockFButton,
  mockFForm,
  mockFLink,
  mockUseForm,
  mockUseSignals,
  mockZodResolver,
  mockUseAuthUser,
  mockUserIsAnonymous,
  mockGetRouteHref,
  mockGoToRoute,
  mockCreateSupabaseBrowserClient,
  mockToast,
  mockApiClientPost,
  mockPerformLogin,
} = vi.hoisted(() => {
  const mockForm = {
    handleSubmit: vi.fn((handler: (data: { email: string; password: string }) => void) => (e?: React.FormEvent) => {
      e?.preventDefault?.();
      handler({ email: "test@example.com", password: "password" });
    }),
    control: {},
    formState: { isSubmitting: false },
  };
  return {
    mockPerformLogin: vi.fn(),
    mockFCard: vi.fn(({ testid, children, footer }: { testid: string; children: React.ReactNode; footer?: React.ReactNode }) => (
      <div data-testid={testid}>
        {children}
        {footer}
      </div>
    )),
    mockFButton: vi.fn((props: any) => <div data-testid={props.testid} />),
    mockFForm: vi.fn(({ form, onSubmit, testId }: { form: any; onSubmit: any; testId: string }) => (
      <form
        data-testid={testId}
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit(onSubmit)(e);
        }}
      >
        <button type="submit" data-testid="login-form-submit">
          Submit
        </button>
      </form>
    )),
    mockUseForm: vi.fn(() => mockForm),
    mockUseSignals: vi.fn(),
    mockZodResolver: vi.fn((schema: unknown) => schema),
    mockUseAuthUser: vi.fn(() => ({ id: "user-1", isAnonymous: false })),
    mockUserIsAnonymous: vi.fn(() => false),
    mockGetRouteHref: vi.fn((params: { route: string }) => `/${params.route}`),
    mockGoToRoute: vi.fn(),
    mockCreateSupabaseBrowserClient: vi.fn(() => ({
      auth: { signInWithPassword: vi.fn() },
    })),
    mockToast: { success: vi.fn(), error: vi.fn() },
    mockApiClientPost: vi.fn(),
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
vi.mock("@client/auth/login_form_data_schema", () => ({ loginFormDataSchema: {}, LoginFormData: {} }));
vi.mock("@/hooks/auth/use-auth-user", () => ({ useAuthUser: mockUseAuthUser }));
vi.mock("@shared/auth/user_is_anonymous", () => ({ userIsAnonymous: mockUserIsAnonymous }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@client/supabase/client_browser", () => ({
  createSupabaseBrowserClient: mockCreateSupabaseBrowserClient,
}));
vi.mock("sonner", () => ({ toast: mockToast }));
vi.mock("@client/api/client", () => ({ apiClient: { post: mockApiClientPost } }));
vi.mock("@/components/f_ui/f_link", () => ({ FLink: mockFLink }));
vi.mock("@shared/routes", () => ({
  getRouteHref: mockGetRouteHref,
  goToRoute: mockGoToRoute,
}));
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (namespace: string) => {
    const translations: Record<string, Record<string, string>> = {
      "auth.login": {
        title: "Login",
        description: "Enter your credentials to access your account",
        signIn: "Sign in",
        noAccount: "Don't have an account?",
        register: "Register",
        successToast: "Successfully logged in",
        errorFallback: "Failed to login",
        anonymousNotice: "You're currently browsing as a guest - {userId}.",
      },
      "auth.fields": {
        email: "Email",
        emailPlaceholder: "you@example.com",
        password: "Password",
        passwordPlaceholder: "••••••••",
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
vi.mock("@client/auth/login_handler_browser", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@client/auth/login_handler_browser")>();
  return {
    ...actual,
    performLogin: mockPerformLogin,
  };
});

describe("LoginForm2", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserIsAnonymous.mockReturnValue(false);
  });

  it("calls useSignals on render", () => {
    render(<LoginForm />);
    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("renders FCard with correct props", () => {
    render(<LoginForm />);

    expect(mockFCard).toHaveBeenCalled();
    const props = mockFCard.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      title: "Login",
      testid: "login-form-2",
      description: "Enter your credentials to access your account",
    });
    expect(props?.children).toBeDefined();
    expect(props?.footer).toBeDefined();
  });

  it("renders FForm with correct testId, form, fields, onSubmit, and className", () => {
    render(<LoginForm />);

    expect(mockFForm).toHaveBeenCalled();
    const props = (mockFForm.mock.calls[0] as unknown[])?.[0] as {
      testId?: string;
      form?: unknown;
      onSubmit?: unknown;
      fields?: Array<{ name: string; label: string; type: string; placeholder?: string }>;
      className?: string;
    };
    expect(props?.testId).toBe("login-form-2-form");
    expect(props?.form).toBeDefined();
    expect(props?.onSubmit).toBeDefined();
    expect(props?.className).toBe("space-y-4");
    expect(props?.fields).toHaveLength(2);
    expect(props?.fields?.[0]).toMatchObject({ name: "email", label: "Email", type: "email", placeholder: "you@example.com" });
    expect(props?.fields?.[1]).toMatchObject({ name: "password", label: "Password", type: "password", placeholder: "••••••••" });
  });

  it("renders FButton in footer with correct props", () => {
    render(<LoginForm />);

    expect(mockFButton).toHaveBeenCalled();
    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      testid: "login-button",
      type: "submit",
      label: "Sign in",
      formId: "login-form-2-form",
      className: "w-full",
    });
    expect(props?.loading).toBe(false);
  });

  it("renders FLink with correct testid and href for the Register link", () => {
    render(<LoginForm />);

    expect(mockFLink).toHaveBeenCalled();
    const props = mockFLink.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      testid: "register-link",
      href: "/register",
    });
  });

  it("calls getRouteHref with { route: 'register' } for the Register link", () => {
    render(<LoginForm />);

    expect(mockGetRouteHref).toHaveBeenCalledWith({ route: "register", locale: "en" });
  });

  it("composes FForm, FButton, and Register link inside FCard in the DOM hierarchy", () => {
    render(<LoginForm />);

    const card = screen.getByTestId("login-form-2");
    expect(within(card).getByTestId("login-form-2-form")).toBeInTheDocument();
    expect(within(card).getByTestId("login-button")).toBeInTheDocument();
    expect(within(card).getByTestId("register-link")).toBeInTheDocument();
  });

  it("renders anonymous notice when userIsAnonymous returns true", () => {
    mockUserIsAnonymous.mockReturnValue(true);

    render(<LoginForm />);

    const card = screen.getByTestId("login-form-2");
    const notice = within(card).getByTestId("login-form-2-anonymous-notice");
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveClass("rounded-md", "bg-amber-50", "p-3", "text-sm", "text-amber-700", "dark:bg-amber-950", "dark:text-amber-300");
  });

  it("renders error div when submit fails", async () => {
    mockPerformLogin.mockResolvedValue({ success: false, error: "Invalid credentials" });

    const user = userEvent.setup();
    render(<LoginForm />);

    const submitButton = screen.getByTestId("login-form-submit");
    await user.click(submitButton);

    expect(mockPerformLogin).toHaveBeenCalledWith({
      data: { email: "test@example.com", password: "password" },
      isAnonymous: false,
      supabase: expect.anything(),
    });

    const card = screen.getByTestId("login-form-2");
    const errorEl = within(card).getByTestId("login-form-2-error");
    expect(errorEl).toBeInTheDocument();
    expect(errorEl).toHaveTextContent("Invalid credentials");
    expect(errorEl).toHaveClass("rounded-md", "bg-red-50", "p-3", "text-sm", "text-red-500", "dark:bg-red-950");
  });

  it("calls goToRoute and toast.success when submit succeeds", async () => {
    mockPerformLogin.mockResolvedValue({ success: true });

    const user = userEvent.setup();
    render(<LoginForm />);

    const submitButton = screen.getByTestId("login-form-submit");
    await user.click(submitButton);

    expect(mockPerformLogin).toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith("Successfully logged in");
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
});
