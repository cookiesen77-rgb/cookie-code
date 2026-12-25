import { CLI_RELEASES_PAGE_URL } from "@cookie-code/shared/cliRelease";
import { ServerNpmReleaseError } from "@cookie-code/contracts/server";
import { expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";

import * as NpmRelease from "./npmRelease.ts";

const version = "0.1.5-nightly.20261030.1";

it.effect.each([version, "latest", "nightly"])("reports %s as unavailable on npm", (spec) =>
  Effect.gen(function* () {
    const service = yield* NpmRelease.make();
    const found = yield* service.get({ spec }).pipe(Effect.result);
    expect(Result.isFailure(found)).toBe(true);
    if (Result.isFailure(found)) {
      expect(found.failure).toBeInstanceOf(ServerNpmReleaseError);
      expect(found.failure.message).toContain(CLI_RELEASES_PAGE_URL);
    }
  }),
);

it.effect.each(["--registry=https://example.com", "", "9.9"])(
  "rejects invalid release specs before lookup: %s",
  (spec) =>
    Effect.gen(function* () {
      const service = yield* NpmRelease.make();
      const failure = yield* service.get({ spec }).pipe(Effect.flip);
      expect(failure.reason).toBe("Invalid release version or track.");
    }),
);
