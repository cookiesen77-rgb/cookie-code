// oxlint-disable effecttsgo/node-builtin-import -- 常驻进程入口，先应用 env 补丁再加载其它模块。
import "@cookie-code/wb-core/processDefaults";

import * as NodeOS from "node:os";
import * as NodePath from "node:path";

import { resolveCookieCodeHome } from "@cookie-code/wb-core/home";

import packageJson from "../package.json" with { type: "json" };
import { startWbDaemon } from "./daemon.ts";

const home = resolveCookieCodeHome(process.env, NodeOS.homedir(), NodePath);
const daemon = await startWbDaemon({ home, daemonVersion: packageJson.version });
process.stdout.write(
  `wb-daemon ${daemon.manifest.daemonVersion} listening on ${daemon.manifest.socketPath}\n`,
);

let closing = false;
const shutdown = () => {
  if (closing) return;
  closing = true;
  daemon.close().then(
    () => {
      process.exitCode = 0;
    },
    (error: unknown) => {
      process.stderr.write(`wb-daemon shutdown failed: ${String(error)}\n`);
      process.exitCode = 1;
    },
  );
};
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
