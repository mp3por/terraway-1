/// <reference types="vitest/globals" />
/**
 * FInputFile Component Tests
 *
 * Tests that FInputFile correctly:
 * - Sets wrapper data-testid from testid and merges className via cn()
 * - Renders a hidden file input with type, accept, className, and input testid
 * - Passes buttonTestid, buttonLabel, variant (default outline), loading, and disabled to FButton
 * - Forwards disabled to the hidden input
 * - Invokes onFileSelect with the selected File (not the raw event)
 * - Skips onFileSelect when no file is present in the change event
 * - Wires FButton onClick to trigger the hidden input's click()
 * - Keeps the hidden input and trigger inside the wrapper (DOM hierarchy)
 * - Exposes reset() on the forwarded ref to clear the input value
 *
 * FButton is mocked; real hidden input and wrapper come from FInputFile.
 */
import * as React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { FInputFile, type FInputFileHandle } from "./f_input_file";

const { mockFButton, mockCn } = vi.hoisted(() => ({
  mockFButton: vi.fn(
    (props: {
      testid: string;
      type?: string;
      variant?: string;
      onClick?: () => void;
      loading?: boolean;
      disabled?: boolean;
      label?: React.ReactNode;
    }) => (
      <button type="button" data-testid={props.testid} onClick={props.onClick} disabled={props.disabled === true}>
        {props.label}
      </button>
    )
  ),
  mockCn: vi.fn((...args: unknown[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/components/f_button/f_button", () => ({ FButton: mockFButton }));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

const defaultProps = {
  testid: "file-input",
  accept: ".jpg,.png",
  onFileSelect: vi.fn(),
  buttonTestid: "file-trigger",
  buttonLabel: "Choose file",
} as const;

describe("FInputFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testid as data-testid to wrapper div", () => {
    render(<FInputFile {...defaultProps} />);

    expect(screen.getByTestId("file-input")).toBeInTheDocument();
  });

  it("passes className through cn() to wrapper div", () => {
    render(<FInputFile {...defaultProps} className="extra" />);

    expect(mockCn).toHaveBeenCalledWith("extra");
    const merged = mockCn.mock.results[0]?.value as string;
    expect(screen.getByTestId("file-input")).toHaveClass(merged);
  });

  it("renders hidden file input with type, accept, and data-testid", () => {
    render(<FInputFile {...defaultProps} />);

    const input = screen.getByTestId("file-input-input");
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("accept", ".jpg,.png");
  });

  it("renders hidden file input with className hidden", () => {
    render(<FInputFile {...defaultProps} />);

    expect(screen.getByTestId("file-input-input")).toHaveClass("hidden");
  });

  it("passes buttonTestid as testid to FButton", () => {
    render(<FInputFile {...defaultProps} />);

    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ testid: "file-trigger" });
  });

  it("passes buttonLabel as label to FButton", () => {
    render(<FInputFile {...defaultProps} buttonLabel="Pick" />);

    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ label: "Pick" });
  });

  it('defaults buttonVariant to "outline" when not provided', () => {
    render(<FInputFile {...defaultProps} />);

    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ variant: "outline" });
  });

  it("passes buttonVariant as variant to FButton when provided", () => {
    render(<FInputFile {...defaultProps} buttonVariant="destructive" />);

    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ variant: "destructive" });
  });

  it("passes buttonLoading as loading to FButton", () => {
    render(<FInputFile {...defaultProps} buttonLoading />);

    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ loading: true });
  });

  it("passes disabled to both hidden input and FButton", () => {
    render(<FInputFile {...defaultProps} disabled />);

    expect(screen.getByTestId("file-input-input")).toBeDisabled();
    const props = mockFButton.mock.calls[0]?.[0];
    expect(props).toMatchObject({ disabled: true });
  });

  it("calls onFileSelect with the File when a file is selected", () => {
    const onFileSelect = vi.fn();
    render(<FInputFile {...defaultProps} onFileSelect={onFileSelect} />);

    const file = new File(["x"], "photo.png", { type: "image/png" });
    const input = screen.getByTestId("file-input-input");
    fireEvent.change(input, { target: { files: [file] } });

    expect(onFileSelect).toHaveBeenCalledTimes(1);
    expect(onFileSelect).toHaveBeenCalledWith(file);
  });

  it("does not call onFileSelect when no file is selected", () => {
    const onFileSelect = vi.fn();
    render(<FInputFile {...defaultProps} onFileSelect={onFileSelect} />);

    const input = screen.getByTestId("file-input-input");
    fireEvent.change(input);

    expect(onFileSelect).not.toHaveBeenCalled();
  });

  it("FButton onClick triggers the hidden input click()", () => {
    render(<FInputFile {...defaultProps} />);

    const input = screen.getByTestId("file-input-input") as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click");

    const buttonProps = mockFButton.mock.calls[0]?.[0] as { onClick?: () => void };
    buttonProps.onClick?.();

    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });

  it("wrapper contains hidden input and FButton testids", () => {
    render(<FInputFile {...defaultProps} />);

    const wrapper = screen.getByTestId("file-input");
    expect(within(wrapper).getByTestId("file-input-input")).toBeInTheDocument();
    expect(within(wrapper).getByTestId("file-trigger")).toBeInTheDocument();
  });

  it("reset() clears the file input value", () => {
    const ref = React.createRef<FInputFileHandle>();
    render(<FInputFile {...defaultProps} ref={ref} />);

    const input = screen.getByTestId("file-input-input") as HTMLInputElement;
    const file = new File(["x"], "a.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(input.files?.length).toBe(1);

    ref.current?.reset();

    expect(input.value).toBe("");
  });
});
