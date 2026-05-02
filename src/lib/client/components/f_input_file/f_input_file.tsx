"use client";

import * as React from "react";
import { FButton } from "@client/components/f_button/f_button";
import { type buttonVariants } from "@client/shadcn/components/button";
import { cn } from "@client/shadcn/cn";
import type { VariantProps } from "class-variance-authority";

export type FInputFileHandle = {
  reset: () => void;
};

export type FInputFileProps = {
  testid: string;
  accept: string;
  onFileSelect: (file: File) => void;
  buttonTestid: string;
  buttonLabel: React.ReactNode;
  buttonVariant?: VariantProps<typeof buttonVariants>["variant"];
  buttonLoading?: boolean;
  className?: string;
} & Omit<React.ComponentPropsWithoutRef<"input">, "type" | "onChange" | "className" | "accept" | "ref" | "children" | "value">;

export const FInputFile = React.forwardRef<FInputFileHandle, FInputFileProps>(function FInputFile(
  { testid, accept, onFileSelect, buttonTestid, buttonLabel, buttonVariant, buttonLoading, className, ...inputRest },
  forwardedRef
) {
  const { disabled, ...inputProps } = inputRest;
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useImperativeHandle(forwardedRef, () => ({
    reset: () => {
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    },
  }));

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
  };

  return (
    <div data-testid={testid} className={cn(className)}>
      <input
        ref={inputRef}
        type="file"
        {...inputProps}
        accept={accept}
        className="hidden"
        data-testid={`${testid}-input`}
        disabled={disabled}
        onChange={handleChange}
      />
      <FButton
        testid={buttonTestid}
        type="button"
        variant={buttonVariant ?? "outline"}
        onClick={() => inputRef.current?.click()}
        label={buttonLabel}
        {...(buttonLoading !== undefined ? { loading: buttonLoading } : {})}
        {...(disabled !== undefined ? { disabled } : {})}
      />
    </div>
  );
});

FInputFile.displayName = "FInputFile";
