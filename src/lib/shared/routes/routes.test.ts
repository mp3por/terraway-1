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

  describe("login", () => {
    it("returns '/login' with no params", () => {
      expect(routes.login()).toBe("/login");
    });

    it("returns '/login' when an empty options object is passed", () => {
      expect(routes.login({})).toBe("/login");
    });

    it("appends a query string when query is provided", () => {
      expect(routes.login({ query: { redirect: "/profile" } })).toBe("/login?redirect=%2Fprofile");
    });
  });

  describe("profile", () => {
    it("returns '/profile' with no params", () => {
      expect(routes.profile()).toBe("/profile");
    });

    it("returns '/profile' when an empty options object is passed", () => {
      expect(routes.profile({})).toBe("/profile");
    });

    it("appends a query string when query is provided", () => {
      expect(routes.profile({ query: { tab: "settings" } })).toBe("/profile?tab=settings");
    });
  });
});
