import { resolveFilesystemReadAccess } from "@cookie-code/client-runtime/state/filesystem";
import { isScratchProject } from "@cookie-code/client-runtime/state/projects";
import type { EnvironmentProject } from "@cookie-code/client-runtime/state/shell";
import type { ProjectReadFileResult } from "@cookie-code/contracts/project";
import { DEFAULT_SERVER_SETTINGS } from "@cookie-code/contracts/settings";
import { COOKIE_CODE_PROJECT_FILE_NAME } from "@cookie-code/contracts/cookieProjectFile";
import {
  resolveNewThreadEnvMode,
  resolveProjectSettings,
} from "@cookie-code/shared/projectSettings";
import { parseCookieProjectFile } from "@cookie-code/shared/cookieProjectFile";

import { useMessages } from "gt-react-native";

import { useEnvironmentServerConfig } from "../../state/entities";
import { useEnvironmentConnection } from "../../state/presentation";
import { useProjectHasThreads } from "../../state/project-has-threads";
import { projectEnvironment } from "../../state/projects";
import { useEnvironmentQuery } from "../../state/query";
import { environmentSession } from "../../state/session";

/**
 * A project's new-task defaults: server settings merged with its cookie-code.json. The
 * new-task flow and the home pending-drafts list both read the default
 * workspace mode here, so a draft that never picked one shows what it sends.
 * Every read is a shared per-environment or per-project atom.
 */
export function useNewTaskProjectDefaults(project: EnvironmentProject | null) {
  const m = useMessages();
  const serverConfig = useEnvironmentServerConfig(project?.environmentId ?? null);
  const isScratch =
    project !== null && isScratchProject(project, serverConfig?.scratchWorkspaceRoot);
  const hasWorkspace = project !== null && project.workspaceRoot !== "";
  const fileAccessSession = useEnvironmentQuery(
    hasWorkspace ? environmentSession.sessionStateAtom(project.environmentId) : null,
  );
  const fileEnvironment = useEnvironmentConnection(project?.environmentId ?? null);
  const fileAccess = resolveFilesystemReadAccess(
    {
      isCatalogReady: fileEnvironment.isReady,
      connection: fileEnvironment.connection,
      session: fileAccessSession.data,
      sessionError: fileAccessSession.error,
    },
    m,
  );
  const fileAccessPending = hasWorkspace && fileAccess.isPending;
  const cookieProjectFileQuery = useEnvironmentQuery(
    fileAccess.canReadFiles && hasWorkspace
      ? projectEnvironment.readFile({
          environmentId: project.environmentId,
          input: {
            cwd: project.workspaceRoot,
            relativePath: COOKIE_CODE_PROJECT_FILE_NAME,
            allowMissing: true,
          },
        })
      : null,
  );
  const cookieProjectFileData = cookieProjectFileQuery.data as ProjectReadFileResult | null;
  const cookieProjectFile =
    cookieProjectFileData === null ||
    cookieProjectFileData.exists === false ||
    cookieProjectFileData.truncated
      ? null
      : parseCookieProjectFile(cookieProjectFileData.contents);
  const projectSettings = resolveProjectSettings(
    serverConfig?.settings ?? DEFAULT_SERVER_SETTINGS,
    project?.id ?? null,
    project,
    cookieProjectFile,
  );
  const projectHasThreads = useProjectHasThreads(project);
  const defaultWorkspaceMode = isScratch
    ? "local"
    : resolveNewThreadEnvMode({
        projectSettings,
        workspaceRoot: project?.workspaceRoot ?? null,
        newProjectsRoot: serverConfig?.newProjectsRoot,
        projectHasThreads,
      });
  // While cookie-code.json loads, the environment default is provisional; cookie-code.json may replace it.
  const defaultWorkspaceModeSettled =
    projectSettings.sources.defaultThreadEnvMode !== "environment" ||
    (!cookieProjectFileQuery.isPending && !fileAccessPending);
  const retryFailedProjectFile = () => {
    if (cookieProjectFileQuery.error !== null && !cookieProjectFileQuery.isPending) {
      cookieProjectFileQuery.refresh();
    }
  };
  return {
    serverConfig,
    isScratch,
    projectSettings,
    defaultWorkspaceMode,
    defaultWorkspaceModeSettled,
    retryFailedProjectFile,
  };
}
