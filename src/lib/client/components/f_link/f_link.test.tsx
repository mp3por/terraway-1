/// <reference types="vitest/globals" />
/**
 * FLink Component Tests
 *
 * Tests that FLink correctly:
 * - Passes testid as data-testid to Link
 * - Forwards href, className, and children to Link
 * - Applies `buttonVariants` via `variant` / `size` without leaking those props to Link
 *
 * All dependencies are mocked. legacyBehavior is excluded from FLinkProps.
 */
import { render, screen } from "@testing-library/react";
import { FLink } from "./f_link";

const { mockLink, mockCn, mockButtonVariants } = vi.hoisted(() => ({
  mockLink: vi.fn(({ children, ...props }: any) => (
    <a data-testid={props["data-testid"]} href={props.href} className={props.className}>
      {children}
    </a>
  )),
  mockCn: vi.fn((...args: unknown[]) => args.filter(Boolean).join(" ")),
  mockButtonVariants: vi.fn(() => "btn-variant-classes"),
}));

vi.mock("next/link", () => ({ default: mockLink }));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));
vi.mock("@client/shadcn/components/button", () => ({ buttonVariants: mockButtonVariants }));

describe("FLink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testid as data-testid to Link", () => {
    render(
      <FLink testid="my-link" href="/foo">
        Click me
      </FLink>
    );

    expect(mockLink).toHaveBeenCalled();
    const props = mockLink.mock.calls[0]?.[0];
    expect(props).toMatchObject({ "data-testid": "my-link" });
  });

  it("forwards href and children to Link", () => {
    render(
      <FLink testid="link" href="/foo">
        Click me
      </FLink>
    );

    const props = mockLink.mock.calls[0]?.[0];
    expect(props).toMatchObject({ href: "/foo" });
    expect(screen.getByText("Click me")).toBeInTheDocument();
  });

  it("passes className through cn() to Link", () => {
    render(
      <FLink testid="link" href="/foo" className="text-primary">
        Link
      </FLink>
    );

    expect(mockCn).toHaveBeenCalledWith(undefined, "text-primary");
  });

  it("applies buttonVariants classes when variant is provided", () => {
    render(
      <FLink testid="link" href="/" variant="outline" size="lg">
        Go
      </FLink>
    );

    expect(mockButtonVariants).toHaveBeenCalledWith({ variant: "outline", size: "lg" });
    expect(mockCn).toHaveBeenCalledWith("btn-variant-classes", undefined);
  });

  it("does not apply buttonVariants when variant is not provided", () => {
    render(
      <FLink testid="link" href="/">
        Go
      </FLink>
    );

    expect(mockButtonVariants).not.toHaveBeenCalled();
    expect(mockCn).toHaveBeenCalledWith(undefined, undefined);
  });

  it("does not pass variant and size to Link", () => {
    render(
      <FLink testid="link" href="/login" variant="outline" size="lg">
        Log in
      </FLink>
    );

    const props = mockLink.mock.calls[0]?.[0];
    expect(props).not.toHaveProperty("variant");
    expect(props).not.toHaveProperty("size");
  });
});
