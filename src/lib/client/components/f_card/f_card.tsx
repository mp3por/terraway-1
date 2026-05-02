"use client";

import * as React from "react";
import { Card as BaseCard, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@client/shadcn/components/card";
import { cn } from "@client/shadcn/cn";

export interface FCardProps {
  /** Card title */
  title: string;
  /** Test id for the card root element (required for testing) */
  testid: string;
  /** Optional description below the title */
  description?: React.ReactNode;
  /** Main content of the card (passed as children) */
  children: React.ReactNode;
  /** Optional footer content */
  footer?: React.ReactNode;
  /** Additional class names for the card root */
  className?: string;
  /** Additional class names for the header */
  headerClassName?: string;
  /** Additional class names for the content */
  contentClassName?: string;
  /** Additional class names for the footer */
  footerClassName?: string;
}

/**
 * A wrapper around the base Card component that renders a card from structured inputs.
 */
export const FCard: React.FC<FCardProps> = function FCard({
  title,
  testid: testId,
  description,
  children,
  footer,
  className,
  headerClassName,
  contentClassName,
  footerClassName,
}) {
  return (
    <BaseCard className={cn(className)} data-testid={testId}>
      <CardHeader className={cn(headerClassName)}>
        <CardTitle>{title}</CardTitle>
        {description != null && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className={cn(contentClassName)}>{children}</CardContent>
      {footer != null && <CardFooter className={cn(footerClassName)}>{footer}</CardFooter>}
    </BaseCard>
  );
};
