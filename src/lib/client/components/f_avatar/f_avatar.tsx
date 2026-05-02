"use client";

import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@client/shadcn/components/avatar";
import { cn } from "@client/shadcn/cn";

const sizeConfig = {
  sm: { root: "h-8 w-8", fallbackText: "text-xs" },
  md: { root: "h-10 w-10", fallbackText: "text-sm" },
  lg: { root: "h-16 w-16", fallbackText: "text-lg" },
  xl: { root: "h-24 w-24", fallbackText: "text-2xl" },
} as const;

export type FAvatarProps = {
  /** Test id for the avatar root element (required for testing) */
  testid: string;
  /** Avatar image URL; when null or empty, only fallback shows */
  src: string | null;
  /** Alt text for the image */
  alt: string;
  /** Text shown in AvatarFallback (e.g. initials) */
  fallback: string;
  /** Visual size; defaults to md (matches shadcn Avatar default) */
  size?: keyof typeof sizeConfig;
  /** Additional class names for the root Avatar */
  className?: string;
  /** Additional class names for AvatarFallback */
  fallbackClassName?: string;
};

/**
 * A wrapper around shadcn Avatar that enforces testid and maps size to Tailwind classes.
 */
export const FAvatar: React.FC<FAvatarProps> = function FAvatar({ testid, src, alt, fallback, size = "md", className, fallbackClassName }) {
  const { root: sizeClass, fallbackText: fallbackTextClass } = sizeConfig[size];

  return (
    <Avatar data-testid={testid} className={cn(sizeClass, className)}>
      <AvatarImage src={src || undefined} alt={alt} />
      <AvatarFallback className={cn(fallbackTextClass, fallbackClassName)}>{fallback}</AvatarFallback>
    </Avatar>
  );
};
