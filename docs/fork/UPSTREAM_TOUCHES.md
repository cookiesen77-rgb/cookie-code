# 上游共享文件改动登记

fork 对 `pingdotgg/t3code` 共享文件的每一处改动都登记在这里，rebase 冲突时按表逐项核对。代码里对应位置标 `// fork: <topic>`（JSON / HTML / 二进制资源无法注释的除外）。

| 文件 | topic | 原因 |
| ---- | ----- | ---- |
| `apps/server/src/os-jank.ts` | `wb-home` | `resolveBaseDir` 默认目录改为 `defaultCookieCodeHome`（`~/.cookie-code`） |
| `apps/server/src/cli/browser.ts` | `wb-home` | sudo 分支的默认目录改为 `defaultCookieCodeHome` |
| `apps/server/scripts/migrate-dev-db.ts` | `wb-home` | 默认 home 改为 `~/.cookie-code`（`sharedHome` 与 `--source` 默认值） |
| `apps/server/scripts/t3-sqlite-state.ts` | `wb-home` | 默认 home 改为 `~/.cookie-code`（`sharedHome`） |
| `apps/desktop/src/app/DesktopStatePaths.ts` | `wb-home` | 默认数据目录改为 `defaultCookieCodeHome`（`~/.cookie-code`） |
| `apps/desktop/src/app/DesktopConfig.ts` | `wb-home` | 新增 `homeDirectoryConfig`：`COOKIE_CODE_HOME` 优先于 `T3CODE_HOME` |
| `apps/desktop/src/app/DesktopPreReadyPlatform.ts` | `wb-home` | Linux desktop entry 的 `t3Home` 改用 `homeDirectoryConfig` |
| `apps/desktop/src/app/DesktopEarlyElectronStartup.ts` | `wb-home` | 早启动读 settings 时也认 `COOKIE_CODE_HOME` 优先 |
| `apps/desktop/src/backend/DesktopBackendConfiguration.ts` | `wb-home` | WSL 启动不透传主机侧 `COOKIE_CODE_HOME`（同 `T3CODE_HOME`） |
| `apps/desktop/src/wsl/DesktopWslEnvironment.ts` | `wb-home` | WSL 内默认 `~/.cookie-code/wsl-runtime`；探测 `COOKIE_CODE_HOME` 优先 |
| `apps/desktop/src/wsl/wslCliCommand.ts` | `wb-home` | WSL launcher 默认走 `~/.cookie-code/wsl-runtime`，变量优先 `COOKIE_CODE_HOME` |
| `apps/web/vite/desktopFrontend.ts` | `wb-home` | dev 前端私钥目录改为 `~/.cookie-code/frontend-keys` |
| `packages/shared/src/managedPolicyFile.ts` | `wb-home` | 离线 managed-policy 副本目录改为 `~/.cookie-code` |
| `scripts/dev-runner.ts` | `wb-home` | `DEFAULT_T3_HOME` 改 `~/.cookie-code`；live home 判定同时拦住 `~/.cookie-code` 与 `~/.t3`；worktree seed 来源改 `~/.cookie-code`；说明文案同步 |
| `scripts/npm-launcher/t3.mjs` | `wb-home` | 纯 JS 内联一份 `COOKIE_CODE_HOME` 优先与 `~/.cookie-code` 默认（不能 import TS） |
| `scripts/install.sh` | `wb-home` | 默认 home 改 `~/.cookie-code`，`COOKIE_CODE_HOME` 优先 |
| `scripts/install.ps1` | `wb-home` | 默认 home 改 `~/.cookie-code`，`COOKIE_CODE_HOME` 优先 |
| `apps/server/package.json` | `wb-home` | devDependencies 加 `@t3tools/wb-core: workspace:*` |
| `apps/desktop/package.json` | `wb-home` | dependencies 加 `@t3tools/wb-core: workspace:*` |
| `apps/web/package.json` | `wb-home` | dependencies 加 `@t3tools/wb-core: workspace:*` |
| `packages/shared/package.json` | `wb-home` | dependencies 加 `@t3tools/wb-core: workspace:*` |
| `scripts/package.json` | `wb-home` | dependencies 加 `@t3tools/wb-core: workspace:*` |
| `scripts/dev-runner.test.ts` | `wb-home` | 同步默认 home / seed 来源断言（`~/.cookie-code`） |
| `apps/desktop/src/app/DesktopEnvironment.test.ts` | `wb-home` | 同步默认 stateDir 断言（`~/.cookie-code`） |
| `apps/desktop/src/app/DesktopCliCommand.test.ts` | `wb-home` | 同步 WSL runtime 目录断言（`~/.cookie-code`） |
| `apps/desktop/src/wsl/DesktopWslEnvironment.test.ts` | `wb-home` | 同步 WSL runtime 目录断言（`~/.cookie-code`） |
| `apps/server/src/bin.ts` | `wb-process-defaults` | 入口最先 import `@t3tools/wb-core/processDefaults`（应用 env 补丁） |
| `apps/desktop/src/main.ts` | `wb-process-defaults` | 主进程入口最先 import `@t3tools/wb-core/processDefaults` |
| `scripts/dev-runner.ts` | `wb-process-defaults` | dev-runner 入口最先 import `@t3tools/wb-core/processDefaults` |
