/// <reference types="vitest/globals" />
/**
 * AvatarUpload Component Tests
 *
 * Tests that AvatarUpload correctly:
 * - Configures FAvatar from profile (src, alt, fallback, size)
 * - Delegates file selection to FInputFile with expected props (testid, accept, button props, onFileSelect)
 * - Calls formDataClient.post when a file is selected and form submits
 * - Updates profileSig on successful upload
 * - Shows toast on success
 * - Sets form error on failure
 * - Clears the file input via FInputFile imperative reset after success
 *
 * FAvatar, FInputFile, and form primitives are mocked. We assert on call parameters to f_ui wrappers
 * and on data-testid hierarchy inside the form.
 */
import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import { AvatarUpload } from "./avatar-upload";

const {
  mockUseAuthProfile,
  mockFormDataClientPost,
  mockProfileFromApi,
  mockToast,
  mockProfileSig,
  mockUseForm,
  mockFAvatar,
  mockFInputFile,
  mockFInputFileReset,
  mockFInputFileComponent,
} = vi.hoisted(() => {
  // Vitest hoists this block above ESM imports; CJS `require` avoids TDZ on `import React` when mocks initialize.
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- hoisted mock factory only
  const ReactHoisted = require("react") as typeof import("react");
  const mockFInputFileReset = vi.fn();
  const mockFInputFile = vi.fn();
  const mockFInputFileComponent = ReactHoisted.forwardRef(function MockFInputFile(props: any, ref: import("react").Ref<{ reset: () => void }>) {
    mockFInputFile(props);
    const inputRef = ReactHoisted.useRef<HTMLInputElement>(null);
    ReactHoisted.useImperativeHandle(ref, () => ({
      reset: () => {
        mockFInputFileReset();
        if (inputRef.current) {
          inputRef.current.value = "";
        }
      },
    }));
    return (
      <div data-testid={props.testid}>
        <input
          ref={inputRef}
          type="file"
          data-testid={`${props.testid}-input`}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              props.onFileSelect(file);
            }
          }}
        />
        <div data-testid={props.buttonTestid} />
      </div>
    );
  });
  return {
    mockUseAuthProfile: vi.fn((): { avatarUrl: string | null; fullName: string | null; createdAt: Date } => ({
      avatarUrl: "https://example.com/avatar.jpg",
      fullName: "John Doe",
      createdAt: new Date("2024-01-01"),
    })),
    mockFormDataClientPost: vi.fn(),
    mockProfileFromApi: vi.fn((data: any) => data),
    mockToast: { success: vi.fn(), error: vi.fn() },
    mockProfileSig: { value: null },
    mockUseForm: vi.fn(),
    mockFAvatar: vi.fn(({ testid }: any) => <div data-testid={testid} />),
    mockFInputFile,
    mockFInputFileReset,
    mockFInputFileComponent,
  };
});

vi.mock("@/hooks/auth/use-auth-profile", () => ({ useAuthProfile: mockUseAuthProfile }));
vi.mock("@client/api/client", () => ({
  formDataClient: { post: mockFormDataClientPost },
  getApiErrorMessage: (_err: unknown, fallback: string) => fallback,
}));
vi.mock("@shared/domain/profile/profile_api", () => ({
  profileFromApi: mockProfileFromApi,
}));
vi.mock("sonner", () => ({ toast: mockToast }));
vi.mock("../signals", () => ({
  profileSig: mockProfileSig,
}));
vi.mock("react-hook-form", () => ({
  useForm: mockUseForm,
}));
vi.mock("@hookform/resolvers/zod", () => ({
  zodResolver: vi.fn((schema: unknown) => schema),
}));
vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => {
    const translations: Record<string, Record<string, string>> = {
      "profile.avatar": {
        selectFile: "Please select a file",
        alt: "Avatar",
        changeAvatar: "Change Avatar",
        uploading: "Uploading...",
        uploadSuccess: "Avatar uploaded successfully",
        uploadError: "Failed to upload avatar",
      },
    };
    const ns = translations[namespace] ?? {};
    return (key: string) => ns[key] ?? key;
  },
}));

vi.mock("@/components/f_ui/f_avatar", () => ({ FAvatar: mockFAvatar }));
vi.mock("@/components/f_ui/f_input_file", () => ({ FInputFile: mockFInputFileComponent }));

vi.mock("@/components/f_ui/f_form", () => ({
  Form: ({ children }: any) => <div data-testid="avatar-form-provider">{children}</div>,
  FormControl: ({ children }: any) => <div data-testid="form-control">{children}</div>,
  FormField: ({ render }: any) => {
    const field = {
      onChange: vi.fn(),
      ref: vi.fn(),
      value: null,
      name: "avatar",
    };
    return <div data-testid="form-field">{render({ field })}</div>;
  },
  FormItem: ({ children }: any) => <div data-testid="form-item">{children}</div>,
  FormMessage: () => <span data-testid="form-message" />,
}));

vi.mock("@shared/validations/avatar_body_schema", () => ({
  avatarBodySchema: { shape: { avatar: {} } },
  ALLOWED_EXTENSIONS: ["jpg", "jpeg", "png", "gif", "webp"],
}));

