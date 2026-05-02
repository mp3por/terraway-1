"use client";

import * as React from "react";
import { Input as BaseInput } from "@client/shadcn/components/input";
import { cn } from "@client/shadcn/cn";

export interface FInputProps extends React.ComponentProps<"input"> {
  /** Test id for the input element (required for testing) */
  testId: string;
  /** Additional class names for the input */
  className?: string;
}

/**
 * A wrapper around the base Input component that enforces testId and forwards all props.
 */
export const FInput = React.forwardRef<HTMLInputElement, FInputProps>(function FInput({ testId, className, ...rest }, ref) {
  return <BaseInput data-testid={testId} className={cn(className)} ref={ref} {...rest} />;
});

FInput.displayName = "FInput";
