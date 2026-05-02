/// <reference types="vitest/globals" />
/**
 * FBadge Component Tests
 *
 * Tests that FBadge correctly:
 * - Passes testid as data-testid to Badge
 * - Passes variant, children, and className (via cn) to Badge
 * - Renders an element with data-testid in the DOM
 *
 * Badge and cn are mocked; Badge rendering is verified in isolation.
 */
import { render, screen } from "@testing-library/react";
import { FBadge } from "./f_badge";

const { mockBadge, mockCn } = vi.hoisted(() => ({
  mockBadge: vi.fn(({ children, ...props }: any) => <span data-testid={props["data-testid"]}>{children}</span>),
  mockCn: vi.fn((...args: any[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/shadcn/components/badge", () => ({
  Badge: mockBadge,
  badgeVariants: {},
}));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

describe("FBadge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testid as data-testid to Badge", () => {
    render(<FBadge testid="my-badge">X</FBadge>);

    expect(mockBadge).toHaveBeenCalled();
    const props = mockBadge.mock.calls[0]?.[0];
    expect(props).toMatchObject({ "data-testid": "my-badge" });
  });

  it("passes variant to Badge", () => {
    render(
      <FBadge testid="b" variant="destructive">
        Label
      </FBadge>
    );

    const props = mockBadge.mock.calls[0]?.[0];
    expect(props).toMatchObject({ variant: "destructive" });
  });

  it("passes children to Badge", () => {
    render(<FBadge testid="b">Child text</FBadge>);

    const props = mockBadge.mock.calls[0]?.[0];
    expect(props?.children).toBe("Child text");
  });

  it("passes className through cn() to Badge", () => {
    render(
      <FBadge testid="b" className="extra">
        C
      </FBadge>
    );

    expect(mockCn).toHaveBeenCalledWith("extra");
    const cnResult = mockCn.mock.results[0]?.value;
    const props = mockBadge.mock.calls[0]?.[0];
    expect(props?.className).toBe(cnResult);
  });

  it("produces data-testid element in DOM", () => {
    render(<FBadge testid="dom-badge">Hi</FBadge>);

    expect(screen.getByTestId("dom-badge")).toBeInTheDocument();
  });
});
