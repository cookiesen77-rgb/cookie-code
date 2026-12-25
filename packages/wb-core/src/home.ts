/**
 * Cookie Code 的 home 目录与端口约定。上游代码只认 T3CODE_HOME / T3CODE_PORT 和 ~/.t3、3773，
 * fork 在这里给出自己的默认值和环境变量别名，上游文件只引用这里的常量。
 */

/** 默认数据目录名（相对用户主目录）。原版 T3 Code 的 `~/.t3` 是在用数据，绝不能落到那里。 */
export const COOKIE_CODE_HOME_DIR_NAME = ".cookie-code";

/** 原版 T3 Code 的数据目录名，只用于拒绝误指向它的配置。 */
export const UPSTREAM_T3_HOME_DIR_NAME = ".t3";

/** 原版占 3773，fork 换到 4773 才能与在跑的原版共存。 */
export const COOKIE_CODE_DEFAULT_PORT = 4773;

export const COOKIE_CODE_HOME_ENV = "COOKIE_CODE_HOME";
export const COOKIE_CODE_PORT_ENV = "COOKIE_CODE_PORT";
export const UPSTREAM_HOME_ENV = "T3CODE_HOME";
export const UPSTREAM_PORT_ENV = "T3CODE_PORT";

type JoinPath = (first: string, ...segments: string[]) => string;

const nonEmpty = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

export const defaultCookieCodeHome = (homeDirectory: string, joinPath: JoinPath): string =>
  joinPath(homeDirectory, COOKIE_CODE_HOME_DIR_NAME);

/** COOKIE_CODE_HOME 优先，T3CODE_HOME 兼容；都没有返回 undefined，由调用方落到默认目录。 */
export const configuredHome = (env: Readonly<Record<string, string | undefined>>) =>
  nonEmpty(env[COOKIE_CODE_HOME_ENV]) ?? nonEmpty(env[UPSTREAM_HOME_ENV]);

export const configuredPort = (env: Readonly<Record<string, string | undefined>>) =>
  nonEmpty(env[COOKIE_CODE_PORT_ENV]) ?? nonEmpty(env[UPSTREAM_PORT_ENV]);

/** 判断一个已展开的绝对路径是不是原版 T3 的 `~/.t3`（忽略结尾斜杠）。 */
export const isUpstreamLiveHome = (
  resolvedPath: string,
  homeDirectory: string,
  joinPath: JoinPath,
): boolean =>
  resolvedPath.replace(/[\\/]+$/u, "") === joinPath(homeDirectory, UPSTREAM_T3_HOME_DIR_NAME);
