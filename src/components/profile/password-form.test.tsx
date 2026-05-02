/// <reference types="vitest/globals" />
/**
 * PasswordForm Component Tests
 *
 * Tests that PasswordForm correctly:
 * - Calls useSignals on render
 * - Configures FForm with correct testId, fields (password), onSubmit, and className
 * - Configures FButton with correct testid, type=submit, formId, label, loading state
 * - Composes FForm and FButton in the correct DOM hierarchy
 * - Calls apiClient.put with correct data on submit
 * - Updates profileSig on success, shows toast, resets form
 * - Shows error div on failure
 *
 * All dependencies are mocked. We assert on call parameters and data-testid hierarchy.
 */
import React, { act } from "react";
import { render, screen, within } from "@testing-library/react";
import type { FFormProps } from "@/components/f_ui/f_form";

const {
  mockFForm,
  mockFButton,
  mockUseSignals,
  mockUseForm,
  mockApiClientPut,
  mockGetApiErrorMessage,
  mockProfileFromApi,
  mockToast,
  mockProfileSig,
} = vi.hoisted(() => {
  const mockFormReset = vi.fn();
  return {
    mockFForm: vi.fn(({ testId }: FFormProps<any>) => <div data-testid={testId} />),
    mockFButton: vi.fn((props: any) => <div data-testid={props.testid} />),
    mockUseSignals: vi.fn(),
    mockUseForm: vi.fn((_config?: any) => ({
      handleSubmit: vi.fn((handler: any) => (e?: React.FormEvent) => {
        e?.preventDefault?.();
        handler({ password: "newPassword123" });
      }),
      control: {},
      formState: { isSubmitting: false },
      reset: mockFormReset,
    })),
    mockApiClientPut: vi.fn(),
    mockGetApiErrorMessage: vi.fn((_err: unknown) => "Something went wrong"),
    mockProfileFromApi: vi.fn((data: any) => data),
    mockToast: { success: vi.fn(), error: vi.fn() },
    mockProfileSig: { value: null } as { value: any },
  };
});

vi.mock("@/components/f_ui/f_form", () => ({ FForm: mockFForm }));
vi.mock("@/components/f_ui/f_button", () => ({ FButton: mockFButton }));
vi.mock("@preact/signals-react/runtime", () => ({ useSignals: mockUseSignals }));
vi.mock("react-hook-form", () => ({ useForm: mockUseForm }));
vi.mock("@hookform/resolvers/zod", () => ({ zodResolver: vi.fn((schema: unknown) => schema) }));
vi.mock("@client/api/client", () => ({
  apiClient: { put: mockApiClientPut },
  getApiErrorMessage: mockGetApiErrorMessage,
}));
vi.mock("@shared/domain/profile/profile_api", () => ({ profileFromApi: mockProfileFromApi }));
vi.mock("sonner", () => ({ toast: mockToast }));
vi.mock("../signals", () => ({ profileSig: mockProfileSig }));
vi.mock("@shared/validations/password_form_data_schema", () => ({
  passwordFormDataSchema: {},
  PasswordFormData: {},
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => {
    const translations: Record<string, Record<string, string>> = {
      profile: {
        password: "Password",
        passwordUpdateSuccess: "Password updated",
      },
      common: {
        save: "Save",
        saving: "Saving...",
      },
    };
    const ns = translations[namespace] ?? {};
    return (key: string) => ns[key] ?? key;
  },
}));
vi.mock("@/app/api/auth/password/route", () => ({}));

import { PasswordForm } from "./password-form";

describe("PasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProfileSig.value = null;
  });

  it("calls useSignals on render", () => {
    render(<PasswordForm />);

    expect(mockUseSignals).toHaveBeenCalled();
  });

  it("renders FForm with correct testId, fields, and className", () => {
    render(<PasswordForm />);

    expect(mockFForm).toHaveBeenCalled();
    const props = mockFForm.mock.calls[0]?.[0];
    expect(props?.testId).toBe("password-form");
    expect(props?.className).toBe("space-y-4");
    expect(props?.fields).toHaveLength(1);
    expect(props?.fields?.[0]).toMatchObject({
      name: "password",
      label: "Password",
      type: "password",
    });
    expect(props?.onSubmit).toBeDefined();
    expect(props?.form).toBeDefined();
  });

  it("renders FButton with correct props for save button", () => {
    render(<PasswordForm />);

    expect(mockFButton).toHaveBeenCalled();
    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      testid: "password-save-button",
      type: "submit",
      formId: "password-form",
      label: "Save",
      className: "mt-4",
    });
    expect(props?.loading).toBe(false);
  });

  it("composes FForm and FButton inside the container in DOM hierarchy", () => {
    render(<PasswordForm />);

    const container = screen.getByTestId("password-form-container");
    expect(within(container).getByTestId("password-form")).toBeInTheDocument();
    expect(within(container).getByTestId("password-save-button")).toBeInTheDocument();
  });

  it("calls useForm with correct config", () => {
    render(<PasswordForm />);

    expect(mockUseForm).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: { password: "" },
        disabled: false,
      })
    );
  });

  it("calls apiClient.put on successful submit and updates profileSig", async () => {
    const mockProfile = { id: "p-1", fullName: "John Doe" };
    mockApiClientPut.mockResolvedValue({
      data: { data: { profile: mockProfile } },
    });
    mockProfileFromApi.mockReturnValue(mockProfile);

    render(<PasswordForm />);

    // Get onSubmit directly from the FForm mock call and invoke it
    const fFormProps = mockFForm.mock.calls[0]![0]!;
    expect(fFormProps.onSubmit).toBeDefined();

    // Capture the reset function from what useForm actually returned to the component
    const formResetFn = mockUseForm.mock.results[0]!.value.reset;

    // Invoke the onSubmit handler directly (simulates form submission)
    await act(async () => {
      await fFormProps.onSubmit({ password: "newPassword123" });
    });

    expect(mockApiClientPut).toHaveBeenCalledWith("/api/auth/password", {
      password: "newPassword123",
    });
    expect(mockProfileFromApi).toHaveBeenCalledWith(mockProfile);
    expect(mockProfileSig.value).toEqual(mockProfile);
    expect(mockToast.success).toHaveBeenCalledWith("Password updated");
    expect(formResetFn).toHaveBeenCalledWith({ password: "" });
  });

  it("shows error div on submit failure", async () => {
    mockApiClientPut.mockRejectedValue(new Error("Network error"));
    mockGetApiErrorMessage.mockReturnValue("Network error");

    render(<PasswordForm />);

    // Invoke the onSubmit handler directly (simulates form submission)
    const fFormProps = mockFForm.mock.calls[0]![0]!;
    await act(async () => {
      await fFormProps.onSubmit({ password: "newPassword123" });
    });

    const container = screen.getByTestId("password-form-container");
    const errorEl = within(container).getByTestId("password-form-error");
    expect(errorEl).toBeInTheDocument();
    expect(errorEl).toHaveTextContent("Network error");
    expect(errorEl).toHaveClass("rounded-md", "bg-red-50", "p-3", "text-sm", "text-red-500", "dark:bg-red-950");
  });

  it("does not show error div when there is no error", () => {
    render(<PasswordForm />);

    expect(screen.queryByTestId("password-form-error")).not.toBeInTheDocument();
  });
});
