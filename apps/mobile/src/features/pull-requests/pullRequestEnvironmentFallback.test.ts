import { describe, expect, it } from "vite-plus/test";
import type { EnvironmentProject } from "@cookie-code/client-runtime/state/models";
import type { EnvironmentConnectionPhase } from "@cookie-code/client-runtime/connection";
import { EnvironmentId } from "@cookie-code/contracts/baseSchemas";
import { pullRequestFallbackEnvironment } from "./pullRequestEnvironmentFallback";

const project = (environmentId: string, id: string, canonicalKey: string) =>
  ({
    environmentId,
    id,
    repositoryIdentity: { canonicalKey },
  }) as unknown as EnvironmentProject;

const projects = [
  project("laptop", "cookie-code", "github.com/cookiesen77-rgb/cookie-code"),
  project("desktop", "other", "github.com/pingdotgg/other"),
  project("server", "cookie-copy", "github.com/cookiesen77-rgb/cookie-code"),
];
const target = {
  environmentId: "laptop",
  projectId: "cookie-code",
  repository: "cookiesen77-rgb/cookie-code",
  host: "github.com",
};
const environment = (
  environmentId: string,
  connectionState: EnvironmentConnectionPhase = "connected",
  isEnabled = true,
) => ({ environmentId: EnvironmentId.make(environmentId), connectionState, isEnabled });

describe("pullRequestFallbackEnvironment", () => {
  it("moves to a connected copy of the repository when the original is down", () => {
    expect(
      pullRequestFallbackEnvironment(target, projects, [
        environment("desktop"),
        environment("server"),
      ]),
    ).toEqual({ environmentId: "server", projectId: "cookie-copy" });
  });

  it("stays put while the original is connected or nothing else holds the repository", () => {
    expect(
      pullRequestFallbackEnvironment(target, projects, [
        environment("laptop"),
        environment("server"),
      ]),
    ).toBe(null);
    expect(pullRequestFallbackEnvironment(target, projects, [environment("desktop")])).toBe(null);
  });
});