describe("AvatarUpload", () => {
  function setupUseFormMock() {
    const mockHandleSubmit = vi.fn((handler: (data: any) => void) => (e?: React.FormEvent) => {
      e?.preventDefault?.();
      handler({ avatar: new File(["test"], "test.jpg", { type: "image/jpeg" }) });
    });
    const formReturn = {
      handleSubmit: mockHandleSubmit,
      control: {},
      formState: { isSubmitting: false },
      reset: vi.fn(),
      clearErrors: vi.fn(),
      setError: vi.fn(),
    };
    mockUseForm.mockReturnValue(formReturn);
    return formReturn;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockProfileSig.value = null;
    setupUseFormMock();
  });

  it("passes profile avatar and name to FAvatar", () => {
    render(<AvatarUpload />);

    expect(mockFAvatar).toHaveBeenCalled();
    expect(mockFAvatar.mock.calls[0]?.[0]).toMatchObject({
      testid: "avatar-display",
      src: "https://example.com/avatar.jpg",
      alt: "John Doe",
      fallback: "JD",
      size: "xl",
    });
  });

  it("passes FInputFile props for idle upload control", () => {
    render(<AvatarUpload />);

    expect(mockFInputFile).toHaveBeenCalled();
    expect(mockFInputFile.mock.calls[0]?.[0]).toMatchObject({
      testid: "avatar-file-input",
      accept: ".jpg,.jpeg,.png,.gif,.webp",
      buttonTestid: "avatar-upload-button",
      buttonVariant: "outline",
      buttonLoading: false,
      buttonLabel: "Change Avatar",
    });
    expect(typeof mockFInputFile.mock.calls[0]?.[0]?.onFileSelect).toBe("function");
  });

  it("passes FAvatar with null src and fallback U when fullName is null", () => {
    mockUseAuthProfile.mockReturnValue({
      avatarUrl: null,
      fullName: null,
      createdAt: new Date("2024-01-01"),
    });

    render(<AvatarUpload />);

    expect(mockFAvatar.mock.calls[0]?.[0]).toMatchObject({
      testid: "avatar-display",
      src: null,
      alt: "Avatar",
      fallback: "U",
      size: "xl",
    });
  });

  it("renders avatar-file-input and avatar-upload-button inside the form", () => {
    render(<AvatarUpload />);

    const form = document.querySelector("form");
    expect(form).toBeTruthy();
    expect(within(form as HTMLElement).getByTestId("avatar-display")).toBeInTheDocument();
    expect(within(form as HTMLElement).getByTestId("avatar-file-input")).toBeInTheDocument();
    expect(within(form as HTMLElement).getByTestId("avatar-upload-button")).toBeInTheDocument();
    expect(screen.getByTestId("avatar-form-provider")).toBeInTheDocument();
    expect(screen.getByTestId("form-field")).toBeInTheDocument();
  });

  it("calls useAuthProfile to get profile data", () => {
    render(<AvatarUpload />);

    expect(mockUseAuthProfile).toHaveBeenCalled();
  });

  it("calls useForm with correct configuration", () => {
    render(<AvatarUpload />);

    expect(mockUseForm).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: { avatar: null },
        disabled: false,
      })
    );
  });

  it("calls formDataClient.post on successful upload and updates profileSig", async () => {
    const mockProfile = { id: "profile-1", fullName: "John Doe" };
    mockFormDataClientPost.mockResolvedValue({
      data: { data: { profile: mockProfile } },
    });
    mockProfileFromApi.mockReturnValue(mockProfile);

    render(<AvatarUpload />);

    const fileInput = screen.getByTestId("avatar-file-input-input");
    const file = new File(["test"], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(fileInput, "files", { value: [file], configurable: true });

    await act(async () => {
      fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    });

    const formResult = mockUseForm.mock.results[0]!.value;
    expect(mockFormDataClientPost).toHaveBeenCalledWith("/api/profile/avatar", expect.any(FormData));
    expect(mockProfileFromApi).toHaveBeenCalledWith(mockProfile);
    expect(mockProfileSig.value).toEqual(mockProfile);
    expect(mockToast.success).toHaveBeenCalledWith("Avatar uploaded successfully");
    expect(formResult.reset).toHaveBeenCalledWith({ avatar: null });
    expect(mockFInputFileReset).toHaveBeenCalled();
  });

  it("sets form error on upload failure", async () => {
    mockFormDataClientPost.mockRejectedValue(new Error("Network error"));

    render(<AvatarUpload />);

    const fileInput = screen.getByTestId("avatar-file-input-input");
    const file = new File(["test"], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(fileInput, "files", { value: [file], configurable: true });

    await act(async () => {
      fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    });

    const formResult = mockUseForm.mock.results[0]!.value;
    expect(formResult.setError).toHaveBeenCalledWith("avatar", {
      message: "Failed to upload avatar",
    });
  });

  it("does not call API when avatar is null", async () => {
    render(<AvatarUpload />);

    const fileInput = screen.getByTestId("avatar-file-input-input");
    Object.defineProperty(fileInput, "files", { value: [], configurable: true });

    await act(async () => {
      fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(mockFormDataClientPost).not.toHaveBeenCalled();
  });
});
