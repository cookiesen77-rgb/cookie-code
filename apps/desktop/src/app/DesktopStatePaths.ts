import * as Option from "effect/Option";
// fork: wb-home -- 默认数据目录改为 ~/.cookie-code。
import { defaultCookieCodeHome } from "@cookie-code/wb-core/home";

export type JoinPath = (first: string, ...segments: string[]) => string;

function normalizeConfiguredBaseDir(cookieHome: Option.Option<string>): Option.Option<string> {
  if (Option.isNone(cookieHome)) {
    return Option.none();
  }
  const trimmed = cookieHome.value.trim();
  return trimmed.length > 0 ? Option.some(trimmed) : Option.none();
}

export function resolveDesktopBaseDir(input: {
  readonly homeDirectory: string;
  readonly joinPath: JoinPath;
  readonly cookieHome: Option.Option<string>;
}): string {
  return Option.getOrElse(normalizeConfiguredBaseDir(input.cookieHome), () =>
    // fork: wb-home -- 未配置 home 时落 ~/.cookie-code。
    defaultCookieCodeHome(input.homeDirectory, { join: input.joinPath }),
  );
}

export function resolveDesktopStateDir(input: {
  readonly baseDir: string;
  readonly isDevelopment: boolean;
  readonly joinPath: JoinPath;
  readonly cookieHome: Option.Option<string>;
}): string {
  const useDevSubdir =
    input.isDevelopment && Option.isNone(normalizeConfiguredBaseDir(input.cookieHome));
  return input.joinPath(input.baseDir, useDevSubdir ? "dev" : "userdata");
}
