/// <reference types="vitest/globals" />
/**
 * FButton Component Tests
 *
 * Tests that FButton correctly:
 * - Passes testid as data-testid to BaseButton
 * - Passes variant and size to BaseButton
 * - Passes className through cn() to BaseButton
 * - Forwards rest props (type, disabled, onClick, etc.) to BaseButton
 * - Conditionally renders icon and label (only when non-null)
 * - Renders icon, label, and children in correct order
 * - Shows loading spinner with overlay variant when loading is true
 * - Passes correct props to FSpinner (testid, className, variant)
 *
 * All dependencies are mocked. Rendering correctness of BaseButton
 * and FSpinner is verified by their own test suites.
 */
import { render, screen, within } from "@testing-library/react";
import { FButton } from "./f_button";

const { mockBaseButton, mockFSpinner, mockCn } = vi.hoisted(() => ({
  mockBaseButton: vi.fn(({ children, ...props }: any) => <div data-testid={props["data-testid"]}>{children}</div>),
  mockFSpinner: vi.fn((props: any) => <span data-testid={props.testid} />),
  mockCn: vi.fn((...args: any[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/components/f_spinner/f_spinner", () => ({ FSpinner: mockFSpinner }));
vi.mock("@client/shadcn/components/button", () => ({
  Button: mockBaseButton,
  buttonVariants: {},
}));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

describe("FButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testId as data-testid to BaseButton", () => {
    render(<FButton testid="my-btn" />);

    expect(mockBaseButton).toHaveBeenCalled();
    const props = mockBaseButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ "data-testid": "my-btn" });
  });

  it("passes variant and size to BaseButton", () => {
    render(<FButton testid="btn" variant="destructive" size="lg" />);

    const props = mockBaseButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ variant: "destructive", size: "lg" });
  });

  it("passes className through cn() to BaseButton", () => {
    render(<FButton testid="btn" className="my-class" />);

    expect(mockCn).toHaveBeenCalledWith(undefined, "my-class");
    const cnResult = mockCn.mock.results[0]?.value;
    const props = mockBaseButton.mock.calls[0]?.[0];
    expect(props?.className).toBe(cnResult);
  });

  it("forwards rest props to BaseButton", () => {
    const handleClick = vi.fn();
    render(<FButton testid="btn" type="submit" formId="my-form" disabled onClick={handleClick} />);

    const props = mockBaseButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ type: "submit", disabled: true });
    expect(props?.onClick).toBe(handleClick);
  });

  it("passes formId as form to BaseButton when provided", () => {
    render(<FButton testid="btn" type="submit" formId="my-form" />);

    const props = mockBaseButton.mock.calls[0]?.[0];
    expect(props?.form).toBe("my-form");
  });

  it("renders icon, label, and children in correct order", () => {
    render(
      <FButton testid="order-btn" icon={<span data-testid="icon" />} label={<span data-testid="label" />}>
        <span data-testid="child" />
      </FButton>
    );

    const button = screen.getByTestId("order-btn");
    const elements = within(button).queryAllByTestId(/.+/);
    expect(elements.map((el) => el.getAttribute("data-testid"))).toEqual(["icon", "label", "child"]);
  });

  it("does not render icon or label when not provided", () => {
    render(<FButton testid="bare-btn" />);

    const button = screen.getByTestId("bare-btn");
    expect(within(button).queryByTestId("icon")).not.toBeInTheDocument();
    expect(within(button).queryByTestId("label")).not.toBeInTheDocument();
  });

  it("shows loading spinner and disables button when loading is true", () => {
    render(<FButton testid="load-btn" label="Submit" loading />);

    const props = mockBaseButton.mock.calls[0]?.[0];
    expect(props?.disabled).toBe(true);
    expect(props?.["aria-busy"]).toBe(true);

    const button = screen.getByTestId("load-btn");
    expect(within(button).getByTestId("load-btn-spinner")).toBeInTheDocument();
  });

  it("passes correct props to FSpinner when loading", () => {
    render(<FButton testid="load-btn" label="Submit" loading />);

    const spinnerProps = mockFSpinner.mock.calls[0]?.[0];
    expect(spinnerProps).toMatchObject({
      testid: "load-btn-spinner",
      className: "size-4",
      variant: "overlay",
    });
  });

  it("does not render FSpinner when loading is false", () => {
    render(<FButton testid="btn" label="Submit" />);

    expect(mockFSpinner).not.toHaveBeenCalled();
  });
});
