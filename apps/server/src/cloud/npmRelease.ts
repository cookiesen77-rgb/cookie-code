import {
  ServerNpmReleaseError,
  ServerNpmReleaseInput,
  type ServerNpmRelease,
} from "@cookie-code/contracts/server";
import { CLI_RELEASES_PAGE_URL } from "@cookie-code/shared/cliRelease";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

const decodeInput = Schema.decodeUnknownEffect(ServerNpmReleaseInput);

// fork: wb-update -- fork 不在 npm 发布 cookie-code，查询直接失败并指回本仓库的 GitHub releases，
// 省掉一次注定 404 的 registry/npm 往返，也避免把上游 cookie-code 的发布误当成自己的。
export class NpmRelease extends Context.Service<
  NpmRelease,
  {
    readonly get: (
      input: ServerNpmReleaseInput,
    ) => Effect.Effect<ServerNpmRelease | null, ServerNpmReleaseError>;
  }
>()("cookie-code/cloud/npmRelease") {}

export const make = () =>
  Effect.sync(() =>
    NpmRelease.of({
      get: Effect.fn("NpmRelease.get")(function* (input) {
        yield* decodeInput(input).pipe(
          Effect.mapError(
            // oxlint-disable-next-line cookie-code/require-error-cause -- RPC wire error with no cause field; the reason already names the invalid input
            () => new ServerNpmReleaseError({ reason: "Invalid release version or track." }),
          ),
        );
        return yield* new ServerNpmReleaseError({
          reason: `Cookie Code does not publish to npm. Download releases from ${CLI_RELEASES_PAGE_URL}.`,
        });
      }),
    }),
  );

export const layer = Layer.effect(NpmRelease, make());
