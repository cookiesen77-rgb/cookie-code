import type { EnvironmentId } from "@cookie-code/contracts/baseSchemas";
import {
  COOKIE_CODE_PROJECT_FILE_NAME,
  type CookieProjectFile,
  type CookieProjectFileScript,
} from "@cookie-code/contracts/cookieProjectFile";
import { parseCookieProjectFile } from "@cookie-code/shared/cookieProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<CookieProjectFileScript> = [];

export interface CookieProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: CookieProjectFile | null;
  scripts: ReadonlyArray<CookieProjectFileScript>;
  refresh: () => void;
}

export function useCookieProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): CookieProjectFileState {
  const query = useProjectFileQuery(
    environmentId,
    cwd ?? "",
    COOKIE_CODE_PROJECT_FILE_NAME,
    cwd !== null,
  );
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  const refresh = query.refresh;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
      refresh,
    } as const;
  }
  const file = parseCookieProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS, refresh } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS, refresh } as const;
}
