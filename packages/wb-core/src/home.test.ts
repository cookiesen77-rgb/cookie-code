import { describe, expect, it } from "vite-plus/test";

import {
  UpstreamHomeRefusedError,
  computeProcessEnvPatch,
  expandHomePath,
  resolveCookieCodeHome,
} from "./home.ts";

const path = {
  join: (...segments: string[]) => segments.join("/").replace(/\/+/gu, "/"),
  resolve: (raw: string) => (raw.startsWith("/") ? raw : `/${raw}`),
};
const HOME = "/u";

describe("expandHomePath", () => {
  it("expands a leading tilde and resolves relative paths", () => {
    expect(expandHomePath("~", HOME, path)).toBe("/u");
    expect(expandHomePath("~/work/cc", HOME, path)).toBe("/u/work/cc");
    expect(expandHomePath("/abs", HOME, path)).toBe("/abs");
  });
});

describe("computeProcessEnvPatch", () => {
  it("prefers COOKIE_CODE_HOME and writes it expanded", () => {
    const patch = computeProcessEnvPatch(
      { COOKIE_CODE_HOME: "~/cc", T3CODE_HOME: "/other" },
      HOME,
      path,
    );
    expect(patch.set.T3CODE_HOME).toBe("/u/cc");
    expect(patch.unset).toEqual([]);
  });

  it("drops a T3CODE_HOME inherited from the original install", () => {
    const patch = computeProcessEnvPatch({ T3CODE_HOME: "~/.t3/" }, HOME, path);
    expect(patch.set.T3CODE_HOME).toBeUndefined();
    expect(patch.unset).toEqual(["T3CODE_HOME"]);
  });

  it("refuses an explicit COOKIE_CODE_HOME at the original install", () => {
    expect(() => computeProcessEnvPatch({ COOKIE_CODE_HOME: "/u/.t3" }, HOME, path)).toThrow(
      UpstreamHomeRefusedError,
    );
  });

  it("leaves the home unset when nothing is configured", () => {
    const patch = computeProcessEnvPatch({}, HOME, path);
    expect(patch.set.T3CODE_HOME).toBeUndefined();
    expect(patch.unset).toEqual([]);
  });

  it("aliases the port and always locks telemetry off", () => {
    const patch = computeProcessEnvPatch(
      { COOKIE_CODE_PORT: "4774", T3CODE_PORT: "3773" },
      HOME,
      path,
    );
    expect(patch.set.T3CODE_PORT).toBe("4774");
    expect(patch.set.T3CODE_TELEMETRY_ENABLED).toBe("false");
  });
});

describe("resolveCookieCodeHome", () => {
  it("falls back to ~/.cookie-code", () => {
    expect(resolveCookieCodeHome({}, HOME, path)).toBe("/u/.cookie-code");
    expect(resolveCookieCodeHome({ T3CODE_HOME: "/u/.t3" }, HOME, path)).toBe("/u/.cookie-code");
    expect(resolveCookieCodeHome({ COOKIE_CODE_HOME: "/data/cc" }, HOME, path)).toBe("/data/cc");
  });
});
