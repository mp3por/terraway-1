/// <reference types="vitest/globals" />
/**
 * Register handler unit tests
 *
 * Covers performRegister: params are validated first, apiClient.post is called
 * with the register URL and body, success returns a discriminated success result,
 * API failures return an error string via getApiErrorMessage, and invalid params
 * throw before any network call.
 */

const { mockApiClientPost, mockGetApiErrorMessage } = vi.hoisted(() => ({
  mockApiClientPost: vi.fn(),
  mockGetApiErrorMessage: vi.fn(),
}));

vi.mock("@client/api/client", () => ({
  apiClient: { post: mockApiClientPost },
  getApiErrorMessage: mockGetApiErrorMessage,
}));

vi.mock("@shared/zod/validate_with_schema", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@shared/zod/validate_with_schema")>();
  return {
    validateWithSchemaOrThrow: vi.fn().mockImplementation(mod.validateWithSchemaOrThrow),
  };
});

import { ValidationError } from "@shared/errors/validation_error";
import { validateWithSchemaOrThrow } from "@shared/zod/validate_with_schema";
import { type RegisterFormData } from "@shared/validations/register_form_data_schema";
import { performRegister } from "./register_handler_browser";

describe("performRegister", () => {
  const data: RegisterFormData = { email: "test@test.com", fullName: "Test User" };
  const params = { data };

  beforeEach(() => {
    mockApiClientPost.mockReset();
    mockGetApiErrorMessage.mockReset();
    vi.mocked(validateWithSchemaOrThrow).mockClear();
  });

  it("returns { success: true } when API call succeeds", async () => {
    mockApiClientPost.mockResolvedValue(undefined);

    const result = await performRegister(params);

    expect(result).toEqual({ success: true });
  });

  it("calls apiClient.post with /api/auth/register and { email, fullName }", async () => {
    mockApiClientPost.mockResolvedValue(undefined);

    await performRegister(params);

    expect(mockApiClientPost).toHaveBeenCalledWith("/api/auth/register", {
      email: "test@test.com",
      fullName: "Test User",
    });
  });

  it("returns { success: false, error } when API call fails", async () => {
    const err = new Error("Request failed");
    mockApiClientPost.mockRejectedValue(err);
    mockGetApiErrorMessage.mockReturnValue("Could not register");

    const result = await performRegister(params);

    expect(result).toEqual({ success: false, error: "Could not register" });
  });

  it("calls getApiErrorMessage with the caught error on failure", async () => {
    const err = new Error("Network");
    mockApiClientPost.mockRejectedValue(err);
    mockGetApiErrorMessage.mockReturnValue("msg");

    await performRegister(params);

    expect(mockGetApiErrorMessage).toHaveBeenCalledWith(err);
  });

  it("calls validateWithSchemaOrThrow with params, schema, and default message", async () => {
    mockApiClientPost.mockResolvedValue(undefined);

    await performRegister(params);

    expect(validateWithSchemaOrThrow).toHaveBeenCalledWith(params, expect.any(Object), "Invalid parameters");
  });

  it("throws ValidationError for invalid params without calling the API", async () => {
    await expect(performRegister({ data: { email: "not-an-email", fullName: "" } })).rejects.toThrow(ValidationError);

    expect(mockApiClientPost).not.toHaveBeenCalled();
  });
});
