import * as Schema from "effect/Schema";

/**
 * Cookie Code 的 home 目录与端口约定。上游代码读 COOKIE_CODE_HOME / COOKIE_CODE_PORT，默认值从
 * 原版的 ~/.t3、3773 换成 ~/.cookie-code、4773，fork 自有进程也通过这里解析。
 */

/** 默认数据目录名（相对用户主目录）。原版 T3 Code 的 `~/.t3` 是在用数据，绝不能落到那里。 */
export const COOKIE_CODE_HOME_DIR_NAME = ".cookie-code";

/** 原版数据目录名，只用于识别并拒绝误指向它的配置；升级自原版的用户可能把它带进来。 */
const UPSTREAM_T3_HOME_DIR_NAME = ".t3";

/** 原版占 3773，fork 换到 4773 才能与在跑的原版共存。 */
export const COOKIE_CODE_DEFAULT_PORT = 4773;

export const COOKIE_CODE_HOME_ENV = "COOKIE_CODE_HOME";
export const COOKIE_CODE_PORT_ENV = "COOKIE_CODE_PORT";
const TELEMETRY_ENABLED_ENV = "COOKIE_CODE_TELEMETRY_ENABLED";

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

export class UpstreamHomeRefusedError extends Schema.TaggedError<UpstreamHomeRefusedError>()(
  "UpstreamHomeRefusedError",
  { home: Schema.String },
) {
  override get message(): string {
    return `Cookie Code 不能使用原版 T3 Code 的数据目录 ${this.home}，请把 ${COOKIE_CODE_HOME_ENV} 指向别的目录。`;
  }
}

export interface ProcessEnvPatch {
  readonly set: Readonly<Record<string, string>>;
  readonly unset: ReadonlyArray<string>;
}

/**
 * 进程启动时对环境变量的改动（纯函数，顶层只负责应用）：
 * - COOKIE_CODE_HOME 展开后写回；指向原版 ~/.t3 时抛错，默认 home（~/.cookie-code）原样保留；
 * - 遥测锁死为关。
 */
export const computeProcessEnvPatch = (
  env: Env,
  homeDirectory: string,
  path: HomePathApi,
): ProcessEnvPatch => {
  const set: Record<string, string> = { [TELEMETRY_ENABLED_ENV]: "false" };

  const home = nonEmpty(env[COOKIE_CODE_HOME_ENV]);
  if (home !== undefined) {
    const expanded = expandHomePath(home, homeDirectory, path);
    if (isUpstreamLiveHome(expanded, homeDirectory, path)) {
      throw new UpstreamHomeRefusedError({ home: expanded });
    }
    set[COOKIE_CODE_HOME_ENV] = expanded;
  }

  const port = nonEmpty(env[COOKIE_CODE_PORT_ENV]);
  if (port !== undefined) set[COOKIE_CODE_PORT_ENV] = port;

  return { set, unset: [] };
};

/** 已配置的 home（展开后）或默认 ~/.cookie-code；wb-daemon 等 fork 自有进程用它定位数据目录。 */
export const resolveCookieCodeHome = (env: Env, homeDirectory: string, path: HomePathApi) => {
  const patch = computeProcessEnvPatch(env, homeDirectory, path);
  return patch.set[COOKIE_CODE_HOME_ENV] ?? defaultCookieCodeHome(homeDirectory, path);
};
