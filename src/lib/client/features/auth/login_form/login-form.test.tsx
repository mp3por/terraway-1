/// <reference types="vitest/globals" />
/**
 * LoginForm component unit tests
 *
 * Testing strategy: mock all dependencies (FCard, FForm, FButton, performSignIn,
 * createSupabaseBrowserClient, useRouter, useTranslations). Assert correct props
 * are passed to each dependency, the correct testid hierarchy is present, and
 * that the onSubmit handler calls performSignIn correctly, redirects on success,
 * and surfaces an error div on failure.
 */

import { act, render, screen, within } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";

const { mockFCard, mockFButton, mockFForm, mockPerformSignIn, mockRouterPush } = vi.hoisted(() => ({
  mockFCard: vi.fn(({ testid, children }: any) => <div data-testid={testid}>{children}</div>),
  mockFButton: vi.fn((props: any) => <div data-testid={props.testid} data-loading={String(props.loading)} />),
  mockFForm: vi.fn(({ testId }: any) => <div data-testid={testId} />),
  mockPerformSignIn: vi.fn(),
  mockRouterPush: vi.fn(),
}));

vi.mock("@client/components/f_card/f_card", () => ({ FCard: mockFCard }));
vi.mock("@client/components/f_button/f_button", () => ({ FButton: mockFButton }));
vi.mock("@client/components/f_form/f_form", () => ({ FForm: mockFForm }));
vi.mock("@client/auth/perform_sign_in_browser", () => ({ performSignIn: mockPerformSignIn }));
vi.mock("@client/supabase/client_browser", () => ({
  createSupabaseBrowserClient: vi.fn(() => ({ auth: {} })),
}));
vi.mock("@client/i18n/navigation", () => ({
  useRouter: vi.fn(() => ({ push: mockRouterPush })),
}));
vi.mock("next-intl", () => ({
  useTranslations: vi.fn((ns: string) => (key: string) => `${ns}.${key}`),
}));

import { LoginForm } from "./login-form";

const validData = { email: "trader@example.com", password: "secret123" };

describe("LoginForm", () => {
  beforeEach(() => {
    mockFCard.mockClear();
    mockFButton.mockClear();
    mockFForm.mockClear();
    mockPerformSignIn.mockClear();
    mockRouterPush.mockClear();
  });

  it("renders FCard with correct testid, title, and description", () => {
    render(<LoginForm />);
    expect(mockFCard).toHaveBeenCalled();
    const props = mockFCard.mock.calls[0]?.[0];
    expect(props?.testid).toBe("login-form");
    expect(props?.title).toBe("auth.login.title");
    expect(props?.description).toBe("auth.login.description");
  });

  it("renders FForm with testid inside the card", () => {
    render(<LoginForm />);
    const card = screen.getByTestId("login-form");
    expect(within(card).getByTestId("login-form-fields")).toBeInTheDocument();
  });

  it("renders submit button inside the card", () => {
    render(<LoginForm />);
    const card = screen.getByTestId("login-form");
    expect(within(card).getByTestId("login-submit-button")).toBeInTheDocument();
  });

  it("passes email and password field configs to FForm", () => {
    render(<LoginForm />);
    const fFormProps = mockFForm.mock.calls[0]?.[0];
    expect(fFormProps?.fields).toHaveLength(2);
    expect(fFormProps?.fields[0].name).toBe("email");
    expect(fFormProps?.fields[0].type).toBe("email");
    expect(fFormProps?.fields[1].name).toBe("password");
    expect(fFormProps?.fields[1].type).toBe("password");
  });

  it("calls performSignIn with form data and supabase client on submit", async () => {
    mockPerformSignIn.mockResolvedValue({ success: true });
    render(<LoginForm />);

    const fFormProps = mockFForm.mock.calls[0]?.[0];
    await act(async () => {
      await fFormProps.onSubmit(validData);
    });

    expect(mockPerformSignIn).toHaveBeenCalledWith({
      data: validData,
      supabase: expect.any(Object),
    });
  });

  it("redirects to profile route on success", async () => {
    mockPerformSignIn.mockResolvedValue({ success: true });
    render(<LoginForm />);

    const fFormProps = mockFForm.mock.calls[0]?.[0];
    await act(async () => {
      await fFormProps.onSubmit(validData);
    });

    expect(mockRouterPush).toHaveBeenCalledWith("/profile");
  });

  it("shows login-error div when performSignIn fails", async () => {
    mockPerformSignIn.mockResolvedValue({ success: false, error: "Invalid login credentials" });
    render(<LoginForm />);

    const fFormProps = mockFForm.mock.calls[0]?.[0];
    await act(async () => {
      await fFormProps.onSubmit(validData);
    });

    expect(screen.getByTestId("login-error")).toBeInTheDocument();
  });

  it("does not redirect when performSignIn fails", async () => {
    mockPerformSignIn.mockResolvedValue({ success: false, error: "Invalid login credentials" });
    render(<LoginForm />);

    const fFormProps = mockFForm.mock.calls[0]?.[0];
    await act(async () => {
      await fFormProps.onSubmit(validData);
    });

    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it("does not show login-error div initially", () => {
    render(<LoginForm />);
    expect(screen.queryByTestId("login-error")).not.toBeInTheDocument();
  });
});
