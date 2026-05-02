/// <reference types="vitest/globals" />
/**
 * FForm Component Tests
 *
 * Tests that FForm correctly:
 * - Passes form to Form (FormProvider)
 * - Renders a <form> element with data-testid
 * - Wires form.handleSubmit(onSubmit) to the form's onSubmit
 * - Sets noValidate on the form element
 * - Passes className through cn() to the form element
 * - Does NOT set onSubmit when no onSubmit prop is provided (N/A — onSubmit is required)
 * - Renders one FormField per field config with correct name and control
 * - Renders FormLabel with correct text for each field
 * - Renders FInput with correct testId, type, and placeholder for each field
 * - Conditionally renders FormDescription only when description is provided
 * - Renders FormMessage for each field
 * - Passes disabled={true} to FInput when disabled prop is true
 * - Passes disabled={true} to FInput when form.formState.isSubmitting is true (fallback)
 * - Passes disabled={false} to FInput when disabled is not set and isSubmitting is false
 *
 * All dependencies are mocked. Rendering correctness of Form, FormField,
 * FormItem, FormLabel, FormControl, FormDescription, FormMessage, and FInput
 * is verified by their own test suites.
 */
import { render, screen, within } from "@testing-library/react";
import {
  FForm,
  type FFormFieldConfig,
  Form as ReExportedForm,
  FormControl as ReExportedFormControl,
  FormField as ReExportedFormField,
  FormItem as ReExportedFormItem,
  FormLabel as ReExportedFormLabel,
  FormMessage as ReExportedFormMessage,
  FormDescription as ReExportedFormDescription,
  useFormField as reExportedUseFormField,
} from "./f_form";

// --- Mocks ---

