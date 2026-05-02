---
name: f-ui-wrapper
description: Load this skill when creating or modifying F_UI wrappers — testid prop, variant forwarding, forwardRef pattern, cn() usage, and test templates with mocked base components.
---

# F_UI Wrapper Patterns

Full reference: `docs/engineering/CODING_STANDARDS_FRONT_END.md` § Where components live, Cross-component styling.

## F_UI wrapper implementation

### What is an F_UI wrapper?

F_UI wrappers live in `src/lib/client/components/` and wrap one base component from `src/lib/client/shadcn/components/` (shadcn). They provide:

- A required `testid: string` prop mapped to `data-testid`
- Structured props instead of raw children composition
- `"use client"` directive
- `cn()` for className merging
- No `asChild` — use `variant` props with `buttonVariants` instead

### Three pattern variants

#### 1. Simple wrapper (FCard pattern)

Wraps a base component with structured props. No interactivity beyond what the base provides.

```typescript
"use client";

import * as React from "react";
import { Card as BaseCard, CardContent, CardHeader, CardTitle } from "@client/shadcn/components/card";
import { cn } from "@client/shadcn/cn";

export interface FCardProps {
  title: string;
  testid: string;
  children: React.ReactNode;
  className?: string;
}

export const FCard: React.FC<FCardProps> = function FCard({ title, testid, children, className }) {
  return (
    <BaseCard className={cn(className)} data-testid={testid}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </BaseCard>
  );
};
```

**Key traits**: Named function expression (`function FCard`), `data-testid={testid}` on root, conditional rendering with `!= null` checks, `cn()` for every className prop.

#### 2. Interactive wrapper (FButton pattern)

Adds behavior on top of the base component — loading state, icon/label slots, variant forwarding.

```typescript
"use client";

import * as React from "react";
import { FSpinner } from "@client/components/f_spinner/f_spinner";
import { Button as BaseButton, type buttonVariants } from "@client/shadcn/components/button";
import { cn } from "@client/shadcn/cn";
import type { VariantProps } from "class-variance-authority";

export type FButtonProps = {
  testid: string;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  loading?: boolean;
  className?: string;
} & Omit<React.ComponentProps<"button">, "type"> &
  VariantProps<typeof buttonVariants>;

export const FButton: React.FC<FButtonProps> = function FButton({
  testid, children, label, icon, loading, variant, size, className, disabled, ...rest
}) {
  return (
    <BaseButton
      data-testid={testid}
      variant={variant}
      size={size}
      className={cn(loading && "relative", className)}
      disabled={disabled ?? loading}
      aria-busy={loading}
      {...rest}
    >
      {icon != null && icon}
      {label != null && label}
      {children}
      {loading && <FSpinner className="size-4" testid={`${testid}-spinner`} variant="overlay" />}
    </BaseButton>
  );
};
```

**Key traits**: `VariantProps` for variant/size forwarding, `loading` drives disabled + spinner, rest props spread to base, conditional sibling rendering.

#### 3. Ref-forwarding wrapper (FInputFile pattern)

Uses `React.forwardRef` to expose an imperative handle (e.g. `reset()`). Composes multiple elements including other F_UI wrappers.

```typescript
"use client";

import * as React from "react";
import { FButton } from "@client/components/f_button/f_button";
import { cn } from "@client/shadcn/cn";

export type FInputFileHandle = { reset: () => void };

export type FInputFileProps = {
  testid: string;
  accept: string;
  onFileSelect: (file: File) => void;
  buttonTestid: string;
  buttonLabel: React.ReactNode;
  className?: string;
};

export const FInputFile = React.forwardRef<FInputFileHandle, FInputFileProps>(
  function FInputFile({ testid, accept, onFileSelect, buttonTestid, buttonLabel, className }, forwardedRef) {
    const inputRef = React.useRef<HTMLInputElement>(null);

    React.useImperativeHandle(forwardedRef, () => ({
      reset: () => { if (inputRef.current) inputRef.current.value = ""; },
    }));

    const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
      const file = e.target.files?.[0];
      if (file) onFileSelect(file);
    };

    return (
      <div data-testid={testid} className={cn(className)}>
        <input ref={inputRef} type="file" accept={accept} className="hidden"
          data-testid={`${testid}-input`} onChange={handleChange} />
        <FButton testid={buttonTestid} type="button" variant="outline"
          onClick={() => inputRef.current?.click()} label={buttonLabel} />
      </div>
    );
  }
);

FInputFile.displayName = "FInputFile";
```

**Key traits**: `React.forwardRef` with typed handle, `useImperativeHandle`, hidden input + visible trigger button, `displayName` assignment.

---

## Required conventions

1. **`"use client"`** — Always. F_UI wrappers are client components.
2. **`testid: string` prop** — Required (not optional). Maps to `data-testid` on the root element.
3. **`cn()` for className** — Every className prop passes through `cn()` from `@client/shadcn/cn`, even if it's the only class.
4. **Named function expression** — `function FCard` not arrow. Exception: `forwardRef` uses the same pattern inside the wrapper.
5. **Conditional rendering** — Use `!= null` checks, not `&&` with potentially falsy values: `{footer != null && <CardFooter>...`
6. **No `asChild`** — Never expose `asChild`. For cross-component styling, use `variant` props with `buttonVariants`.
7. **Import base as aliased** — `import { Card as BaseCard }` to distinguish from the wrapper name.

