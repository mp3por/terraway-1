/// <reference types="vitest/globals" />
/**
 * FCard Component Tests
 *
 * Tests that FCard correctly:
 * - Passes testid as data-testid to BaseCard
 * - Passes className through cn() to BaseCard
 * - Passes headerClassName through cn() to CardHeader
 * - Passes title to CardTitle
 * - Conditionally renders CardDescription only when description is provided
 * - Renders children inside CardContent
 * - Passes contentClassName through cn() to CardContent
 * - Conditionally renders CardFooter only when footer is provided
 * - Passes footerClassName through cn() to CardFooter
 * - Composes sub-components in the correct DOM hierarchy
 *
 * All dependencies are mocked. Rendering correctness of BaseCard,
 * CardHeader, CardTitle, CardDescription, CardContent, and CardFooter
 * is verified by their own test suites.
 */
import { render, screen, within } from "@testing-library/react";
import { FCard } from "./f_card";

const { mockBaseCard, mockCardHeader, mockCardTitle, mockCardDescription, mockCardContent, mockCardFooter, mockCn } = vi.hoisted(() => ({
  mockBaseCard: vi.fn(({ children, ...props }: any) => <div data-testid={props["data-testid"]}>{children}</div>),
  mockCardHeader: vi.fn(({ children }: any) => <div data-testid="card-header">{children}</div>),
  mockCardTitle: vi.fn(({ children }: any) => <div data-testid="card-title">{children}</div>),
  mockCardDescription: vi.fn(({ children }: any) => <div data-testid="card-description">{children}</div>),
  mockCardContent: vi.fn(({ children }: any) => <div data-testid="card-content">{children}</div>),
  mockCardFooter: vi.fn(({ children }: any) => <div data-testid="card-footer">{children}</div>),
  mockCn: vi.fn((...args: any[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/shadcn/components/card", () => ({
  Card: mockBaseCard,
  CardHeader: mockCardHeader,
  CardTitle: mockCardTitle,
  CardDescription: mockCardDescription,
  CardContent: mockCardContent,
  CardFooter: mockCardFooter,
}));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

describe("FCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testid as data-testid to BaseCard", () => {
    render(
      <FCard testid="my-card" title="Title">
        Content
      </FCard>
    );

    expect(mockBaseCard).toHaveBeenCalled();
    const props = mockBaseCard.mock.calls[0]?.[0];
    expect(props).toMatchObject({ "data-testid": "my-card" });
  });

  it("passes className through cn() to BaseCard", () => {
    render(
      <FCard testid="card" title="Title" className="custom-class">
        Content
      </FCard>
    );

    expect(mockCn).toHaveBeenCalledWith("custom-class");
    const props = mockBaseCard.mock.calls[0]?.[0];
    expect(props?.className).toBe("custom-class");
  });

  it("passes headerClassName through cn() to CardHeader", () => {
    render(
      <FCard testid="card" title="Title" headerClassName="hdr-class">
        Content
      </FCard>
    );

    expect(mockCn).toHaveBeenCalledWith("hdr-class");
    const props = mockCardHeader.mock.calls[0]?.[0];
    expect(props?.className).toBe("hdr-class");
  });

  it("passes title to CardTitle", () => {
    render(
      <FCard testid="card" title="My Title">
        Content
      </FCard>
    );

    expect(mockCardTitle).toHaveBeenCalled();
    const props = mockCardTitle.mock.calls[0]?.[0];
    expect(props?.children).toBe("My Title");
  });

  it("renders CardDescription when description is provided", () => {
    render(
      <FCard testid="card" title="Title" description="A description">
        Content
      </FCard>
    );

    expect(mockCardDescription).toHaveBeenCalled();
    const props = mockCardDescription.mock.calls[0]?.[0];
    expect(props?.children).toBe("A description");
    expect(screen.getByTestId("card-description")).toBeInTheDocument();
  });

  it("does not render CardDescription when description is not provided", () => {
    render(
      <FCard testid="card" title="Title">
        Content
      </FCard>
    );

    expect(mockCardDescription).not.toHaveBeenCalled();
    expect(screen.queryByTestId("card-description")).not.toBeInTheDocument();
  });

  it("renders children inside CardContent", () => {
    render(
      <FCard testid="card" title="Title">
        <span data-testid="child-element" />
      </FCard>
    );

    expect(mockCardContent).toHaveBeenCalled();
    const content = screen.getByTestId("card-content");
    expect(within(content).getByTestId("child-element")).toBeInTheDocument();
  });

  it("passes contentClassName through cn() to CardContent", () => {
    render(
      <FCard testid="card" title="Title" contentClassName="cnt-class">
        Content
      </FCard>
    );

    expect(mockCn).toHaveBeenCalledWith("cnt-class");
    const props = mockCardContent.mock.calls[0]?.[0];
    expect(props?.className).toBe("cnt-class");
  });

  it("renders CardFooter when footer is provided", () => {
    render(
      <FCard testid="card" title="Title" footer={<span data-testid="footer-child" />}>
        Content
      </FCard>
    );

    expect(mockCardFooter).toHaveBeenCalled();
    const footer = screen.getByTestId("card-footer");
    expect(within(footer).getByTestId("footer-child")).toBeInTheDocument();
  });

  it("does not render CardFooter when footer is not provided", () => {
    render(
      <FCard testid="card" title="Title">
        Content
      </FCard>
    );

    expect(mockCardFooter).not.toHaveBeenCalled();
    expect(screen.queryByTestId("card-footer")).not.toBeInTheDocument();
  });

  it("passes footerClassName through cn() to CardFooter", () => {
    render(
      <FCard testid="card" title="Title" footerClassName="ftr-class" footer="Footer">
        Content
      </FCard>
    );

    expect(mockCn).toHaveBeenCalledWith("ftr-class");
    const props = mockCardFooter.mock.calls[0]?.[0];
    expect(props?.className).toBe("ftr-class");
  });

  it("composes sub-components in correct DOM hierarchy", () => {
    render(
      <FCard testid="card" title="Title" description="Desc" footer="Footer">
        Content
      </FCard>
    );

    const card = screen.getByTestId("card");
    const header = within(card).getByTestId("card-header");
    expect(within(header).getByTestId("card-title")).toBeInTheDocument();
    expect(within(header).getByTestId("card-description")).toBeInTheDocument();
    expect(within(card).getByTestId("card-content")).toBeInTheDocument();
    expect(within(card).getByTestId("card-footer")).toBeInTheDocument();
  });
});
