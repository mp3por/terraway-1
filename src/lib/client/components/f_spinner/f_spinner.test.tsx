/// <reference types="vitest/globals" />
/**
 * FSpinner Component Tests
 *
 * Tests that FSpinner correctly:
 * - Passes testid as data-testid to BaseSpinner
 * - Passes className through cn() to BaseSpinner
 * - Forwards rest props to BaseSpinner
 * - Default variant: renders spinner inline (no overlay wrapper)
 * - Overlay variant: wraps spinner in overlay span with correct classes and aria-hidden
 * - Defaults to "default" variant when not provided
 *
 * All dependencies are mocked. Rendering correctness of BaseSpinner
 * is verified by its own test suite.
 */
import { render, screen } from "@testing-library/react";
import { FSpinner } from "./f_spinner";

const { mockBaseSpinner, mockCn } = vi.hoisted(() => ({
  mockBaseSpinner: vi.fn((props: any) => <svg data-testid={props["data-testid"]} {...props} />),
  mockCn: vi.fn((...args: any[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/shadcn/components/spinner", () => ({
  Spinner: mockBaseSpinner,
}));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

describe("FSpinner", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testid as data-testid to BaseSpinner", () => {
    render(<FSpinner testid="my-spinner" />);

    expect(mockBaseSpinner).toHaveBeenCalled();
    const props = mockBaseSpinner.mock.calls[0]?.[0];
    expect(props).toMatchObject({ "data-testid": "my-spinner" });
  });

  it("passes className through cn() to BaseSpinner", () => {
    render(<FSpinner testid="spinner" className="size-6" />);

    expect(mockCn).toHaveBeenCalledWith("size-6");
    const cnResult = mockCn.mock.results[0]?.value;
    const props = mockBaseSpinner.mock.calls[0]?.[0];
    expect(props?.className).toBe(cnResult);
  });

  it("forwards rest props to BaseSpinner", () => {
    render(<FSpinner testid="spinner" role="progressbar" aria-label="Loading data" />);

    const props = mockBaseSpinner.mock.calls[0]?.[0];
    expect(props).toMatchObject({ role: "progressbar", "aria-label": "Loading data" });
  });

  it("renders spinner with testid in DOM for default variant", () => {
    render(<FSpinner testid="inline-spinner" />);

    expect(screen.getByTestId("inline-spinner")).toBeInTheDocument();
  });

  it("defaults to default variant when not provided", () => {
    const { container } = render(<FSpinner testid="spinner" />);

    expect(screen.getByTestId("spinner")).toBeInTheDocument();
    expect(container.querySelector('[class*="absolute"][class*="inset-0"]')).not.toBeInTheDocument();
  });

  it("renders spinner inline when variant is default", () => {
    const { container } = render(<FSpinner testid="default-spinner" variant="default" />);

    const spinner = screen.getByTestId("default-spinner");
    expect(spinner).toBeInTheDocument();
    expect(container.querySelector('[class*="absolute inset-0"]')).not.toBeInTheDocument();
  });

  it("wraps spinner in overlay span when variant is overlay", () => {
    render(<FSpinner testid="overlay-spinner" variant="overlay" />);

    const spinner = screen.getByTestId("overlay-spinner");
    expect(spinner).toBeInTheDocument();

    const overlay = spinner.closest("span");
    expect(overlay).toBeInTheDocument();
    expect(overlay).toHaveClass("absolute", "inset-0", "flex", "items-center", "justify-center", "pointer-events-none");
    expect(overlay).toHaveAttribute("aria-hidden", "true");
  });

  it("overlay variant renders spinner inside overlay wrapper", () => {
    render(<FSpinner testid="overlay-spinner" variant="overlay" />);

    const overlay = screen.getByTestId("overlay-spinner").closest("span");
    expect(overlay).toContainElement(screen.getByTestId("overlay-spinner"));
  });
});
