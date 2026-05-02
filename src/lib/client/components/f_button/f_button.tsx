"use client";

import * as React from "react";
import { FSpinner } from "@client/components/f_spinner/f_spinner";
import { Button as BaseButton, type buttonVariants } from "@client/shadcn/components/button";
import { cn } from "@client/shadcn/cn";
import type { VariantProps } from "class-variance-authority";

type FButtonPropsBase = {
  /** Test id for the button root element (required for testing) */
  testid: string;
  /** Button text or content */
  label?: React.ReactNode;
  /** Icon rendered before the label */
  icon?: React.ReactNode;
  /** When true, shows a loading spinner and disables the button */
  loading?: boolean;
  /** Additional class names for the button */
  className?: string;
} & Omit<React.ComponentProps<"button">, "type"> &
  VariantProps<typeof buttonVariants>;

export type FButtonProps =
  | (FButtonPropsBase & { type: "submit"; formId: string })
  | (FButtonPropsBase & { type?: "button" | "reset"; formId?: string });

/**
 * A wrapper around the base Button component that renders a button from structured inputs.
 */
export const FButton: React.FC<FButtonProps> = function FButton({
  testid,
  children,
  label,
  icon,
  loading,
  variant,
  size,
  className,
  formId,
  disabled,
  ...rest
}) {
  return (
    <BaseButton
      data-testid={testid}
      variant={variant}
      size={size}
      className={cn(loading && "relative", className)}
      form={formId}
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
