"use client";

import * as React from "react";
import { Badge, badgeVariants } from "@client/shadcn/components/badge";
import { cn } from "@client/shadcn/cn";
import type { VariantProps } from "class-variance-authority";

export type FBadgeProps = {
  /** Test id for the badge root element (required for testing) */
  testid: string;
  variant?: VariantProps<typeof badgeVariants>["variant"];
  children: React.ReactNode;
  className?: string;
};

/**
 * A wrapper around the base Badge that enforces testid and forwards variant and className.
 */
export const FBadge: React.FC<FBadgeProps> = function FBadge({ testid, variant, children, className }) {
  return (
    <Badge data-testid={testid} variant={variant} className={cn(className)}>
      {children}
    </Badge>
  );
};
