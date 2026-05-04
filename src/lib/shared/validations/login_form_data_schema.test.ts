import { describe, expect, it } from "vitest";
import { loginFormDataSchema } from "./login_form_data_schema";

describe("loginFormDataSchema", () => {
  it("passes with valid email and password", () => {
    expect(() => loginFormDataSchema.parse({ email: "trader@example.com", password: "secret123" })).not.toThrow();
  });

  it("fails when email is empty", () => {
    expect(() => loginFormDataSchema.parse({ email: "", password: "secret123" })).toThrow();
  });

  it("fails when password is empty", () => {
    expect(() => loginFormDataSchema.parse({ email: "trader@example.com", password: "" })).toThrow();
  });

  it("fails when both fields are empty", () => {
    expect(() => loginFormDataSchema.parse({ email: "", password: "" })).toThrow();
  });

  it("fails when email is missing", () => {
    expect(() => loginFormDataSchema.parse({ password: "secret123" })).toThrow();
  });

  it("fails when password is missing", () => {
    expect(() => loginFormDataSchema.parse({ email: "trader@example.com" })).toThrow();
  });
});
