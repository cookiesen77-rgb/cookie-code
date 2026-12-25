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
| `apps/server/src/config.ts` | `wb-identity` | `DEFAULT_PORT` 改为 `COOKIE_CODE_DEFAULT_PORT`（4773） |
| `apps/desktop/src/app/DesktopApp.ts` | `wb-identity` | `DEFAULT_DESKTOP_BACKEND_PORT` 改为 `COOKIE_CODE_DEFAULT_PORT`（4773） |
| `apps/desktop/src/app/DesktopEnvironment.ts` | `wb-identity` | `APP_BASE_NAME` 改 Cookie Code；`appUserModelId` 改 `com.cookiecode.app[.dev]` |
| `apps/desktop/src/app/DesktopEarlyElectronStartup.ts` | `wb-identity` | Linux desktop entry 名改 `com.cookiecode.CookieCode[.Development].desktop` |
| `apps/desktop/src/app/DesktopUserData.ts` | `wb-identity` | Chromium userData 名改 `cookie-code` / `cookie-code-dev`，去掉旧 profile 迁移，不与原版共用 |
| `apps/desktop/package.json` | `wb-identity` | `productName` 改 `Cookie Code (Beta)` |
| `apps/desktop/scripts/electron-launcher.mjs` | `wb-identity` | 显示名、bundle id 改 Cookie Code / `com.cookiecode.app[.dev.*]`；dev 环境脚本转发 `COOKIE_CODE_HOME` / `COOKIE_CODE_PORT` |
| `apps/desktop/resources/linux/com.cookiecode.cookiecode.metainfo.xml` | `wb-identity` | 由 `com.t3tools.t3code.metainfo.xml` 改名并改 id / name / developer / launchable |
| `apps/desktop/gnome-extension/captureService.js` | `wb-identity` | GNOME 扩展识别的 desktop entry 名改 `com.cookiecode.CookieCode*.SnapShot` |
| `apps/desktop/src/snapShot/KdeSnapShot.ts` | `wb-identity` | KDE 截图 helper 的 desktop 文件名改 `com.cookiecode.CookieCode.KdeCapture.desktop` |
| `apps/desktop/src/snapShot/linuxCaptureSession.ts` | `wb-identity` | Niri 截图接口改 `com.cookiecode.SnapShot` |
| `apps/web/src/branding.ts` | `wb-identity` | `APP_BASE_NAME` 默认值改 `Cookie Code`（未动 i18n catalog） |
| `apps/web/public/manifest.webmanifest` | `wb-identity` | PWA name / short_name 改 Cookie Code |
| `scripts/build-desktop-artifact.ts` | `wb-identity` | `DESKTOP_APP_ID` 改 `com.cookiecode.app`；产品名、`StartupWMClass`、metainfo 路径同步 |
| `apps/desktop/src/app/DesktopEnvironment.test.ts` | `wb-identity` | 同步品牌 / appId / desktop entry 断言 |
| `apps/desktop/src/app/DesktopPreReadyPlatform.test.ts` | `wb-identity` | 同步 desktop entry 名与显示名断言 |
| `apps/desktop/src/app/DesktopLinuxUrlHandler.test.ts` | `wb-identity` | 同步 desktop entry 名与显示名断言 |
| `apps/desktop/src/app/DesktopUserData.test.ts` | `wb-identity` | 改测独立 profile 解析（prod/dev/override） |
| `apps/desktop/src/app/DesktopAppIdentity.test.ts` | `wb-identity` | 断言 userData 为 `/…/cookie-code`；同步运行时名 |
| `apps/desktop/src/app/DesktopClerk.test.ts` | `wb-identity` | 同步 userData 夹具 `cookie-code*` |
| `apps/desktop/src/snapShot/DesktopSnapShot.test.ts` | `wb-identity` | 同步显示名与 desktop entry 夹具 |
| `apps/desktop/src/snapShot/HyprlandSnapShot.test.ts` | `wb-identity` | 同步显示名夹具 |
| `apps/desktop/src/snapShot/LinuxSnapShot.test.ts` | `wb-identity` | 同步显示名夹具 |
| `apps/desktop/src/snapShot/NiriSnapShot.test.ts` | `wb-identity` | 同步显示名夹具 |
| `apps/desktop/src/snapShot/CaptureShortcutConfig.test.ts` | `wb-identity` | 同步显示名夹具 |
| `apps/desktop/src/snapShot/PortalCaptureShortcut.test.ts` | `wb-identity` | 同步显示名夹具 |
| `apps/desktop/src/snapShot/captureConfigEdit.test.ts` | `wb-identity` | 同步显示名夹具 |
| `apps/desktop/src/snapShot/snapShot.test.ts` | `wb-identity` | 同步显示名夹具 |
| `scripts/build-desktop-artifact.test.ts` | `wb-identity` | 同步 appId / keychain group 断言 |
