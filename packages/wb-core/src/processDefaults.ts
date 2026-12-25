// oxlint-disable effecttsgo/node-builtin-import, t3code/no-global-process-runtime -- 进程入口最先执行，早于任何 Effect 运行时。
import * as NodeOS from "node:os";
import * as NodePath from "node:path";

import { computeProcessEnvPatch } from "./home.ts";

/** 副作用模块：server / desktop / dev-runner 入口的第一个 import，规则见 computeProcessEnvPatch。 */
const patch = computeProcessEnvPatch(process.env, NodeOS.homedir(), NodePath);
for (const name of patch.unset) delete process.env[name];
Object.assign(process.env, patch.set);
