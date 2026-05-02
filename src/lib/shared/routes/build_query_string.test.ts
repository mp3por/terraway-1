import { describe, expect, it } from "vitest";
import { buildQueryString } from "./build_query_string";

describe("buildQueryString", () => {
  it("returns empty string when query is undefined", () => {
    expect(buildQueryString(undefined)).toBe("");
  });

  it("returns empty string when query is an empty object", () => {
    expect(buildQueryString({})).toBe("");
  });

  it("returns empty string when all values are null or undefined", () => {
    expect(buildQueryString({ a: null, b: undefined })).toBe("");
  });

  it("serializes a single string parameter", () => {
    expect(buildQueryString({ key: "value" })).toBe("?key=value");
  });

  it("coerces number and boolean values via String()", () => {
    expect(buildQueryString({ page: 2, active: true, ratio: 0.5 })).toBe("?page=2&active=true&ratio=0.5");
  });

  it("skips null and undefined values but keeps the rest", () => {
    expect(buildQueryString({ a: "x", b: null, c: undefined, d: "y" })).toBe("?a=x&d=y");
  });

  it("repeats the key for array values, skipping null/undefined entries", () => {
    expect(buildQueryString({ tag: ["a", "b"] })).toBe("?tag=a&tag=b");
    expect(buildQueryString({ tag: ["a", null, undefined, "b"] })).toBe("?tag=a&tag=b");
  });

  it("URL-encodes special characters and non-ASCII", () => {
    expect(buildQueryString({ q: "hello world & foo" })).toBe("?q=hello+world+%26+foo");
    expect(buildQueryString({ city: "София" })).toBe("?city=%D0%A1%D0%BE%D1%84%D0%B8%D1%8F");
  });

  it("preserves insertion order of keys", () => {
    expect(buildQueryString({ z: "1", a: "2", m: "3" })).toBe("?z=1&a=2&m=3");
  });
});