---

## Testing F_UI wrappers

### Mock pattern

Mock all base components and `cn()` via `vi.hoisted()`. Mocked components render `data-testid` and `children` for hierarchy assertions.

```typescript
/// <reference types="vitest/globals" />
/**
 * FCard Component Tests
 *
 * Tests that FCard correctly:
 * - Passes testid as data-testid to BaseCard
 * - Passes className through cn() to BaseCard
 * - Passes title to CardTitle
 * - Conditionally renders CardDescription only when description is provided
 * - Composes sub-components in the correct DOM hierarchy
 *
 * All dependencies are mocked. Rendering correctness of BaseCard
 * is verified by its own test suite (chain stops at src/lib/client/shadcn/components/).
 */
import { render, screen, within } from "@testing-library/react";
import { FCard } from "./f_card";

const { mockBaseCard, mockCardHeader, mockCardTitle, mockCardContent, mockCn } = vi.hoisted(() => ({
  mockBaseCard: vi.fn(({ children, ...props }: any) => (
    <div data-testid={props["data-testid"]}>{children}</div>
  )),
  mockCardHeader: vi.fn(({ children }: any) => <div data-testid="card-header">{children}</div>),
  mockCardTitle: vi.fn(({ children }: any) => <div data-testid="card-title">{children}</div>),
  mockCardContent: vi.fn(({ children }: any) => <div data-testid="card-content">{children}</div>),
  mockCn: vi.fn((...args: any[]) => args.filter(Boolean).join(" ")),
}));

vi.mock("@client/shadcn/components/card", () => ({
  Card: mockBaseCard,
  CardHeader: mockCardHeader,
  CardTitle: mockCardTitle,
  CardContent: mockCardContent,
}));
vi.mock("@client/shadcn/cn", () => ({ cn: mockCn }));
```

### What to assert

1. **Call parameters** — Props passed to base components (`data-testid`, `className`, `variant`, etc.)
2. **cn() delegation** — `cn()` called with the right className args, result forwarded to base
3. **Conditional rendering** — Mock not called when optional prop is absent; called when present
4. **DOM hierarchy** — `within(parent).getByTestId(child)` to verify nesting
5. **Render order** — `queryAllByTestId(/.+/)` to verify sibling order (icon, label, children)

### Standard test groups

```typescript
describe("FWrapper", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  // testid
  it("passes testid as data-testid to BaseComponent", () => { ... });

  // className
  it("passes className through cn() to BaseComponent", () => { ... });

  // Props delegation
  it("passes variant and size to BaseComponent", () => { ... });
  it("forwards rest props to BaseComponent", () => { ... });

  // Conditional rendering
  it("renders optional element when prop is provided", () => { ... });
  it("does not render optional element when prop is absent", () => { ... });

  // Hierarchy
  it("composes sub-components in correct DOM hierarchy", () => { ... });

  // Render order (when applicable)
  it("renders icon, label, and children in correct order", () => { ... });
});
```

### Ref-forwarding tests

For wrappers using `forwardRef`, test the imperative handle:

```typescript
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
```

### Event wiring tests

For wrappers with event handlers (onChange, onClick), test the wiring:

```typescript
it("calls onFileSelect with the File when a file is selected", () => {
  const onFileSelect = vi.fn();
  render(<FInputFile {...defaultProps} onFileSelect={onFileSelect} />);

  const file = new File(["x"], "photo.png", { type: "image/png" });
  const input = screen.getByTestId("file-input-input");
  fireEvent.change(input, { target: { files: [file] } });

  expect(onFileSelect).toHaveBeenCalledWith(file);
});

it("FButton onClick triggers the hidden input click()", () => {
  render(<FInputFile {...defaultProps} />);

  const input = screen.getByTestId("file-input-input") as HTMLInputElement;
  const clickSpy = vi.spyOn(input, "click");
  const buttonProps = mockFButton.mock.calls[0]?.[0] as { onClick?: () => void };
  buttonProps.onClick?.();

  expect(clickSpy).toHaveBeenCalledTimes(1);
});
```

---

## Key rules

1. **`"use client"` always** — F_UI wrappers are client components
2. **`testid: string` required** — Never optional, maps to `data-testid` on root element
3. **`cn()` for every className** — Even single-class props pass through `cn()`
4. **No `asChild`** — Use `variant` props with `buttonVariants` for cross-component styling
5. **Mock base components** — Render `data-testid` and `children` in mocks for hierarchy testing
6. **Assert call parameters, not rendered output** — The base component's rendering is its own responsibility
7. **Chain stops at `src/lib/client/shadcn/components/`** — No tests for shadcn base components
8. **Named function expression** — `function FCard` inside `const FCard: React.FC<Props> = function FCard(...)`
