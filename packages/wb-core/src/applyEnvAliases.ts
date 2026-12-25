// oxlint-disable effecttsgo/node-builtin-import, t3code/no-global-process-runtime -- 进程入口最先执行，早于任何 Effect 运行时。
import * as NodeOS from "node:os";
import * as NodePath from "node:path";

import {
  COOKIE_CODE_HOME_ENV,
  UPSTREAM_HOME_ENV,
  UPSTREAM_PORT_ENV,
  configuredHome,
  configuredPort,
  isUpstreamLiveHome,
} from "./home.ts";

const expandHome = (raw: string, homeDirectory: string) =>
  raw === "~"
    ? homeDirectory
    : raw.startsWith("~/") || raw.startsWith("~\\")
      ? NodePath.join(homeDirectory, raw.slice(2))
      : NodePath.resolve(raw);

/**
 * 副作用模块：进程入口第一行 import。上游几十处直接读 T3CODE_HOME / T3CODE_PORT，
 * 在这里把 COOKIE_CODE_* 折算进去，子进程也继承同一个值，免得逐处改上游。
 * 从原版 T3 的终端继承来的 T3CODE_HOME=~/.t3 直接丢弃（落回 ~/.cookie-code）；
 * 显式把 COOKIE_CODE_HOME 指向 ~/.t3 则报错。
 */
const homeDirectory = NodeOS.homedir();
const explicitHome = process.env[COOKIE_CODE_HOME_ENV]?.trim();
const home = configuredHome(process.env);
if (home !== undefined) {
  const live = isUpstreamLiveHome(expandHome(home, homeDirectory), homeDirectory, NodePath.join);
  if (live && explicitHome) {
    throw new Error(
      `Cookie Code 不能使用原版 T3 Code 的数据目录 ${home}，请把 ${COOKIE_CODE_HOME_ENV} 指向别的目录。`,
    );
  }
  if (live) delete process.env[UPSTREAM_HOME_ENV];
  else process.env[UPSTREAM_HOME_ENV] = home;
}

const port = configuredPort(process.env);
if (port !== undefined) process.env[UPSTREAM_PORT_ENV] = port;
