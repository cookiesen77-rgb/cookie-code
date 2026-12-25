/**
 * Cookie Code 的 home 目录与端口约定。上游代码只认 T3CODE_HOME / T3CODE_PORT 和 ~/.t3、3773，
 * fork 在这里给出自己的默认值和环境变量别名，上游文件只引用这里的常量与函数。
 */

/** 默认数据目录名（相对用户主目录）。原版 T3 Code 的 `~/.t3` 是在用数据，绝不能落到那里。 */
export const COOKIE_CODE_HOME_DIR_NAME = ".cookie-code";

/** 原版 T3 Code 的数据目录名，只用于识别并拒绝误指向它的配置。 */
const UPSTREAM_T3_HOME_DIR_NAME = ".t3";

/** 原版占 3773，fork 换到 4773 才能与在跑的原版共存。 */
export const COOKIE_CODE_DEFAULT_PORT = 4773;

export const COOKIE_CODE_HOME_ENV = "COOKIE_CODE_HOME";
export const COOKIE_CODE_PORT_ENV = "COOKIE_CODE_PORT";
const UPSTREAM_HOME_ENV = "T3CODE_HOME";
const UPSTREAM_PORT_ENV = "T3CODE_PORT";

type Env = Readonly<Record<string, string | undefined>>;

export interface HomePathApi {
  readonly join: (...segments: string[]) => string;
  readonly resolve: (...segments: string[]) => string;
}

const nonEmpty = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

export const defaultCookieCodeHome = (homeDirectory: string, path: Pick<HomePathApi, "join">) =>
  path.join(homeDirectory, COOKIE_CODE_HOME_DIR_NAME);

/** 展开 `~` / `~/x` 并转绝对路径；写进环境变量的必须是展开后的值，否则下游会建出字面 `~` 目录。 */
export const expandHomePath = (raw: string, homeDirectory: string, path: HomePathApi) => {
  if (raw === "~") return homeDirectory;
  if (raw.startsWith("~/") || raw.startsWith("~\\")) return path.join(homeDirectory, raw.slice(2));
  return path.resolve(raw);
};

/** 是否原版 T3 的 `~/.t3`（已展开的绝对路径，忽略结尾分隔符）。 */
export const isUpstreamLiveHome = (
  resolvedPath: string,
  homeDirectory: string,
  path: Pick<HomePathApi, "join">,
) => resolvedPath.replace(/[\\/]+$/u, "") === path.join(homeDirectory, UPSTREAM_T3_HOME_DIR_NAME);

export class UpstreamHomeRefusedError extends Error {
  readonly home: string;

  constructor(home: string) {
    super(
      `Cookie Code 不能使用原版 T3 Code 的数据目录 ${home}，请把 ${COOKIE_CODE_HOME_ENV} 指向别的目录。`,
    );
    this.home = home;
  }
}

export interface ProcessEnvPatch {
  readonly set: Readonly<Record<string, string>>;
  readonly unset: ReadonlyArray<string>;
}

/**
 * 进程启动时要对环境变量做的改动（纯函数，顶层只负责应用）：
 * - COOKIE_CODE_HOME 优先于 T3CODE_HOME，展开后写回 T3CODE_HOME，上游各处直接读它；
 * - 从原版 T3 终端继承来的 T3CODE_HOME=~/.t3 删除，让上游落回 fork 的默认 ~/.cookie-code；
 *   COOKIE_CODE_HOME 显式指向 ~/.t3 则抛错；
 * - COOKIE_CODE_PORT 优先于 T3CODE_PORT；
 * - 遥测锁死为关：上游 resolveTelemetryStatus 把 T3CODE_TELEMETRY_ENABLED=false 当作环境锁。
 * 未配置 home 时不写 T3CODE_HOME：上游把「显式 home」当正式数据（userdata）、「隐式」当 dev，
 * 兜底写入会让 dev 服务器误用正式库；默认目录由各上游默认点改用 defaultCookieCodeHome。
 */
export const computeProcessEnvPatch = (
  env: Env,
  homeDirectory: string,
  path: HomePathApi,
): ProcessEnvPatch => {
  const set: Record<string, string> = { T3CODE_TELEMETRY_ENABLED: "false" };
  const unset: string[] = [];

  const explicit = nonEmpty(env[COOKIE_CODE_HOME_ENV]);
  const home = explicit ?? nonEmpty(env[UPSTREAM_HOME_ENV]);
  if (home !== undefined) {
    const expanded = expandHomePath(home, homeDirectory, path);
    if (!isUpstreamLiveHome(expanded, homeDirectory, path)) set[UPSTREAM_HOME_ENV] = expanded;
    else if (explicit !== undefined) throw new UpstreamHomeRefusedError(expanded);
    else unset.push(UPSTREAM_HOME_ENV);
  }

  const port = nonEmpty(env[COOKIE_CODE_PORT_ENV]) ?? nonEmpty(env[UPSTREAM_PORT_ENV]);
  if (port !== undefined) set[UPSTREAM_PORT_ENV] = port;

  return { set, unset };
};

/** 已配置的 home（展开后）或默认 ~/.cookie-code；wb-daemon 等 fork 自有进程用它定位数据目录。 */
export const resolveCookieCodeHome = (env: Env, homeDirectory: string, path: HomePathApi) => {
  const patch = computeProcessEnvPatch(env, homeDirectory, path);
  return patch.set[UPSTREAM_HOME_ENV] ?? defaultCookieCodeHome(homeDirectory, path);
};
