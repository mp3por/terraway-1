"use client";

import { FInput } from "@client/components/f_input/f_input";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, useFormField } from "@client/shadcn/components/form";
import { cn } from "@client/shadcn/cn";
import type { FieldValues, Path, SubmitHandler, UseFormReturn } from "react-hook-form";

/** Configuration for a single form field rendered by FForm. */
export interface FFormFieldConfig<T extends FieldValues> {
  /** Field name — must match a key in the form schema (type-safe via Path<T>) */
  name: Path<T>;
  /** Label text displayed above the input */
  label: string;
  /** Input type */
  type: "text" | "email" | "password";
  /** Placeholder text for the input */
  placeholder?: string;
  /** Helper text displayed below the input */
  description?: string;
}

export interface FFormProps<T extends FieldValues> {
  /** Test id for the form element (required for testing) */
  testId: string;
  /** RHF form instance from useForm() */
  form: UseFormReturn<T>;
  /** Field configurations to render */
  fields: FFormFieldConfig<T>[];
  /** Submit handler — wired to form.handleSubmit() on the <form> element */
  onSubmit: SubmitHandler<T>;
  /** Disable all fields. Falls back to form.formState.isSubmitting when not provided */
  disabled?: boolean;
  /** Additional class names for the form element */
  className?: string;
}

/**
 * A config-driven form field renderer.
 *
 * Owns: FormProvider, <form> element, <fieldset>, and field rendering.
 * Does NOT own: submit buttons, layout (FCard), schema, or useForm().
 */
export function FForm<T extends FieldValues>({ testId, form, fields, onSubmit, disabled, className }: FFormProps<T>) {
  const isDisabled = disabled ?? form.formState.isSubmitting;

  return (
    <Form {...form}>
      <form id={testId} onSubmit={form.handleSubmit(onSubmit)} noValidate data-testid={testId} className={cn(className)}>
        {fields.map((fieldConfig) => (
          <FormField
            key={fieldConfig.name}
            name={fieldConfig.name}
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{fieldConfig.label}</FormLabel>
                <FormControl>
                  <FInput
                    testId={`${testId}-field-${fieldConfig.name}`}
                    type={fieldConfig.type}
                    placeholder={fieldConfig.placeholder}
                    disabled={isDisabled}
                    {...field}
                  />
                </FormControl>
                {fieldConfig.description != null && <FormDescription>{fieldConfig.description}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
      </form>
    </Form>
  );
}

/**
 * Re-exported form primitives from ui/form.
 *
 * Use these when building custom-layout forms that cannot use FForm's
 * config-driven field rendering (e.g. file inputs, custom field arrangements).
 *
 * FForm is for config-driven standard forms (text/email/password fields).
 * These primitives are for custom layouts that need direct form wiring.
 */
export { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage, useFormField };
