/// <reference types="vitest/globals" />
/**
 * routes Tests
 *
 * Tests the route helper functions: getRouteHref and goToRoute.
 * Verifies:
 * - getRouteHref generates correct locale-prefixed paths for all routes
 * - getRouteHref appends refresh query param when refreshAuthSession is true
 * - goToRoute calls router.push with correct href
 * - goToRoute calls router.refresh() when refreshRoute is true
 */

import { getRouteHref, goToRoute, type RouteParams } from "./routes";

describe("getRouteHref", () => {
  it("generates correct path for home route", () => {
    expect(getRouteHref({ route: "home", locale: "bg" })).toBe("/bg");
  });

  it("generates correct path for login route", () => {
    expect(getRouteHref({ route: "login", locale: "bg" })).toBe("/bg/login");
  });

  it("generates correct path for register route", () => {
    expect(getRouteHref({ route: "register", locale: "en" })).toBe("/en/register");
  });

  it("generates correct path for profile route", () => {
    expect(getRouteHref({ route: "profile", locale: "en" })).toBe("/en/profile");
  });

  it("appends refresh query param when refreshAuthSession is true", () => {
    expect(getRouteHref({ route: "profile", locale: "bg", refreshAuthSession: true })).toBe("/bg/profile?refresh=true");
  });

  it("does not append query param when refreshAuthSession is false", () => {
    expect(getRouteHref({ route: "profile", locale: "bg", refreshAuthSession: false })).toBe("/bg/profile");
  });

  it("does not append query param when refreshAuthSession is undefined", () => {
    expect(getRouteHref({ route: "login", locale: "en" })).toBe("/en/login");
  });
});

describe("goToRoute", () => {
  it("calls router.push with correct href", () => {
    const mockRouter = { push: vi.fn(), refresh: vi.fn() };
    goToRoute(mockRouter as never, { route: "login", locale: "bg" });
    expect(mockRouter.push).toHaveBeenCalledWith("/bg/login");
  });

  it("calls router.refresh() when refreshRoute is true", () => {
    const mockRouter = { push: vi.fn(), refresh: vi.fn() };
    goToRoute(mockRouter as never, { route: "profile", locale: "en", refreshRoute: true });
    expect(mockRouter.push).toHaveBeenCalledWith("/en/profile");
    expect(mockRouter.refresh).toHaveBeenCalled();
  });

  it("does not call router.refresh() when refreshRoute is false", () => {
    const mockRouter = { push: vi.fn(), refresh: vi.fn() };
    goToRoute(mockRouter as never, { route: "home", locale: "bg", refreshRoute: false });
    expect(mockRouter.push).toHaveBeenCalledWith("/bg");
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });

  it("does not call router.refresh() when refreshRoute is undefined", () => {
    const mockRouter = { push: vi.fn(), refresh: vi.fn() };
    goToRoute(mockRouter as never, { route: "home", locale: "bg" });
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });

  it("passes refreshAuthSession through to href generation", () => {
    const mockRouter = { push: vi.fn(), refresh: vi.fn() };
    goToRoute(mockRouter as never, { route: "profile", locale: "bg", refreshAuthSession: true } as RouteParams);
    expect(mockRouter.push).toHaveBeenCalledWith("/bg/profile?refresh=true");
  });
});
