import type { Page } from "@playwright/test";
import { z } from "zod";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";

const loginViaUiParamsSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
  locale: z.string().min(1),
});

/**
 * Navigates to `/<locale>/login`, submits credentials, and waits for the profile route.
 */
export async function loginViaUi(
  page: Page,
  parameters: {
    email: string;
    password: string;
    locale: string;
  }
): Promise<void> {
  validateWithSchemaOrThrow(parameters, loginViaUiParamsSchema, "Invalid parameters");

  const { email, password, locale } = parameters;
  const profilePath = `/${locale}/profile`;

  await page.goto(`/${locale}/login`);
  await page.getByTestId("login-form-2-form-field-email").fill(email);
  await page.getByTestId("login-form-2-form-field-password").fill(password);
  await page.getByTestId("login-button").click();
  await page.waitForURL(
    (url) => {
      try {
        return new URL(url).pathname.replace(/\/$/, "") === profilePath;
      } catch {
        return false;
      }
    },
    { timeout: 30_000 }
  );
}
