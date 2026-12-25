@AGENTS.md

# Cookie Code fork 规矩

本仓库是 `cookiesen77-rgb/cookie-code` 的个人 fork，产品名 **Cookie Code**。上面导入的 `AGENTS.md` 是上游工程约定，**仍然全部适用，先读它**；本节只写 fork 专属、且优先于上游的规则。

## 分支与同步

- `main` 永远镜像 `upstream/main`，**不直接在 main 上提交**；同步上游只做 `git fetch upstream && git merge --ff-only upstream/main`。
- 开发在 `wb/*` 分支（如 `wb/p0`），完成后 rebase 到最新 `main` 再合入自己的集成分支；不推上游、不给上游开 PR。

## 代码放哪

- fork 代码放独立包：`packages/wb-*`（库）、`apps/wb-daemon`（常驻进程）。包名用 `@cookie-code/wb-*` 跟随 workspace 现有 scope，依赖写 `workspace:*`。
- 尽量不改上游共享文件。必须改时：
  1. 改动处标 `// fork: <topic>`（JSON / Markdown 等不能写注释的文件除外）；
  2. 在 [docs/fork/UPSTREAM_TOUCHES.md](docs/fork/UPSTREAM_TOUCHES.md) 登记文件、topic、原因；
  3. 能下沉到 `packages/wb-core` 的逻辑下沉过去，上游文件里只留一行调用。

## 命名（全仓去品牌，`wb/rebrand` 起生效）

- 品牌与代码标识一律是 Cookie / Cookie Code；上游留下的 `T3` / `t3code` / `t3` 字样视为漏网，见到就改，不留「不改名的范围」。
- 对照：`@t3tools/*` → `@cookie-code/*`；`t3` CLI / 包 → `cookie-code`；`T3CODE_*` 与 `T3_*` 环境变量 → `COOKIE_CODE_*`；`~/.t3`、`.t3` → `~/.cookie-code`、`.cookie-code`；`t3.codes` / `t3.chat` / `t3.tools` → `pvvvv.cc`（子域同理）；`com.t3tools.*` → `com.cookiecode.*`；`t3.json` → `cookie-code.json`；MCP server `t3-code` / 工具 `t3_*` → `cookie-code` / `cookie__*`（`t3` 换成 `cookie_`，原名下划线保留；会话 cookie、FCM `kind` 等内部标识同此）。
- 唯一保留原样的地方：`LICENSE`、`TRADEMARK.md`、README 里的上游署名句（法律事实），以及 `packages/wb-core/src/home.ts` 拒绝 `~/.t3` 的守卫（原版在用数据）。

## 隔离（与本机原版 T3 Code 共存）

- 数据目录默认 `~/.cookie-code`，**绝不读写 `~/.t3`**（那是原版 T3 的在用数据）。dev 状态也落在 `~/.cookie-code` 或 worktree 自己的 `.cookie-code/` 下。
- 环境变量只用 `COOKIE_CODE_HOME` / `COOKIE_CODE_PORT`，解析统一走 `@cookie-code/wb-core/home`，不在各处手写。
- 默认端口 4773（原版 3773）；桌面 appId / bundle id 用 `com.cookiecode.*`；Chromium userData 用 `cookie-code*`。
- 遥测默认关死：不上报任何 ingest；自动更新只从本仓库 GitHub releases 拉取，不接上游更新源。

## 品牌资源

- logo / 图标只从 `cookie-brand/svg/cookie-mark.svg` 采样生成（副本在 `assets/ascii/`），不重画、不改色。
- 改图标只改 `assets/ascii/` 下的源，然后跑 `node scripts/wb-ascii-icons.mjs` 重新生成；不手改生成出的 PNG / ICO。

## 提交

- Conventional Commits + 中文说明，模块前缀如 `chore(fork): …`、`feat(wb): …`。
- 碰了上游共享文件的提交，在说明里列出文件，并同步更新 `UPSTREAM_TOUCHES.md`。
