/// <reference types="vitest/globals" />
/**
 * FAvatar Component Tests
 *
 * Tests that FAvatar correctly:
 * - Passes testid as data-testid to Avatar
 * - Passes size root classes and optional className through cn() to Avatar (default md)
 * - Passes src and alt to AvatarImage; src undefined when null
 * - Passes fallback text as children to AvatarFallback
 * - Passes fallback text size class and optional fallbackClassName through cn() to AvatarFallback
 * - Maps sm/md/lg/xl to the expected dimension and fallback text classes
 *
 * DOM hierarchy: Avatar wraps AvatarImage and AvatarFallback (via nested data-testid).
 *
 * All shadcn primitives are mocked; cn is mocked to assert merge arguments.
 */
import { render, screen, within } from "@testing-library/react";
import { FAvatar } from "./f_avatar";

const { mockAvatar, mockAvatarImage, mockAvatarFallback, mockCn } = vi.hoisted(() => ({
  mockAvatar: vi.fn(({ children, ...props }: any) => (
    <div data-testid={props["data-testid"]} data-mock="avatar">
      {children}
    </div>
  )),
  mockAvatarImage: vi.fn((props: any) => <span data-testid="mock-avatar-image" data-props={JSON.stringify({ src: props.src, alt: props.alt })} />),
  mockAvatarFallback: vi.fn(({ children, className }: any) => (
    <span data-testid="mock-avatar-fallback" data-classname={className}>
      {children}
    </span>
  )),
  mockCn: vi.fn((...args: any[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/shadcn/components/avatar", () => ({
  Avatar: mockAvatar,
  AvatarImage: mockAvatarImage,
  AvatarFallback: mockAvatarFallback,
}));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));

describe("FAvatar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes testid as data-testid to Avatar", () => {
    render(<FAvatar testid="avatar-root" src={null} alt="A" fallback="X" />);

    expect(mockAvatar).toHaveBeenCalled();
    const props = mockAvatar.mock.calls[0]?.[0];
    expect(props).toMatchObject({ "data-testid": "avatar-root" });
  });

  it("passes size className through cn() to Avatar (default md)", () => {
    render(<FAvatar testid="av" src={null} alt="a" fallback="b" />);

    expect(mockCn).toHaveBeenCalled();
    expect(mockCn).toHaveBeenCalledWith("h-10 w-10", undefined);
    const avatarCnResult = mockCn.mock.results.find((r) => String(r.value).includes("h-10"))?.value;
    const avatarProps = mockAvatar.mock.calls[0]?.[0];
    expect(avatarProps?.className).toBe(avatarCnResult);
  });

  it("passes additional className merged with size class via cn() to Avatar", () => {
    render(<FAvatar testid="av" src={null} alt="a" fallback="b" className="ring-2" />);

    expect(mockCn).toHaveBeenCalledWith("h-10 w-10", "ring-2");
    const callIndex = mockCn.mock.calls.findIndex((c) => c[0] === "h-10 w-10" && c[1] === "ring-2");
    expect(callIndex).toBeGreaterThanOrEqual(0);
    const cnResult = mockCn.mock.results[callIndex]?.value;
    const avatarProps = mockAvatar.mock.calls[0]?.[0];
    expect(avatarProps?.className).toBe(cnResult);
  });

  it("passes src to AvatarImage when non-null", () => {
    render(<FAvatar testid="av" src="https://example.com/a.png" alt="User" fallback="U" />);

    expect(mockAvatarImage).toHaveBeenCalled();
    const props = mockAvatarImage.mock.calls[0]?.[0];
    expect(props).toMatchObject({ src: "https://example.com/a.png", alt: "User" });
  });

  it("passes undefined to AvatarImage when src is null", () => {
    render(<FAvatar testid="av" src={null} alt="A" fallback="B" />);

    const props = mockAvatarImage.mock.calls[0]?.[0];
    expect(props?.src).toBeUndefined();
  });

  it("passes alt to AvatarImage", () => {
    render(<FAvatar testid="av" src={null} alt="Portrait" fallback="P" />);

    const props = mockAvatarImage.mock.calls[0]?.[0];
    expect(props?.alt).toBe("Portrait");
  });

  it("passes fallback text as children to AvatarFallback", () => {
    render(<FAvatar testid="av" src={null} alt="a" fallback="JD" />);

    expect(mockAvatarFallback).toHaveBeenCalled();
    const props = mockAvatarFallback.mock.calls[0]?.[0];
    expect(props?.children).toBe("JD");
  });

  it("passes fallbackClassName merged with size text class via cn() to AvatarFallback", () => {
    render(<FAvatar testid="av" src={null} alt="a" fallback="X" fallbackClassName="font-bold" />);

    expect(mockCn).toHaveBeenCalledWith("text-sm", "font-bold");
    const fbCallIndex = mockCn.mock.calls.findIndex((c) => c[0] === "text-sm" && c[1] === "font-bold");
    expect(fbCallIndex).toBeGreaterThanOrEqual(0);
    const cnResult = mockCn.mock.results[fbCallIndex]?.value;
    const fbProps = mockAvatarFallback.mock.calls[0]?.[0];
    expect(fbProps?.className).toBe(cnResult);
  });

  it.each([
    ["sm", "h-8 w-8", "text-xs"],
    ["md", "h-10 w-10", "text-sm"],
    ["lg", "h-16 w-16", "text-lg"],
    ["xl", "h-24 w-24", "text-2xl"],
  ] as const)("size %s passes correct dimension and text classes", (size, rootClass, textClass) => {
    render(<FAvatar testid={`av-${size}`} src={null} alt="a" fallback="b" size={size} />);

    expect(mockCn).toHaveBeenCalledWith(rootClass, undefined);
    expect(mockCn).toHaveBeenCalledWith(textClass, undefined);

    const rootCnIdx = mockCn.mock.calls.findIndex((c) => c[0] === rootClass);
    const avatarProps = mockAvatar.mock.calls[0]?.[0];
    expect(avatarProps?.className).toBe(mockCn.mock.results[rootCnIdx]?.value);

    const fbCnIdx = mockCn.mock.calls.findIndex((c) => c[0] === textClass);
    const fbProps = mockAvatarFallback.mock.calls[0]?.[0];
    expect(fbProps?.className).toBe(mockCn.mock.results[fbCnIdx]?.value);
  });

  it("DOM hierarchy: Avatar contains AvatarImage and AvatarFallback", () => {
    render(<FAvatar testid="nested-av" src="https://x/y.png" alt="n" fallback="N" />);

    const root = screen.getByTestId("nested-av");
    expect(within(root).getByTestId("mock-avatar-image")).toBeInTheDocument();
    expect(within(root).getByTestId("mock-avatar-fallback")).toBeInTheDocument();
  });
});
