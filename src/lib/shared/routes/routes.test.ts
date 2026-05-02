import { describe, expect, it } from "vitest";
import { routes } from "./routes";

describe("routes", () => {
  describe("home", () => {
    it("returns '/' with no params", () => {
      expect(routes.home()).toBe("/");
    });

    it("returns '/' when an empty options object is passed", () => {
      expect(routes.home({})).toBe("/");
    });

    it("appends a query string when query is provided", () => {
      expect(routes.home({ query: { ref: "x" } })).toBe("/?ref=x");
    });

    it("supports multiple query params and array values", () => {
      expect(routes.home({ query: { ref: "x", tag: ["a", "b"] } })).toBe("/?ref=x&tag=a&tag=b");
    });
  });
});