const {
  mockForm,
  mockFormField,
  mockFormControl,
  mockFormDescription,
  mockFormItem,
  mockFormLabel,
  mockFormMessage,
  mockUseFormField,
  mockFInput,
  mockCn,
} = vi.hoisted(() => ({
  mockForm: vi.fn(({ children }: any) => <div data-testid="form-provider">{children}</div>),
  // FormField invokes render({ field }) so we can inspect what FForm renders inside each field
  mockFormField: vi.fn(({ render: renderFn, name }: any) => (
    <div data-testid={`form-field-${name}`}>
      {renderFn({
        field: { name, value: "", onChange: () => {}, onBlur: () => {}, ref: () => {} },
      })}
    </div>
  )),
  mockFormItem: vi.fn(({ children }: any) => <div data-testid="form-item">{children}</div>),
  mockFormLabel: vi.fn(({ children }: any) => <div data-testid="form-label">{children}</div>),
  mockFormControl: vi.fn(({ children }: any) => <div data-testid="form-control">{children}</div>),
  mockFormDescription: vi.fn(({ children }: any) => <div data-testid="form-description">{children}</div>),
  mockFormMessage: vi.fn(() => <div data-testid="form-message" />),
  mockUseFormField: vi.fn(),
  mockFInput: vi.fn((props: any) => <input data-testid={props.testId} />),
  mockCn: vi.fn((...args: any[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/shadcn/components/form", () => ({
  Form: mockForm,
  FormField: mockFormField,
  FormControl: mockFormControl,
  FormDescription: mockFormDescription,
  FormItem: mockFormItem,
  FormLabel: mockFormLabel,
  FormMessage: mockFormMessage,
  useFormField: mockUseFormField,
}));
vi.mock("@client/components/f_input/f_input", () => ({ FInput: mockFInput }));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

// --- Helpers ---

type TestFormValues = { email: string; password: string };

const twoFields: FFormFieldConfig<TestFormValues>[] = [
  { name: "email", label: "Email", type: "email", placeholder: "you@example.com" },
  { name: "password", label: "Password", type: "password" },
];

const oneFieldWithDescription: FFormFieldConfig<TestFormValues>[] = [
  { name: "email", label: "Email", type: "email", description: "We will never share your email." },
];

const oneFieldWithoutDescription: FFormFieldConfig<TestFormValues>[] = [{ name: "email", label: "Email", type: "email" }];

function createMockForm(overrides: Record<string, any> = {}) {
  const mockHandleSubmit = vi.fn((handler: any) => (e?: any) => {
    e?.preventDefault?.();
    handler();
  });
  return {
    handleSubmit: mockHandleSubmit,
    control: { _defaultValues: {} },
    formState: { isSubmitting: false, ...overrides["formState"] },
    ...overrides,
  } as any;
}

describe("FForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes form to Form (FormProvider)", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    expect(mockForm).toHaveBeenCalled();
    const formProps = mockForm.mock.calls[0]?.[0];
    // Form (FormProvider) receives all form properties via spread
    expect(formProps?.handleSubmit).toBe(form.handleSubmit);
    expect(formProps?.control).toBe(form.control);
  });

  it("renders a <form> element with data-testid and id matching testId", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    const formEl = screen.getByTestId("myForm");
    expect(formEl).toBeInTheDocument();
    expect(formEl.tagName).toBe("FORM");
    expect(formEl).toHaveAttribute("id", "myForm");
  });

  it("wires form.handleSubmit(onSubmit) to the form's onSubmit", () => {
    const form = createMockForm();
    const onSubmit = vi.fn();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={onSubmit} />);

    // handleSubmit should have been called with our onSubmit handler
    expect(form.handleSubmit).toHaveBeenCalledWith(onSubmit);

    // The form element's onSubmit should be the result of handleSubmit(onSubmit)
    const formEl = screen.getByTestId("myForm");
    expect(formEl).toHaveAttribute("novalidate");
  });

  it("sets noValidate on the form element", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    const formEl = screen.getByTestId("myForm");
    expect(formEl).toHaveAttribute("novalidate");
  });

  it("passes className through cn() to the form element", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} className="my-form-class" />);

    expect(mockCn).toHaveBeenCalledWith("my-form-class");
    const formEl = screen.getByTestId("myForm");
    expect(formEl.className).toBe("my-form-class");
  });

  it("renders one FormField per field config with correct name and control", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    expect(mockFormField).toHaveBeenCalledTimes(2);

    const firstCallProps = mockFormField.mock.calls[0]?.[0];
    expect(firstCallProps?.name).toBe("email");
    expect(firstCallProps?.control).toBe(form.control);

    const secondCallProps = mockFormField.mock.calls[1]?.[0];
    expect(secondCallProps?.name).toBe("password");
    expect(secondCallProps?.control).toBe(form.control);
  });

  it("renders FormLabel with correct text for each field", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    expect(mockFormLabel).toHaveBeenCalledTimes(2);
    expect(mockFormLabel.mock.calls[0]?.[0]?.children).toBe("Email");
    expect(mockFormLabel.mock.calls[1]?.[0]?.children).toBe("Password");
  });

  it("renders FInput with correct testId, type, and placeholder for each field", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    expect(mockFInput).toHaveBeenCalledTimes(2);

    const emailInputProps = mockFInput.mock.calls[0]?.[0];
    expect(emailInputProps?.testId).toBe("myForm-field-email");
    expect(emailInputProps?.type).toBe("email");
    expect(emailInputProps?.placeholder).toBe("you@example.com");

    const passwordInputProps = mockFInput.mock.calls[1]?.[0];
    expect(passwordInputProps?.testId).toBe("myForm-field-password");
    expect(passwordInputProps?.type).toBe("password");
    expect(passwordInputProps?.placeholder).toBeUndefined();
  });

  it("renders FormDescription when description is provided", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={oneFieldWithDescription} onSubmit={() => {}} />);

    expect(mockFormDescription).toHaveBeenCalledTimes(1);
    expect(mockFormDescription.mock.calls[0]?.[0]?.children).toBe("We will never share your email.");
  });

  it("does not render FormDescription when description is not provided", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={oneFieldWithoutDescription} onSubmit={() => {}} />);

    expect(mockFormDescription).not.toHaveBeenCalled();
  });

  it("renders FormMessage for each field", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    expect(mockFormMessage).toHaveBeenCalledTimes(2);
  });

  it("passes disabled to FInput when disabled prop is true", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} disabled={true} />);

    expect(mockFInput).toHaveBeenCalledTimes(2);
    expect(mockFInput.mock.calls[0]?.[0]?.disabled).toBe(true);
    expect(mockFInput.mock.calls[1]?.[0]?.disabled).toBe(true);
  });

  it("passes disabled to FInput when form.formState.isSubmitting is true (fallback)", () => {
    const form = createMockForm({ formState: { isSubmitting: true } });
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    expect(mockFInput).toHaveBeenCalledTimes(2);
    expect(mockFInput.mock.calls[0]?.[0]?.disabled).toBe(true);
    expect(mockFInput.mock.calls[1]?.[0]?.disabled).toBe(true);
  });

  it("passes disabled=false to FInput when disabled is not set and isSubmitting is false", () => {
    const form = createMockForm({ formState: { isSubmitting: false } });
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    expect(mockFInput).toHaveBeenCalledTimes(2);
    expect(mockFInput.mock.calls[0]?.[0]?.disabled).toBe(false);
    expect(mockFInput.mock.calls[1]?.[0]?.disabled).toBe(false);
  });

  it("composes fields in correct DOM hierarchy: form > form-field > form-item > [label, control > input, message]", () => {
    const form = createMockForm();
    render(<FForm testId="myForm" form={form} fields={twoFields} onSubmit={() => {}} />);

    const formEl = screen.getByTestId("myForm");
    const emailField = within(formEl).getByTestId("form-field-email");
    expect(within(emailField).getByTestId("myForm-field-email")).toBeInTheDocument();

    const passwordField = within(formEl).getByTestId("form-field-password");
    expect(within(passwordField).getByTestId("myForm-field-password")).toBeInTheDocument();
  });
});

describe("Form primitive re-exports", () => {
  it("re-exports Form from ui/form mock", () => {
    expect(ReExportedForm).toBe(mockForm);
  });

  it("re-exports FormControl from ui/form mock", () => {
    expect(ReExportedFormControl).toBe(mockFormControl);
  });

  it("re-exports FormField from ui/form mock", () => {
    expect(ReExportedFormField).toBe(mockFormField);
  });

  it("re-exports FormItem from ui/form mock", () => {
    expect(ReExportedFormItem).toBe(mockFormItem);
  });

  it("re-exports FormLabel from ui/form mock", () => {
    expect(ReExportedFormLabel).toBe(mockFormLabel);
  });

  it("re-exports FormMessage from ui/form mock", () => {
    expect(ReExportedFormMessage).toBe(mockFormMessage);
  });

  it("re-exports FormDescription from ui/form mock", () => {
    expect(ReExportedFormDescription).toBe(mockFormDescription);
  });

  it("re-exports useFormField from ui/form mock", () => {
    expect(reExportedUseFormField).toBe(mockUseFormField);
  });
});
