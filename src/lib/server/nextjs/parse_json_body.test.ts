import assert from "node:assert";
import { describe, it } from "node:test";
import { z } from "zod";
import { parseJsonBody } from "./parse_json_body";

const testSchema = z.object({
  token: z.string().min(1, "Token is required"),
  count: z.number().optional(),
});

describe("parseJsonBody", () => {
  it("returns ok with data when JSON and schema are valid", async () => {
    const request = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ token: "abc123" }),
    });

    const result = await parseJsonBody(request, testSchema);

    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.data.token, "abc123");
      assert.strictEqual(result.data.count, undefined);
    }
  });

  it("returns ok with data when JSON has optional fields", async () => {
    const request = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ token: "xyz", count: 42 }),
    });

    const result = await parseJsonBody(request, testSchema);

    assert.strictEqual(result.ok, true);
    if (result.ok) {
      assert.strictEqual(result.data.token, "xyz");
      assert.strictEqual(result.data.count, 42);
    }
  });

  it("returns error when JSON is malformed", async () => {
    const request = new Request("http://localhost", {
      method: "POST",
      body: "not valid json {",
    });

    const result = await parseJsonBody(request, testSchema);

    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.strictEqual(result.error.message, "Invalid request body");
    }
  });

  it("returns error when JSON is valid but schema fails", async () => {
    const request = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ token: "" }),
    });

    const result = await parseJsonBody(request, testSchema);

    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.strictEqual(result.error.message, "Token is required");
    }
  });

  it("uses custom default message when first Zod issue has no message", async () => {
    const schemaWithExplicitMessage = z.object({
      value: z.string().refine(() => false, "Custom validation failed"),
    });

    const request = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ value: "x" }),
    });

    const result = await parseJsonBody(request, schemaWithExplicitMessage, "Fallback message");

    assert.strictEqual(result.ok, false);
    if (!result.ok) {
      assert.strictEqual(result.error.message, "Custom validation failed");
    }
  });
});
