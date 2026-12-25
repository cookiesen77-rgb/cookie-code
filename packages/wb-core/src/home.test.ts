import * as NodePath from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { configuredHome, configuredPort, isUpstreamLiveHome } from "./home.ts";

describe("configuredHome", () => {
  it("prefers COOKIE_CODE_HOME over T3CODE_HOME", () => {
    expect(configuredHome({ COOKIE_CODE_HOME: "/a", T3CODE_HOME: "/b" })).toBe("/a");
    expect(configuredHome({ COOKIE_CODE_HOME: "  ", T3CODE_HOME: "/b" })).toBe("/b");
    expect(configuredHome({})).toBeUndefined();
  });

  it("prefers COOKIE_CODE_PORT over T3CODE_PORT", () => {
    expect(configuredPort({ COOKIE_CODE_PORT: "4774", T3CODE_PORT: "3773" })).toBe("4774");
  });
});

describe("isUpstreamLiveHome", () => {
  it("matches only the original ~/.t3", () => {
    expect(isUpstreamLiveHome("/u/.t3/", "/u", NodePath.posix.join)).toBe(true);
    expect(isUpstreamLiveHome("/u/.cookie-code", "/u", NodePath.posix.join)).toBe(false);
    expect(isUpstreamLiveHome("/u/work/.t3", "/u", NodePath.posix.join)).toBe(false);
  });
});
