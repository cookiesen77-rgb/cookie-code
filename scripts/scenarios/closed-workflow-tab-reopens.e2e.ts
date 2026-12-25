import { expect } from "e2e";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";

import { COOKIE_CODE_HOME } from "../e2e.config.ts";
import { makeState, rpcClient, runPromise, test, WEB } from "./cookie.ts";

test(
  "Reopen Closed Tab restores a closed workflow run",
  WEB,
  async ({ cookie, app, browser, screen }) => {
    await cookie.project("demo");
    let previous: boolean | undefined;
    await using _cleanup = {
      [Symbol.asyncDispose]: () =>
        runPromise(
          Effect.gen(function* () {
            const fs = yield* FileSystem.FileSystem;
            yield* fs.remove(`${COOKIE_CODE_HOME}/workflows/closed-tab-report.ts`, { force: true });
            if (previous === undefined) return;
            const client = yield* rpcClient(COOKIE_CODE_HOME, app.baseUrl ?? "");
            yield* client["server.updateSettings"]({ patch: { workflowsEnabled: previous } });
          }).pipe(Effect.scoped),
        ),
    };
    await runPromise(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const directory = path.join(COOKIE_CODE_HOME, "workflows");
        yield* fs.makeDirectory(directory, { recursive: true });
        yield* fs.writeFileString(
          path.join(directory, "closed-tab-report.ts"),
          `export default Cookie.workflow("closed-tab-report", { version: 1, payload: Schema.Struct({}) },
          Effect.fn(function* () { yield* Cookie.title("Quarterly report"); }));`,
        );
        const client = yield* rpcClient(COOKIE_CODE_HOME, app.baseUrl ?? "");
        previous = (yield* client["server.getSettings"]({})).workflowsEnabled;
        yield* client["server.updateSettings"]({ patch: { workflowsEnabled: true } });
        yield* makeState(COOKIE_CODE_HOME).cli([
          "workflow",
          "start",
          "closed-tab-report",
          "--key",
          "one",
        ]);
      }).pipe(Effect.scoped),
    );

    await cookie.open("/workflows");
    const run = screen.getByRole("heading", "Quarterly report", { exact: true });
    await run.waitFor();
    await screen.getByRole("button", "Close Quarterly report").tap();
    await run.waitFor({ state: "hidden" });
    await browser.keyboard.press("ControlOrMeta+Shift+T");
    await app.screenshot("after-reopen-closed-tab");

    await expect(run).toBeVisible();
    await browser.keyboard.press("ControlOrMeta+W");
    await run.waitFor({ state: "hidden" });
    await browser.keyboard.press("ControlOrMeta+Shift+T");
    await expect(run).toBeVisible();
    await app.screenshot("reopened-after-close-shortcut");
  },
);
