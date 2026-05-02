/// <reference types="vitest/globals" />
/**
 * FInput Component Tests
 *
 * Tests that FInput correctly:
 * - Passes testId as data-testid to BaseInput
 * - Passes className through cn() to BaseInput
 * - Forwards rest props (type, placeholder, disabled, etc.) to BaseInput
 * - Forwards ref to BaseInput
 * - Produces a data-testid element in the DOM
 *
 * All dependencies are mocked. Rendering correctness of BaseInput
 * is verified by its own test suite (shadcn — external dependency, no tests needed).
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { FInput } from "./f_input";

const { mockBaseInput, mockCn } = vi.hoisted(() => {
  const refStore: { current: any } = { current: null };
  const mockBaseInput = Object.assign(
    vi.fn((props: any) => <input data-testid={props["data-testid"]} />),
    { __refStore: refStore }
  );
  const mockCn = vi.fn((...args: any[]) => args.filter(Boolean).join(" "));
  return { mockBaseInput, mockCn };
});

vi.mock("@client/shadcn/components/input", () => ({
  Input: mockBaseInput,
}));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

describe("FInput", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testId as data-testid to BaseInput", () => {
    render(<FInput testId="my-input" />);

    expect(mockBaseInput).toHaveBeenCalled();
    const props = mockBaseInput.mock.calls[0]?.[0];
    expect(props).toMatchObject({ "data-testid": "my-input" });
  });

  it("passes className through cn() to BaseInput", () => {
    render(<FInput testId="input" className="custom-class" />);

    expect(mockCn).toHaveBeenCalledWith("custom-class");
    const cnResult = mockCn.mock.results[0]?.value;
    const props = mockBaseInput.mock.calls[0]?.[0];
    expect(props?.["className"]).toBe(cnResult);
  });

  it("forwards rest props to BaseInput", () => {
    render(<FInput testId="input" type="email" placeholder="you@example.com" disabled />);

    const props = mockBaseInput.mock.calls[0]?.[0];
    expect(props).toMatchObject({
      type: "email",
      placeholder: "you@example.com",
      disabled: true,
    });
  });

  it("forwards ref to BaseInput", () => {
    const ref = React.createRef<HTMLInputElement>();
    render(<FInput testId="input" ref={ref} />);

    // Since BaseInput is mocked as a plain function (not forwardRef),
    // we verify that FInput passed the ref prop to BaseInput
    const props = mockBaseInput.mock.calls[0]?.[0];
    expect(props?.ref).toBe(ref);
  });

  it("produces a data-testid element in the DOM", () => {
    render(<FInput testId="visible-input" />);

    expect(screen.getByTestId("visible-input")).toBeInTheDocument();
  });
});
