"use client";

import * as React from "react";
import { Spinner as BaseSpinner } from "@client/shadcn/components/spinner";
import { cn } from "@client/shadcn/cn";

export interface FSpinnerProps extends React.ComponentProps<"svg"> {
  /** Test id for the spinner element (required for testing) */
  testid: string;
  /** Additional class names for the spinner */
  className?: string;
  /**
   * - "default": Renders the spinner inline.
   * - "overlay": Wraps the spinner in an overlay that covers the parent (absolute inset-0, centered).
   *   Parent must have position: relative.
   */
  variant?: "default" | "overlay";
}

/**
 * A wrapper around the base Spinner component that enforces testid and forwards all props.
 */
export const FSpinner: React.FC<FSpinnerProps> = function FSpinner({ testid, className, variant = "default", ...rest }) {
  const spinner = <BaseSpinner data-testid={testid} className={cn(className)} {...rest} />;

  if (variant === "overlay") {
    return (
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
        {spinner}
      </span>
    );
  }

  return spinner;
};
