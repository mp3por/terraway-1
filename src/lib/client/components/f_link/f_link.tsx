"use client";

import * as React from "react";
import type { VariantProps } from "class-variance-authority";
import Link from "next/link";
import { buttonVariants } from "@client/shadcn/components/button";
import { cn } from "@client/shadcn/cn";

type LinkProps = React.ComponentProps<typeof Link>;

export interface FLinkProps extends Omit<LinkProps, "legacyBehavior"> {
  /** Test id for the link element (required for testing) */
  testid: string;
  /** Additional class names */
  className?: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  size?: VariantProps<typeof buttonVariants>["size"];
}

/**
 * A wrapper around Next.js Link that adds data-testid for testing.
 * With `variant`, applies `buttonVariants` for link-as-button styling.
 * legacyBehavior is not supported.
 */
export const FLink: React.FC<FLinkProps> = function FLink({ testid, className, variant, size, ...rest }) {
  return <Link data-testid={testid} className={cn(variant != null ? buttonVariants({ variant, size }) : undefined, className)} {...rest} />;
};
