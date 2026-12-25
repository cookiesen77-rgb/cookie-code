import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

import {
  COOKIE_CODE_PROJECT_FILE_NAME,
  type CookieProjectFile,
} from "@cookie-code/contracts/cookieProjectFile";
import { CookieProjectFileFromJson } from "@cookie-code/shared/cookieProjectFile";

const decodeCookieProjectFileJson = Schema.decodeEffect(CookieProjectFileFromJson);

export class CookieProjectFileLoadError extends Schema.TaggedError<CookieProjectFileLoadError>()(
  "CookieProjectFileLoadError",
  {
    operation: Schema.Literals(["read", "decode"]),
    workspaceRoot: Schema.String,
    filePath: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to ${this.operation} ${COOKIE_CODE_PROJECT_FILE_NAME} at ${this.filePath}.`;
  }
}

export class CookieProjectFileLoader extends Context.Service<
  CookieProjectFileLoader,
  {
    /** Never fails; missing/unreadable/invalid files return none, with warnings for invalid files. */
    readonly load: (workspaceRoot: string) => Effect.Effect<Option.Option<CookieProjectFile>>;
  }
>()("cookie-code/project/CookieProjectFileLoader") {}

const logCookieProjectFileLoadError = (error: CookieProjectFileLoadError) =>
  Effect.logWarning(error).pipe(
    Effect.annotateLogs({
      operation: error.operation,
      workspaceRoot: error.workspaceRoot,
      filePath: error.filePath,
      errorTag: error._tag,
    }),
  );

/** @public */
export const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const load: CookieProjectFileLoader["Service"]["load"] = Effect.fn(
    "CookieProjectFileLoader.load",
  )(function* (workspaceRoot) {
    const filePath = path.join(workspaceRoot, COOKIE_CODE_PROJECT_FILE_NAME);
    const raw = yield* fileSystem.readFileString(filePath).pipe(
      Effect.asSome,
      Effect.catchTags({
        PlatformError: (error) =>
          error.reason._tag === "NotFound"
            ? Effect.succeed(Option.none<string>())
            : logCookieProjectFileLoadError(
                new CookieProjectFileLoadError({
                  operation: "read",
                  workspaceRoot,
                  filePath,
                  cause: error,
                }),
              ).pipe(Effect.as(Option.none<string>())),
      }),
    );
    if (Option.isNone(raw)) {
      return Option.none<CookieProjectFile>();
    }
    return yield* decodeCookieProjectFileJson(raw.value).pipe(
      Effect.asSome,
      Effect.catchTags({
        SchemaError: (error) =>
          logCookieProjectFileLoadError(
            new CookieProjectFileLoadError({
              operation: "decode",
              workspaceRoot,
              filePath,
              cause: error,
            }),
          ).pipe(Effect.as(Option.none<CookieProjectFile>())),
      }),
    );
  });

  return CookieProjectFileLoader.of({ load });
});

export const layer = Layer.effect(CookieProjectFileLoader, make);
